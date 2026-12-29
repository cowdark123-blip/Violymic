import type { TntvQuestion, TntvAnswer } from './types';
import { TNTV_ICON_CATALOG } from './iconCatalog';

/** Bảng 29 chữ cái tiếng Việt (thứ tự chuẩn). */
export const VI_ALPHABET_29: readonly string[] = [
  'a', 'ă', 'â', 'b', 'c', 'd', 'đ', 'e', 'ê', 'g', 'h', 'i', 'k', 'l', 'm',
  'n', 'o', 'ô', 'ơ', 'p', 'q', 'r', 's', 't', 'u', 'ư', 'v', 'x', 'y',
];

export type ViTone = 'ngang' | 'huyen' | 'sac' | 'hoi' | 'nga' | 'nang';

export interface ParsedSyllable {
  raw: string;
  clean: string;
  onset: string;
  rhyme: string;
  rhymeNoTone: string;
  tone: ViTone;
}

const TONE_MARKS: Record<string, ViTone> = {
  '\u0300': 'huyen',
  '\u0301': 'sac',
  '\u0309': 'hoi',
  '\u0303': 'nga',
  '\u0323': 'nang',
};

const VOWELS = 'aăâeêioôơuưy';

/** NFC + lowercase + gộp khoảng trắng. */
export function normalizeText(s: string): string {
  return s.normalize('NFC').toLowerCase().replace(/\s+/g, ' ').trim();
}

/** Chỉ bỏ 5 dấu thanh; giữ nguyên ă â đ ê ô ơ ư. */
export function stripTone(s: string): string {
  let out = '';
  for (const ch of s.normalize('NFD')) {
    if (!(ch in TONE_MARKS)) out += ch;
  }
  return out.normalize('NFC');
}

export function getTone(s: string): ViTone {
  for (const ch of s.normalize('NFD')) {
    const t = TONE_MARKS[ch];
    if (t) return t;
  }
  return 'ngang';
}

const ONSETS = [
  'ngh', 'ch', 'gh', 'gi', 'kh', 'ng', 'nh', 'ph', 'qu', 'th', 'tr',
  'b', 'c', 'd', 'đ', 'g', 'h', 'k', 'l', 'm', 'n', 'p', 'q', 'r', 's', 't', 'v', 'x',
];

export const VI_ONSETS: readonly string[] = ONSETS;

export function parseSyllable(raw: string): ParsedSyllable {
  const clean = normalizeText(raw);
  const base = stripTone(clean);
  const tone = getTone(clean);
  let onset = '';
  let start = 0;
  for (const o of ONSETS) {
    if (base.startsWith(o)) {
      onset = o;
      start = o.length;
      break;
    }
  }
  if (onset === 'gi') {
    const rest = base.slice(2);
    if (rest === '') {
      start = 1; // "gì": âm đầu gi, vần i
    } else if (!VOWELS.includes(rest[0])) {
      onset = 'g';
      start = 1; // "gìn": âm đầu g, vần in
    }
  }
  if (onset === 'qu' && base.length === 2) {
    onset = 'q';
    start = 1;
  }
  const rhyme = clean.slice(start);
  return { raw, clean, onset, rhyme, rhymeNoTone: stripTone(rhyme), tone };
}

export function extractSyllables(text: string): string[] {
  return text.normalize('NFC').toLowerCase().match(/\p{L}+/gu) ?? [];
}

export function textHasRhyme(text: string, targetRhymeNoTone: string): boolean {
  const t = stripTone(targetRhymeNoTone.normalize('NFC').toLowerCase());
  return extractSyllables(text).some((s) => parseSyllable(s).rhymeNoTone === t);
}

export function textHasOnset(text: string, targetOnset: string): boolean {
  const t = targetOnset.normalize('NFC').toLowerCase();
  return extractSyllables(text).some((s) => parseSyllable(s).onset === t);
}

