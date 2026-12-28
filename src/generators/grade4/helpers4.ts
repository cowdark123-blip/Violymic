import type { GeneratorOptions } from '../../contracts';
import type { AnswerType, Fraction, Question } from '../../types';
import { compareFrac, formatFrac, simplify } from '../../utils/fraction';
import {
  CONTEXT_OBJECTS,
  FAMILY_ROLES,
  PARAPHRASE_POOLS,
  VIETNAMESE_NAMES,
  createContextSession,
  type ContextObject,
  type ContextObjectCategory,
  type ContextSession,
  type ParaphrasePoolKey,
} from '../contextBank';
import { attachDiversityMetadata } from '../diversity';
import { pick, pickDistinct, shuffle, type Rng } from '../rng';
import { formatViNumber } from '../vietnameseNumbers';

export type ForceAnswerType4 = AnswerType | 'any_input';

export const STUDENT_NAMES_4 = VIETNAMESE_NAMES;

export function pickStudentName(rng: Rng, ctxSession?: ContextSession): string {
  return ctxSession ? ctxSession.nextName() : pick(rng, VIETNAMESE_NAMES);
}

export function pickTwoStudents(rng: Rng, ctxSession?: ContextSession): [string, string] {
  if (ctxSession) {
    const pair = ctxSession.nextDistinctNames(2);
    return [pair[0], pair[1]];
  }
  const pair = pickDistinct(rng, VIETNAMESE_NAMES, 2);
  return [pair[0], pair[1]];
}

export function pickFamilyRole4(rng: Rng, ctxSession?: ContextSession): string {
  return ctxSession ? ctxSession.nextFamilyRole() : pick(rng, FAMILY_ROLES);
}

export function pickContextObject4(
  rng: Rng,
  ctxSession?: ContextSession,
  category?: ContextObjectCategory,
): ContextObject {
  if (ctxSession) {
    return ctxSession.nextObject(category);
  }
  const pool = category
    ? CONTEXT_OBJECTS.filter((o) => o.category === category)
    : CONTEXT_OBJECTS;
  return pick(rng, pool.length > 0 ? pool : CONTEXT_OBJECTS);
}

export function pickPhrase4(
  rng: Rng,
  poolKey: ParaphrasePoolKey,
  ctxSession?: ContextSession,
): string {
  return ctxSession
    ? ctxSession.nextPhrase(poolKey)
    : pick(rng, PARAPHRASE_POOLS[poolKey]);
}

export function ensureContextSession4(rng: Rng, ctxSession?: ContextSession): ContextSession {
  return ctxSession ?? createContextSession(rng);
}

/**
 * Attaches canonical diversity metadata (`templateId`, `exactFingerprint`, `skeletonKey`)
 * to every generated Grade 4 question.
 */
export function finalizeQuestion4(
  q: Question,
  templateId: string,
  customSkeleton?: string,
): Question {
  return attachDiversityMetadata(q, templateId, customSkeleton);
}

export function kw4(options: GeneratorOptions, keywords: string[]): string[] {
  if (options.highlightKeywords === false) return [];
  return keywords;
}

export function allowDivisibility(options: GeneratorOptions): boolean {
  return options.allowDivisibilityRules !== false;
}

/**
 * Converts an integer century (1..25) into standard Roman numeral string.
 */
export function toRomanCentury(century: number): string {
  const table: Array<[number, string]> = [
    [10, 'X'],
    [9, 'IX'],
    [5, 'V'],
    [4, 'IV'],
    [1, 'I'],
  ];
  let rem = Math.max(1, Math.min(39, Math.trunc(century)));
  let out = '';
  for (const [val, sym] of table) {
    while (rem >= val) {
      out += sym;
      rem -= val;
    }
  }
  return out;
}

/**
 * Builds 4 unique shuffled multiple-choice options around a numeric integer answer.
 */
