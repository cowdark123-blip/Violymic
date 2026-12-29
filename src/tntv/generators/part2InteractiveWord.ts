import type { TntvMatchItem, TntvQuestion, TntvTopic } from '../types';
import { pick, pickDistinct, randInt, shuffle } from '../../generators/rng';
import {
  DICTIONARY,
  DICT_WITH_ICON,
  KNOWN_WORDS,
  RHYME_SYLLABLES,
  SENTENCE_BANK,
  SHORT_SINGLE_WORDS_5,
  SYLLABLE_POOL,
  TOPIC_LABELS,
} from '../dictionary';
import {
  VI_ALPHABET_29,
  compareViAlphabet,
  extractSyllables,
  normalizeText,
  parseSyllable,
  stripTone,
} from '../vietnamesePhonology';
import { buildQuestion, type GenCtx, type GenDef } from './common';
import { invalidVariants } from './part1PhonicsSpelling';

const CAT4 = 'noi_ghep_cap' as const;
const CAT5 = 'phan_loai_sap_xep_nhom' as const;
const CAT6 = 'sap_xep_tu_thanh_cau' as const;

function labelCount(items: { label: string }[]): number {
  return new Set(items.map((i) => normalizeText(i.label))).size;
}

// ---------- Nhóm 4: nối ghép cặp ----------
function matchTwoSyllables(ctx: GenCtx): TntvQuestion | null {
  const cands = shuffle(ctx.rng, DICTIONARY.filter((e) => e.syllables === 2));
  const chosen: string[][] = [];
  const usedSyl = new Set<string>();
  for (const e of cands) {
    const [a, b] = extractSyllables(e.word);
    if (usedSyl.has(a) || usedSyl.has(b) || a === b) continue;
    let clash = false;
    for (const [x, y] of chosen) {
      if (KNOWN_WORDS.has(normalizeText(`${a} ${y}`)) || KNOWN_WORDS.has(normalizeText(`${x} ${b}`))) clash = true;
    }
    if (clash) continue;
    chosen.push([a, b]);
    usedSyl.add(a);
    usedSyl.add(b);
    if (chosen.length === 4) break;
  }
  if (chosen.length < 4) return null;
  const left: TntvMatchItem[] = chosen.map(([a], i) => ({ id: `L${i + 1}`, label: a }));
  const rightOrder = shuffle(ctx.rng, chosen.map(([, b], i) => ({ b, i })));
  const right: TntvMatchItem[] = rightOrder.map((o, k) => ({ id: `R${k + 1}`, label: o.b }));
  const pairs: Record<string, string> = {};
  rightOrder.forEach((o, k) => {
    pairs[`L${o.i + 1}`] = `R${k + 1}`;
  });
  return buildQuestion(ctx, {
    category: CAT4, subType: 'match_syllables', topic: 'tong_hop', templateKey: 'p2_match_syllables',
    targetUnits: chosen.map((c) => c.join(' ')), disableAutoTts: true, difficulty: 2,
    prompt: 'Nối tiếng bên trái với tiếng bên phải để thành từ đúng.',
    payload: { kind: 'match_pairs', leftTitle: 'Tiếng thứ nhất', rightTitle: 'Tiếng thứ hai', leftItems: left, rightItems: right },
    answer: { kind: 'match_pairs', pairs },
    explanation: `Các từ đúng: ${chosen.map((c) => c.join(' ')).join(', ')}.`,
  });
}

function pickDistinctTopicIcons(ctx: GenCtx, n: number, uniqueLast = false) {
  const pool = shuffle(ctx.rng, DICT_WITH_ICON);
  const out: typeof DICT_WITH_ICON[number][] = [];
  const topics = new Set<string>();
  const rh = new Set<string>();
  for (const e of pool) {
    const last = extractSyllables(e.word).pop() as string;
    const r = parseSyllable(last).rhymeNoTone;
    if (topics.has(e.topic) && out.length < n - 1 && ctx.rng() < 0.6) continue;
    if (uniqueLast && rh.has(r)) continue;
    if (out.some((o) => o.iconKey === e.iconKey || o.word === e.word)) continue;
    out.push(e);
    topics.add(e.topic);
    rh.add(r);
    if (out.length === n) break;
  }
  return out.length === n ? out : null;
}

