import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import {
  TNTV_ICON_CATALOG,
  CURATED_BANK,
  DICTIONARY,
  SENTENCE_BANK,
  REBUS_COMPOUNDS,
  SAME_RHYME_PAIRS,
  SHORT_SINGLE_WORDS_5,
  TNTV_CATEGORY_ORDER,
  TNTV_CATEGORIES,
  adaptLegacyQuestions,
  deduplicateQuestions,
} from '../src/tntv';
import type { TntvQuestion, TntvRecentHistory, TntvCategory } from '../src/tntv';
import {
  parseSyllable,
  compareViAlphabet,
  checkOrthography,
  isAmbiguousSpelling,
  validateTntvQuestion,
  scanGrid,
} from '../src/tntv/vietnamesePhonology';
import {
  generateV8Exam,
  generateTntvPracticeSet,
  checkTntvAnswer,
  getTntvBankStats,
  TNTV_EXAM_SIZE,
} from '../src/tntv/examEngine';
import {
  createDefaultTntvState,
  loadTntvState,
  saveTntvState,
  recordTntvAttempt,
  resolveTntvMistake,
  appendTntvRecentHistory,
} from '../src/tntv/storage';

const ICON_DIR = path.resolve(__dirname, '../public/tntv-icons');

/* ---------- Shared: 100 exams generated once ---------- */
const EXAMS: TntvQuestion[][] = [];
const EXAM_ERRORS: string[] = [];
const ALL_Q: TntvQuestion[] = [];
beforeAll(() => {
  let history: TntvRecentHistory = { ids: [], templateKeys: [], targetUnits: [] };
  for (let i = 0; i < 100; i++) {
    try {
      const qs = generateV8Exam({ seed: 1000 + i * 7919, history, flexSlotCursor: i % 3 });
      EXAMS.push(qs);
      const st = { ...createDefaultTntvState(), recentHistory: history };
      history = appendTntvRecentHistory(st, qs).recentHistory;
    } catch (e) {
      EXAM_ERRORS.push(`exam ${i}: ${(e as Error).message}`);
      EXAMS.push([]);
    }
  }
  ALL_Q.push(...EXAMS.flat());
}, 600_000);

function mcqQ(over: Partial<TntvQuestion> & { options: string[]; value: string }): TntvQuestion {
  const { options, value, ...rest } = over;
  return {
    id: 'x1', origin: 'generated', category: 'am_van_cau_tao', subType: 'has_rhyme', topic: 'tong_hop', difficulty: 1,
    templateKey: 't', targetUnits: ['an'], prompt: 'Tiếng nào có vần an?',
    payload: { kind: 'mcq', options }, answer: { kind: 'mcq', value },
    explanation: 'giải thích', fingerprint: 'fp', ...rest,
  } as TntvQuestion;
}

