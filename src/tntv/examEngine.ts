import type {
  TntvAnswer,
  TntvCategory,
  TntvFilterMode,
  TntvPayload,
  TntvQuestion,
  TntvRecentHistory,
} from './types';
import { TNTV_CATEGORIES, TNTV_CATEGORY_ORDER } from './types';
import { TNTV_ICON_CATALOG } from './iconCatalog';
import { ShuffleDeck } from '../generators/diversity';
import { createRng, pick, shuffle, type Rng } from '../generators/rng';
import { DICTIONARY } from './dictionary';
import { CURATED_BANK } from './curatedBank';
import { LEGACY_RAW_BANK, adaptLegacyQuestions, deduplicateQuestions } from './legacyAdapter';
import { letterTokens, normalizeText, validateTntvQuestion } from './vietnamesePhonology';
import { createGenCtx, type GenCtx, type GenDef } from './generators/common';
import { PART1_GROUP1, PART1_GROUP2, PART1_GROUP3 } from './generators/part1PhonicsSpelling';
import { PART2_GROUP4, PART2_GROUP5, PART2_GROUP6 } from './generators/part2InteractiveWord';
import { PART3_GROUP7, PART3_GROUP8, PART3_GROUP9, PART3_GROUP10 } from './generators/part3GridsReadingRebus';

export const TNTV_POINTS_PER_QUESTION = 10;
export const TNTV_EXAM_SIZE = 30;

const GENERATORS: Record<TntvCategory, GenDef[]> = {
  am_van_cau_tao: PART1_GROUP1,
  dien_khuyet_chinh_ta: PART1_GROUP2,
  sap_xep_chu_cai_thanh_tu: PART1_GROUP3,
  noi_ghep_cap: PART2_GROUP4,
  phan_loai_sap_xep_nhom: PART2_GROUP5,
  sap_xep_tu_thanh_cau: PART2_GROUP6,
  dem_va_o_chu: PART3_GROUP7,
  tu_vung_tranh_va_doc_hieu: PART3_GROUP8,
  nhan_dien_chu_cai: PART3_GROUP9,
  duoi_hinh_bat_chu: PART3_GROUP10,
};

/** Các nhóm có thể nhận câu thứ 30 (xoay vòng): 5 / 7 / 8. */
const FLEX_CATEGORIES: readonly TntvCategory[] = ['phan_loai_sap_xep_nhom', 'dem_va_o_chu', 'tu_vung_tranh_va_doc_hieu'];

const EMPTY_HISTORY: TntvRecentHistory = { ids: [], templateKeys: [], targetUnits: [] };

// ---------- Ngân hàng ----------
let cachedDefaultBanks: { legacy: TntvQuestion[]; curated: TntvQuestion[] } | null = null;

function getBanks(legacyOverride?: TntvQuestion[]): { legacy: TntvQuestion[]; curated: TntvQuestion[] } {
  if (!legacyOverride && cachedDefaultBanks) return cachedDefaultBanks;
  const legacy = legacyOverride ?? adaptLegacyQuestions(LEGACY_RAW_BANK);
  const merged = deduplicateQuestions(legacy, [...CURATED_BANK]);
  const res = { legacy, curated: merged.slice(legacy.length) };
  if (!legacyOverride) cachedDefaultBanks = res;
  return res;
}

function groupByCategory(list: TntvQuestion[]): Record<TntvCategory, TntvQuestion[]> {
  const map = {} as Record<TntvCategory, TntvQuestion[]>;
  for (const c of TNTV_CATEGORY_ORDER) map[c] = [];
  for (const q of list) map[q.category].push(q);
  return map;
}

// ---------- Trình bày lại (xáo trộn) câu có sẵn ----------
function sameOrder(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((x, i) => x === b[i]);
}

function reshuffleOrder<T>(rng: Rng, items: T[], isSame: (x: T[]) => boolean): T[] {
  let out = shuffle(rng, items);
  for (let k = 0; k < 12 && isSame(out); k++) out = shuffle(rng, items);
  return out;
}

