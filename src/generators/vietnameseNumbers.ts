const DIGITS = [
  'không',
  'một',
  'hai',
  'ba',
  'bốn',
  'năm',
  'sáu',
  'bảy',
  'tám',
  'chín',
] as const;

/**
 * Converts an integer in 0..100 to standard Vietnamese orthography (GDPT 2018):
 * - 0 -> "không"
 * - 1..9 -> "một".."chín"
 * - 10 -> "mười"
 * - 11..19 -> "mười một", ..., "mười bốn", "mười lăm", ..., "mười chín"
 * - 20, 30..90 -> "hai mươi", ..., "chín mươi"
 * - >=21: unit 1 -> "mốt", unit 4 -> "tư", unit 5 -> "lăm"
 * - 100 -> "một trăm"
 */
export function numberToVietnamese(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 100) {
    throw new RangeError(`numberToVietnamese expects integer in 0..100, got ${n}`);
  }
  if (n < 10) return DIGITS[n];
  if (n === 10) return 'mười';
  if (n < 20) {
    const ones = n % 10;
    if (ones === 5) return 'mười lăm';
    return `mười ${DIGITS[ones]}`;
  }
  if (n === 100) return 'một trăm';

  const tens = Math.floor(n / 10);
  const ones = n % 10;
  const tensPart = `${DIGITS[tens]} mươi`;
  if (ones === 0) return tensPart;
  if (ones === 1) return `${tensPart} mốt`;
  if (ones === 4) return `${tensPart} tư`;
  if (ones === 5) return `${tensPart} lăm`;
  return `${tensPart} ${DIGITS[ones]}`;
}

export function capitalizeFirst(text: string): string {
  if (!text) return text;
  return text.charAt(0).toUpperCase() + text.slice(1);
}
