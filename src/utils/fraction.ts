import type { Fraction } from '../types';

export interface ExactSortKey {
  num: number | bigint;
  den?: number | bigint;
}

export function gcdBigInt(a: bigint, b: bigint): bigint {
  let x = a < 0n ? -a : a;
  let y = b < 0n ? -b : b;
  while (y !== 0n) {
    const t = x % y;
    x = y;
    y = t;
  }
  return x === 0n ? 1n : x;
}

export function gcd(a: number, b: number): number {
  if (!Number.isFinite(a) || !Number.isFinite(b)) {
    throw new RangeError(`gcd expects finite integers, got (${a}, ${b})`);
  }
  const g = gcdBigInt(BigInt(Math.trunc(a)), BigInt(Math.trunc(b)));
  return Number(g);
}

export function lcm(a: number, b: number): number {
  const ai = BigInt(Math.trunc(Math.abs(a)));
  const bi = BigInt(Math.trunc(Math.abs(b)));
  if (ai === 0n || bi === 0n) return 0;
  return Number((ai / gcdBigInt(ai, bi)) * bi);
}

/**
 * Simplifies a fraction to canonical form:
 * - Throws if den === 0
 * - Always den > 0
 * - simplify({ num: 0, den: n }) === { num: 0, den: 1 }
 * - gcd(|num|, den) === 1
 */
export function simplify(f: Fraction): Fraction {
  if (!Number.isInteger(f.num) || !Number.isInteger(f.den)) {
    throw new RangeError(`Fraction must have integer num/den, got ${f.num}/${f.den}`);
  }
  if (f.den === 0) {
    throw new RangeError('Denominator cannot be zero');
  }
  if (f.num === 0) {
    return { num: 0, den: 1 };
  }
  const sign = f.den < 0 ? -1 : 1;
  const num = f.num * sign;
  const den = Math.abs(f.den);
  const g = gcd(Math.abs(num), den);
  return { num: num / g, den: den / g };
}

export function isSimplified(f: Fraction): boolean {
  if (!Number.isInteger(f.num) || !Number.isInteger(f.den) || f.den <= 0) {
    return false;
  }
  if (f.num === 0) {
    return f.den === 1;
  }
  return gcd(Math.abs(f.num), f.den) === 1;
}

export function addFrac(a: Fraction, b: Fraction): Fraction {
  const num = BigInt(a.num) * BigInt(b.den) + BigInt(b.num) * BigInt(a.den);
  const den = BigInt(a.den) * BigInt(b.den);
  const g = gcdBigInt(num, den);
  const sign = den < 0n ? -1n : 1n;
  const sn = (num * sign) / g;
  const sd = (den * sign) / g;
  return sn === 0n ? { num: 0, den: 1 } : { num: Number(sn), den: Number(sd) };
}

export function subFrac(a: Fraction, b: Fraction): Fraction {
  return addFrac(a, { num: -b.num, den: b.den });
}

export function mulFrac(a: Fraction, b: Fraction): Fraction {
  const num = BigInt(a.num) * BigInt(b.num);
  const den = BigInt(a.den) * BigInt(b.den);
  if (den === 0n) throw new RangeError('Denominator cannot be zero');
  const g = gcdBigInt(num, den);
  const sign = den < 0n ? -1n : 1n;
  const sn = (num * sign) / g;
  const sd = (den * sign) / g;
  return sn === 0n ? { num: 0, den: 1 } : { num: Number(sn), den: Number(sd) };
}

export function divFrac(a: Fraction, b: Fraction): Fraction {
  if (b.num === 0) {
    throw new RangeError('Cannot divide by zero fraction');
  }
  return mulFrac(a, { num: b.den, den: b.num });
}

/**
 * Exact cross-multiplication comparison using BigInt (zero floating-point error).
 * Returns -1 if a < b, 0 if a === b, 1 if a > b.
 */
export function compareFrac(a: Fraction, b: Fraction): -1 | 0 | 1 {
  if (a.den === 0 || b.den === 0) {
    throw new RangeError('Denominator cannot be zero');
  }
  const aSign = a.den < 0 ? -1n : 1n;
  const bSign = b.den < 0 ? -1n : 1n;
  const left = BigInt(a.num) * aSign * (BigInt(b.den) * bSign);
  const right = BigInt(b.num) * bSign * (BigInt(a.den) * aSign);
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}

export function isEquivalentFrac(a: Fraction, b: Fraction): boolean {
  return compareFrac(a, b) === 0;
}

/**
 * Shared exact comparator for Matching & Sorting sets (Grade 1 & Grade 4).
 * Compares rational keys (num / den, default den = 1) using BigInt cross-multiplication.
 */