describe('a) vietnamesePhonology', () => {
  it('qu trap', () => {
    const a = parseSyllable('quả');
    expect(a.onset).toBe('qu');
    expect(a.rhymeNoTone).toBe('a');
    expect(a.rhymeNoTone).not.toBe('ua');
    expect(parseSyllable('quê').rhymeNoTone).toBe('ê');
    expect(parseSyllable('quý').rhymeNoTone).toBe('y');
    expect(parseSyllable('quý').onset).toBe('qu');
  });
  it('gi trap', () => {
    const g = parseSyllable('gì');
    expect(g.onset).toBe('gi');
    expect(g.rhymeNoTone).toBe('i');
    expect(parseSyllable('giữ').rhymeNoTone).toBe('ư');
    expect(parseSyllable('giêng').rhymeNoTone).toBe('êng'); // gi + êng (chữ i thuộc âm đầu "gi", nhất quán với "gia" -> "a")
    expect(parseSyllable('giêng').onset).toBe('gi');
    expect(parseSyllable('gia').rhymeNoTone).toBe('a');
    expect(parseSyllable('gió').rhymeNoTone).toBe('o');
    expect(parseSyllable('gió').onset).toBe('gi');
  });
  it('compareViAlphabet', () => {
    expect(compareViAlphabet('ăn', 'án')).toBeGreaterThan(0);
    expect(compareViAlphabet('bạn', 'băn')).toBeLessThan(0);
    expect(compareViAlphabet('da', 'đá')).toBeLessThan(0);
    expect(compareViAlphabet('e', 'ê')).toBeLessThan(0);
    expect(compareViAlphabet('o', 'ô')).toBeLessThan(0);
    expect(compareViAlphabet('ô', 'ơ')).toBeLessThan(0);
    expect(compareViAlphabet('u', 'ư')).toBeLessThan(0);
    expect(compareViAlphabet('Ba', 'ba')).toBe(0);
    // NFD input equals NFC input
    expect(compareViAlphabet('ê'.normalize('NFD'), 'ê')).toBe(0);
    // tone only differences compare equal
    expect(compareViAlphabet('má', 'mà')).toBe(0);
    // sorting a mixed list
    const sorted = ['ơ', 'ô', 'o', 'ư', 'u', 'ê', 'e', 'đ', 'd', 'ă', 'â', 'a'].sort(compareViAlphabet);
    expect(sorted).toEqual(['a', 'ă', 'â', 'd', 'đ', 'e', 'ê', 'o', 'ô', 'ơ', 'u', 'ư']);
  });
  it('checkOrthography c/k, g/gh, ng/ngh', () => {
    for (const ok of ['ca', 'kê', 'ki', 'ke', 'gà', 'ghe', 'ghi', 'ngà', 'nghe', 'nghỉ', 'cô', 'gô']) {
      expect(checkOrthography(ok), ok).toBe(true);
    }
    for (const bad of ['ke'.replace('k', 'c'), 'ci', 'cê', 'kô', 'ka', 'ge', 'gi'.replace('i', 'ê'), 'nge', 'ngi', 'ngê', 'nghà', 'ghô']) {
      // 'ke' is valid; 'ce' invalid
      expect(checkOrthography(bad), bad).toBe(false);
    }
  });
  it('isAmbiguousSpelling', () => {
    for (const w of ['hóa', 'hoá', 'khỏe', 'khoẻ', 'khóa', 'khoá', 'xóa', 'xoá', 'túy', 'tuý', 'kì', 'ký', 'lí', 'lý', 'mĩ', 'mỹ', 'kỉ', 'kỷ']) {
      expect(isAmbiguousSpelling(w), w).toBe(true);
    }
    for (const w of ['mẹ', 'bố', 'cá', 'nhà']) expect(isAmbiguousSpelling(w), w).toBe(false);
  });
  it('validateTntvQuestion detects bad questions', () => {
    const good = mcqQ({ options: ['bàn', 'cá', 'mèo'], value: 'bàn' });
    expect(validateTntvQuestion(good).valid).toBe(true);
    // distractor chứa trùng vần mục tiêu
    const dup = mcqQ({ options: ['bàn', 'cán', 'mèo'], value: 'bàn' });
    expect(validateTntvQuestion(dup).valid).toBe(false);
    // đáp án trùng nhau
    const same = mcqQ({ options: ['bàn', 'bàn', 'mèo'], value: 'bàn' });
    expect(validateTntvQuestion(same).valid).toBe(false);
    // anagram trùng đáp án gốc
    const ana: TntvQuestion = {
      ...good, category: 'sap_xep_chu_cai_thanh_tu', subType: 'anagram', targetUnits: ['cá'],
      payload: { kind: 'anagram', letters: ['c', 'á'], wordLengths: [2], iconKey: Object.keys(TNTV_ICON_CATALOG)[0] },
      answer: { kind: 'anagram', value: 'cá' },
    };
    expect(validateTntvQuestion(ana).valid).toBe(false);
    const ana2 = { ...ana, payload: { ...(ana.payload as any), letters: ['á', 'c'] } } as TntvQuestion;
    expect(validateTntvQuestion(ana2).valid).toBe(true);
  });
});

