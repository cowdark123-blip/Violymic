import type { Question, RecentQuestionHistory, VisualPayload } from '../types';
import { shuffle, type Rng } from './rng';

export const RECENT_EXACT_LIMIT = 280;
export const RECENT_SKELETON_LIMIT = 150;
export const RECENT_TEMPLATE_LIMIT = 150;

/**
 * Extracts a stable template prefix from a generated question id.
 * uid() format is `${prefix}_${counter36}_${suffix36}`.
 */
export function deriveTemplateId(id: string, topic?: number): string {
  if (!id) return topic !== undefined ? `t${topic}` : 'unknown';
  const parts = id.split('_');
  if (parts.length >= 3) {
    return parts.slice(0, -2).join('_');
  }
  return parts[0] || (topic !== undefined ? `t${topic}` : 'unknown');
}

function compactVisualSignature(payload?: VisualPayload): string {
  if (!payload) return '';
  try {
    return JSON.stringify(payload);
  } catch {
    return payload.kind;
  }
}

function structuralVisualSignature(payload?: VisualPayload): string {
  if (!payload) return 'novis';
  switch (payload.kind) {
    case 'geometry_count':
      return `geo:${payload.variant}:${payload.countParam ?? ''}:${payload.rows ?? ''}x${payload.cols ?? ''}:${payload.targetShape ?? ''}`;
    case 'rect_composite':
      return `rect:${payload.shape}:${payload.width ?? payload.totalW ?? ''}x${payload.height ?? payload.totalH ?? ''}`;
    case 'fraction_model':
      return `frac:${payload.mode}:${payload.operation ?? ''}:${payload.items.map((i) => `${i.num}/${i.den}`).join(',')}`;
    case 'protractor_angle':
      return `angle:${payload.degrees}:${payload.splitTotalDegrees ?? ''}`;
    case 'ruler':
      return `ruler:${payload.startCm}-${payload.endCm}`;
    case 'clock':
      return `clock:${payload.hour}:${payload.compareHour ?? ''}`;
    case 'cubes_3d':
      return `cubes:${payload.heights.map((r) => r.join(',')).join(';')}`;
    case 'pattern':
      return `pat:${payload.items.length}:${payload.missingIndex}:${payload.answerItem.shape}`;
    case 'pyramid':
      return `pyr:${payload.rows.length}:${payload.missingPos.join(',')}`;
    case 'bar_chart':
      return `bar:${payload.bars.length}:${payload.highlightMode ?? ''}`;
    default:
      return payload.kind;
  }
}

/**
 * Exact question fingerprint: normalized lowercase prompt + compact visual signature + canonical answer.
 */
export function computeExactFingerprint(q: Question): string {
  const promptNorm = q.promptText.trim().toLowerCase().replace(/\s+/g, ' ');
  const visSig = compactVisualSignature(q.visualPayload);
  const ansNorm = q.correctAnswer.trim().toLowerCase().replace(/\s+/g, ' ');
  return `${q.grade ?? 1}|t${q.topic}|${promptNorm}|${visSig}|${ansNorm}`;
}

/**
 * Math-structure skeleton key ignoring character/object names and commutative `a + b` vs `b + a`
 * (or `a × b` vs `b × a`).
 */
export function computeSkeletonKey(q: Question): string {
  const tpl = q.templateId || deriveTemplateId(q.id, q.topic);
  const text = q.promptText.trim().toLowerCase();

  // Extract numeric/fraction tokens in order (e.g. "3/4", "120", "5")
  const tokens = text.match(/\d+(?:\/\d+)?/g) ?? [];

  // Detect operator classes
  const hasAdd = /[+]|cộng|tổng|thêm|tất cả/.test(text);
  const hasMul = /[×*]|nhân|gấp/.test(text);
  const hasSub = /[-–−]|trừ|hiệu|còn lại|ít hơn|bớt/.test(text);
  const hasDiv = /[:÷/]|chia|mỗi/.test(text) && !/\d+\/\d+/.test(text);
  const hasCmp = /[<>=]|so sánh|lớn hơn|bé hơn|nhỏ hơn/.test(text);

  const opParts: string[] = [];
  if (hasAdd) opParts.push('+');
  if (hasSub) opParts.push('-');
  if (hasMul) opParts.push('x');
  if (hasDiv) opParts.push(':');
  if (hasCmp) opParts.push('cmp');
  const opSig = opParts.length > 0 ? opParts.join('') : 'lit';

  // Purely commutative (+ only, or × only, without - or :) -> sort operands
  const isPurelyCommutative =
    ((hasAdd && !hasSub && !hasMul && !hasDiv) ||
      (hasMul && !hasSub && !hasAdd && !hasDiv)) &&
    !hasCmp;

  const numSig = isPurelyCommutative
    ? [...tokens].sort((a, b) => a.localeCompare(b, undefined, { numeric: true })).join(',')
    : tokens.join(',');

  const visSig = structuralVisualSignature(q.visualPayload);
  return `g${q.grade ?? 1}:${tpl}:${opSig}:${numSig}:${visSig}`;
}