export function buildNumericOptions4(
  rng: Rng,
  correct: number,
  preferredDistractors: number[],
  minVal = 0,
  maxVal = 999_999_999,
  format: (n: number) => string = (n) => formatViNumber(n),
): string[] {
  const set = new Set<number>([correct]);

  for (const d of preferredDistractors) {
    if (set.size >= 4) break;
    if (Number.isInteger(d) && d >= minVal && d <= maxVal && !set.has(d)) {
      set.add(d);
    }
  }

  const step =
    correct >= 100_000
      ? 10_000
      : correct >= 10_000
        ? 1_000
        : correct >= 1_000
          ? 100
          : correct >= 100
            ? 10
            : 1;

  const deltas = shuffle(rng, [
    step,
    -step,
    step * 2,
    -step * 2,
    1,
    -1,
    2,
    -2,
    5,
    -5,
    10,
    -10,
    step * 3,
    -step * 3,
  ]);

  for (const delta of deltas) {
    if (set.size >= 4) break;
    const cand = correct + delta;
    if (cand >= minVal && cand <= maxVal && !set.has(cand)) {
      set.add(cand);
    }
  }

  let probe = Math.max(minVal, correct - 10);
  while (set.size < 4) {
    if (probe >= minVal && probe <= maxVal && !set.has(probe)) {
      set.add(probe);
    }
    probe++;
  }

  const formatted = Array.from(set).map(format);
  return shuffle(rng, formatted);
}

/**
 * Builds 4 unique shuffled multiple-choice string options ensuring `correct` is included.
 */
export function buildStringOptions4(
  rng: Rng,
  correct: string,
  candidates: string[],
  fallbackPool: string[] = [],
): string[] {
  const set = new Set<string>([correct]);
  for (const c of candidates) {
    if (set.size >= 4) break;
    if (c && c.trim() && !set.has(c)) {
      set.add(c);
    }
  }
  for (const c of fallbackPool) {
    if (set.size >= 4) break;
    if (c && c.trim() && !set.has(c)) {
      set.add(c);
    }
  }
  return shuffle(rng, Array.from(set));
}

/**
 * Builds 4 unique fraction multiple-choice options, strictly distinct by exact value.
 */
export function buildFractionOptions4(
  rng: Rng,
  correct: Fraction,
  preferred: Fraction[],
  alwaysSlash = false,
): string[] {
  const simpleCorrect = simplify(correct);
  const chosen: Fraction[] = [simpleCorrect];

  const tryAdd = (cand: Fraction) => {
    if (chosen.length >= 4) return;
    if (
      !Number.isInteger(cand.num) ||
      !Number.isInteger(cand.den) ||
      cand.den <= 0 ||
      cand.num < 0
    ) {
      return;
    }
    const s = simplify(cand);
    if (chosen.every((existing) => compareFrac(existing, s) !== 0)) {
      chosen.push(s);
    }
  };

  for (const p of preferred) {
    tryAdd(p);
  }

  const probes: Fraction[] = [
    { num: simpleCorrect.num + 1, den: simpleCorrect.den },
    { num: Math.max(0, simpleCorrect.num - 1), den: simpleCorrect.den },
    { num: simpleCorrect.num, den: simpleCorrect.den + 1 },
    { num: simpleCorrect.num, den: Math.max(2, simpleCorrect.den - 1) },
    { num: simpleCorrect.num + 2, den: simpleCorrect.den + 1 },
    { num: 1, den: 2 },
    { num: 1, den: 3 },
    { num: 2, den: 3 },
    { num: 3, den: 4 },
    { num: 2, den: 5 },
    { num: 3, den: 5 },
    { num: 5, den: 6 },
  ];

  for (const pr of shuffle(rng, probes)) {
    tryAdd(pr);
  }

  let k = 1;
  while (chosen.length < 4) {
    tryAdd({ num: simpleCorrect.num + k, den: simpleCorrect.den + 2 });
    k++;
  }

  return shuffle(
    rng,
    chosen.map((f) => formatFrac(f, alwaysSlash)),
  );
}

/**
 * Helper to decide whether a question should be MCQ or input given optional forceAnswerType.
 */
export function shouldUseInput4(
  rng: Rng,
  forceAnswerType: ForceAnswerType4 | undefined,
  defaultInputProb = 0.45,
): boolean {
  if (forceAnswerType === 'multiple_choice') return false;
  if (
    forceAnswerType === 'number_input' ||
    forceAnswerType === 'number_with_unit' ||
    forceAnswerType === 'fraction' ||
    forceAnswerType === 'any_input'
  ) {
    return true;
  }
  return rng() < defaultInputProb;
}