describe('b) icon catalog vs filesystem', () => {
  const keys = new Set(Object.keys(TNTV_ICON_CATALOG));
  it('public/tntv-icons exists and every twemoji entry has a real .svg', () => {
    expect(fs.existsSync(ICON_DIR)).toBe(true);
    const missing: string[] = [];
    for (const e of Object.values(TNTV_ICON_CATALOG)) {
      if (e.kind === 'twemoji') {
        if (!e.codepoint || !fs.existsSync(path.join(ICON_DIR, `${e.codepoint}.svg`))) missing.push(e.key);
      }
    }
    expect(missing).toEqual([]);
  });
  it('catalog keys match entry.key', () => {
    for (const [k, e] of Object.entries(TNTV_ICON_CATALOG)) expect(e.key).toBe(k);
  });
  it('static banks only use catalog iconKeys', () => {
    const bad: string[] = [];
    DICTIONARY.forEach((d) => d.iconKey && !keys.has(d.iconKey) && bad.push('dict:' + d.iconKey));
    SENTENCE_BANK.forEach((d) => d.iconKey && !keys.has(d.iconKey) && bad.push('sent:' + d.iconKey));
    REBUS_COMPOUNDS.forEach((d) => {
      if (!keys.has(d.a)) bad.push('rebus:' + d.a);
      if (!keys.has(d.b)) bad.push('rebus:' + d.b);
    });
    SHORT_SINGLE_WORDS_5.forEach((w: any) => w.iconKey && !keys.has(w.iconKey) && bad.push('short:' + w.iconKey));
    expect(bad).toEqual([]);
  });
  function iconKeysOf(q: TntvQuestion): string[] {
    const out: string[] = [];
    const p: any = q.payload;
    const add = (k?: string) => k && out.push(k);
    add(p.iconKey);
    add(p.letterShowcase?.iconKey);
    add(p.rebus?.leftIcon);
    add(p.rebus?.rightIcon);
    for (const arr of [p.options, p.items, p.leftItems, p.rightItems]) {
      if (Array.isArray(arr)) arr.forEach((o: any) => typeof o === 'object' && add(o.iconKey));
    }
    if (Array.isArray(p.sceneIcons)) p.sceneIcons.forEach(add);
    return out;
  }
  it('CURATED_BANK iconKeys valid', () => {
    const bad = CURATED_BANK.flatMap(iconKeysOf).filter((k) => !keys.has(k));
    expect(bad).toEqual([]);
  });
  it('all generated questions (3000) iconKeys valid', () => {
    const bad = ALL_Q.flatMap(iconKeysOf).filter((k) => !keys.has(k));
    expect(bad).toEqual([]);
  });
});