/** Số ký tự (NFC) trong chuỗi, không tính khoảng trắng. */
export function letterTokens(s: string): string[] {
  return [...s.normalize('NFC')].filter((c) => c.trim() !== '');
}

function alphaIndex(ch: string): number {
  const i = VI_ALPHABET_29.indexOf(ch);
  return i < 0 ? 100 : i;
}

/** So sánh theo thứ tự 29 chữ cái; bỏ dấu thanh nhưng giữ ă â đ ê ô ơ ư. */
export function compareViAlphabet(a: string, b: string): number {
  const x = [...stripTone(normalizeText(a))];
  const y = [...stripTone(normalizeText(b))];
  const n = Math.min(x.length, y.length);
  for (let i = 0; i < n; i++) {
    const d = alphaIndex(x[i]) - alphaIndex(y[i]);
    if (d !== 0) return d < 0 ? -1 : 1;
  }
  if (x.length === y.length) return 0;
  return x.length < y.length ? -1 : 1;
}

/** Quy tắc chính tả k/gh/ngh trước e,ê,i (k thêm y); c/g/ng trước nguyên âm khác. */
export function checkOrthography(syllable: string): boolean {
  const p = parseSyllable(syllable);
  const first = p.rhymeNoTone[0] ?? '';
  if (first === '' && p.onset !== '') return false;
  const front = 'eêiy';
  switch (p.onset) {
    case 'k':
      return front.includes(first);
    case 'gh':
    case 'ngh':
      return 'eêi'.includes(first);
    case 'c':
    case 'ng':
      return !front.includes(first);
    case 'g':
      return !'eêy'.includes(first);
    case 'q':
      return false;
    default:
      return true;
  }
}

export function checkTextOrthography(text: string): boolean {
  return extractSyllables(text).every(checkOrthography);
}

/** Từ tranh cãi vị trí dấu thanh oa/oe/uy và biến thể i/y — không dùng trong câu bắt lỗi chính tả. */
export const AMBIGUOUS_SPELLING_WORDS: readonly string[] = [
  'hòa', 'hoà', 'hóa', 'hoá', 'họa', 'hoạ', 'hỏa', 'hoả', 'hòe', 'hoè',
  'khóa', 'khoá', 'khỏe', 'khoẻ', 'khòe', 'khoè', 'lóa', 'loá', 'tòa', 'toà',
  'xóa', 'xoá', 'xòe', 'xoè', 'thóa', 'thoá', 'chóe', 'tỏa', 'toả', 'tóe', 'đóa', 'đoá',
  'túy', 'tuý', 'thủy', 'thuỷ', 'thùy', 'thuỳ', 'tùy', 'tuỳ', 'hủy', 'huỷ', 'úy', 'uý',
  'lũy', 'luỹ', 'quý', 'quí', 'quỳ', 'quì', 'quỹ', 'quỷ', 'nhụy', 'nhuỵ', 'xúy', 'tụy', 'tuỵ',
  'kì', 'kỳ', 'kí', 'ký', 'kỉ', 'kỷ', 'kĩ', 'kỹ', 'lí', 'lý', 'mĩ', 'mỹ', 'sĩ', 'sỹ', 'tí', 'tý',
  'vĩ', 'vỹ', 'dĩ', 'dỹ', 'hĩ', 'nghĩ', 'nghỹ',
];

const AMBIGUOUS_SET: ReadonlySet<string> = new Set(AMBIGUOUS_SPELLING_WORDS.map((w) => w.normalize('NFC')));

/** True nếu bất kỳ tiếng nào thuộc nhóm tranh cãi (danh sách + mẫu oa/oe/uy mang dấu ở âm tiết mở). */
export function isAmbiguousSpelling(text: string): boolean {
  return extractSyllables(text).some((s) => {
    if (s === 'nghĩ') return false;
    if (AMBIGUOUS_SET.has(s)) return true;
    const p = parseSyllable(s);
    return p.tone !== 'ngang' && (p.rhymeNoTone === 'oa' || p.rhymeNoTone === 'oe' || p.rhymeNoTone === 'uy');
  });
}

