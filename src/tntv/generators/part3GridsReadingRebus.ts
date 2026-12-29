import type { TntvMcqPayload, TntvQuestion, TntvTopic } from '../types';
import { createRng, pick, pickDistinct, randInt, shuffle, type Rng } from '../../generators/rng';
import {
  DICTIONARY,
  DICT_WITH_ICON,
  REBUS_COMPOUNDS,
  SENTENCE_BANK,
  SHORT_SINGLE_WORDS_5,
  SYLLABLE_POOL,
  TOPIC_LABELS,
} from '../dictionary';
import {
  VI_ALPHABET_29,
  extractSyllables,
  normalizeText,
  parseSyllable,
  scanGrid,
  textHasRhyme,
  type GridHit,
} from '../vietnamesePhonology';
import { buildQuestion, countOptions, mcq, upperFirst, type GenCtx, type GenDef } from './common';
import { compatibleTopics } from './part2InteractiveWord';

const CAT7 = 'dem_va_o_chu' as const;
const CAT8 = 'tu_vung_tranh_va_doc_hieu' as const;
const CAT9 = 'nhan_dien_chu_cai' as const;
const CAT10 = 'duoi_hinh_bat_chu' as const;

const THEMES = ['dong_vat', 'rau_cu_qua', 'hoa', 'thien_nhien', 'do_dung_hoc_tap', 'do_dung_bep', 'tro_choi', 'mon_an', 'con_trung', 'nghe_nghiep'] as const;

// ---------- Nhóm 7 ----------
function wordBoxCount(ctx: GenCtx): TntvQuestion | null {
  const theme = pick(ctx.rng, THEMES);
  const total = randInt(ctx.rng, 8, 10);
  const k = randInt(ctx.rng, 2, 5);
  const yes = pickDistinct(ctx.rng, DICTIONARY.filter((e) => e.topic === theme), k);
  const no = pickDistinct(
    ctx.rng,
    DICTIONARY.filter((e) => compatibleTopics(theme, e.topic) && e.topic !== 'gia_dinh' && e.topic !== 'truong_hoc'),
    total - k,
  );
  if (yes.length < k || no.length < total - k) return null;
  const box = shuffle(ctx.rng, [...yes, ...no].map((e) => e.word));
  if (new Set(box.map(normalizeText)).size !== box.length) return null;
  const label = TOPIC_LABELS[theme as TntvTopic];
  const co = countOptions(ctx.rng, k, 8);
  return mcq(ctx, {
    category: CAT7, subType: 'wordbox_count', topic: theme as TntvTopic, templateKey: 'p3_wordbox',
    targetUnits: [theme, ...yes.map((e) => e.word)],
    prompt: `Đếm xem trong khung có bao nhiêu từ chỉ ${label}?`,
    ttsPrompt: `Đếm xem trong khung có bao nhiêu từ chỉ ${label}?`,
    correct: co.correct, distractors: co.distractors, difficulty: 2,
    extra: { wordBox: box },
    explanation: `Các từ chỉ ${label}: ${yes.map((e) => e.word).join(', ')}. Có ${k} từ.`,
  });
}

const GRID_CHARS = ['a', 'ă', 'â', 'o', 'ô', 'ơ', 'e', 'ê', 'u', 'ư', 'b', 'd', 'đ', 'p', 'q', 'h', 'n', 'm', 'g', 'y'];

function grid4Count(ctx: GenCtx): TntvQuestion | null {
  const target = pick(ctx.rng, GRID_CHARS);
  const k = randInt(ctx.rng, 2, 5);
  const pos = new Set(pickDistinct(ctx.rng, Array.from({ length: 16 }, (_, i) => i), k));
  const others = GRID_CHARS.filter((c) => c !== target);
  const cells: string[][] = [];
  for (let r = 0; r < 4; r++) {
    const row: string[] = [];
    for (let c = 0; c < 4; c++) row.push(pos.has(r * 4 + c) ? target : pick(ctx.rng, others));
    cells.push(row);
  }
  const co = countOptions(ctx.rng, k, 8);
  return mcq(ctx, {
    category: CAT7, subType: 'grid_count', topic: 'tong_hop', templateKey: 'p3_grid4',
    targetUnits: [target], disableAutoTts: true,
    prompt: `Đếm xem trong bảng có bao nhiêu chữ "${target}"?`,
    correct: co.correct, distractors: co.distractors,
    extra: { grid4x4: { cells, targetChar: target } },
    explanation: `Có ${k} chữ "${target}" trong bảng.`,
  });
}