export function instantiateQuestion(q: TntvQuestion, rng: Rng): TntvQuestion {
  const p = q.payload;
  let payload: TntvPayload = p;
  switch (p.kind) {
    case 'mcq':
      payload = { ...p, options: shuffle(rng, p.options) };
      break;
    case 'match_pairs':
      payload = { ...p, rightItems: shuffle(rng, p.rightItems) };
      break;
    case 'classify_baskets':
      payload = { ...p, items: shuffle(rng, p.items) };
      break;
    case 'sort_order': {
      const sortedIds = q.answer.kind === 'sort_order' ? q.answer.orderedIds : [];
      const items = reshuffleOrder(rng, p.items, (x) => sameOrder(x.map((i) => i.id), sortedIds));
      payload = { ...p, items };
      break;
    }
    case 'anagram': {
      const ans = q.answer.kind === 'anagram' ? letterTokens(q.answer.value) : [];
      payload = { ...p, letters: reshuffleOrder(rng, p.letters, (x) => sameOrder(x, ans)) };
      break;
    }
    case 'sentence_order': {
      const ans = q.answer.kind === 'sentence_order' ? q.answer.orderedTokens : [];
      payload = { ...p, tokens: reshuffleOrder(rng, p.tokens, (x) => sameOrder(x, ans)) };
      break;
    }
    default:
      break;
  }
  return { ...q, payload };
}

// ---------- Bộ chọn ----------
interface PickState {
  rng: Rng;
  ctx: GenCtx;
  usedIds: Set<string>;
  usedFp: Set<string>;
  usedTemplates: Set<string>;
  lastTargets: Set<string>;
  recent: { ids: Set<string>; templates: Set<string>; targets: Set<string> };
  legacyByCat: Record<TntvCategory, TntvQuestion[]>;
  curatedByCat: Record<TntvCategory, TntvQuestion[]>;
  decks: Map<TntvCategory, ShuffleDeck<GenDef>>;
}

function makeState(rng: Rng, history: TntvRecentHistory | undefined, legacyOverride?: TntvQuestion[]): PickState {
  const h = history ?? EMPTY_HISTORY;
  const banks = getBanks(legacyOverride);
  return {
    rng,
    ctx: createGenCtx(rng),
    usedIds: new Set(),
    usedFp: new Set(),
    usedTemplates: new Set(),
    lastTargets: new Set(),
    recent: {
      ids: new Set(h.ids),
      templates: new Set(h.templateKeys.slice(-60)),
      targets: new Set(h.targetUnits.slice(-45)),
    },
    legacyByCat: groupByCategory(banks.legacy),
    curatedByCat: groupByCategory(banks.curated),
    decks: new Map(),
  };
}

function targetsRecent(st: PickState, q: TntvQuestion): boolean {
  return q.targetUnits.some((t) => st.recent.targets.has(t));
}

function targetsAdjacent(st: PickState, q: TntvQuestion): boolean {
  return q.targetUnits.some((t) => st.lastTargets.has(t));
}

function accept(st: PickState, q: TntvQuestion): TntvQuestion {
  st.usedIds.add(q.id);
  st.usedFp.add(q.fingerprint);
  st.usedTemplates.add(q.templateKey);
  st.lastTargets = new Set(q.targetUnits);
  return q;
}

function deckFor(st: PickState, cat: TntvCategory): ShuffleDeck<GenDef> {
  let d = st.decks.get(cat);
  if (!d) {
    d = new ShuffleDeck(GENERATORS[cat], st.rng);
    st.decks.set(cat, d);
  }
  return d;
}

function pickOne(st: PickState, cat: TntvCategory): TntvQuestion {
  const fresh = (q: TntvQuestion, strict: boolean): boolean =>
    !st.usedIds.has(q.id) &&
    !st.usedFp.has(q.fingerprint) &&
    (!strict ||
      (!st.recent.ids.has(q.id) &&
        !targetsRecent(st, q) &&
        !targetsAdjacent(st, q) &&
        !st.usedTemplates.has(q.templateKey)));

  // 1) legacy: ưu tiên tuyệt đối
  const leg = st.legacyByCat[cat].filter((q) => fresh(q, false) && !st.recent.ids.has(q.id));
  if (leg.length > 0) return accept(st, instantiateQuestion(pick(st.rng, leg), st.rng));

  const cur = st.curatedByCat[cat];
  const curWeight = cat === 'tu_vung_tranh_va_doc_hieu' || cat === 'nhan_dien_chu_cai' || cat === 'duoi_hinh_bat_chu' ? 0.6 : 0.3;
  const tryCurated = (strict: boolean): TntvQuestion | null => {
    const c = cur.filter((q) => fresh(q, strict));
    return c.length > 0 ? accept(st, instantiateQuestion(pick(st.rng, c), st.rng)) : null;
  };
  const tryGenerated = (strict: boolean, attempts: number): TntvQuestion | null => {
    const deck = deckFor(st, cat);
    for (let i = 0; i < attempts; i++) {
      const def = deck.next();
      let q: TntvQuestion | null = null;
      try {
        q = def.gen(st.ctx);
      } catch {
        q = null;
      }
      if (!q) continue;
      if (!fresh(q, strict)) continue;
      if (strict && st.recent.templates.has(q.templateKey) && i < Math.floor(attempts / 2)) continue;
      if (!validateTntvQuestion(q).valid) continue;
      return accept(st, q);
    }
    return null;
  };

  const preferCurated = st.rng() < curWeight;
  const order: Array<() => TntvQuestion | null> = preferCurated
    ? [() => tryCurated(true), () => tryGenerated(true, 10), () => tryGenerated(false, 12), () => tryCurated(false)]
    : [() => tryGenerated(true, 10), () => tryCurated(true), () => tryGenerated(false, 12), () => tryCurated(false)];
  for (const f of order) {
    const q = f();
    if (q) return q;
  }
  // Phương án cuối: bỏ mọi ràng buộc trùng lặp
  if (cur.length > 0) return accept(st, instantiateQuestion(pick(st.rng, cur), st.rng));
  const deck = deckFor(st, cat);
  for (let i = 0; i < 60; i++) {
    const q = deck.next().gen(st.ctx);
    if (q && validateTntvQuestion(q).valid) return accept(st, q);
  }
  throw new Error(`TNTV: không sinh được câu cho nhóm ${cat}`);
}

