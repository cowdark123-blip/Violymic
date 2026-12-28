import type { GeneratorOptions } from '../contracts';
import type { Level, Question, Semester } from '../types';
import { createContextSession, type ContextSession } from './contextBank';
import { attachDiversityMetadata } from './diversity';
import { pick, randInt, shuffle, type Rng } from './rng';

export interface TopicGenContext {
  preferredTemplateId?: string;
  contextSession?: ContextSession;
}

export interface TemplateEntry {
  id: string;
  build: () => Question;
}

export function resolveContextSession(rng: Rng, ctx?: TopicGenContext): ContextSession {
  return ctx?.contextSession ?? createContextSession(rng);
}

export function runTemplateEntry(
  entries: readonly TemplateEntry[],
  rng: Rng,
  ctx?: TopicGenContext,
): Question {
  const chosen =
    (ctx?.preferredTemplateId
      ? entries.find((e) => e.id === ctx.preferredTemplateId)
      : undefined) ?? pick(rng, entries);
  const q = chosen.build();
  return attachDiversityMetadata(q, q.templateId ?? chosen.id);
}

/**
 * Grade 1 GDPT 2018 no-carry addition check:
 * - Within 10 (a <= 10, b <= 10, a + b <= 10): always valid (includes 4 + 6 = 10).
 * - Within 100: (a % 10) + (b % 10) < 10 and a + b <= 100.
 */
export function isNoCarryAdd(a: number, b: number): boolean {
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0) return false;
  const sum = a + b;
  if (sum > 100) return false;
  if (a <= 10 && b <= 10 && sum <= 10) return true;
  return (a % 10) + (b % 10) < 10;
}

/**
 * Grade 1 GDPT 2018 no-borrow subtraction check:
 * - Result non-negative (a >= b), a <= 100.
 * - Within 10 (a <= 10, b <= 10, a >= b): always valid (includes 10 - 3 = 7).
 * - Within 100: (a % 10) >= (b % 10).
 */
export function isNoBorrowSub(a: number, b: number): boolean {
  if (!Number.isInteger(a) || !Number.isInteger(b) || a < 0 || b < 0) return false;
  if (a > 100 || b > 100 || a < b) return false;
  if (a <= 10 && b <= 10) return true;
  return (a % 10) >= (b % 10);
}

/**
 * Optional Quốc gia carry-over-10 within 20:
 * Single-digit + single-digit with sum in 11..18 (within 20).
 */
export function isCarryWithin20Add(a: number, b: number): boolean {
  if (!Number.isInteger(a) || !Number.isInteger(b)) return false;
  return a >= 2 && a <= 9 && b >= 2 && b <= 9 && a + b > 10 && a + b <= 20;
}

/**
 * Optional Quốc gia borrow within 20:
 * Teen (11..18) minus single-digit (2..9) where ones digit < subtrahend.
 */
export function isBorrowWithin20Sub(a: number, b: number): boolean {
  if (!Number.isInteger(a) || !Number.isInteger(b)) return false;
  return a >= 11 && a <= 19 && b >= 2 && b <= 9 && (a % 10) < b && a - b >= 1;
}

export function isAllowedAdd(a: number, b: number, allowCarryOver10: boolean): boolean {
  if (isNoCarryAdd(a, b)) return true;
  if (allowCarryOver10 && isCarryWithin20Add(a, b)) return true;
  return false;
}

export function isAllowedSub(a: number, b: number, allowCarryOver10: boolean): boolean {
  if (isNoBorrowSub(a, b)) return true;
  if (allowCarryOver10 && isBorrowWithin20Sub(a, b)) return true;
  return false;
}

export function canUseCarryOver10(options: GeneratorOptions): boolean {
  return options.semester !== 'hk1' && options.level === 'quoc_gia' && options.allowCarryOver10 === true;
}

export function maxRangeFor(semester: Semester, level: Level): number {
  if (semester === 'hk1') return 10;
  if (level === 'truong') return 20;
  if (level === 'huyen') return 50;
  return 99;
}

export function kw(options: GeneratorOptions, keywords: string[]): string[] {
  if (options.highlightKeywords === false) return [];
  return keywords;
}

/**
 * Picks (a, b) with a >= minA, b >= minB, a + b <= maxSum, strictly no-carry.
 */
