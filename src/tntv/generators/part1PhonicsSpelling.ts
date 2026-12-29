import type { TntvQuestion, TntvTopic } from '../types';
import { pick, pickDistinct, randInt, shuffle } from '../../generators/rng';
import {
  DICTIONARY,
  DICT_SPELL_OK,
  DICT_WITH_ICON,
  KNOWN_WORDS,
  REDUPLICATIVES,
  IDIOMS_PROVERBS,
  SAME_RHYME_PAIRS,
  SENTENCE_BANK,
  SYLLABLE_POOL,
  TOPIC_LABELS,
} from '../dictionary';
import {
  SUBTYPE_BOTH_SAME_RHYME,
  SUBTYPE_HAS_ONSET,
  SUBTYPE_HAS_RHYME,
  SUBTYPE_MULTI_RHYME,
  SUBTYPE_NOT_HAS_RHYME,
  VI_ONSETS,
  bothSameRhyme,
  checkOrthography,
  extractSyllables,
  getTone,
  letterTokens,
  normalizeText,
  parseSyllable,
  stripTone,
  textHasOnset,
  textHasRhyme,
} from '../vietnamesePhonology';
import { buildQuestion, mcq, type GenCtx, type GenDef } from './common';

const CAT1 = 'am_van_cau_tao' as const;
const CAT2 = 'dien_khuyet_chinh_ta' as const;
const CAT3 = 'sap_xep_chu_cai_thanh_tu' as const;

// ---------- pools ----------
const rhymeGroups: Map<string, string[]> = (() => {
  const m = new Map<string, string[]>();
  for (const s of SYLLABLE_POOL) {
    if (!s.onset && s.rhymeNoTone.length < 2) continue;
    const arr = m.get(s.rhymeNoTone) ?? [];
    if (!arr.some((x) => stripTone(x) === stripTone(s.syl))) arr.push(s.syl);
    m.set(s.rhymeNoTone, arr);
  }
  return m;
})();
const ALL_RHYMES = [...rhymeGroups.keys()];
const RICH_RHYMES = ALL_RHYMES.filter((r) => (rhymeGroups.get(r)?.length ?? 0) >= 3);

function wordsWithRhyme(r: string): string[] {
  return DICTIONARY.filter((e) => textHasRhyme(e.word, r)).map((e) => e.word);
}
function wordsWithoutRhyme(r: string): string[] {
  return DICTIONARY.filter((e) => !textHasRhyme(e.word, r)).map((e) => e.word);
}
const RHYMES_WITH_WORDS = ALL_RHYMES.filter((r) => wordsWithRhyme(r).length >= 3 && wordsWithoutRhyme(r).length >= 6);
const SENT_OK = SENTENCE_BANK.filter((s) => s.spellOk);

function similarRhymes(ctx: GenCtx, r: string, n: number): string[] {
  const scored = ALL_RHYMES.filter((x) => x !== r).map((x) => ({
    x,
    s: (x[0] === r[0] ? 0 : 3) + Math.abs(x.length - r.length) + ctx.rng() * 2,
  }));
  scored.sort((a, b) => a.s - b.s);
  return scored.slice(0, Math.max(n, 6)).map((o) => o.x);
}

function plainSyllable(s: string): boolean {
  const p = parseSyllable(s);
  return p.onset !== '' && p.onset !== 'qu' && p.onset !== 'gi' && p.rhymeNoTone.length >= 1;
}

const tmpl = (key: string) => `p1_${key}`;

// ---------- Nhóm 1: âm, vần, cấu tạo tiếng ----------
function rhymeCommon(ctx: GenCtx): TntvQuestion | null {
  const r = pick(ctx.rng, RICH_RHYMES);
  const group = (rhymeGroups.get(r) ?? []).filter(plainSyllable);
  const onsets = new Set<string>();
  const sy = shuffle(ctx.rng, group).filter((s) => {
    const o = parseSyllable(s).onset;
    if (onsets.has(o)) return false;
    onsets.add(o);
    return true;
  }).slice(0, 3);
  if (sy.length < 3) return null;
  return mcq(ctx, {
    category: CAT1, subType: 'rhyme_common', topic: 'tong_hop', templateKey: tmpl('rhyme_common'),
    targetUnits: [r], disableAutoTts: true,
    prompt: `Các tiếng "${sy.join('", "')}" có chung vần nào?`,
    correct: r, distractors: similarRhymes(ctx, r, 3),
    explanation: `Các tiếng ${sy.join(', ')} đều có vần "${r}".`,
  });
}