describe('c) wordsearch 5x5 & anagram', () => {
  const getPool = () => [...ALL_Q, ...CURATED_BANK];
  const lex = new Set(SHORT_SINGLE_WORDS_5.map((w) => w.word.normalize('NFC')));
  const topicOf = new Map(SHORT_SINGLE_WORDS_5.map((w) => [w.word.normalize('NFC'), w.topic] as const));
  it('wordsearch grids are well-formed and counts match', () => {
    const ws = getPool().filter((q) => (q.payload as any).wordSearch5x5);
    expect(ws.length).toBeGreaterThan(0);
    for (const q of ws) {
      const w = (q.payload as any).wordSearch5x5;
      const cells: string[][] = w.cells;
      expect(cells.length).toBe(5);
      for (const r of cells) {
        expect(r.length).toBe(5);
        for (const c of r) {
          expect([...c].length).toBe(1);
          expect(c).toBe(c.normalize('NFC'));
          expect(['f', 'j', 'w', 'z']).not.toContain(c.toLowerCase());
        }
      }
      expect(w.foundWords.length).toBeGreaterThanOrEqual(2);
      const hits = scanGrid(cells, lex);
      for (const h of hits) expect(['h', 'v']).toContain(h.dir);
      const hitWords = new Set(hits.map((h) => h.word));
      for (const fw of w.foundWords) expect(hitWords.has(fw.normalize('NFC')), `${q.id} missing ${fw}`).toBe(true);
      if (q.subType === 'wordsearch_count' || q.answer.kind === 'mcq') {
        const ans = (q.answer as any).value as string;
        if (/^\d+$/.test(ans)) {
          const theme = q.targetUnits[0];
          const cnt = hits.filter((h) => topicOf.get(h.word) === theme).length;
          expect(Number(ans), `${q.id} count`).toBe(cnt);
          expect(Number(ans)).toBe(w.foundWords.length);
        }
      }
    }
  });
  it('anagram questions', () => {
    const an = getPool().filter((q) => q.payload.kind === 'anagram');
    expect(an.length).toBeGreaterThan(50);
    let multi = 0;
    for (const q of an) {
      const p: any = q.payload;
      const ans = (q.answer as any).value as string;
      const target = [...ans.normalize('NFC').replace(/\s+/g, '')];
      expect(p.letters.join(''), q.id).not.toBe(target.join(''));
      expect([...p.letters].sort()).toEqual([...target].sort());
      expect(p.wordLengths.reduce((a: number, b: number) => a + b, 0)).toBe(target.length);
      if (ans.trim().split(/\s+/).length >= 2) {
        multi++;
        expect(p.wordLengths.length).toBeGreaterThanOrEqual(2);
      }
      expect(TNTV_ICON_CATALOG[p.iconKey], `${q.id} iconKey`).toBeTruthy();
    }
    expect(multi).toBeGreaterThan(0);
  });
});