const COLOR_NAMES: Record<string, string> = { mint: 'xanh lá', sky: 'xanh dương', amber: 'vàng', coral: 'đỏ hồng' };
const COLORS = ['mint', 'sky', 'amber', 'coral'] as const;

function coloredCount(ctx: GenCtx, byRhyme: boolean): TntvQuestion | null {
  const total = randInt(ctx.rng, 8, 12);
  let tokens: { text: string; toneColor: (typeof COLORS)[number] }[];
  if (byRhyme) {
    const groups = new Map<string, string[]>();
    for (const s of SYLLABLE_POOL) {
      if (parseSyllable(s.syl).onset === '' || s.rhymeNoTone.length < 2) continue;
      groups.set(s.rhymeNoTone, [...(groups.get(s.rhymeNoTone) ?? []), s.syl]);
    }
    const rich = [...groups.entries()].filter(([, l]) => l.length >= 3);
    const [r, list] = pick(ctx.rng, rich);
    const k = randInt(ctx.rng, 2, Math.min(4, list.length));
    const yes = pickDistinct(ctx.rng, list, k);
    const no = pickDistinct(ctx.rng, SYLLABLE_POOL.map((s) => s.syl).filter((s) => !textHasRhyme(s, r)), total - k);
    tokens = shuffle(ctx.rng, [...yes, ...no]).map((text) => ({ text, toneColor: pick(ctx.rng, COLORS) }));
    return mcq(ctx, {
      category: CAT7, subType: 'colored_count_rhyme', topic: 'tong_hop', templateKey: 'p3_colored_rhyme',
      targetUnits: [r], disableAutoTts: true, difficulty: 2,
      prompt: `Đếm xem có bao nhiêu tiếng có vần "${r}" trong khung?`,
      ...(() => {
        const co = countOptions(ctx.rng, k, 10);
        return { correct: co.correct, distractors: co.distractors };
      })(),
      extra: { coloredTokens: tokens },
      explanation: `Các tiếng có vần "${r}": ${yes.join(', ')}.`,
    });
  }
  const syl = pickDistinct(ctx.rng, SYLLABLE_POOL.map((s) => s.syl), total);
  tokens = syl.map((text) => ({ text, toneColor: pick(ctx.rng, COLORS) }));
  const color = pick(ctx.rng, COLORS);
  const k = tokens.filter((t) => t.toneColor === color).length;
  if (k === 0) return null;
  const co = countOptions(ctx.rng, k, 11);
  return mcq(ctx, {
    category: CAT7, subType: 'colored_count_color', topic: 'tong_hop', templateKey: 'p3_colored_color',
    targetUnits: [color], disableAutoTts: true,
    prompt: `Đếm xem có bao nhiêu tiếng màu ${COLOR_NAMES[color]} trong khung?`,
    correct: co.correct, distractors: co.distractors,
    extra: { coloredTokens: tokens },
    explanation: `Có ${k} tiếng màu ${COLOR_NAMES[color]}.`,
  });
}

// ---- Ô chữ 5x5 ----
interface Planted {
  word: string;
  topic: string;
  row: number;
  col: number;
  dir: 'h' | 'v';
}

const WS_LEX: ReadonlySet<string> = new Set(SHORT_SINGLE_WORDS_5.map((w) => w.word.normalize('NFC')));
const WS_TOPIC = new Map(SHORT_SINGLE_WORDS_5.map((w) => [w.word, w.topic] as const));
const PAD = ['q', 'đ', 'ơ', 'ư', 'y', 'x', 'k', 'p', 'ê', 'ô', 'ă', 'â', 'g', 'h'];

function hitKey(h: { word: string; row: number; col: number; dir: string }): string {
  return `${h.word}@${h.row},${h.col},${h.dir}`;
}

export function verifyWordSearchGrid(cells: string[][], planted: Planted[]): boolean {
  if (cells.length !== 5 || cells.some((r) => r.length !== 5)) return false;
  if (cells.flat().some((c) => [...c].length !== 1 || c !== c.normalize('NFC'))) return false;
  const hits: GridHit[] = scanGrid(cells, WS_LEX);
  const a = new Set(hits.map(hitKey));
  const b = new Set(planted.map(hitKey));
  if (a.size !== b.size) return false;
  for (const x of a) if (!b.has(x)) return false;
  return true;
}