function pickWordHasRhyme(ctx: GenCtx): TntvQuestion | null {
  const r = pick(ctx.rng, RHYMES_WITH_WORDS);
  const yes = pick(ctx.rng, wordsWithRhyme(r));
  const no = pickDistinct(ctx.rng, wordsWithoutRhyme(r), 3);
  return mcq(ctx, {
    category: CAT1, subType: SUBTYPE_HAS_RHYME, topic: 'tong_hop', templateKey: tmpl('word_has_rhyme'),
    targetUnits: [r], disableAutoTts: true,
    prompt: `Từ nào có tiếng chứa vần "${r}"?`,
    correct: yes, distractors: no,
    explanation: `Từ "${yes}" có tiếng chứa vần "${r}". Các từ còn lại không có vần này.`,
  });
}

function sentenceRhymeIndex(): Map<string, string[]> {
  const m = new Map<string, string[]>();
  for (const s of SENT_OK) {
    const set = new Set(extractSyllables(s.text).map((t) => parseSyllable(t).rhymeNoTone));
    for (const r of set) m.set(r, [...(m.get(r) ?? []), s.text]);
  }
  return m;
}
const SENT_RHYME = sentenceRhymeIndex();

function pickSentenceHasRhyme(ctx: GenCtx): TntvQuestion | null {
  const cands = [...SENT_RHYME.entries()].filter(([r, l]) => r.length >= 2 && l.length >= 1 && l.length <= 5);
  if (cands.length === 0) return null;
  const [r, list] = pick(ctx.rng, cands);
  const yes = pick(ctx.rng, list);
  const no = SENT_OK.map((s) => s.text).filter((t) => !textHasRhyme(t, r));
  return mcq(ctx, {
    category: CAT1, subType: SUBTYPE_HAS_RHYME, topic: 'tong_hop', templateKey: tmpl('sentence_has_rhyme'),
    targetUnits: [r], difficulty: 2,
    prompt: `Câu nào có tiếng chứa vần "${r}"?`,
    correct: yes, distractors: pickDistinct(ctx.rng, no, 3),
    explanation: `Câu "${yes}" có tiếng chứa vần "${r}".`,
  });
}

function wordHasOnset(ctx: GenCtx): TntvQuestion | null {
  const onsets = ['ch', 'tr', 'kh', 'nh', 'th', 'ph', 'ng', 'b', 'c', 'm', 'l', 'h', 's', 'x', 'đ', 'd', 'v', 'r'];
  const o = pick(ctx.rng, onsets);
  const yes = DICTIONARY.filter((e) => textHasOnset(e.word, o)).map((e) => e.word);
  const no = DICTIONARY.filter((e) => !textHasOnset(e.word, o)).map((e) => e.word);
  if (yes.length < 1) return null;
  const y = pick(ctx.rng, yes);
  return mcq(ctx, {
    category: CAT1, subType: SUBTYPE_HAS_ONSET, topic: 'tong_hop', templateKey: tmpl('word_has_onset'),
    targetUnits: [o], disableAutoTts: true,
    prompt: `Từ nào có tiếng bắt đầu bằng âm "${o}"?`,
    correct: y, distractors: pickDistinct(ctx.rng, no, 3),
    explanation: `Từ "${y}" có tiếng bắt đầu bằng âm "${o}".`,
  });
}

function bothSameRhymeQ(ctx: GenCtx): TntvQuestion | null {
  const yes = pick(ctx.rng, SAME_RHYME_PAIRS);
  const two = DICTIONARY.filter((e) => e.syllables === 2 && !bothSameRhyme(e.word)).map((e) => e.word);
  const ys = extractSyllables(yes);
  return mcq(ctx, {
    category: CAT1, subType: SUBTYPE_BOTH_SAME_RHYME, topic: 'tong_hop', templateKey: tmpl('both_same_rhyme'),
    targetUnits: [parseSyllable(ys[0]).rhymeNoTone], disableAutoTts: true,
    prompt: 'Từ nào có cả hai tiếng cùng vần với nhau?',
    correct: yes, distractors: pickDistinct(ctx.rng, two, 3), difficulty: 2,
    explanation: `Từ "${yes}" có hai tiếng "${ys[0]}" và "${ys[1]}" cùng vần "${parseSyllable(ys[0]).rhymeNoTone}".`,
  });
}