/**
 * Populates `templateId`, `exactFingerprint`, and `skeletonKey` on a Question.
 */
export function attachDiversityMetadata<T extends Question>(
  q: T,
  templateId?: string,
  customSkeleton?: string,
): T {
  const resolvedTemplateId = templateId ?? q.templateId ?? deriveTemplateId(q.id, q.topic);
  const withTpl: T = {
    ...q,
    templateId: resolvedTemplateId,
  };
  const exactFingerprint = q.exactFingerprint ?? computeExactFingerprint(withTpl);
  const skeletonKey = customSkeleton ?? q.skeletonKey ?? computeSkeletonKey(withTpl);
  return {
    ...withTpl,
    exactFingerprint,
    skeletonKey,
  };
}

/**
 * Fisher-Yates non-repeating draw bag.
 * Automatically reshuffles when exhausted, avoiding an immediate repeat across the cycle boundary
 * when `items.length > 1`.
 */
export class ShuffleDeck<T> {
  private readonly items: readonly T[];
  private readonly rng: Rng;
  private bag: T[] = [];
  private cursor = 0;
  private lastDrawn: T | undefined = undefined;
  private hasLast = false;

  constructor(items: readonly T[], rng: Rng) {
    if (items.length === 0) {
      throw new Error('ShuffleDeck requires at least one item');
    }
    this.items = [...items];
    this.rng = rng;
    this.refill();
  }

  private refill(): void {
    this.bag = shuffle(this.rng, this.items);
    this.cursor = 0;
    if (this.hasLast && this.bag.length > 1 && this.bag[0] === this.lastDrawn) {
      const swapIdx = 1 + Math.floor(this.rng() * (this.bag.length - 1));
      const tmp = this.bag[0];
      this.bag[0] = this.bag[swapIdx];
      this.bag[swapIdx] = tmp;
    }
  }

  next(): T {
    if (this.cursor >= this.bag.length) {
      this.refill();
    }
    const item = this.bag[this.cursor++];
    this.lastDrawn = item;
    this.hasLast = true;
    return item;
  }

  peekRemaining(): number {
    return Math.max(0, this.bag.length - this.cursor);
  }

  reset(): void {
    this.hasLast = false;
    this.lastDrawn = undefined;
    this.refill();
  }
}

export interface UniqueQuestionContext {
  sessionExact: Set<string>;
  sessionSkeleton: Set<string>;
  history?: RecentQuestionHistory;
  maxRetries?: number;
}

/**
 * 3-Tier bounded anti-repetition wrapper for question generation.
 * - Tier 1: avoid `sessionExact`, `sessionSkeleton`, `history.exactFingerprints`, `history.skeletonKeys`.
 * - Tier 2 (narrow pools): avoid `sessionExact` & `history.exactFingerprints`, prefer least-recently-seen `templateId`.
 * - Tier 3 (safe fallback): return lowest-duplication valid candidate among collected attempts.
 * Automatically records the chosen question into `ctx.sessionExact` and `ctx.sessionSkeleton`.
 */
export function generateUniqueQuestion<T extends Question>(
  producer: () => T,
  ctx: UniqueQuestionContext,
): T {
  const maxRetries = Math.max(1, ctx.maxRetries ?? 24);
  const histExact = new Set(ctx.history?.exactFingerprints ?? []);
  const histSkeleton = new Set(ctx.history?.skeletonKeys ?? []);

  // Map templateId -> most recent index in history (-1 if never seen)
  const templateRecency = new Map<string, number>();
  const histTemplates = ctx.history?.templateIds ?? [];
  for (let i = 0; i < histTemplates.length; i++) {
    templateRecency.set(histTemplates[i], i);
  }

  const candidates: T[] = [];

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const candidate = attachDiversityMetadata(producer());
    const exact = candidate.exactFingerprint!;
    const skel = candidate.skeletonKey!;

    const inSessionExact = ctx.sessionExact.has(exact);
    const inSessionSkel = ctx.sessionSkeleton.has(skel);
    const inHistExact = histExact.has(exact);
    const inHistSkel = histSkeleton.has(skel);

    // Tier 1: completely fresh across session and recent history
    if (!inSessionExact && !inSessionSkel && !inHistExact && !inHistSkel) {
      ctx.sessionExact.add(exact);
      ctx.sessionSkeleton.add(skel);
      return candidate;
    }

    candidates.push(candidate);
  }

  // Tier 2: no exact duplicate in session or history; prefer non-session-skeleton & least-recent templateId
  const tier2 = candidates.filter((c) => {
    const exact = c.exactFingerprint!;
    return !ctx.sessionExact.has(exact) && !histExact.has(exact);
  });

  if (tier2.length > 0) {
    tier2.sort((a, b) => {
      const aSkel = ctx.sessionSkeleton.has(a.skeletonKey!) ? 1 : 0;
      const bSkel = ctx.sessionSkeleton.has(b.skeletonKey!) ? 1 : 0;
      if (aSkel !== bSkel) return aSkel - bSkel;
      const aRec = templateRecency.get(a.templateId ?? '') ?? -1;
      const bRec = templateRecency.get(b.templateId ?? '') ?? -1;
      return aRec - bRec;
    });
    const chosen = tier2[0];
    ctx.sessionExact.add(chosen.exactFingerprint!);
    ctx.sessionSkeleton.add(chosen.skeletonKey!);
    return chosen;
  }

  // Tier 3: safe fallback — choose least-duplicate candidate
  candidates.sort((a, b) => {
    const score = (q: T): number => {
      let s = 0;
      if (ctx.sessionExact.has(q.exactFingerprint!)) s += 100;
      if (histExact.has(q.exactFingerprint!)) s += 40;
      if (ctx.sessionSkeleton.has(q.skeletonKey!)) s += 15;
      if (histSkeleton.has(q.skeletonKey!)) s += 5;
      return s;
    };
    const diff = score(a) - score(b);
    if (diff !== 0) return diff;
    const aRec = templateRecency.get(a.templateId ?? '') ?? -1;
    const bRec = templateRecency.get(b.templateId ?? '') ?? -1;
    return aRec - bRec;
  });

  const best = candidates[0];
  ctx.sessionExact.add(best.exactFingerprint!);
  ctx.sessionSkeleton.add(best.skeletonKey!);
  return best;
}

