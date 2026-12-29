import type {
  TntvAnswer,
  TntvCategory,
  TntvDifficulty,
  TntvMcqPayload,
  TntvOrigin,
  TntvPayload,
  TntvQuestion,
  TntvTopic,
} from '../types';
import { TNTV_ICON_CATALOG } from '../iconCatalog';
import { ShuffleDeck } from '../../generators/diversity';
import { createRng, pickDistinct, shuffle, uid, type Rng } from '../../generators/rng';
import { computeQuestionFingerprint, normalizeText } from '../vietnamesePhonology';

export interface GenCtx {
  rng: Rng;
  /** bộ chia vị trí đáp án đúng (0..3) cân bằng, không lặp liên tiếp */
  posDeck: ShuffleDeck<number>;
}

export type GenFn = (ctx: GenCtx) => TntvQuestion | null;

export interface GenDef {
  templateKey: string;
  category: TntvCategory;
  gen: GenFn;
}

export function createGenCtx(rng: Rng = createRng()): GenCtx {
  return { rng, posDeck: new ShuffleDeck([0, 1, 2, 3], rng) };
}

export function iconLabel(key?: string): string {
  return key && TNTV_ICON_CATALOG[key] ? TNTV_ICON_CATALOG[key].label : '';
}

export interface QBase {
  category: TntvCategory;
  subType: string;
  topic: TntvTopic;
  templateKey: string;
  targetUnits: string[];
  prompt: string;
  ttsPrompt?: string;
  disableAutoTts?: boolean;
  payload: TntvPayload;
  answer: TntvAnswer;
  explanation: string;
  difficulty?: TntvDifficulty;
  origin?: TntvOrigin;
  id?: string;
}

function answerKey(a: TntvAnswer): unknown {
  switch (a.kind) {
    case 'mcq':
    case 'anagram':
      return a.value;
    case 'multi_select':
      return [...a.values].sort();
    case 'sentence_order':
      return a.sentence;
    case 'sort_order':
      return a.orderedIds;
    case 'match_pairs':
      return a.pairs;
    case 'classify_baskets':
      return a.mapping;
  }
}

export function buildQuestion(ctx: GenCtx | null, b: QBase): TntvQuestion {
  const rng = ctx?.rng;
  const q: TntvQuestion = {
    id: b.id ?? uid(`tntv_${b.templateKey}`, rng),
    origin: b.origin ?? 'generated',
    category: b.category,
    subType: b.subType,
    topic: b.topic,
    difficulty: b.difficulty ?? 1,
    templateKey: b.templateKey,
    targetUnits: b.targetUnits,
    prompt: b.prompt,
    payload: b.payload,
    answer: b.answer,
    explanation: b.explanation,
    fingerprint: '',
  };
  if (b.ttsPrompt !== undefined) q.ttsPrompt = b.ttsPrompt;
  if (b.disableAutoTts) q.disableAutoTts = true;
  q.fingerprint = computeQuestionFingerprint(
    b.prompt + (b.payload.kind === 'mcq' && b.payload.passage ? b.payload.passage.lines.join(' ') : ''),
    b.targetUnits,
    answerKey(b.answer),
  );
  return q;
}

export interface McqSpec {
  category: TntvCategory;
  subType: string;
  topic: TntvTopic;
  templateKey: string;
  targetUnits: string[];
  prompt: string;
  correct: string;
  distractors: string[];
  explanation: string;
  extra?: Partial<Omit<TntvMcqPayload, 'kind' | 'options'>>;
  disableAutoTts?: boolean;
  ttsPrompt?: string;
  difficulty?: TntvDifficulty;
  maxOptions?: number;
}

export function mcq(ctx: GenCtx, s: McqSpec): TntvQuestion | null {
  const seen = new Set([normalizeText(s.correct)]);
  const ds: string[] = [];
  const max = (s.maxOptions ?? 4) - 1;
  for (const d of shuffle(ctx.rng, s.distractors)) {
    const n = normalizeText(d);
    if (!n || seen.has(n)) continue;
    seen.add(n);
    ds.push(d);
    if (ds.length >= max) break;
  }
  if (ds.length < 1) return null;
  const options = [...ds];
  const pos = ctx.posDeck.next() % (ds.length + 1);
  options.splice(pos, 0, s.correct);
  return buildQuestion(ctx, {
    category: s.category,
    subType: s.subType,
    topic: s.topic,
    templateKey: s.templateKey,
    targetUnits: s.targetUnits,
    prompt: s.prompt,
    ttsPrompt: s.ttsPrompt,
    disableAutoTts: s.disableAutoTts,
    difficulty: s.difficulty,
    payload: { kind: 'mcq', options, ...s.extra },
    answer: { kind: 'mcq', value: s.correct },
    explanation: s.explanation,
  });
}

/** Các phương án số đếm đúng + nhiễu gần đúng (>= 0). */
export function countOptions(rng: Rng, correct: number, maxVal = 12): { correct: string; distractors: string[] } {
  const cand: number[] = [];
  for (let d = -3; d <= 3; d++) {
    const v = correct + d;
    if (d !== 0 && v >= 0 && v <= maxVal) cand.push(v);
  }
  const near = cand.filter((v) => Math.abs(v - correct) <= 2);
  const picked = pickDistinct(rng, near.length >= 3 ? near : cand, 3);
  return { correct: String(correct), distractors: picked.map(String) };
}

export function stripMarks(s: string): string {
  return s.replace(/[.!?,;]/g, '');
}

export function upperFirst(s: string): string {
  return s.charAt(0).toLocaleUpperCase('vi') + s.slice(1);
}