function notHasRhyme(ctx: GenCtx): TntvQuestion | null {
  if (ctx.rng() < 0.5) {
    const r = pick(ctx.rng, RHYMES_WITH_WORDS);
    const yes = pickDistinct(ctx.rng, wordsWithRhyme(r), 3);
    const no = pick(ctx.rng, wordsWithoutRhyme(r));
    return mcq(ctx, {
      category: CAT1, subType: SUBTYPE_NOT_HAS_RHYME, topic: 'tong_hop', templateKey: tmpl('word_not_rhyme'),
      targetUnits: [r], disableAutoTts: true, difficulty: 2,
      prompt: `Từ nào KHÔNG có tiếng chứa vần "${r}"?`,
      correct: no, distractors: yes,
      explanation: `Từ "${no}" không có vần "${r}"; ba từ còn lại đều có vần "${r}".`,
    });
  }
  const cands = [...SENT_RHYME.entries()].filter(([r, l]) => r.length >= 2 && l.length >= 3);
  if (cands.length === 0) return null;
  const [r, list] = pick(ctx.rng, cands);
  const no = pick(ctx.rng, SENT_OK.map((s) => s.text).filter((t) => !textHasRhyme(t, r)));
  return mcq(ctx, {
    category: CAT1, subType: SUBTYPE_NOT_HAS_RHYME, topic: 'tong_hop', templateKey: tmpl('sentence_not_rhyme'),
    targetUnits: [r], difficulty: 3,
    prompt: `Câu nào KHÔNG có tiếng chứa vần "${r}"?`,
    correct: no, distractors: pickDistinct(ctx.rng, list, 3),
    explanation: `Câu "${no}" không có vần "${r}".`,
  });
}

function multiSelectRhyme(ctx: GenCtx): TntvQuestion | null {
  const r = pick(ctx.rng, RHYMES_WITH_WORDS);
  const k = randInt(ctx.rng, 2, 3);
  const yes = pickDistinct(ctx.rng, wordsWithRhyme(r), k);
  const no = pickDistinct(ctx.rng, wordsWithoutRhyme(r), 5 - yes.length);
  if (yes.length < 2 || no.length < 5 - yes.length) return null;
  const all = shuffle(ctx.rng, [...yes.map((w) => ({ w, ok: true })), ...no.map((w) => ({ w, ok: false }))]);
  const ids = ['A', 'B', 'C', 'D', 'E'];
  const options = all.map((o, i) => ({ id: ids[i], label: o.w }));
  const values = all.map((o, i) => (o.ok ? ids[i] : '')).filter(Boolean);
  return buildQuestion(ctx, {
    category: CAT1, subType: SUBTYPE_MULTI_RHYME, topic: 'tong_hop', templateKey: tmpl('multi_rhyme'),
    targetUnits: [r], disableAutoTts: true, difficulty: 3,
    prompt: `Chọn TẤT CẢ các từ có tiếng chứa vần "${r}".`,
    payload: { kind: 'multi_select', options, targetHint: `vần ${r}` },
    answer: { kind: 'multi_select', values },
    explanation: `Các từ có vần "${r}": ${yes.join(', ')}.`,
  });
}

function onsetOf(ctx: GenCtx): TntvQuestion | null {
  const sy = pick(ctx.rng, SYLLABLE_POOL.map((s) => s.syl).filter((s) => parseSyllable(s).onset !== ''));
  const o = parseSyllable(sy).onset;
  return mcq(ctx, {
    category: CAT1, subType: 'onset_of', topic: 'tong_hop', templateKey: tmpl('onset_of'),
    targetUnits: [sy], disableAutoTts: true,
    prompt: `Tiếng "${sy}" có âm đầu là gì?`,
    correct: o, distractors: VI_ONSETS.filter((x) => x !== o),
    explanation: `Tiếng "${sy}" có âm đầu là "${o}".`,
  });
}

function rhymeOfQ(ctx: GenCtx): TntvQuestion | null {
  const sy = pick(ctx.rng, SYLLABLE_POOL.map((s) => s.syl).filter(plainSyllable));
  const p = parseSyllable(sy);
  return mcq(ctx, {
    category: CAT1, subType: 'rhyme_of', topic: 'tong_hop', templateKey: tmpl('rhyme_of'),
    targetUnits: [sy], disableAutoTts: true, difficulty: 2,
    prompt: `Tiếng "${sy}" có vần là gì? (không tính dấu thanh)`,
    correct: p.rhymeNoTone, distractors: similarRhymes(ctx, p.rhymeNoTone, 3),
    explanation: `Tiếng "${sy}" gồm âm đầu "${p.onset}" và vần "${p.rhymeNoTone}".`,
  });
}

const TONE_NAMES: Record<string, string> = {
  ngang: 'không có dấu', huyen: 'dấu huyền', sac: 'dấu sắc', hoi: 'dấu hỏi', nga: 'dấu ngã', nang: 'dấu nặng',
};