function tryBuildGrid(rng: Rng): { cells: string[][]; planted: Planted[]; theme: string } | null {
  const theme = pick(rng, THEMES);
  const themeWords = SHORT_SINGLE_WORDS_5.filter((w) => w.topic === theme && [...w.word].length >= 2);
  if (themeWords.length < 4) return null;
  const k = randInt(rng, 2, 3);
  const chosen = pickDistinct(rng, themeWords, k).map((w) => w.word);
  const decoyPool = SHORT_SINGLE_WORDS_5.filter((w) => compatibleTopics(theme, w.topic));
  const words = [...chosen];
  if (rng() < 0.6) words.push(pick(rng, decoyPool).word);
  const cells: (string | null)[][] = Array.from({ length: 5 }, () => Array<string | null>(5).fill(null));
  const planted: Planted[] = [];
  for (const w of words) {
    const chars = [...w];
    let ok = false;
    for (let t = 0; t < 40 && !ok; t++) {
      const dir: 'h' | 'v' = rng() < 0.5 ? 'h' : 'v';
      const r = randInt(rng, 0, dir === 'v' ? 5 - chars.length : 4);
      const c = randInt(rng, 0, dir === 'h' ? 5 - chars.length : 4);
      const free = chars.every((_, i) => cells[dir === 'h' ? r : r + i][dir === 'h' ? c + i : c] === null);
      if (!free) continue;
      chars.forEach((ch, i) => {
        cells[dir === 'h' ? r : r + i][dir === 'h' ? c + i : c] = ch;
      });
      planted.push({ word: w, topic: WS_TOPIC.get(w) as string, row: r, col: c, dir });
      ok = true;
    }
    if (!ok) return null;
  }
  const final = cells.map((row) => row.map((x) => x ?? pick(rng, PAD)));
  return verifyWordSearchGrid(final, planted) ? { cells: final, planted, theme } : null;
}

const FALLBACK_GRID = {
  cells: [
    ['m', 'è', 'o', 'ư', 'q'],
    ['k', 'ă', 'â', 'p', 'c'],
    ['y', 'q', 'đ', 'ơ', 'á'],
    ['ơ', 'x', 'k', 'ê', 'p'],
    ['q', 'đ', 'y', 'ă', 'ư'],
  ],
  planted: [
    { word: 'mèo', topic: 'dong_vat', row: 0, col: 0, dir: 'h' as const },
    { word: 'cá', topic: 'dong_vat', row: 1, col: 4, dir: 'v' as const },
  ],
  theme: 'dong_vat',
};

export function buildWordSearchGrid(rng: Rng): { cells: string[][]; planted: Planted[]; theme: string } {
  for (let i = 0; i < 300; i++) {
    const g = tryBuildGrid(rng);
    if (g) return g;
  }
  const seeded = createRng(20250101);
  for (let i = 0; i < 300; i++) {
    const g = tryBuildGrid(seeded);
    if (g) return g;
  }
  return { cells: FALLBACK_GRID.cells.map((r) => [...r]), planted: [...FALLBACK_GRID.planted], theme: FALLBACK_GRID.theme };
}

function wordSearch(ctx: GenCtx, pickMode: boolean): TntvQuestion | null {
  const g = buildWordSearchGrid(ctx.rng);
  const themeFound = g.planted.filter((p) => p.topic === g.theme).map((p) => p.word);
  if (themeFound.length === 0) return null;
  const label = TOPIC_LABELS[g.theme as TntvTopic];
  const extra: Partial<TntvMcqPayload> = {
    wordSearch5x5: { cells: g.cells, themeLabel: label, foundWords: themeFound },
  };
  if (!pickMode) {
    const co = countOptions(ctx.rng, themeFound.length, 5);
    return mcq(ctx, {
      category: CAT7, subType: 'wordsearch_count', topic: g.theme as TntvTopic, templateKey: 'p3_wordsearch_count',
      targetUnits: [g.theme, ...themeFound], difficulty: 3,
      prompt: `Tìm trong ô chữ (đọc từ trái sang phải hoặc từ trên xuống dưới). Có bao nhiêu từ chỉ ${label}?`,
      correct: co.correct, distractors: co.distractors, extra,
      explanation: `Các từ chỉ ${label} trong ô chữ: ${themeFound.join(', ')}.`,
    });
  }
  const hidden = pick(ctx.rng, themeFound);
  const absent = SHORT_SINGLE_WORDS_5.filter(
    (w) => w.topic === g.theme && !g.planted.some((p) => p.word === w.word) && ![...w.word].every((ch) => g.cells.flat().includes(ch)),
  ).map((w) => w.word);
  return mcq(ctx, {
    category: CAT7, subType: 'wordsearch_pick', topic: g.theme as TntvTopic, templateKey: 'p3_wordsearch_pick',
    targetUnits: [g.theme, hidden], difficulty: 3,
    prompt: `Từ nào chỉ ${label} có trong ô chữ? (đọc từ trái sang phải hoặc từ trên xuống dưới)`,
    correct: hidden, distractors: absent, extra,
    explanation: `Từ "${hidden}" nằm trong ô chữ.`,
  });
}