describe('d) legacy adapter & storage', () => {
  const cats = TNTV_CATEGORY_ORDER;
  const raw: unknown[] = [];
  for (let i = 0; i < 13; i++) {
    raw.push({
      id: `legacy_mock_${i}`, category: cats[i % cats.length], prompt: `Câu legacy số ${i}?`, targetUnits: [`lg${i}`],
      payload: { kind: 'mcq', options: ['A', 'B', 'C'] }, answer: { kind: 'mcq', value: 'A' }, explanation: 'gl',
    });
  }
  // 2 bản trùng fingerprint với CURATED_BANK
  const dupSrc = [CURATED_BANK[0], CURATED_BANK[5]];
  dupSrc.forEach((c, i) =>
    raw.push({
      id: `legacy_dup_${i}`, category: c.category, prompt: c.prompt, targetUnits: c.targetUnits, subType: c.subType,
      payload: c.payload, answer: c.answer, explanation: c.explanation,
    }),
  );
  const legacy = adaptLegacyQuestions(raw);
  it('adapts 15 legacy items with origin legacy', () => {
    expect(legacy.length).toBe(15);
    expect(legacy.every((q) => q.origin === 'legacy')).toBe(true);
    expect(adaptLegacyQuestions([null, 3, { category: 'x' }])).toEqual([]);
  });
  it('dedup keeps 100% legacy and drops duplicated curated', () => {
    const merged = deduplicateQuestions(legacy, [...CURATED_BANK]);
    expect(merged.slice(0, 15).map((q) => q.id)).toEqual(legacy.map((q) => q.id));
    expect(merged.length).toBe(15 + CURATED_BANK.length - 2);
    const ids = new Set(merged.map((q) => q.id));
    expect(ids.has(CURATED_BANK[0].id)).toBe(false);
    expect(ids.has(CURATED_BANK[5].id)).toBe(false);
    expect(ids.has(CURATED_BANK[1].id)).toBe(true);
  });
  it('exam with legacyOverride mixes legacy; empty legacy draws only bank+generated', () => {
    let legCount = 0;
    let total = 0;
    for (let i = 0; i < 20; i++) {
      const ex = generateV8Exam({ seed: 50 + i, legacyOverride: legacy, flexSlotCursor: i % 3 });
      expect(ex.length).toBe(30);
      legCount += ex.filter((q) => q.origin === 'legacy').length;
      total += ex.length;
    }
    const ratio = legCount / total;
    console.log(`[QA] legacy share with 15 legacy: ${(ratio * 100).toFixed(1)}%`);
    expect(ratio).toBeGreaterThanOrEqual(0.3);
    expect(ratio).toBeLessThanOrEqual(0.55);
    for (let i = 0; i < 20; i++) {
      const ex = generateV8Exam({ seed: 90 + i, legacyOverride: [] });
      expect(ex.length).toBe(30);
      expect(ex.every((q) => q.origin === 'tntv1_v8_bank' || q.origin === 'generated')).toBe(true);
    }
    expect(ALL_Q.every((q) => q.origin !== 'legacy')).toBe(true);
  });
  it('storage safe without window', () => {
    expect(typeof (globalThis as any).window).toBe('undefined');
    const s = loadTntvState();
    expect(s.schemaVersion).toBe(1);
    expect(() => saveTntvState(s)).not.toThrow();
  });
  it('recordTntvAttempt snapshots wrong answers (max 60) & resolve works', () => {
    let s = createDefaultTntvState();
    const qs = ALL_Q.slice(0, 80);
    const distinct = new Map(qs.map((q) => [q.id, q]));
    for (const q of distinct.values()) s = recordTntvAttempt(s, q, false);
    expect(s.mistakes.length).toBeLessThanOrEqual(60);
    expect(s.mistakes.length).toBeGreaterThan(0);
    const m = s.mistakes[0];
    expect(m.question.prompt.length).toBeGreaterThan(0);
    expect(m.question.payload).toBeTruthy();
    expect(m.question.answer).toBeTruthy();
    expect(s.totalAnswered).toBe(distinct.size);
    expect(s.totalCorrect).toBe(0);
    // right answer
    const q0 = qs[0];
    const before = s.mistakes.length;
    s = recordTntvAttempt(s, q0, true);
    expect(s.totalCorrect).toBe(1);
    expect(s.mistakes.length).toBeLessThanOrEqual(before);
    // repeated wrong increments wrongCount
    const target = s.mistakes[s.mistakes.length - 1];
    s = recordTntvAttempt(s, target.question, false);
    expect(s.mistakes.find((x) => x.id === target.id)!.wrongCount).toBeGreaterThanOrEqual(2);
    // resolve
    s = resolveTntvMistake(s, target.id);
    const after = s.mistakes.find((x) => x.id === target.id);
    expect(after === undefined || after.resolved === true).toBe(true);
  });
});

