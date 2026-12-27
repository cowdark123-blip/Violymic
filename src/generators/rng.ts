export type Rng = () => number;

let uidCounter = 0;

/**
 * Mulberry32 deterministic PRNG when seed is provided, or Math.random otherwise.
 */
export function createRng(seed?: number): Rng {
  if (seed === undefined || !Number.isFinite(seed)) {
    return () => Math.random();
  }
  let state = (Math.floor(seed) >>> 0) || 0x6d2b79f5;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Returns an integer in [min, max] inclusive.
 */
export function randInt(rng: Rng, min: number, max: number): number {
  const lo = Math.ceil(min);
  const hi = Math.floor(max);
  if (hi <= lo) return lo;
  return lo + Math.floor(rng() * (hi - lo + 1));
}

/**
 * Picks one element uniformly at random from a non-empty array.
 */
export function pick<T>(rng: Rng, items: readonly T[]): T {
  if (items.length === 0) {
    throw new Error('pick() called with empty array');
  }
  return items[Math.floor(rng() * items.length)];
}

/**
 * Returns a new shuffled copy of the array using Fisher-Yates.
 */
export function shuffle<T>(rng: Rng, items: readonly T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = arr[i];
    arr[i] = arr[j];
    arr[j] = tmp;
  }
  return arr;
}

/**
 * Picks `count` distinct elements from `items` without mutation.
 */
export function pickDistinct<T>(rng: Rng, items: readonly T[], count: number): T[] {
  if (count <= 0) return [];
  if (count >= items.length) return shuffle(rng, items);
  return shuffle(rng, items).slice(0, count);
}

/**
 * Generates a compact unique identifier.
 */
export function uid(prefix: string, rng?: Rng): string {
  uidCounter = (uidCounter + 1) % 1_000_000_000;
  const r = rng ? rng() : Math.random();
  const suffix = Math.floor(r * 0xffffff)
    .toString(36)
    .padStart(4, '0');
  return `${prefix}_${uidCounter.toString(36)}_${suffix}`;
}