function matchPicWord(ctx: GenCtx): TntvQuestion | null {
  const es = pickDistinctTopicIcons(ctx, 4);
  if (!es) return null;
  const left: TntvMatchItem[] = es.map((e, i) => ({ id: `L${i + 1}`, label: `Hình ${i + 1}`, iconKey: e.iconKey }));
  const order = shuffle(ctx.rng, es.map((e, i) => ({ e, i })));
  const right: TntvMatchItem[] = order.map((o, k) => ({ id: `R${k + 1}`, label: o.e.word }));
  const pairs: Record<string, string> = {};
  order.forEach((o, k) => {
    pairs[`L${o.i + 1}`] = `R${k + 1}`;
  });
  return buildQuestion(ctx, {
    category: CAT4, subType: 'match_pic_word', topic: 'tong_hop', templateKey: 'p2_match_pic_word',
    targetUnits: es.map((e) => e.word),
    prompt: 'Nối mỗi hình với từ đúng của hình.',
    payload: { kind: 'match_pairs', leftTitle: 'Hình', rightTitle: 'Từ', leftItems: left, rightItems: right },
    answer: { kind: 'match_pairs', pairs },
    explanation: es.map((e, i) => `Hình ${i + 1}: ${e.word}`).join('; ') + '.',
  });
}

function matchPicRhyme(ctx: GenCtx): TntvQuestion | null {
  const es = pickDistinctTopicIcons(ctx, 4, true);
  if (!es) return null;
  const rh = es.map((e) => parseSyllable(extractSyllables(e.word).pop() as string).rhymeNoTone);
  const left: TntvMatchItem[] = es.map((e, i) => ({ id: `L${i + 1}`, label: `Hình ${i + 1}`, iconKey: e.iconKey }));
  const order = shuffle(ctx.rng, rh.map((r, i) => ({ r, i })));
  const right: TntvMatchItem[] = order.map((o, k) => ({ id: `R${k + 1}`, label: o.r }));
  const pairs: Record<string, string> = {};
  order.forEach((o, k) => {
    pairs[`L${o.i + 1}`] = `R${k + 1}`;
  });
  return buildQuestion(ctx, {
    category: CAT4, subType: 'match_pic_rhyme', topic: 'tong_hop', templateKey: 'p2_match_pic_rhyme',
    targetUnits: rh, disableAutoTts: true, difficulty: 2,
    prompt: 'Nối mỗi hình với vần của tiếng cuối trong tên hình.',
    payload: { kind: 'match_pairs', leftTitle: 'Hình', rightTitle: 'Vần', leftItems: left, rightItems: right },
    answer: { kind: 'match_pairs', pairs },
    explanation: es.map((e, i) => `${e.word}: vần ${rh[i]}`).join('; ') + '.',
  });
}

function matchSentenceHalves(ctx: GenCtx): TntvQuestion | null {
  const pool = shuffle(ctx.rng, SENTENCE_BANK.filter((s) => s.text.split(' ').length >= 5));
  const chosen: { l: string; r: string; topic: TntvTopic }[] = [];
  const topics = new Set<string>();
  for (const s of pool) {
    if (topics.has(s.topic)) continue;
    const t = s.text.split(' ');
    const k = Math.max(2, Math.min(t.length - 2, Math.floor(t.length / 2)));
    chosen.push({ l: t.slice(0, k).join(' '), r: t.slice(k).join(' '), topic: s.topic });
    topics.add(s.topic);
    if (chosen.length === 3) break;
  }
  if (chosen.length < 3) return null;
  const left: TntvMatchItem[] = chosen.map((c, i) => ({ id: `L${i + 1}`, label: c.l }));
  const order = shuffle(ctx.rng, chosen.map((c, i) => ({ c, i })));
  const right: TntvMatchItem[] = order.map((o, k) => ({ id: `R${k + 1}`, label: o.c.r }));
  const pairs: Record<string, string> = {};
  order.forEach((o, k) => {
    pairs[`L${o.i + 1}`] = `R${k + 1}`;
  });
  return buildQuestion(ctx, {
    category: CAT4, subType: 'match_sentence_halves', topic: 'tong_hop', templateKey: 'p2_match_halves',
    targetUnits: chosen.map((c) => `${c.l} ${c.r}`), difficulty: 3,
    prompt: 'Nối hai vế để thành câu đúng nghĩa.',
    payload: { kind: 'match_pairs', leftTitle: 'Vế đầu', rightTitle: 'Vế sau', leftItems: left, rightItems: right },
    answer: { kind: 'match_pairs', pairs },
    explanation: chosen.map((c) => `${c.l} ${c.r}`).join(' / '),
  });
}