function examAllocation(flexSlotCursor: number): Record<TntvCategory, number> {
  const alloc = {} as Record<TntvCategory, number>;
  for (const c of TNTV_CATEGORY_ORDER) alloc[c] = TNTV_CATEGORIES[c].baseExamCount;
  const flex = FLEX_CATEGORIES[((Math.floor(flexSlotCursor) % 3) + 3) % 3];
  alloc[flex] += 1;
  return alloc;
}

export interface V8ExamOptions {
  seed?: number;
  history?: TntvRecentHistory;
  flexSlotCursor?: number;
  mode?: TntvFilterMode;
  legacyOverride?: TntvQuestion[];
}

/** 8+7+3+3+2+2+1+1+1+1 = 29, cộng 1 câu xoay vòng cho nhóm 5/7/8 = đúng 30 câu. */
export function generateV8Exam(options: V8ExamOptions = {}): TntvQuestion[] {
  const rng = createRng(options.seed);
  const st = makeState(rng, options.history, options.legacyOverride);
  const alloc = examAllocation(options.flexSlotCursor ?? 0);
  const out: TntvQuestion[] = [];
  for (const cat of TNTV_CATEGORY_ORDER) {
    for (let i = 0; i < alloc[cat]; i++) out.push(pickOne(st, cat));
  }
  return out;
}

export interface PracticeOptions {
  mode: TntvFilterMode;
  category?: TntvCategory;
  count?: number;
  seed?: number;
  history?: TntvRecentHistory;
  legacyOverride?: TntvQuestion[];
}

export function generateTntvPracticeSet(options: PracticeOptions): TntvQuestion[] {
  if (options.mode === 'v8_exam') {
    return generateV8Exam({ seed: options.seed, history: options.history, legacyOverride: options.legacyOverride });
  }
  const rng = createRng(options.seed);
  const st = makeState(rng, options.history, options.legacyOverride);
  const count = Math.max(1, Math.min(60, Math.floor(options.count ?? 10)));
  if (options.mode === 'by_category') {
    const cat = options.category ?? TNTV_CATEGORY_ORDER[0];
    return Array.from({ length: count }, () => pickOne(st, cat));
  }
  // 'all': chia theo trọng số, phần dư theo largest remainder, rồi xáo trộn thứ tự
  const weights = TNTV_CATEGORY_ORDER.map((c) => ({ c, w: TNTV_CATEGORIES[c].targetWeight }));
  const total = weights.reduce((s, x) => s + x.w, 0);
  const raw = weights.map((x) => ({ c: x.c, v: (x.w / total) * count }));
  const alloc = raw.map((x) => ({ c: x.c, n: Math.floor(x.v), r: x.v - Math.floor(x.v) }));
  let left = count - alloc.reduce((s, x) => s + x.n, 0);
  for (const a of [...alloc].sort((x, y) => y.r - x.r)) {
    if (left <= 0) break;
    a.n += 1;
    left -= 1;
  }
  const picked: TntvQuestion[] = [];
  for (const a of alloc) for (let i = 0; i < a.n; i++) picked.push(pickOne(st, a.c));
  return shuffle(rng, picked);
}

// ---------- Chấm điểm ----------
export interface TntvCheckResult {
  isCorrect: boolean;
  isIncomplete?: boolean;
  message?: string;
}