function toneOf(ctx: GenCtx): TntvQuestion | null {
  const sy = pick(ctx.rng, SYLLABLE_POOL.map((s) => s.syl).filter((s) => plainSyllable(s) && getTone(s) !== 'ngang'));
  const t = getTone(sy);
  return mcq(ctx, {
    category: CAT1, subType: 'tone_of', topic: 'tong_hop', templateKey: tmpl('tone_of'),
    targetUnits: [sy], disableAutoTts: true,
    prompt: `Tiếng "${sy}" có dấu thanh nào?`,
    correct: TONE_NAMES[t], distractors: Object.entries(TONE_NAMES).filter(([k]) => k !== t).map(([, v]) => v),
    explanation: `Tiếng "${sy}" mang ${TONE_NAMES[t]}.`,
  });
}

function combineSyllable(ctx: GenCtx): TntvQuestion | null {
  const pool = SYLLABLE_POOL.filter((s) => plainSyllable(s.syl) && getTone(s.syl) === 'ngang');
  const t = pick(ctx.rng, pool);
  const bad = SYLLABLE_POOL.filter(
    (s) => s.syl !== t.syl && (s.onset !== t.onset || s.rhymeNoTone !== t.rhymeNoTone) &&
      (s.onset === t.onset || s.rhymeNoTone === t.rhymeNoTone || ctx.rng() < 0.1),
  ).map((s) => s.syl);
  return mcq(ctx, {
    category: CAT1, subType: 'combine_syllable', topic: 'tong_hop', templateKey: tmpl('combine'),
    targetUnits: [t.syl], disableAutoTts: true,
    prompt: `Ghép âm đầu "${t.onset}" với vần "${t.rhymeNoTone}" (không dấu) ta được tiếng nào?`,
    correct: t.syl, distractors: bad,
    explanation: `"${t.onset}" + "${t.rhymeNoTone}" = "${t.syl}".`,
  });
}

function mazeQ(ctx: GenCtx): TntvQuestion | null {
  const r = pick(ctx.rng, RICH_RHYMES.filter((x) => (rhymeGroups.get(x) ?? []).filter(plainSyllable).length >= 4));
  const path = pickDistinct(ctx.rng, (rhymeGroups.get(r) ?? []).filter(plainSyllable), randInt(ctx.rng, 3, 4));
  const decoys = pickDistinct(
    ctx.rng,
    SYLLABLE_POOL.map((s) => s.syl).filter((s) => !textHasRhyme(s, r) && plainSyllable(s)),
    4,
  );
  const start = pick(ctx.rng, ['Xuất phát', 'Bắt đầu']);
  return mcq(ctx, {
    category: CAT1, subType: 'maze_count', topic: 'tong_hop', templateKey: tmpl('maze'),
    targetUnits: [r], disableAutoTts: true, difficulty: 2,
    prompt: `Đi theo các tiếng có vần "${r}" để ra khỏi mê cung. Có bao nhiêu tiếng nằm trên đường đi?`,
    correct: String(path.length), distractors: [String(path.length + 1), String(path.length - 1), String(path.length + 2), '2'],
    extra: { maze: { startLabel: start, targetRhyme: r, pathLabels: path, decoyLabels: decoys } },
    explanation: `Các tiếng có vần "${r}" là ${path.join(', ')} nên có ${path.length} tiếng.`,
  });
}

export const PART1_GROUP1: GenDef[] = [
  ['rhyme_common', rhymeCommon], ['word_has_rhyme', pickWordHasRhyme], ['sentence_has_rhyme', pickSentenceHasRhyme],
  ['word_has_onset', wordHasOnset], ['both_same_rhyme', bothSameRhymeQ], ['not_rhyme', notHasRhyme],
  ['multi_rhyme', multiSelectRhyme], ['onset_of', onsetOf], ['rhyme_of', rhymeOfQ], ['tone_of', toneOf],
  ['combine', combineSyllable], ['maze', mazeQ],
].map(([k, g]) => ({ templateKey: tmpl(k as string), category: CAT1, gen: g as (c: GenCtx) => TntvQuestion | null }));

// ---------- Nhóm 2: điền khuyết & chính tả ----------
const FILLERS = ['b', 'd', 'đ', 'h', 'l', 'm', 'n', 'r', 's', 't', 'v', 'x', 'ch', 'kh', 'nh', 'ph', 'th', 'tr', 'gi', 'c', 'k', 'q', 'g', 'gh', 'ng', 'ngh', 'qu'];

interface BlankSrc {
  display: string;
  syl: string;
  idx: number;
  parts: string[];
  iconKey?: string;
  topic: TntvTopic;
}

function blankSources(family: string[], iconOnly = false): BlankSrc[] {
  const out: BlankSrc[] = [];
  const pool = iconOnly ? DICT_SPELL_OK.filter((e) => e.iconKey) : DICT_SPELL_OK;
  for (const e of pool) {
    const parts = e.word.split(' ');
    parts.forEach((syl, idx) => {
      const p = parseSyllable(syl);
      if (family.includes(p.onset) && checkOrthography(syl)) {
        out.push({ display: e.word, syl, idx, parts, iconKey: e.iconKey, topic: e.topic });
      }
    });
  }
  return out;
}