export const PART2_GROUP4: GenDef[] = [
  { templateKey: 'p2_match_syllables', category: CAT4, gen: matchTwoSyllables },
  { templateKey: 'p2_match_pic_word', category: CAT4, gen: matchPicWord },
  { templateKey: 'p2_match_pic_rhyme', category: CAT4, gen: matchPicRhyme },
  { templateKey: 'p2_match_halves', category: CAT4, gen: matchSentenceHalves },
];

// ---------- Nhóm 5: phân loại & sắp xếp ----------
const RHYME_GROUPS: string[][] = [['ap', 'ăp', 'âp'], ['ot', 'ôt', 'ut'], ['om', 'on', 'oi'], ['am', 'an', 'at']];

function classifyRhyme(ctx: GenCtx): TntvQuestion | null {
  const group = pick(ctx.rng, RHYME_GROUPS);
  const nb = ctx.rng() < 0.5 ? 3 : 2;
  const rhymes = pickDistinct(ctx.rng, group, nb);
  const per = nb === 3 ? 2 : 3;
  const items: { id: string; label: string }[] = [];
  const mapping: Record<string, string> = {};
  const seen = new Set<string>();
  let n = 0;
  for (const r of rhymes) {
    const syl = shuffle(ctx.rng, RHYME_SYLLABLES[r] ?? []).filter((s) => !seen.has(stripTone(s)));
    for (const s of syl.slice(0, per)) {
      seen.add(stripTone(s));
      const id = `i${n++}`;
      items.push({ id, label: s });
      mapping[id] = r;
    }
  }
  if (items.length !== nb * per) return null;
  return buildQuestion(ctx, {
    category: CAT5, subType: 'classify_rhyme', topic: 'tong_hop', templateKey: 'p2_classify_rhyme',
    targetUnits: rhymes, disableAutoTts: true, difficulty: 2,
    prompt: `Xếp các tiếng vào giỏ có vần đúng: ${rhymes.join(' / ')}.`,
    payload: { kind: 'classify_baskets', baskets: rhymes.map((r) => ({ id: r, label: `vần ${r}` })), items: shuffle(ctx.rng, items) },
    answer: { kind: 'classify_baskets', mapping },
    explanation: items.map((i) => `${i.label}: vần ${mapping[i.id]}`).join('; ') + '.',
  });
}

const CONFLICT: Record<string, string[]> = {
  dong_vat: ['con_trung'], con_trung: ['dong_vat'], rau_cu_qua: ['mon_an'], mon_an: ['rau_cu_qua'],
  truong_hoc: ['do_dung_hoc_tap'], do_dung_hoc_tap: ['truong_hoc'], hoa: ['thien_nhien'], thien_nhien: ['hoa'],
  gia_dinh: ['nghe_nghiep'], nghe_nghiep: ['gia_dinh'], do_dung_bep: ['mon_an'],
};
const ICON_TOPICS = ['dong_vat', 'con_trung', 'rau_cu_qua', 'hoa', 'thien_nhien', 'do_dung_hoc_tap', 'do_dung_bep', 'nghe_nghiep', 'tro_choi', 'mon_an'];