export function compareExactKey(
  a: { sortKeyNum?: number; sortKeyDen?: number; numericValue: number },
  b: { sortKeyNum?: number; sortKeyDen?: number; numericValue: number },
): -1 | 0 | 1 {
  const aNum = BigInt(Math.round(a.sortKeyNum ?? a.numericValue));
  const aDenRaw = BigInt(Math.round(a.sortKeyDen ?? 1));
  const bNum = BigInt(Math.round(b.sortKeyNum ?? b.numericValue));
  const bDenRaw = BigInt(Math.round(b.sortKeyDen ?? 1));

  if (aDenRaw === 0n || bDenRaw === 0n) {
    throw new RangeError('Exact sort key denominator cannot be zero');
  }

  const aSign = aDenRaw < 0n ? -1n : 1n;
  const bSign = bDenRaw < 0n ? -1n : 1n;
  const left = aNum * aSign * (bDenRaw * bSign);
  const right = bNum * bSign * (aDenRaw * aSign);

  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}

/**
 * Canonical serialization for fraction answers:
 * - Simplified first.
 * - If den === 1 -> "num" (e.g. "0", "2")
 * - Else -> "num/den" (e.g. "3/4")
 */
export function formatFrac(f: Fraction, alwaysSlash = false): string {
  const s = simplify(f);
  if (s.den === 1 && !alwaysSlash) {
    return String(s.num);
  }
  return `${s.num}/${s.den}`;
}

export interface ParsedFractionResult {
  ok: boolean;
  fraction?: Fraction;
  zeroDenominator?: boolean;
}

/**
 * Parses user fraction input:
 * - "3/4", "3 / 4" -> { num: 3, den: 4 }
 * - "5" or "5/" -> { num: 5, den: 1 } (empty denominator treated as 1)
 * - "3/0" -> { ok: false, zeroDenominator: true }
 */
export function parseFractionInput(raw: string): ParsedFractionResult {
  const cleaned = raw.replace(/\s+/g, '');
  if (!cleaned) return { ok: false };

  if (cleaned.includes('/')) {
    const parts = cleaned.split('/');
    if (parts.length !== 2) return { ok: false };
    const [numStr, denStr] = parts;
    if (!/^-?\d+$/.test(numStr)) return { ok: false };
    if (denStr === '') {
      return { ok: true, fraction: { num: Number(numStr), den: 1 } };
    }
    if (!/^-?\d+$/.test(denStr)) return { ok: false };
    const num = Number(numStr);
    const den = Number(denStr);
    if (!Number.isSafeInteger(num) || !Number.isSafeInteger(den)) {
      return { ok: false };
    }
    if (den === 0) {
      return { ok: false, zeroDenominator: true };
    }
    if (den < 0) {
      return { ok: false };
    }
    return { ok: true, fraction: { num, den } };
  }

  if (!/^-?\d+$/.test(cleaned)) return { ok: false };
  const num = Number(cleaned);
  if (!Number.isSafeInteger(num)) return { ok: false };
  return { ok: true, fraction: { num, den: 1 } };
}

export type FractionCheckStatus = 'correct' | 'needs_simplify' | 'zero_denominator' | 'wrong';

/**
 * Checks a user's fraction answer against a canonical expected string (e.g. "3/4" or "2"):
 * - Rejects denominator 0 cleanly with 'zero_denominator'
 * - When expected has den === 1 (e.g. "2"), accepts both "2" and "2/1"
 * - When value matches but is not simplified and requireSimplified === true -> 'needs_simplify'
 */
export function checkFractionAnswer(
  rawInput: string,
  expectedCanonical: string,
  requireSimplified = true,
): FractionCheckStatus {
  const parsedUser = parseFractionInput(rawInput);
  if (parsedUser.zeroDenominator) return 'zero_denominator';
  if (!parsedUser.ok || !parsedUser.fraction) return 'wrong';

  const parsedExpected = parseFractionInput(expectedCanonical);
  if (!parsedExpected.ok || !parsedExpected.fraction) return 'wrong';

  const userFrac = parsedUser.fraction;
  const expectedSimple = simplify(parsedExpected.fraction);

  if (!isEquivalentFrac(userFrac, expectedSimple)) {
    return 'wrong';
  }

  if (!requireSimplified) {
    return 'correct';
  }

  // Exact simplified check (also allows "2/1" or "2" when expectedSimple.den === 1)
  if (isSimplified(userFrac)) {
    return 'correct';
  }

  return 'needs_simplify';
}