function candidateSyllable(onset: string, rhymeWithTone: string): string {
  return `${onset}${rhymeWithTone}`.normalize('NFC');
}

function onsetBlank(
  ctx: GenCtx,
  key: string,
  family: string[],
  opts: { orthOnly?: boolean; label: string; difficulty?: 1 | 2 | 3 },
): TntvQuestion | null {
  const srcs = blankSources(family, true);
  const withIcon = srcs.length > 0 ? srcs : blankSources(family);
  if (withIcon.length === 0) return null;
  const src = pick(ctx.rng, withIcon);
  const p = parseSyllable(src.syl);
  const bad = (o: string): boolean => {
    const cand = candidateSyllable(o, p.rhyme);
    if (o === p.onset) return false;
    if (KNOWN_WORDS.has(normalizeText(cand))) return false;
    return opts.orthOnly ? !checkOrthography(cand) : true;
  };
  const famBad = family.filter(bad);
  const fill = shuffle(ctx.rng, FILLERS.filter((o) => !family.includes(o) && bad(o) && (!opts.orthOnly || !checkOrthography(candidateSyllable(o, p.rhyme)))));
  const distractors = [...famBad, ...fill].slice(0, 3);
  if (distractors.length < 2) return null;
  const shown = src.parts.map((s, i) => (i === src.idx ? `_${p.rhyme}` : s)).join(' ');
  return mcq(ctx, {
    category: CAT2, subType: key, topic: src.topic, templateKey: `p1_${key}`,
    targetUnits: [p.onset, src.display], disableAutoTts: true, difficulty: opts.difficulty ?? 1,
    prompt: `Điền ${opts.label} vào chỗ trống để thành tên của hình: ${shown}`,
    correct: p.onset, distractors,
    extra: src.iconKey ? { iconKey: src.iconKey } : undefined,
    explanation: `Từ đúng là "${src.display}", viết với "${p.onset}".`,
  });
}

function twoBlank(ctx: GenCtx, key: string, family: string[], label: string): TntvQuestion | null {
  const pool: string[] = [
    ...DICT_SPELL_OK.filter((e) => e.syllables === 2).map((e) => e.word),
    ...REDUPLICATIVES,
  ].filter((w) => {
    const s = w.split(' ');
    return s.length === 2 && s.every((x) => family.includes(parseSyllable(x).onset) && checkOrthography(x));
  });
  if (pool.length === 0) return null;
  const w = pick(ctx.rng, pool);
  const [a, b] = w.split(' ').map(parseSyllable);
  const fmt = (x: string, y: string) => `${x} - ${y}`;
  const combos: string[] = [];
  for (const x of family) {
    for (const y of family) {
      if (x === a.onset && y === b.onset) continue;
      const ca = candidateSyllable(x, a.rhyme);
      const cb = candidateSyllable(y, b.rhyme);
      if (KNOWN_WORDS.has(normalizeText(`${ca} ${cb}`))) continue;
      combos.push(fmt(x, y));
    }
  }
  const icon = DICTIONARY.find((e) => e.word === w)?.iconKey;
  return mcq(ctx, {
    category: CAT2, subType: key, topic: 'tong_hop', templateKey: `p1_${key}`,
    targetUnits: [a.onset, b.onset, w], disableAutoTts: true, difficulty: 3,
    prompt: `Điền ${label} vào hai chỗ trống: _${a.rhyme} _${b.rhyme}`,
    correct: fmt(a.onset, b.onset), distractors: combos,
    extra: icon ? { iconKey: icon } : undefined,
    explanation: `Từ đúng là "${w}".`,
  });
}

function rhymeBlank(ctx: GenCtx): TntvQuestion | null {
  const e = pick(ctx.rng, DICT_SPELL_OK.filter((x) => x.iconKey));
  const parts = e.word.split(' ');
  const idx = parts.length - 1;
  const p = parseSyllable(parts[idx]);
  if (!p.onset || p.onset === 'qu' || p.onset === 'gi' || p.rhyme.length < 2) return null;
  const bad = [...rhymeGroupsTone()].filter(
    (r) => r !== p.rhyme && stripTone(r) !== p.rhymeNoTone && !KNOWN_WORDS.has(normalizeText(candidateSyllable(p.onset, r))) &&
      (r[0] === p.rhyme[0] || r.length === p.rhyme.length),
  );
  const shown = parts.map((s, i) => (i === idx ? `${p.onset}_` : s)).join(' ');
  return mcq(ctx, {
    category: CAT2, subType: 'fill_rhyme', topic: e.topic, templateKey: 'p1_fill_rhyme',
    targetUnits: [p.rhyme, e.word], disableAutoTts: true, difficulty: 2,
    prompt: `Điền vần (và dấu) thích hợp để thành tên của hình: ${shown}`,
    correct: p.rhyme, distractors: bad,
    extra: { iconKey: e.iconKey },
    explanation: `Từ đúng là "${e.word}", tiếng cuối có vần "${p.rhyme}".`,
  });
}