export function pickNoCarryAddPair(
  rng: Rng,
  maxSum: number,
  minA = 1,
  minB = 1,
  twoDigitBias = false,
): [number, number] {
  for (let attempt = 0; attempt < 200; attempt++) {
    if (twoDigitBias && maxSum >= 25) {
      const tensA = randInt(rng, 1, Math.floor((maxSum - 10) / 10));
      const maxTensB = Math.floor(maxSum / 10) - tensA;
      const tensB = randInt(rng, maxTensB >= 1 ? 1 : 0, Math.max(0, maxTensB));
      const onesA = randInt(rng, 0, 8);
      const onesB = randInt(rng, 0, 9 - onesA);
      const a = tensA * 10 + onesA;
      const b = tensB * 10 + onesB;
      if (a >= minA && b >= minB && a + b <= maxSum && isNoCarryAdd(a, b)) {
        return [a, b];
      }
    } else {
      const a = randInt(rng, minA, Math.max(minA, maxSum - minB));
      const b = randInt(rng, minB, Math.max(minB, maxSum - a));
      if (isNoCarryAdd(a, b)) return [a, b];
    }
  }
  // Safe deterministic fallback
  const safeA = Math.min(minA, maxSum);
  const safeB = Math.min(minB, Math.max(0, maxSum - safeA));
  return [safeA, safeB];
}

/**
 * Picks (a, b) with b >= minB, a <= maxA, a - b >= minResult, strictly no-borrow.
 */
export function pickNoBorrowSubPair(
  rng: Rng,
  maxA: number,
  minB = 1,
  minResult = 1,
  twoDigitBias = false,
): [number, number] {
  for (let attempt = 0; attempt < 200; attempt++) {
    if (twoDigitBias && maxA >= 25) {
      const tensA = randInt(rng, 2, Math.floor(maxA / 10));
      const tensB = randInt(rng, 1, tensA - 1);
      const onesA = randInt(rng, 1, 9);
      const onesB = randInt(rng, 0, onesA);
      const a = tensA * 10 + onesA;
      const b = tensB * 10 + onesB;
      if (a <= maxA && b >= minB && a - b >= minResult && isNoBorrowSub(a, b)) {
        return [a, b];
      }
    } else {
      const a = randInt(rng, Math.min(maxA, minB + minResult), maxA);
      const b = randInt(rng, minB, Math.max(minB, a - minResult));
      if (a - b >= minResult && isNoBorrowSub(a, b)) return [a, b];
    }
  }
  const a = Math.min(maxA, Math.max(minB + minResult, 5));
  const b = Math.min(minB, a);
  return [a, b];
}

/**
 * Picks single-digit + single-digit with carry over 10 (sum in 11..18).
 */
export function pickCarryAddPair(rng: Rng): [number, number] {
  const a = randInt(rng, 3, 9);
  const b = randInt(rng, 11 - a, 9);
  return [a, b];
}

/**
 * Picks teen - single-digit with borrow within 20 (a in 11..18, b > a % 10).
 */
export function pickBorrowSubPair(rng: Rng): [number, number] {
  const a = randInt(rng, 11, 18);
  const ones = a % 10;
  const b = randInt(rng, ones + 1, 9);
  return [a, b];
}

/**
 * Builds 4 unique shuffled multiple-choice options around a numeric answer.
 */
export function buildNumericOptions(
  rng: Rng,
  correct: number,
  preferredDistractors: number[],
  minVal = 0,
  maxVal = 100,
  format: (n: number) => string = (n) => String(n),
): string[] {
  const set = new Set<number>([correct]);

  for (const d of preferredDistractors) {
    if (set.size >= 4) break;
    if (Number.isInteger(d) && d >= minVal && d <= maxVal && !set.has(d)) {
      set.add(d);
    }
  }

  const deltas = shuffle(rng, [-1, 1, -2, 2, -3, 3, 10, -10, 4, -4, 5, -5]);
  for (const delta of deltas) {
    if (set.size >= 4) break;
    const cand = correct + delta;
    if (cand >= minVal && cand <= maxVal && !set.has(cand)) {
      set.add(cand);
    }
  }

  let probe = minVal;
  const probeLimit = maxVal - minVal + 1 >= 4 ? maxVal : maxVal + 20;
  while (set.size < 4 && probe <= probeLimit) {
    if (probe >= minVal && !set.has(probe)) {
      set.add(probe);
    }
    probe++;
  }

  return shuffle(rng, Array.from(set).map(format));
}

/**
 * Builds 4 unique shuffled string options ensuring correct is included.
 */
export function buildStringOptions(
  rng: Rng,
  correct: string,
  candidates: string[],
  count = 4,
): string[] {
  const set = new Set<string>([correct]);
  for (const c of candidates) {
    if (set.size >= count) break;
    if (c && !set.has(c)) set.add(c);
  }
  return shuffle(rng, Array.from(set));
}

export const KID_NAMES = ['An', 'Bình', 'Chi', 'Dũng', 'Hà', 'Khoa', 'Lan', 'Minh', 'Na', 'Vy'] as const;

export function pickKidName(rng: Rng): string {
  return pick(rng, KID_NAMES);
}
