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

/**
 * Reads a 3-digit group (1..999) according to standard Vietnamese SGK rules ("linh").
 * When `hasHigherGroup` is true:
 * - 1..9 -> "không trăm linh năm"
 * - 10..99 -> "không trăm mười bốn", "không trăm hai mươi tư"
 * - 100..999 -> standard hundreds reading (e.g. "ba trăm linh năm", "hai trăm mười lăm")
 */
function readThreeDigitGroup(val: number, hasHigherGroup: boolean): string {
  const hundreds = Math.floor(val / 100);
  const remainder = val % 100;

  if (hundreds === 0) {
    if (!hasHigherGroup) {
      return numberToVietnamese(remainder);
    }
    if (remainder < 10) {
      return `không trăm linh ${DIGITS[remainder]}`;
    }
    return `không trăm ${numberToVietnamese(remainder)}`;
  }

  const hundredPart = `${DIGITS[hundreds]} trăm`;
  if (remainder === 0) return hundredPart;
  if (remainder < 10) {
    return `${hundredPart} linh ${DIGITS[remainder]}`;
  }
  return `${hundredPart} ${numberToVietnamese(remainder)}`;
}

/**
 * Converts an integer in 0..999_999_999 to standard Vietnamese SGK orthography ("linh").
 * Examples:
 * - 105 -> "một trăm linh năm"
 * - 1 005 -> "một nghìn không trăm linh năm"
 * - 20 014 -> "hai mươi nghìn không trăm mười bốn"
 * - 305 215 -> "ba trăm linh năm nghìn hai trăm mười lăm"
 * - 1 000 000 -> "một triệu"
 * - 1 000 005 -> "một triệu không trăm linh năm"
 * - 1 005 000 -> "một triệu không trăm linh năm nghìn"
 * - 1 020 000 -> "một triệu không trăm hai mươi nghìn"
 * - 1 000 020 -> "một triệu không trăm hai mươi"
 * - 1 000 024 -> "một triệu không trăm hai mươi tư"
 */
export function numberToVietnameseLarge(n: number): string {
  if (!Number.isInteger(n) || n < 0 || n > 999_999_999) {
    throw new RangeError(
      `numberToVietnameseLarge expects integer in 0..999999999, got ${n}`,
    );
  }
  if (n <= 100) {
    return numberToVietnamese(n);
  }

  const millions = Math.floor(n / 1_000_000);
  const thousands = Math.floor((n % 1_000_000) / 1_000);
  const units = n % 1_000;

  const parts: string[] = [];
  let hasHigherGroup = false;

  if (millions > 0) {
    parts.push(`${readThreeDigitGroup(millions, false)} triệu`);
    hasHigherGroup = true;
  }

  if (thousands > 0) {
    parts.push(`${readThreeDigitGroup(thousands, hasHigherGroup)} nghìn`);
    hasHigherGroup = true;
  }

  if (units > 0) {
    parts.push(readThreeDigitGroup(units, hasHigherGroup));
  }

  return parts.join(' ');
}

/**
 * Formats an integer with space grouping every 3 digits for readability (e.g. 12 500, 1 200 000).
 * Keeps numbers < 1000 plain.
 */
export function formatViNumber(n: number): string {
  if (!Number.isFinite(n)) return String(n);
  const isNeg = n < 0;
  const str = String(Math.trunc(Math.abs(n)));
  if (str.length <= 3) return isNeg ? `-${str}` : str;
  const grouped = str.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  return isNeg ? `-${grouped}` : grouped;
}

/**
 * Strips spaces/separators when comparing large integer inputs ("12 500" === "12500").
 */
export function normalizeNumericInput(raw: string): string {
  return raw.replace(/[\s\u00A0\u2009]/g, '').trim();
}

export function capitalizeFirst(text: string): string {
  if (!text) return text;
  return text.charAt(0).toUpperCase() + text.slice(1);
}