let _toneRhymes: Set<string> | null = null;
function rhymeGroupsTone(): Set<string> {
  if (!_toneRhymes) {
    _toneRhymes = new Set();
    for (const s of SYLLABLE_POOL) _toneRhymes.add(parseSyllable(s.syl).rhyme);
  }
  return _toneRhymes;
}

function toneFill(ctx: GenCtx): TntvQuestion | null {
  const e = pick(ctx.rng, DICT_SPELL_OK.filter((x) => x.iconKey));
  const parts = e.word.split(' ');
  const idx = parts.findIndex((s) => parseSyllable(s).onset !== '' && getTone(s) !== 'ngang');
  if (idx < 0) return null;
  const p = parseSyllable(parts[idx]);
  const marks = ['\u0300', '\u0301', '\u0309', '\u0303', '\u0323'];
  const variants = new Set<string>();
  for (const m of marks) {
    const d = stripTone(p.clean).normalize('NFD');
    // gắn dấu lên nguyên âm cuối cùng của phần vần (đủ cho mục đích gây nhiễu)
    const vi = [...d].map((c, i) => ({ c, i })).filter((x) => 'aeiouyăâêôơư'.includes(x.c.normalize('NFC')[0] ?? '')).pop();
    if (!vi) continue;
    const arr = [...d];
    arr.splice(vi.i + 1, 0, m);
    variants.add(arr.join('').normalize('NFC'));
  }
  const bad = [...variants].filter((v) => v !== p.clean && !KNOWN_WORDS.has(normalizeText(v)));
  const shown = parts.map((s, i) => (i === idx ? '___' : s)).join(' ');
  return mcq(ctx, {
    category: CAT2, subType: 'fill_tone', topic: e.topic, templateKey: 'p1_fill_tone',
    targetUnits: [p.clean, e.word], disableAutoTts: true, difficulty: 2,
    prompt: `Chọn tiếng đúng điền vào chỗ trống để thành tên của hình: ${shown}`,
    correct: p.clean, distractors: bad,
    extra: { iconKey: e.iconKey },
    explanation: `Từ đúng là "${e.word}".`,
  });
}

function reduplicativeBlank(ctx: GenCtx): TntvQuestion | null {
  const w = pick(ctx.rng, REDUPLICATIVES);
  const [a, b] = w.split(' ');
  const others = REDUPLICATIVES.filter((x) => x !== w).map((x) => x.split(' ')[1]).filter((x) => x !== b);
  const flip = ctx.rng() < 0.5;
  const shown = flip ? `___ ${b}` : `${a} ___`;
  const ans = flip ? a : b;
  const pool = flip ? REDUPLICATIVES.map((x) => x.split(' ')[0]).filter((x) => x !== a) : others;
  const bad = pool.filter((x) => !REDUPLICATIVES.includes(flip ? `${x} ${b}` : `${a} ${x}`));
  return mcq(ctx, {
    category: CAT2, subType: 'fill_reduplicative', topic: 'tong_hop', templateKey: 'p1_fill_redup',
    targetUnits: [w], disableAutoTts: true, difficulty: 2,
    prompt: `Điền tiếng còn thiếu để thành từ láy: ${shown}`,
    correct: ans, distractors: bad,
    explanation: `Từ láy đúng là "${w}".`,
  });
}

function idiomBlank(ctx: GenCtx): TntvQuestion | null {
  const it = pick(ctx.rng, IDIOMS_PROVERBS);
  const idx = it.text.indexOf(it.blank);
  const shown = idx >= 0 ? it.text.replace(it.blank, '___') : null;
  if (!shown) return null;
  return mcq(ctx, {
    category: CAT2, subType: 'fill_idiom', topic: 'tong_hop', templateKey: 'p1_fill_idiom',
    targetUnits: [it.text], disableAutoTts: true, difficulty: 2,
    prompt: `Điền từ còn thiếu vào thành ngữ, tục ngữ: ${shown}`,
    correct: it.blank, distractors: it.wrongs,
    explanation: `${it.text}. ${it.meaning}`,
  });
}