export const PART3_GROUP7: GenDef[] = [
  { templateKey: 'p3_wordbox', category: CAT7, gen: wordBoxCount },
  { templateKey: 'p3_grid4', category: CAT7, gen: grid4Count },
  { templateKey: 'p3_colored_rhyme', category: CAT7, gen: (c) => coloredCount(c, true) },
  { templateKey: 'p3_colored_color', category: CAT7, gen: (c) => coloredCount(c, false) },
  { templateKey: 'p3_wordsearch_count', category: CAT7, gen: (c) => wordSearch(c, false) },
  { templateKey: 'p3_wordsearch_pick', category: CAT7, gen: (c) => wordSearch(c, true) },
];

// ---------- Nhóm 8: từ vựng tranh & đọc hiểu ----------
function picWord(ctx: GenCtx): TntvQuestion | null {
  const e = pick(ctx.rng, DICT_WITH_ICON);
  const others = DICT_WITH_ICON.filter((x) => x.word !== e.word).map((x) => x.word);
  return mcq(ctx, {
    category: CAT8, subType: 'pic_word', topic: e.topic, templateKey: 'p3_pic_word',
    targetUnits: [e.word],
    prompt: 'Hình này là gì?', ttsPrompt: 'Hình này là gì?',
    correct: e.word, distractors: others, extra: { iconKey: e.iconKey },
    explanation: `Đây là "${e.word}".`,
  });
}

const TOPIC_NAMES_OK = THEMES.filter((t) => t !== 'nghe_nghiep');

function picTopic(ctx: GenCtx): TntvQuestion | null {
  const pool = DICT_WITH_ICON.filter((e) => (TOPIC_NAMES_OK as readonly string[]).includes(e.topic));
  const e = pick(ctx.rng, pool);
  const wrong = TOPIC_NAMES_OK.filter((t) => compatibleTopics(e.topic, t)).map((t) => TOPIC_LABELS[t as TntvTopic]);
  return mcq(ctx, {
    category: CAT8, subType: 'pic_topic', topic: e.topic, templateKey: 'p3_pic_topic',
    targetUnits: [e.word, e.topic],
    prompt: 'Hình này thuộc nhóm nào?',
    correct: TOPIC_LABELS[e.topic], distractors: wrong, extra: { iconKey: e.iconKey },
    explanation: `"${e.word}" thuộc nhóm ${TOPIC_LABELS[e.topic]}.`,
  });
}

function oddOneOut(ctx: GenCtx): TntvQuestion | null {
  const t = pick(ctx.rng, THEMES);
  const t2 = pick(ctx.rng, THEMES.filter((x) => compatibleTopics(t, x)));
  const same = pickDistinct(ctx.rng, DICTIONARY.filter((e) => e.topic === t && e.syllables <= 2), 3);
  const odd = pick(ctx.rng, DICTIONARY.filter((e) => e.topic === t2 && e.syllables <= 2));
  if (same.length < 3) return null;
  return mcq(ctx, {
    category: CAT8, subType: 'odd_one_out', topic: 'tong_hop', templateKey: 'p3_odd_one_out',
    targetUnits: [t, odd.word], difficulty: 2,
    prompt: 'Từ nào không cùng nhóm với các từ còn lại?',
    correct: odd.word, distractors: same.map((e) => e.word),
    explanation: `Ba từ kia chỉ ${TOPIC_LABELS[t as TntvTopic]}, còn "${odd.word}" chỉ ${TOPIC_LABELS[t2 as TntvTopic]}.`,
  });
}