export function compatibleTopics(a: string, b: string): boolean {
  return a !== b && !(CONFLICT[a] ?? []).includes(b);
}

function classifyTopic(ctx: GenCtx): TntvQuestion | null {
  const t1 = pick(ctx.rng, ICON_TOPICS);
  const t2 = pick(ctx.rng, ICON_TOPICS.filter((t) => compatibleTopics(t1, t)));
  const withIcon = (t: string) => DICT_WITH_ICON.filter((e) => e.topic === t);
  const a = pickDistinct(ctx.rng, withIcon(t1), 3);
  const b = pickDistinct(ctx.rng, withIcon(t2), 3);
  if (a.length < 3 || b.length < 3) return null;
  const items = [...a.map((e) => ({ e, t: t1 })), ...b.map((e) => ({ e, t: t2 }))].map((o, i) => ({ id: `i${i}`, label: o.e.word, iconKey: o.e.iconKey, t: o.t }));
  const mapping: Record<string, string> = {};
  items.forEach((i) => {
    mapping[i.id] = i.t;
  });
  return buildQuestion(ctx, {
    category: CAT5, subType: 'classify_topic', topic: 'tong_hop', templateKey: 'p2_classify_topic',
    targetUnits: [t1, t2],
    prompt: `Xếp các từ vào đúng giỏ: ${TOPIC_LABELS[t1 as TntvTopic]} hoặc ${TOPIC_LABELS[t2 as TntvTopic]}.`,
    payload: {
      kind: 'classify_baskets',
      baskets: [{ id: t1, label: TOPIC_LABELS[t1 as TntvTopic] }, { id: t2, label: TOPIC_LABELS[t2 as TntvTopic] }],
      items: shuffle(ctx.rng, items.map((i) => ({ id: i.id, label: i.label, iconKey: i.iconKey }))),
    },
    answer: { kind: 'classify_baskets', mapping },
    explanation: items.map((i) => `${i.label}: ${TOPIC_LABELS[i.t as TntvTopic]}`).join('; ') + '.',
  });
}

function classifySpelling(ctx: GenCtx): TntvQuestion | null {
  const withVar = SYLLABLE_POOL.filter((s) => invalidVariants(s.syl).length > 0);
  const good = pickDistinct(ctx.rng, withVar, 6);
  if (good.length < 6) return null;
  const rights = good.slice(0, 3).map((s) => s.syl);
  const wrongs = good.slice(3).map((s) => pick(ctx.rng, invalidVariants(s.syl)));
  const labels = new Set([...rights, ...wrongs]);
  if (labels.size !== 6) return null;
  const items = [...rights.map((l) => ({ l, b: 'dung' })), ...wrongs.map((l) => ({ l, b: 'sai' }))].map((o, i) => ({ id: `i${i}`, label: o.l, b: o.b }));
  const mapping: Record<string, string> = {};
  items.forEach((i) => {
    mapping[i.id] = i.b;
  });
  return buildQuestion(ctx, {
    category: CAT5, subType: 'classify_spelling', topic: 'tong_hop', templateKey: 'p2_classify_spelling',
    targetUnits: items.map((i) => i.label), disableAutoTts: true, difficulty: 2,
    prompt: 'Xếp các tiếng vào giỏ: viết đúng chính tả hoặc viết sai chính tả.',
    payload: {
      kind: 'classify_baskets',
      baskets: [{ id: 'dung', label: 'Viết đúng' }, { id: 'sai', label: 'Viết sai' }],
      items: shuffle(ctx.rng, items.map((i) => ({ id: i.id, label: i.label }))),
    },
    answer: { kind: 'classify_baskets', mapping },
    explanation: `Viết đúng: ${rights.join(', ')}. Viết sai: ${wrongs.join(', ')}.`,
  });
}