// đột biến chính tả sai (luôn sai theo quy tắc c/k, g/gh, ng/ngh)
export function invalidVariants(syl: string): string[] {
  const p = parseSyllable(syl);
  const sets: Record<string, string[]> = {
    c: ['k', 'q'], k: ['c', 'q'], g: ['gh'], gh: ['g'], ng: ['ngh'], ngh: ['ng'],
  };
  const alt = sets[p.onset];
  if (!alt) return [];
  return alt.map((o) => `${o}${p.rhyme}`.normalize('NFC')).filter((v) => !checkOrthography(v));
}

function mutateSentence(text: string, which: number, variantIdx: number): { out: string; from: string; to: string } | null {
  const tokens = text.split(' ');
  const cands: number[] = [];
  tokens.forEach((t, i) => {
    const core = t.replace(/[.,!?]/g, '');
    if (invalidVariants(core.toLowerCase()).length > 0) cands.push(i);
  });
  if (cands.length === 0) return null;
  const i = cands[which % cands.length];
  const raw = tokens[i];
  const core = raw.replace(/[.,!?]/g, '');
  const tail = raw.slice(core.length);
  const vars = invalidVariants(core.toLowerCase());
  const v = vars[variantIdx % vars.length];
  const to = (core[0] !== core[0].toLowerCase() ? v.charAt(0).toUpperCase() + v.slice(1) : v) + tail;
  const arr = [...tokens];
  arr[i] = to;
  return { out: arr.join(' '), from: core, to: to.replace(/[.,!?]/g, '') };
}

const MUTABLE_SENT = SENT_OK.filter((s) => mutateSentence(s.text, 0, 0) !== null);

function sentenceCorrect(ctx: GenCtx): TntvQuestion | null {
  const s = pick(ctx.rng, MUTABLE_SENT);
  const bads: string[] = [];
  for (let k = 0; k < 6 && bads.length < 3; k++) {
    const m = mutateSentence(s.text, randInt(ctx.rng, 0, 9), randInt(ctx.rng, 0, 3));
    if (m && !bads.includes(m.out) && m.out !== s.text) bads.push(m.out);
  }
  return mcq(ctx, {
    category: CAT2, subType: 'sentence_correct', topic: s.topic, templateKey: 'p1_sentence_correct',
    targetUnits: [s.text], disableAutoTts: true, difficulty: 2,
    prompt: 'Câu nào viết đúng chính tả?',
    correct: s.text, distractors: bads,
    explanation: `Câu đúng là: "${s.text}".`,
  });
}

function findWrong(ctx: GenCtx): TntvQuestion | null {
  const s = pick(ctx.rng, MUTABLE_SENT);
  const m = mutateSentence(s.text, randInt(ctx.rng, 0, 9), randInt(ctx.rng, 0, 3));
  if (!m) return null;
  const clean = (t: string) => t.replace(/[.,!?]/g, '');
  const others = shuffle(ctx.rng, m.out.split(' ').map(clean).filter((t) => t !== m.to && checkOrthography(t.toLowerCase())));
  return mcq(ctx, {
    category: CAT2, subType: 'find_wrong', topic: s.topic, templateKey: 'p1_find_wrong',
    targetUnits: [m.from, m.to], disableAutoTts: true, difficulty: 2,
    prompt: `Tìm từ viết sai chính tả trong câu: ${m.out}`,
    correct: m.to, distractors: others,
    explanation: `Từ "${m.to}" viết sai, phải viết là "${m.from}".`,
  });
}

function fixWord(ctx: GenCtx): TntvQuestion | null {
  const s = pick(ctx.rng, MUTABLE_SENT);
  const m = mutateSentence(s.text, randInt(ctx.rng, 0, 9), randInt(ctx.rng, 0, 3));
  if (!m) return null;
  const from = m.from.toLowerCase();
  const wrong = m.to.toLowerCase();
  const alts = [...invalidVariants(from), ...invalidVariants(wrong)].filter((v) => v !== from && v !== wrong);
  return mcq(ctx, {
    category: CAT2, subType: 'fix_word', topic: s.topic, templateKey: 'p1_fix_word',
    targetUnits: [from, wrong], disableAutoTts: true, difficulty: 2,
    prompt: `Trong câu "${m.out}", từ "${wrong}" viết sai. Sửa lại cho đúng:`,
    correct: from, distractors: alts,
    explanation: `Viết đúng là "${from}".`,
  });
}