describe('e) 100 exams x 30 questions', () => {
  it('no runtime errors, exactly 30 each', () => {
    expect(EXAM_ERRORS).toEqual([]);
    expect(EXAMS.length).toBe(100);
    for (const e of EXAMS) expect(e.length).toBe(TNTV_EXAM_SIZE);
    expect(ALL_Q.length).toBe(3000);
  });
  it('every question valid, correct, no duplicate options, unique within exam', () => {
    const problems: string[] = [];
    for (const [ei, ex] of EXAMS.entries()) {
      const ids = new Set<string>();
      const fps = new Set<string>();
      for (const q of ex) {
        if (ids.has(q.id)) problems.push(`exam ${ei}: dup id ${q.id}`);
        if (fps.has(q.fingerprint)) problems.push(`exam ${ei}: dup fingerprint ${q.id}`);
        ids.add(q.id);
        fps.add(q.fingerprint);
        const v = validateTntvQuestion(q);
        if (!v.valid) problems.push(`exam ${ei} ${q.templateKey}: ${v.errors.join('; ')}`);
        if (!checkTntvAnswer(q, q.answer).isCorrect) problems.push(`exam ${ei} ${q.templateKey}: self-answer incorrect`);
        const p: any = q.payload;
        if (p.kind === 'mcq') {
          const n = p.options.map((o: string) => o.normalize('NFC').trim().toLowerCase());
          if (new Set(n).size !== n.length) problems.push(`${q.id}: duplicate options`);
          if (!n.includes((q.answer as any).value.normalize('NFC').trim().toLowerCase())) problems.push(`${q.id}: unsolvable`);
          const eq = p.options.filter((o: string) => o === (q.answer as any).value).length;
          if (eq !== 1) problems.push(`${q.id}: ${eq} exact-correct options`);
        }
        if (p.kind === 'multi_select' && (q.answer as any).values.length < 1) problems.push(`${q.id}: unsolvable multi`);
      }
    }
    expect(problems.slice(0, 20)).toEqual([]);
  });
  it('category distribution follows the weight matrix', () => {
    const cnt = {} as Record<TntvCategory, number>;
    for (const c of TNTV_CATEGORY_ORDER) cnt[c] = 0;
    for (const q of ALL_Q) cnt[q.category]++;
    const report: string[] = [];
    for (const c of TNTV_CATEGORY_ORDER) {
      const pct = cnt[c] / ALL_Q.length;
      report.push(`${c}: ${(pct * 100).toFixed(2)}% (${cnt[c]}) target ${(TNTV_CATEGORIES[c].targetWeight * 100).toFixed(1)}%`);
      expect(Math.abs(pct - TNTV_CATEGORIES[c].targetWeight)).toBeLessThan(0.02);
    }
    console.log('[QA] distribution\n' + report.join('\n'));
    const base = [8, 7, 3, 3, 2, 2, 1, 1, 1, 1];
    const flex = new Set([4, 6, 7].map((i) => TNTV_CATEGORY_ORDER[i - 0]));
    void flex;
    TNTV_CATEGORY_ORDER.forEach((c, i) => {
      const exp = base[i] * 100;
      if (['phan_loai_sap_xep_nhom', 'dem_va_o_chu', 'tu_vung_tranh_va_doc_hieu'].includes(c)) {
        expect(cnt[c]).toBeGreaterThanOrEqual(exp + 33);
        expect(cnt[c]).toBeLessThanOrEqual(exp + 34);
      } else {
        expect(cnt[c]).toBe(exp);
      }
    });
  });
  it('low overlap between consecutive exams', () => {
    let sumFp = 0;
    let sumTpl = 0;
    let maxFp = 0;
    for (let i = 1; i < EXAMS.length; i++) {
      const prev = new Set(EXAMS[i - 1].map((q) => q.fingerprint));
      const prevT = new Set(EXAMS[i - 1].map((q) => q.templateKey));
      const fpShared = EXAMS[i].filter((q) => prev.has(q.fingerprint)).length / 30;
      const tplShared = EXAMS[i].filter((q) => prevT.has(q.templateKey)).length / 30;
      sumFp += fpShared;
      sumTpl += tplShared;
      maxFp = Math.max(maxFp, fpShared);
    }
    const avgFp = sumFp / 99;
    console.log(`[QA] consecutive-exam question overlap avg=${(avgFp * 100).toFixed(2)}% max=${(maxFp * 100).toFixed(1)}% ; templateKey overlap avg=${((sumTpl / 99) * 100).toFixed(1)}%`);
    expect(avgFp).toBeLessThan(0.1);
  });
  it('practice sets for each category work', () => {
    for (const c of TNTV_CATEGORY_ORDER) {
      const set = generateTntvPracticeSet({ mode: 'by_category', category: c, count: 10, seed: 5 } as any);
      expect(set.length).toBeGreaterThan(0);
      for (const q of set) {
        expect(q.category).toBe(c);
        expect(validateTntvQuestion(q).valid).toBe(true);
        expect(checkTntvAnswer(q, q.answer).isCorrect).toBe(true);
      }
    }
  });
});