function classifyScene(ctx: GenCtx): TntvQuestion | null {
  const t1 = pick(ctx.rng, ICON_TOPICS);
  const t2 = pick(ctx.rng, ICON_TOPICS.filter((t) => compatibleTopics(t1, t)));
  const inS = pickDistinct(ctx.rng, DICT_WITH_ICON.filter((e) => e.topic === t1), 4);
  const out = pickDistinct(ctx.rng, DICT_WITH_ICON.filter((e) => e.topic === t2), 3);
  if (inS.length < 4 || out.length < 3) return null;
  const items = [...inS.slice(0, 3).map((e) => ({ e, b: 'in' })), ...out.map((e) => ({ e, b: 'out' }))].map((o, i) => ({ id: `i${i}`, label: o.e.word, iconKey: o.e.iconKey, b: o.b }));
  const mapping: Record<string, string> = {};
  items.forEach((i) => {
    mapping[i.id] = i.b;
  });
  return buildQuestion(ctx, {
    category: CAT5, subType: 'classify_scene', topic: 'tong_hop', templateKey: 'p2_classify_scene',
    targetUnits: items.map((i) => i.label), difficulty: 2,
    prompt: 'Nhìn bức tranh. Xếp mỗi từ vào giỏ: có trong tranh hoặc không có trong tranh.',
    payload: {
      kind: 'classify_baskets',
      baskets: [{ id: 'in', label: 'Có trong tranh' }, { id: 'out', label: 'Không có trong tranh' }],
      items: shuffle(ctx.rng, items.map((i) => ({ id: i.id, label: i.label, iconKey: i.iconKey }))),
      sceneIcons: inS.map((e) => e.iconKey as string),
    },
    answer: { kind: 'classify_baskets', mapping },
    explanation: `Trong tranh có: ${inS.slice(0, 3).map((e) => e.word).join(', ')}.`,
  });
}

function sortLetters(ctx: GenCtx): TntvQuestion | null {
  const special = ['ă', 'â', 'đ', 'ê', 'ô', 'ơ', 'ư'];
  const n = randInt(ctx.rng, 4, 7);
  let letters = pickDistinct(ctx.rng, VI_ALPHABET_29, n);
  if (ctx.rng() < 0.6 && !letters.some((l) => special.includes(l))) letters = [...letters.slice(1), pick(ctx.rng, special)];
  letters = [...new Set(letters)];
  if (letters.length < 4) return null;
  const upper = ctx.rng() < 0.4;
  const disp = (l: string) => (upper ? l.toLocaleUpperCase('vi') : l);
  const sorted = [...letters].sort(compareViAlphabet);
  let items = shuffle(ctx.rng, letters);
  for (let k = 0; k < 10 && items.join() === sorted.join(); k++) items = shuffle(ctx.rng, letters);
  if (items.join() === sorted.join()) return null;
  return buildQuestion(ctx, {
    category: CAT5, subType: 'sort_letters', topic: 'tong_hop', templateKey: 'p2_sort_letters',
    targetUnits: sorted, disableAutoTts: true, difficulty: n > 5 ? 3 : 2,
    prompt: 'Sắp xếp các chữ cái theo thứ tự trong bảng chữ cái tiếng Việt.',
    payload: {
      kind: 'sort_order',
      items: items.map((l) => ({ id: `c_${l}`, label: disp(l) })),
      directionLabel: 'Từ a đến y (thứ tự bảng chữ cái)',
    },
    answer: { kind: 'sort_order', orderedIds: sorted.map((l) => `c_${l}`) },
    explanation: `Thứ tự đúng: ${sorted.map(disp).join(', ')}.`,
  });
}