function sentenceBlank(ctx: GenCtx): TntvQuestion | null {
  const s = pick(ctx.rng, SENTENCE_BANK);
  const idx = s.text.toLowerCase().indexOf(s.blank);
  if (idx < 0) return null;
  const orig = s.text.slice(idx, idx + s.blank.length);
  const shown = s.text.slice(0, idx) + '___' + s.text.slice(idx + s.blank.length);
  const n = extractSyllables(s.blank).length;
  const cap = idx === 0;
  const wrong = DICTIONARY.filter(
    (e) => e.syllables === n && compatibleTopics(s.topic, e.topic) && e.topic !== 'gia_dinh' && e.word !== s.blank,
  ).map((e) => (cap ? upperFirst(e.word) : e.word));
  return mcq(ctx, {
    category: CAT8, subType: 'sentence_blank', topic: s.topic, templateKey: 'p3_sentence_blank',
    targetUnits: [s.blank, s.text], difficulty: 2,
    prompt: `Chọn từ điền vào chỗ trống: ${shown}`,
    ttsPrompt: `Chọn từ điền vào chỗ trống: ${shown.replace('___', 'chỗ trống')}`,
    correct: orig, distractors: wrong, extra: s.iconKey ? { iconKey: s.iconKey } : undefined,
    explanation: `Câu đúng: "${s.text}"`,
  });
}

function passageCount(ctx: GenCtx): TntvQuestion | null {
  const n = randInt(ctx.rng, 2, 3);
  const ss = pickDistinct(ctx.rng, SENTENCE_BANK, n);
  return mcq(ctx, {
    category: CAT8, subType: 'passage_sentence_count', topic: 'tong_hop', templateKey: 'p3_passage_count',
    targetUnits: ss.map((x) => x.text), difficulty: 2,
    prompt: 'Đoạn văn dưới đây có mấy câu?',
    correct: String(n), distractors: ['1', '2', '3', '4'],
    extra: { passage: { lines: ss.map((x) => x.text) } },
    explanation: `Mỗi câu kết thúc bằng một dấu chấm nên đoạn văn có ${n} câu.`,
  });
}

export const PART3_GROUP8: GenDef[] = [
  { templateKey: 'p3_pic_word', category: CAT8, gen: picWord },
  { templateKey: 'p3_pic_topic', category: CAT8, gen: picTopic },
  { templateKey: 'p3_odd_one_out', category: CAT8, gen: oddOneOut },
  { templateKey: 'p3_sentence_blank', category: CAT8, gen: sentenceBlank },
  { templateKey: 'p3_passage_count', category: CAT8, gen: passageCount },
];

// ---------- Nhóm 9: nhận diện chữ cái ----------
const CONFUSE: Record<string, string[]> = {
  b: ['d', 'p', 'q', 'h'], d: ['b', 'p', 'q', 'đ'], p: ['b', 'd', 'q'], q: ['p', 'b', 'd', 'g'], a: ['ă', 'â', 'o'],
  'ă': ['a', 'â'], 'â': ['a', 'ă'], o: ['ô', 'ơ', 'a'], 'ô': ['o', 'ơ'], 'ơ': ['o', 'ô'], u: ['ư', 'n'], 'ư': ['u', 'n'],
  e: ['ê', 'c'], 'ê': ['e', 'c'], n: ['m', 'h', 'u'], m: ['n', 'h'], h: ['n', 'b', 'k'], 'đ': ['d', 'b'],
  g: ['q', 'y', 'p'], y: ['g', 'v'], v: ['y', 'x'], x: ['v', 'k'], k: ['h', 'x'], l: ['i', 't'], i: ['l', 't'],
  t: ['l', 'i'], c: ['e', 'o'], r: ['n', 'v'], s: ['x', 'c'],
};

function letterDistractors(ctx: GenCtx, l: string): string[] {
  const base = CONFUSE[l] ?? [];
  return [...shuffle(ctx.rng, base), ...shuffle(ctx.rng, VI_ALPHABET_29.filter((x) => x !== l))];
}

function eggUpper(ctx: GenCtx): TntvQuestion | null {
  const l = pick(ctx.rng, VI_ALPHABET_29);
  const U = l.toLocaleUpperCase('vi');
  return mcq(ctx, {
    category: CAT9, subType: 'egg_upper', topic: 'tong_hop', templateKey: 'p3_egg_upper',
    targetUnits: [l], disableAutoTts: true,
    prompt: `Quả trứng nở ra chữ "${l}". Chữ in hoa của chữ "${l}" là chữ nào?`,
    correct: U, distractors: letterDistractors(ctx, l).map((x) => x.toLocaleUpperCase('vi')),
    extra: { letterShowcase: { variant: 'egg', letter: l, hintLabel: 'Trứng nở ra chữ' } },
    explanation: `Chữ in hoa của "${l}" là "${U}".`,
  });
}