describe('f) bank depth', () => {
  it('stats & minimum counts', () => {
    const s = getTntvBankStats();
    console.log('[QA] bank stats', JSON.stringify({ ...s, dictionaryByTopic: undefined }), 'rhymePairs', SAME_RHYME_PAIRS.length, 'short5', SHORT_SINGLE_WORDS_5.length);
    expect(s.curatedCount).toBe(CURATED_BANK.length);
    expect(s.dictionaryCount).toBe(DICTIONARY.length);
    expect(s.iconCount).toBe(Object.keys(TNTV_ICON_CATALOG).length);
    const by = (c: TntvCategory) => CURATED_BANK.filter((q) => q.category === c).length;
    expect(by('duoi_hinh_bat_chu')).toBeGreaterThanOrEqual(12);
    expect(by('tu_vung_tranh_va_doc_hieu')).toBeGreaterThanOrEqual(10);
    expect(by('nhan_dien_chu_cai')).toBeGreaterThanOrEqual(10);
    expect(SAME_RHYME_PAIRS.length).toBeGreaterThanOrEqual(15);
    expect(SHORT_SINGLE_WORDS_5.length).toBeGreaterThanOrEqual(30);
    expect(new Set(CURATED_BANK.map((q) => q.id)).size).toBe(CURATED_BANK.length);
    expect(new Set(CURATED_BANK.map((q) => q.fingerprint)).size).toBe(CURATED_BANK.length);
    const bad = CURATED_BANK.filter((q) => !validateTntvQuestion(q).valid).map((q) => q.id);
    expect(bad).toEqual([]);
  });

  it('mixed right/wrong submission (incl. composite) scores 300-scale all-or-nothing and resolves mistake when answered right', () => {
    const exam = generateV8Exam({ seed: 2025, flexSlotCursor: 0 });
    expect(exam.length).toBe(30);

    // Pick a mix: answer first 10 right, answer composite questions partially wrong, rest wrong
    let state = createDefaultTntvState();
    let score = 0;
    let rightCount = 0;
    let compositeTested = 0;

    for (let i = 0; i < exam.length; i++) {
      const q = exam[i];
      let userAns: any;
      if (i < 10) {
        userAns = q.answer;
      } else if (q.answer.kind === 'match_pairs') {
        compositeTested++;
        const entries = Object.entries(q.answer.pairs);
        // Swap first two pairs -> partial/wrong must score 0 (all-or-nothing)
        const wrongPairs: Record<string, string> = { ...q.answer.pairs };
        if (entries.length >= 2) {
          wrongPairs[entries[0][0]] = entries[1][1];
          wrongPairs[entries[1][0]] = entries[0][1];
        }
        userAns = { kind: 'match_pairs', pairs: wrongPairs };
      } else if (q.answer.kind === 'classify_baskets' && q.payload.kind === 'classify_baskets') {
        compositeTested++;
        const firstBasket = q.payload.baskets[0].id;
        const allFirst: Record<string, string> = {};
        for (const item of q.payload.items) allFirst[item.id] = firstBasket;
        userAns = { kind: 'classify_baskets', mapping: allFirst };
      } else if (q.answer.kind === 'anagram') {
        compositeTested++;
        userAns = { kind: 'anagram', value: 'sai' };
      } else {
        userAns = { kind: 'mcq', value: '__wrong__' };
      }

      const res = checkTntvAnswer(q, userAns);
      if (res.isCorrect) {
        score += 10;
        rightCount++;
      }
      state = recordTntvAttempt(state, q, res.isCorrect);
    }

    expect(compositeTested).toBeGreaterThanOrEqual(3);
    expect(rightCount).toBe(10);
    expect(score).toBe(100);
    expect(state.mistakes.length).toBe(20);

    // Now answer one mistake correctly -> must be automatically removed/resolved from mistakes
    const targetMistake = state.mistakes[0];
    const retryRes = checkTntvAnswer(targetMistake.question, targetMistake.question.answer);
    expect(retryRes.isCorrect).toBe(true);
    state = recordTntvAttempt(state, targetMistake.question, true);
    const stillOpen = state.mistakes.find((m) => m.id === targetMistake.id && !m.resolved);
    expect(stillOpen).toBeUndefined();
  });
});