const INCOMPLETE_MSG = 'Con hãy hoàn thành đủ các ô/cặp trước khi kiểm tra nhé!';
const incomplete = (): TntvCheckResult => ({ isCorrect: false, isIncomplete: true, message: INCOMPLETE_MSG });

function coerceAnswer(q: TntvQuestion, r: unknown): TntvAnswer | null {
  if (typeof r === 'object' && r !== null && 'kind' in r) return r as TntvAnswer;
  switch (q.payload.kind) {
    case 'mcq':
      return typeof r === 'string' ? { kind: 'mcq', value: r } : null;
    case 'anagram':
      return typeof r === 'string' ? { kind: 'anagram', value: r } : null;
    case 'multi_select':
      return Array.isArray(r) ? { kind: 'multi_select', values: r.map(String) } : null;
    case 'sort_order':
      return Array.isArray(r) ? { kind: 'sort_order', orderedIds: r.map(String) } : null;
    case 'sentence_order':
      return Array.isArray(r) ? { kind: 'sentence_order', sentence: r.join(' '), orderedTokens: r.map(String) } : null;
    default:
      return null;
  }
}

export function checkTntvAnswer(q: TntvQuestion, userResponse: unknown): TntvCheckResult {
  const u = coerceAnswer(q, userResponse);
  const a = q.answer;
  if (!u || u.kind !== a.kind) return incomplete();
  const ok = (): TntvCheckResult => ({ isCorrect: true, message: 'Chính xác! Giỏi quá!' });
  const bad = (): TntvCheckResult => ({ isCorrect: false, message: q.explanation });
  const p = q.payload;
  switch (a.kind) {
    case 'mcq': {
      const v = (u as Extract<TntvAnswer, { kind: 'mcq' }>).value;
      if (!v) return incomplete();
      return normalizeText(v) === normalizeText(a.value) ? ok() : bad();
    }
    case 'multi_select': {
      const v = (u as Extract<TntvAnswer, { kind: 'multi_select' }>).values;
      if (v.length === 0) return incomplete();
      const x = [...new Set(v)].sort().join('|');
      return x === [...a.values].sort().join('|') ? ok() : bad();
    }
    case 'anagram': {
      const v = (u as Extract<TntvAnswer, { kind: 'anagram' }>).value ?? '';
      const total = p.kind === 'anagram' ? p.letters.length : letterTokens(a.value).length;
      if (letterTokens(v).length < total) return incomplete();
      return letterTokens(normalizeText(v)).join('') === letterTokens(normalizeText(a.value)).join('') ? ok() : bad();
    }
    case 'match_pairs': {
      const v = (u as Extract<TntvAnswer, { kind: 'match_pairs' }>).pairs;
      if (Object.keys(v).length < Object.keys(a.pairs).length) return incomplete();
      return Object.entries(a.pairs).every(([l, r]) => v[l] === r) ? ok() : bad();
    }
    case 'classify_baskets': {
      const v = (u as Extract<TntvAnswer, { kind: 'classify_baskets' }>).mapping;
      if (Object.keys(v).length < Object.keys(a.mapping).length) return incomplete();
      return Object.entries(a.mapping).every(([i, b]) => v[i] === b) ? ok() : bad();
    }
    case 'sort_order': {
      const v = (u as Extract<TntvAnswer, { kind: 'sort_order' }>).orderedIds;
      if (v.length < a.orderedIds.length) return incomplete();
      return sameOrder(v, a.orderedIds) ? ok() : bad();
    }
    case 'sentence_order': {
      const v = (u as Extract<TntvAnswer, { kind: 'sentence_order' }>).orderedTokens;
      if (v.length < a.orderedTokens.length) return incomplete();
      return sameOrder(v, a.orderedTokens) ? ok() : bad();
    }
  }
}

// ---------- Thống kê ----------
export function getTntvBankStats(): {
  legacyCount: number;
  curatedCount: number;
  dictionaryCount: number;
  dictionaryByTopic: Record<string, number>;
  iconCount: number;
} {
  const byTopic: Record<string, number> = {};
  for (const e of DICTIONARY) byTopic[e.topic] = (byTopic[e.topic] ?? 0) + 1;
  return {
    legacyCount: adaptLegacyQuestions(LEGACY_RAW_BANK).length,
    curatedCount: CURATED_BANK.length,
    dictionaryCount: DICTIONARY.length,
    dictionaryByTopic: byTopic,
    iconCount: Object.keys(TNTV_ICON_CATALOG).length,
  };
}