function fontLower(ctx: GenCtx): TntvQuestion | null {
  const l = pick(ctx.rng, VI_ALPHABET_29);
  const U = l.toLocaleUpperCase('vi');
  return mcq(ctx, {
    category: CAT9, subType: 'upper_to_lower', topic: 'tong_hop', templateKey: 'p3_upper_lower',
    targetUnits: [l], disableAutoTts: true,
    prompt: `Chữ in thường của chữ "${U}" là chữ nào?`,
    correct: l, distractors: letterDistractors(ctx, l),
    extra: { letterShowcase: { variant: 'font_match', letter: U, hintLabel: 'Chữ in hoa' } },
    explanation: `Chữ in thường của "${U}" là "${l}".`,
  });
}

function matchLetters(ctx: GenCtx, cursive: boolean): TntvQuestion | null {
  const ls = pickDistinct(ctx.rng, VI_ALPHABET_29, 4);
  const left = ls.map((l, i) => ({ id: `L${i + 1}`, label: l, textStyle: 'normal' as const }));
  const order = shuffle(ctx.rng, ls.map((l, i) => ({ l, i })));
  const right = order.map((o, k) => ({
    id: `R${k + 1}`,
    label: cursive ? o.l : o.l.toLocaleUpperCase('vi'),
    textStyle: cursive ? ('cursive' as const) : ('uppercase' as const),
  }));
  const pairs: Record<string, string> = {};
  order.forEach((o, k) => {
    pairs[`L${o.i + 1}`] = `R${k + 1}`;
  });
  return buildQuestion(ctx, {
    category: CAT9, subType: cursive ? 'match_cursive' : 'match_upper', topic: 'tong_hop',
    templateKey: cursive ? 'p3_match_cursive' : 'p3_match_upper',
    targetUnits: ls, disableAutoTts: true,
    prompt: cursive ? 'Nối chữ in thường với chữ viết thường tương ứng.' : 'Nối chữ in thường với chữ in hoa tương ứng.',
    payload: {
      kind: 'match_pairs', leftTitle: 'Chữ in thường', rightTitle: cursive ? 'Chữ viết thường' : 'Chữ in hoa',
      leftItems: left, rightItems: right,
    },
    answer: { kind: 'match_pairs', pairs },
    explanation: `Các cặp chữ: ${ls.map((l) => `${l} - ${cursive ? l : l.toLocaleUpperCase('vi')}`).join(', ')}.`,
  });
}

export const PART3_GROUP9: GenDef[] = [
  { templateKey: 'p3_egg_upper', category: CAT9, gen: eggUpper },
  { templateKey: 'p3_upper_lower', category: CAT9, gen: fontLower },
  { templateKey: 'p3_match_upper', category: CAT9, gen: (c) => matchLetters(c, false) },
  { templateKey: 'p3_match_cursive', category: CAT9, gen: (c) => matchLetters(c, true) },
];

// ---------- Nhóm 10: đuổi hình bắt chữ ----------
function rebus(ctx: GenCtx, variant: number): TntvQuestion | null {
  const c = pick(ctx.rng, REBUS_COMPOUNDS);
  const rev = c.word.split(' ').reverse().join(' ');
  const others = shuffle(ctx.rng, REBUS_COMPOUNDS.filter((x) => x.word !== c.word)).map((x) => x.word);
  const dis = variant === 0 ? [rev, ...others] : [...others.slice(0, 2), rev];
  const prompt = variant === 0 ? 'Đuổi hình bắt chữ: Hình A + Hình B = ?' : 'Ghép tên hai hình lại (hình A đứng trước), ta được từ nào?';
  return mcq(ctx, {
    category: CAT10, subType: 'rebus_compound', topic: 'tong_hop', templateKey: `p3_rebus_${variant}`,
    targetUnits: [c.word], difficulty: 2,
    prompt, ttsPrompt: 'Đuổi hình bắt chữ. Hình A cộng hình B bằng gì?',
    correct: c.word, distractors: dis,
    extra: { rebus: { leftIcon: c.a, rightIcon: c.b, operator: '+' } },
    explanation: `Hình A và hình B ghép lại thành "${c.word}".`,
  });
}

export const PART3_GROUP10: GenDef[] = [
  { templateKey: 'p3_rebus_0', category: CAT10, gen: (c) => rebus(c, 0) },
  { templateKey: 'p3_rebus_1', category: CAT10, gen: (c) => rebus(c, 1) },
];