/**
 * Fisher-Yates shuffles MCQ `options` while preventing 4 consecutive questions
 * from landing on the same answer index (0..3). Mutates `recentCorrectPositions`
 * by pushing the resulting correct option index.
 */
export function balanceMcqOptions<T extends Question>(
  q: T,
  rng: Rng,
  recentCorrectPositions: number[],
): T {
  if (q.answerType !== 'multiple_choice' || !q.options || q.options.length < 2) {
    return q;
  }

  const shuffled = shuffle(rng, q.options);
  let correctIdx = shuffled.indexOf(q.correctAnswer);
  if (correctIdx < 0) {
    return { ...q, options: shuffled };
  }

  const n = recentCorrectPositions.length;
  const wouldMakeFourInARow =
    n >= 3 &&
    recentCorrectPositions[n - 1] === correctIdx &&
    recentCorrectPositions[n - 2] === correctIdx &&
    recentCorrectPositions[n - 3] === correctIdx;

  if (wouldMakeFourInARow && shuffled.length > 1) {
    const altIndices: number[] = [];
    for (let i = 0; i < shuffled.length; i++) {
      if (i !== correctIdx) altIndices.push(i);
    }
    const targetIdx = altIndices[Math.floor(rng() * altIndices.length)];
    const tmp = shuffled[correctIdx];
    shuffled[correctIdx] = shuffled[targetIdx];
    shuffled[targetIdx] = tmp;
    correctIdx = targetIdx;
  }

  recentCorrectPositions.push(correctIdx);
  return {
    ...q,
    options: shuffled,
  };
}

/**
 * Alternates SortingGrid direction (`asc` <-> `desc`) when `lastDirection` is known
 * so students never get 4 ascending (or descending) grids in a row.
 */
export function pickAlternatingDirection(
  rng: Rng,
  lastDirection?: 'asc' | 'desc',
): 'asc' | 'desc' {
  if (lastDirection === 'asc') return 'desc';
  if (lastDirection === 'desc') return 'asc';
  return rng() < 0.5 ? 'asc' : 'desc';
}

function appendRingBuffer(existing: readonly string[], additions: readonly string[], cap: number): string[] {
  const combined = [...existing, ...additions];
  if (combined.length <= cap) return combined;
  return combined.slice(combined.length - cap);
}

/**
 * Merges newly generated questions (and optional sortDirection) into a capped RecentQuestionHistory ring buffer.
 */
export function mergeIntoRecentHistory(
  prev: RecentQuestionHistory | undefined,
  questions: readonly Question[],
  sortDirection?: 'asc' | 'desc',
): RecentQuestionHistory {
  const newExacts: string[] = [];
  const newSkeletons: string[] = [];
  const newTemplates: string[] = [];

  for (const raw of questions) {
    const enriched = attachDiversityMetadata(raw);
    if (enriched.exactFingerprint) newExacts.push(enriched.exactFingerprint);
    if (enriched.skeletonKey) newSkeletons.push(enriched.skeletonKey);
    if (enriched.templateId) newTemplates.push(enriched.templateId);
  }

  return {
    exactFingerprints: appendRingBuffer(prev?.exactFingerprints ?? [], newExacts, RECENT_EXACT_LIMIT),
    skeletonKeys: appendRingBuffer(prev?.skeletonKeys ?? [], newSkeletons, RECENT_SKELETON_LIMIT),
    templateIds: appendRingBuffer(prev?.templateIds ?? [], newTemplates, RECENT_TEMPLATE_LIMIT),
    lastSortDirection: sortDirection ?? prev?.lastSortDirection,
  };
}