/** Quét lưới: chỉ ngang trái→phải và dọc trên→xuống. */
export interface GridHit {
  word: string;
  row: number;
  col: number;
  dir: 'h' | 'v';
}

export function scanGrid(cells: string[][], lexicon: ReadonlySet<string>, maxLen = 5): GridHit[] {
  const hits: GridHit[] = [];
  const rows = cells.length;
  const cols = cells[0]?.length ?? 0;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      let w = '';
      for (let k = c; k < cols && k - c < maxLen; k++) {
        w += cells[r][k];
        if (k > c && lexicon.has(w)) hits.push({ word: w, row: r, col: c, dir: 'h' });
      }
      w = '';
      for (let k = r; k < rows && k - r < maxLen; k++) {
        w += cells[k][c];
        if (k > r && lexicon.has(w)) hits.push({ word: w, row: r, col: c, dir: 'v' });
      }
    }
  }
  return hits;
}

function stableStringify(v: unknown): string {
  if (v === null || typeof v !== 'object') return String(v);
  if (Array.isArray(v)) return `[${v.map(stableStringify).join(',')}]`;
  const o = v as Record<string, unknown>;
  return `{${Object.keys(o).sort().map((k) => `${k}:${stableStringify(o[k])}`).join(',')}}`;
}

export function serializeAnswer(answer: unknown): string {
  return typeof answer === 'string' ? answer : stableStringify(answer);
}

export function computeQuestionFingerprint(prompt: string, targetUnits: string[], answer: unknown): string {
  return normalizeText(`${prompt}|${targetUnits.join(',')}|${serializeAnswer(answer)}`);
}

export interface TntvValidation {
  valid: boolean;
  errors: string[];
}

/** Subtype quy ước cho kiểm tra "đúng một đáp án". */
export const SUBTYPE_HAS_RHYME = 'has_rhyme';
export const SUBTYPE_HAS_ONSET = 'has_onset';
export const SUBTYPE_NOT_HAS_RHYME = 'not_has_rhyme';
export const SUBTYPE_BOTH_SAME_RHYME = 'both_same_rhyme';
export const SUBTYPE_MULTI_RHYME = 'multi_rhyme';

export function bothSameRhyme(text: string): boolean {
  const s = extractSyllables(text);
  if (s.length < 2) return false;
  const r = parseSyllable(s[0]).rhymeNoTone;
  return s.every((x) => parseSyllable(x).rhymeNoTone === r);
}

function sameMultiset(a: string[], b: string[]): boolean {
  if (a.length !== b.length) return false;
  const x = [...a].sort().join('\u0001');
  const y = [...b].sort().join('\u0001');
  return x === y;
}