function sortWords(ctx: GenCtx): TntvQuestion | null {
  const n = randInt(ctx.rng, 4, 5);
  const words: string[] = [];
  const firsts = new Set<string>();
  for (const w of shuffle(ctx.rng, SHORT_SINGLE_WORDS_5)) {
    const f = [...stripTone(w.word)][0];
    if (firsts.has(f) || w.word.length < 2) continue;
    firsts.add(f);
    words.push(w.word);
    if (words.length === n) break;
  }
  if (words.length < n) return null;
  const sorted = [...words].sort(compareViAlphabet);
  let items = shuffle(ctx.rng, words);
  for (let k = 0; k < 10 && items.join() === sorted.join(); k++) items = shuffle(ctx.rng, words);
  if (items.join() === sorted.join()) return null;
  return buildQuestion(ctx, {
    category: CAT5, subType: 'sort_words', topic: 'tong_hop', templateKey: 'p2_sort_words',
    targetUnits: sorted, difficulty: 3,
    prompt: 'Sắp xếp các từ theo thứ tự chữ cái đầu trong bảng chữ cái tiếng Việt.',
    payload: { kind: 'sort_order', items: items.map((w) => ({ id: `w_${w}`, label: w })), directionLabel: 'Theo chữ cái đầu: a, ă, â, b, c...' },
    answer: { kind: 'sort_order', orderedIds: sorted.map((w) => `w_${w}`) },
    explanation: `Thứ tự đúng: ${sorted.join(', ')}.`,
  });
}

export const PART2_GROUP5: GenDef[] = [
  { templateKey: 'p2_classify_rhyme', category: CAT5, gen: classifyRhyme },
  { templateKey: 'p2_classify_topic', category: CAT5, gen: classifyTopic },
  { templateKey: 'p2_classify_spelling', category: CAT5, gen: classifySpelling },
  { templateKey: 'p2_classify_scene', category: CAT5, gen: classifyScene },
  { templateKey: 'p2_sort_letters', category: CAT5, gen: sortLetters },
  { templateKey: 'p2_sort_words', category: CAT5, gen: sortWords },
];

// ---------- Nhóm 6: sắp xếp từ thành câu ----------
function sentenceOrder(ctx: GenCtx, key: string, filter: (n: number) => boolean, chunk: boolean): TntvQuestion | null {
  const pool = SENTENCE_BANK.filter((s) => filter(s.text.split(' ').length));
  if (pool.length === 0) return null;
  const s = pick(ctx.rng, pool);
  const words = s.text.split(' ');
  let canonical = words;
  if (chunk) {
    canonical = [];
    for (let i = 0; i < words.length; i += 2) canonical.push(words.slice(i, i + 2).join(' '));
  }
  if (canonical.length < 3) return null;
  let tokens = shuffle(ctx.rng, canonical);
  for (let k = 0; k < 20 && tokens.join(' ') === canonical.join(' '); k++) tokens = shuffle(ctx.rng, canonical);
  if (tokens.join(' ') === canonical.join(' ')) return null;
  return buildQuestion(ctx, {
    category: CAT6, subType: key, topic: s.topic, templateKey: `p2_${key}`,
    targetUnits: [s.text], difficulty: words.length >= 8 ? 3 : words.length >= 6 ? 2 : 1,
    prompt: 'Sắp xếp các thẻ thành câu hoàn chỉnh (chữ đầu câu viết hoa, cuối câu có dấu chấm).',
    ttsPrompt: 'Sắp xếp các từ thành câu hoàn chỉnh.',
    payload: { kind: 'sentence_order', tokens, iconKey: s.iconKey },
    answer: { kind: 'sentence_order', sentence: s.text, orderedTokens: canonical },
    explanation: `Câu đúng: "${s.text}"`,
  });
}

export const PART2_GROUP6: GenDef[] = [
  { templateKey: 'p2_order_short', category: CAT6, gen: (c) => sentenceOrder(c, 'order_short', (n) => n >= 4 && n <= 6, false) },
  { templateKey: 'p2_order_mid', category: CAT6, gen: (c) => sentenceOrder(c, 'order_mid', (n) => n >= 6 && n <= 7, false) },
  { templateKey: 'p2_order_long', category: CAT6, gen: (c) => sentenceOrder(c, 'order_long', (n) => n >= 7 && n <= 9, false) },
  { templateKey: 'p2_order_phrase', category: CAT6, gen: (c) => sentenceOrder(c, 'order_phrase', (n) => n >= 6, true) },
];

export { labelCount };