export const PART1_GROUP2: GenDef[] = [
  { templateKey: 'p1_orth_ck', category: CAT2, gen: (c) => onsetBlank(c, 'orth_ck', ['c', 'k', 'q'], { orthOnly: true, label: 'c, k hay q' }) },
  { templateKey: 'p1_orth_ggh', category: CAT2, gen: (c) => onsetBlank(c, 'orth_ggh', ['g', 'gh'], { orthOnly: true, label: 'g hay gh' }) },
  { templateKey: 'p1_orth_ngngh', category: CAT2, gen: (c) => onsetBlank(c, 'orth_ngngh', ['ng', 'ngh'], { orthOnly: true, label: 'ng hay ngh' }) },
  { templateKey: 'p1_trch', category: CAT2, gen: (c) => onsetBlank(c, 'trch', ['tr', 'ch'], { label: 'tr hay ch' }) },
  { templateKey: 'p1_ln', category: CAT2, gen: (c) => onsetBlank(c, 'ln', ['l', 'n'], { label: 'l hay n' }) },
  { templateKey: 'p1_sx', category: CAT2, gen: (c) => onsetBlank(c, 'sx', ['s', 'x'], { label: 's hay x' }) },
  { templateKey: 'p1_rdgiv', category: CAT2, gen: (c) => onsetBlank(c, 'rdgiv', ['r', 'd', 'gi', 'v'], { label: 'r, d, gi hay v', difficulty: 2 }) },
  { templateKey: 'p1_phqu', category: CAT2, gen: (c) => onsetBlank(c, 'phqu', ['ph', 'qu'], { label: 'ph hay qu' }) },
  { templateKey: 'p1_two_trch', category: CAT2, gen: (c) => twoBlank(c, 'two_trch', ['tr', 'ch'], 'tr hay ch') },
  { templateKey: 'p1_two_ln', category: CAT2, gen: (c) => twoBlank(c, 'two_ln', ['l', 'n'], 'l hay n') },
  { templateKey: 'p1_two_sx', category: CAT2, gen: (c) => twoBlank(c, 'two_sx', ['s', 'x'], 's hay x') },
  { templateKey: 'p1_two_rdgi', category: CAT2, gen: (c) => twoBlank(c, 'two_rdgi', ['r', 'd', 'gi'], 'r, d hay gi') },
  { templateKey: 'p1_fill_rhyme', category: CAT2, gen: rhymeBlank },
  { templateKey: 'p1_fill_tone', category: CAT2, gen: toneFill },
  { templateKey: 'p1_fill_redup', category: CAT2, gen: reduplicativeBlank },
  { templateKey: 'p1_fill_idiom', category: CAT2, gen: idiomBlank },
  { templateKey: 'p1_sentence_correct', category: CAT2, gen: sentenceCorrect },
  { templateKey: 'p1_find_wrong', category: CAT2, gen: findWrong },
  { templateKey: 'p1_fix_word', category: CAT2, gen: fixWord },
];

// ---------- Nhóm 3: sắp xếp chữ cái thành từ ----------
function anagram(ctx: GenCtx, key: string, filter: (w: string, n: number) => boolean): TntvQuestion | null {
  const pool = DICT_WITH_ICON.filter((e) => filter(e.word, letterTokens(e.word).length));
  if (pool.length === 0) return null;
  const e = pick(ctx.rng, pool);
  const answerLetters = letterTokens(e.word);
  let letters = shuffle(ctx.rng, answerLetters);
  for (let k = 0; k < 20 && letters.join('') === answerLetters.join(''); k++) letters = shuffle(ctx.rng, answerLetters);
  if (letters.join('') === answerLetters.join('')) return null;
  const wordLengths = e.word.split(' ').map((w) => [...w].length);
  return buildQuestion(ctx, {
    category: CAT3, subType: key, topic: e.topic, templateKey: `p1_${key}`,
    targetUnits: [e.word], difficulty: answerLetters.length > 8 ? 3 : answerLetters.length > 5 ? 2 : 1,
    prompt: `Sắp xếp các chữ cái thành tên của hình (${TOPIC_LABELS[e.topic]}).`,
    ttsPrompt: 'Sắp xếp các chữ cái thành tên của hình.',
    payload: { kind: 'anagram', letters, wordLengths, iconKey: e.iconKey as string, topicHint: TOPIC_LABELS[e.topic] },
    answer: { kind: 'anagram', value: e.word },
    explanation: `Tên của hình là "${e.word}".`,
  });
}

export const PART1_GROUP3: GenDef[] = [
  { templateKey: 'p1_anagram_short', category: CAT3, gen: (c) => anagram(c, 'anagram_short', (_w, n) => n <= 6 && n >= 3) },
  { templateKey: 'p1_anagram_two', category: CAT3, gen: (c) => anagram(c, 'anagram_two', (w, n) => w.split(' ').length === 2 && n >= 6 && n <= 9) },
  { templateKey: 'p1_anagram_three', category: CAT3, gen: (c) => anagram(c, 'anagram_three', (w, n) => w.split(' ').length >= 3 && n <= 12) },
  { templateKey: 'p1_anagram_topic', category: CAT3, gen: (c) => anagram(c, 'anagram_topic', (_w, n) => n >= 5 && n <= 9) },
];