export function validateTntvQuestion(q: TntvQuestion): TntvValidation {
  const errors: string[] = [];
  const err = (m: string) => errors.push(m);
  if (!q.prompt.trim()) err('prompt rỗng');
  if (!q.explanation.trim()) err('thiếu giải thích');
  if (q.targetUnits.length === 0) err('thiếu targetUnits');
  if (q.payload.kind !== q.answer.kind) err('payload/answer khác kind');
  const p = q.payload;
  const a: TntvAnswer = q.answer;

  const checkIcon = (k?: string) => {
    if (k && !TNTV_ICON_CATALOG[k]) err(`iconKey không hợp lệ: ${k}`);
  };

  if (p.kind === 'mcq' && a.kind === 'mcq') {
    const norm = p.options.map((o) => normalizeText(o));
    if (p.options.length < 2) err('mcq < 2 đáp án');
    if (new Set(norm).size !== norm.length) err('đáp án trùng nhau');
    if (norm.some((o) => o === '')) err('đáp án rỗng');
    const idx = norm.indexOf(normalizeText(a.value));
    if (idx < 0) err('đáp án đúng không nằm trong options');
    checkIcon(p.iconKey);
    checkIcon(p.letterShowcase?.iconKey);
    checkIcon(p.rebus?.leftIcon);
    checkIcon(p.rebus?.rightIcon);
    const target = q.targetUnits[0] ?? '';
    const only = (pred: (o: string) => boolean, label: string) => {
      const ok = p.options.filter(pred);
      if (ok.length !== 1 || normalizeText(ok[0]) !== normalizeText(a.value)) {
        err(`${label}: có ${ok.length} đáp án thỏa`);
      }
    };
    switch (q.subType) {
      case SUBTYPE_HAS_RHYME:
        only((o) => textHasRhyme(o, target), 'has_rhyme');
        break;
      case SUBTYPE_HAS_ONSET:
        only((o) => textHasOnset(o, target), 'has_onset');
        break;
      case SUBTYPE_NOT_HAS_RHYME:
        only((o) => !textHasRhyme(o, target), 'not_has_rhyme');
        break;
      case SUBTYPE_BOTH_SAME_RHYME:
        only(bothSameRhyme, 'both_same_rhyme');
        break;
      default:
        break;
    }
    if (p.maze) {
      const t = p.maze.targetRhyme;
      if (!p.maze.pathLabels.every((l) => textHasRhyme(l, t))) err('mê cung: đường đi có tiếng sai vần');
      if (p.maze.decoyLabels.some((l) => textHasRhyme(l, t))) err('mê cung: mồi nhử chứa vần mục tiêu');
      if (String(p.maze.pathLabels.length) !== a.value) err('mê cung: đáp án != số tiếng');
    }
    if (p.grid4x4) {
      const g = p.grid4x4.cells;
      if (g.length !== 4 || g.some((r) => r.length !== 4)) err('ma trận không phải 4x4');
      if (g.flat().some((c) => [...c].length !== 1)) err('ô ma trận phải 1 ký tự');
      const cnt = g.flat().filter((c) => c === p.grid4x4!.targetChar).length;
      if (q.subType === 'grid_count' && String(cnt) !== a.value) err('ma trận: đếm sai');
    }
    if (p.wordSearch5x5) {
      const g = p.wordSearch5x5.cells;
      if (g.length !== 5 || g.some((r) => r.length !== 5)) err('ô chữ không phải 5x5');
      if (g.flat().some((c) => c !== c.normalize('NFC') || [...c].length !== 1)) err('ô chữ: mỗi ô phải 1 ký tự NFC');
      const lex = new Set(p.wordSearch5x5.foundWords.map((w) => w.normalize('NFC')));
      const found = new Set(scanGrid(g, lex).map((h) => h.word));
      for (const w of lex) if (!found.has(w)) err(`ô chữ thiếu từ ${w}`);
    }
    if (p.coloredTokens && q.subType === 'colored_count_rhyme') {
      const cnt = p.coloredTokens.filter((t) => textHasRhyme(t.text, target)).length;
      if (String(cnt) !== a.value) err('khung màu: đếm vần sai');
    }
    if (p.wordBox) {
      if (new Set(p.wordBox.map(normalizeText)).size !== p.wordBox.length) err('khung từ có từ trùng');
    }
  } else if (p.kind === 'multi_select' && a.kind === 'multi_select') {
    const ids = p.options.map((o) => o.id);
    const labels = p.options.map((o) => normalizeText(o.label));
    if (new Set(ids).size !== ids.length) err('id lựa chọn trùng');
    if (new Set(labels).size !== labels.length) err('nhãn lựa chọn trùng');
    if (a.values.length === 0 || a.values.some((v) => !ids.includes(v))) err('đáp án multi_select không hợp lệ');
    if (new Set(a.values).size !== a.values.length) err('đáp án multi_select trùng');
    p.options.forEach((o) => checkIcon(o.iconKey));
    if (q.subType === SUBTYPE_MULTI_RHYME) {
      const t = q.targetUnits[0] ?? '';
      const expect = p.options.filter((o) => textHasRhyme(o.label, t)).map((o) => o.id);
      if (!sameMultiset(expect, a.values)) err('multi_rhyme: tập đáp án không khớp vần');
    }
  } else if (p.kind === 'anagram' && a.kind === 'anagram') {
    checkIcon(p.iconKey);
    if (!TNTV_ICON_CATALOG[p.iconKey]) err('anagram thiếu iconKey');
    const target = letterTokens(a.value);
    if (!sameMultiset(p.letters, target)) err('anagram: chữ cái không khớp đáp án');
    if (p.letters.join('') === target.join('')) err('anagram: trùng đáp án gốc');
    const parts = a.value.normalize('NFC').split(' ').filter(Boolean).map((w) => [...w].length);
    if (parts.join(',') !== p.wordLengths.join(',')) err('anagram: wordLengths sai');
    if (p.letters.some((c) => c !== c.normalize('NFC') || [...c].length !== 1)) err('anagram: mỗi token phải 1 ký tự');
  } else if (p.kind === 'sentence_order' && a.kind === 'sentence_order') {
    if (p.tokens.join(' ') === a.orderedTokens.join(' ')) err('sentence_order: trùng câu gốc');
    if (!sameMultiset(p.tokens, a.orderedTokens)) err('sentence_order: thẻ không khớp');
    if (a.orderedTokens.join(' ') !== a.sentence) err('sentence_order: sentence != tokens');
    checkIcon(p.iconKey);
  } else if (p.kind === 'match_pairs' && a.kind === 'match_pairs') {
    const L = p.leftItems.map((i) => i.id);
    const R = p.rightItems.map((i) => i.id);
    if (new Set(L).size !== L.length || new Set(R).size !== R.length) err('id nối trùng');
    const keys = Object.keys(a.pairs);
    if (keys.length !== L.length || keys.some((k) => !L.includes(k))) err('đáp án nối không đủ cặp');
    const vals = Object.values(a.pairs);
    if (new Set(vals).size !== vals.length || vals.some((v) => !R.includes(v))) err('đáp án nối trùng/không hợp lệ');
    const lab = (items: typeof p.rightItems) => items.map((i) => `${i.label}|${i.iconKey ?? ''}|${i.textStyle ?? ''}`);
    if (new Set(lab(p.rightItems)).size !== R.length) err('vế phải trùng nhãn');
    if (new Set(lab(p.leftItems)).size !== L.length) err('vế trái trùng nhãn');
    [...p.leftItems, ...p.rightItems].forEach((i) => checkIcon(i.iconKey));
  } else if (p.kind === 'classify_baskets' && a.kind === 'classify_baskets') {
    const B = p.baskets.map((b) => b.id);
    const I = p.items.map((i) => i.id);
    if (Object.keys(a.mapping).length !== I.length || I.some((i) => !(i in a.mapping))) err('phân loại thiếu mục');
    if (Object.values(a.mapping).some((b) => !B.includes(b))) err('giỏ không hợp lệ');
    if (new Set(p.items.map((i) => normalizeText(i.label))).size !== I.length) err('mục phân loại trùng nhãn');
    p.items.forEach((i) => checkIcon(i.iconKey));
    p.sceneIcons?.forEach(checkIcon);
    if (new Set(Object.values(a.mapping)).size < 2) err('phân loại chỉ dùng 1 giỏ');
  } else if (p.kind === 'sort_order' && a.kind === 'sort_order') {
    const I = p.items.map((i) => i.id);
    if (!sameMultiset(I, a.orderedIds)) err('sort_order: id không khớp');
    if (I.join(',') === a.orderedIds.join(',')) err('sort_order: thứ tự ban đầu đã đúng');
    if (new Set(p.items.map((i) => normalizeText(i.label))).size !== I.length) err('sort_order: nhãn trùng');
    p.items.forEach((i) => checkIcon(i.iconKey));
  }
  return { valid: errors.length === 0, errors };
}

