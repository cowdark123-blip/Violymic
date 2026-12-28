import { describe, expect, it } from 'vitest';
import type { GeneratorModuleContract, WorksheetConfig } from '../src/contracts';
import {
  createMistakeQuestionFromPair,
  createMistakeQuestionFromSorting,
  createRng,
  generateAdventureSet,
  generateMatchingSet,
  generateMixedFinalSet,
  generatePracticeSet,
  generateSortingGrid,
  generateTopicQuestion,
  generateTreasureSet,
  generateWorksheet,
  generatorModule,
  numberToVietnamese,
  sumCubes3D,
  validateCubes3D,
  validateMatchingSet,
  validateQuestion,
  validateSortingSet,
} from '../src/generators';
import { genCubes3D } from '../src/generators/topic4Geometry';
import type { Level, Question, Semester, TopicId } from '../src/types';

const SEMESTERS: Semester[] = ['hk1', 'hk2', 'all'];
const LEVELS: Level[] = ['truong', 'huyen', 'tinh', 'quoc_gia'];
const TOPICS: TopicId[] = [1, 2, 3, 4, 5, 6, 7, 8];

describe('GeneratorModuleContract conformance', () => {
  it('exports all functions required by GeneratorModuleContract', () => {
    const mod: GeneratorModuleContract = generatorModule;
    expect(typeof mod.numberToVietnamese).toBe('function');
    expect(typeof mod.generateTopicQuestion).toBe('function');
    expect(typeof mod.generatePracticeSet).toBe('function');
    expect(typeof mod.generateMatchingSet).toBe('function');
    expect(typeof mod.generateSortingGrid).toBe('function');
    expect(typeof mod.generateAdventureSet).toBe('function');
    expect(typeof mod.generateTreasureSet).toBe('function');
    expect(typeof mod.generateMixedFinalSet).toBe('function');
    expect(typeof mod.generateWorksheet).toBe('function');
    expect(typeof mod.createMistakeQuestionFromPair).toBe('function');
    expect(typeof mod.createMistakeQuestionFromSorting).toBe('function');
    expect(typeof mod.validateQuestion).toBe('function');
    expect(typeof mod.validateMatchingSet).toBe('function');
    expect(typeof mod.validateSortingSet).toBe('function');
  });
});

describe('numberToVietnamese (0..100 exact orthography)', () => {
  const cases: Array<[number, string]> = [
    [0, 'không'],
    [1, 'một'],
    [4, 'bốn'],
    [5, 'năm'],
    [10, 'mười'],
    [11, 'mười một'],
    [14, 'mười bốn'],
    [15, 'mười lăm'],
    [19, 'mười chín'],
    [20, 'hai mươi'],
    [21, 'hai mươi mốt'],
    [24, 'hai mươi tư'],
    [25, 'hai mươi lăm'],
    [30, 'ba mươi'],
    [31, 'ba mươi mốt'],
    [34, 'ba mươi tư'],
    [35, 'ba mươi lăm'],
    [45, 'bốn mươi lăm'],
    [51, 'năm mươi mốt'],
    [99, 'chín mươi chín'],
    [100, 'một trăm'],
  ];

  it.each(cases)('formats %i as "%s"', (n, expected) => {
    expect(numberToVietnamese(n)).toBe(expected);
  });

  it('produces non-empty unique Vietnamese strings for every integer 0..100', () => {
    const seen = new Set<string>();
    for (let n = 0; n <= 100; n++) {
      const s = numberToVietnamese(n);
      expect(s.length).toBeGreaterThan(0);
      expect(seen.has(s)).toBe(false);
      seen.add(s);
    }
    expect(seen.size).toBe(101);
  });
});

describe('All 8 topic generators (600+ samples per topic across 3 semesters x 4 levels)', () => {
  for (const topic of TOPICS) {
    it(`Topic ${topic}: 600 generated questions pass validateQuestion with 0 errors`, () => {
      const failures: string[] = [];
      let total = 0;
      let seed = topic * 10000;

      for (const semester of SEMESTERS) {
        for (const level of LEVELS) {
          for (let i = 0; i < 50; i++) {
            seed++;
            const q = generateTopicQuestion(topic, {
              semester,
              level,
              seed,
              allowCarryOver10: false,
            });
            total++;
            const res = validateQuestion(q, { allowCarryOver10: false });
            if (!res.valid) {
              failures.push(
                `[T${topic} ${semester}/${level} #${i}] ${q.promptText} -> ${res.errors.join(' | ')}`,
              );
            }
          }
        }
      }

      expect(total).toBe(600);
      expect(failures).toEqual([]);
    });
  }
});

describe('Carry-over-10 control at Cấp Quốc Gia', () => {
  it('allowCarryOver10: false produces strictly 0 carry/borrow violations across 500 samples', () => {
    const failures: string[] = [];
    for (let i = 0; i < 500; i++) {
      const semester: Semester = SEMESTERS[i % SEMESTERS.length];
      const q = generateTopicQuestion(2, {
        semester,
        level: 'quoc_gia',
        seed: 70000 + i,
        allowCarryOver10: false,
      });
      const res = validateQuestion(q, { allowCarryOver10: false });
      if (!res.valid) {
        failures.push(`[#${i}] ${q.promptText} -> ${res.errors.join(' | ')}`);
      }
    }
    expect(failures).toEqual([]);
  });

  it('allowCarryOver10: true produces valid carry-over-10 and borrow-within-20 questions without negatives', () => {
    let carryAddCount = 0;
    let borrowSubCount = 0;
    const failures: string[] = [];

    for (let i = 0; i < 500; i++) {
      const semester: Semester = i % 2 === 0 ? 'hk2' : 'all';
      const q = generateTopicQuestion(2, {
        semester,
        level: 'quoc_gia',
        seed: 80000 + i,
        allowCarryOver10: true,
      });

      const strictCheck = validateQuestion(q, { allowCarryOver10: false });
      const relaxedCheck = validateQuestion(q, { allowCarryOver10: true });

      if (!relaxedCheck.valid) {
        failures.push(`[#${i}] ${q.promptText} -> ${relaxedCheck.errors.join(' | ')}`);
      }
      if (!strictCheck.valid && relaxedCheck.valid) {
        if (q.promptText.includes('+')) carryAddCount++;
        if (q.promptText.includes('-')) borrowSubCount++;
      }
    }

    expect(failures).toEqual([]);
    expect(carryAddCount).toBeGreaterThan(20);
    expect(borrowSubCount).toBeGreaterThan(20);
  });
});

describe('generateMatchingSet (200+ runs across semesters & levels)', () => {
  it('validates 240 generated matching sets with strict distinct values and exact point sums', () => {
    const failures: string[] = [];
    let count6 = 0;
    let count10 = 0;

    let seed = 30000;
    for (const semester of SEMESTERS) {
      for (const level of LEVELS) {
        for (let i = 0; i < 20; i++) {
          seed++;
          const set = generateMatchingSet({ semester, level, seed });
          const res = validateMatchingSet(set);
          if (!res.valid) {
            failures.push(`[${semester}/${level} #${i}] ${res.errors.join(' | ')}`);
          }
          if (level === 'truong') {
            expect(set.pairs.length).toBe(6);
            expect(set.pairPoints).toEqual([16, 16, 16, 16, 16, 20]);
            count6++;
          } else {
            expect(set.pairs.length).toBe(10);
            expect(set.pairPoints.every((p) => p === 10)).toBe(true);
            count10++;
          }
          expect(set.pairPoints.reduce((a, b) => a + b, 0)).toBe(100);
          const uniqueVals = new Set(set.pairs.map((p) => p.numericValue));
          expect(uniqueVals.size).toBe(set.pairs.length);
        }
      }
    }

    expect(count6).toBe(60);
    expect(count10).toBe(180);
    expect(failures).toEqual([]);
  });
});

describe('generateSortingGrid (200+ runs across semesters & levels)', () => {
  it('validates 240 generated sorting grids with strictly distinct values and valid sizes', () => {
    const failures: string[] = [];
    let total = 0;

    let seed = 40000;
    for (const semester of SEMESTERS) {
      for (const level of LEVELS) {
        for (let i = 0; i < 20; i++) {
          seed++;
          const set = generateSortingGrid({ semester, level, seed });
          total++;
          const res = validateSortingSet(set);
          if (!res.valid) {
            failures.push(`[${semester}/${level} #${i}] ${res.errors.join(' | ')}`);
          }

          if (semester === 'hk1' || level === 'truong') {
            expect(set.items.length).toBe(9);
            expect(set.gridCols).toBe(3);
          } else if (level === 'quoc_gia') {
            expect(set.items.length).toBe(16);
            expect(set.gridCols).toBe(4);
          } else {
            expect(set.items.length).toBe(12);
            expect(set.gridCols).toBe(4);
          }

          // Ensure unit consistency: either all cm or none cm
          const cmCount = set.items.filter((it) => it.display.includes('cm')).length;
          expect(cmCount === 0 || cmCount === set.items.length).toBe(true);
        }
      }
    }

    expect(total).toBe(240);
    expect(failures).toEqual([]);
  });
});

describe('StackedCubes3D visibility invariant & height sum (500 generated 3D questions)', () => {
  it('500 generated 3D cube questions across all 4 levels satisfy visibility & sum invariants', () => {
    const failures: string[] = [];
    let total = 0;

    for (const level of LEVELS) {
      for (let i = 0; i < 125; i++) {
        const semester: Semester = SEMESTERS[i % SEMESTERS.length];
        const rng = createRng(90000 + total);
        const q = genCubes3D(rng, { semester, level }, i % 2 === 0);
        total++;

        const vRes = validateQuestion(q, { allowCarryOver10: false });
        if (!vRes.valid) {
          failures.push(`[${level}/${semester} #${i}] ${vRes.errors.join(' | ')}`);
        }
        expect(q.visualPayload?.kind).toBe('cubes_3d');
        if (q.visualPayload?.kind === 'cubes_3d') {
          expect(sumCubes3D(q.visualPayload.heights)).toBe(Number(q.correctAnswer));
          expect(validateCubes3D(q.visualPayload.heights)).toEqual([]);
        }
      }
    }

    expect(total).toBe(500);
    expect(failures).toEqual([]);
  });

  it('validateCubes3D rejects occluded diagonals, hidden zeros, and non-monotone walls', () => {
    // Diagonal occlusion: (0,0)=2 <= (1,1)=2
    expect(
      validateCubes3D([
        [2, 2],
        [2, 2],
      ]).length,
    ).toBeGreaterThan(0);

    // Non-monotone front taller than back
    expect(
      validateCubes3D([
        [1, 1],
        [3, 1],
      ]).length,
    ).toBeGreaterThan(0);

    // Ambiguous hidden zero behind taller front column
    expect(
      validateCubes3D([
        [0, 1],
        [1, 2],
      ]).length,
    ).toBeGreaterThan(0);
  });
});

describe('Game sets, Practice sets, Worksheet, and Mistake snapshots', () => {
  it('generateAdventureSet returns 10 valid multiple_choice questions', () => {
    for (const level of LEVELS) {
      const qs = generateAdventureSet({ semester: 'all', level, seed: 500 + level.length });
      expect(qs.length).toBe(10);
      for (const q of qs) {
        expect(q.answerType).toBe('multiple_choice');
        expect(validateQuestion(q).valid).toBe(true);
      }
    }
  });

  it('generateTreasureSet returns 10 valid number_input questions', () => {
    for (const level of LEVELS) {
      const qs = generateTreasureSet({ semester: 'all', level, seed: 600 + level.length });
      expect(qs.length).toBe(10);
      for (const q of qs) {
        expect(q.answerType).toBe('number_input');
        expect(validateQuestion(q).valid).toBe(true);
      }
    }
  });

  it('generateMixedFinalSet returns 5 multiple_choice + 5 number_input valid questions', () => {
    for (const level of LEVELS) {
      const qs = generateMixedFinalSet({ semester: 'all', level, seed: 700 + level.length });
      expect(qs.length).toBe(10);
      const mc = qs.filter((q) => q.answerType === 'multiple_choice').length;
      const ni = qs.filter((q) => q.answerType === 'number_input').length;
      expect(mc).toBe(5);
      expect(ni).toBe(5);
      for (const q of qs) {
        expect(validateQuestion(q).valid).toBe(true);
      }
    }
  });

  it('generatePracticeSet and generateWorksheet return exact requested counts and pass validation', () => {
    const practice = generatePracticeSet({
      semester: 'hk2',
      level: 'huyen',
      count: 15,
      seed: 1234,
    });
    expect(practice.length).toBe(15);
    expect(practice.every((q) => validateQuestion(q).valid)).toBe(true);

    const cfg: WorksheetConfig = {
      title: 'Phiếu ôn tập Violympic',
      studentName: 'Bé Minh',
      semester: 'all',
      level: 'tinh',
      topics: [1, 2, 4, 5, 6],
      questionCount: 12,
      includeAnswerKey: true,
      includeVisuals: true,
    };
    const ws = generateWorksheet(cfg, false);
    expect(ws.length).toBe(12);
    expect(ws.every((q) => validateQuestion(q, { allowCarryOver10: false }).valid)).toBe(true);
  });

  it('createMistakeQuestionFromPair and createMistakeQuestionFromSorting produce valid Question snapshots', () => {
    const matching = generateMatchingSet({ semester: 'all', level: 'tinh', seed: 555 });
    for (let i = 0; i < matching.pairs.length; i++) {
      const pair = matching.pairs[i];
      const otherPair = matching.pairs[(i + 1) % matching.pairs.length];
      const snapshot = createMistakeQuestionFromPair(pair, otherPair.right.display, 'all', 'tinh');
      const res = validateQuestion(snapshot);
      expect(res.errors).toEqual([]);
      expect(res.valid).toBe(true);
      expect(snapshot.correctAnswer).toBe(pair.right.display);
    }

    const sorting = generateSortingGrid({ semester: 'all', level: 'huyen', seed: 666 });
    const sorted = [...sorting.items].sort((a, b) =>
      sorting.direction === 'asc'
        ? a.numericValue - b.numericValue
        : b.numericValue - a.numericValue,
    );
    const sortSnapshot = createMistakeQuestionFromSorting(
      sorted[0],
      sorted[2],
      sorting.direction,
      'all',
      'huyen',
    );
    const sortRes = validateQuestion(sortSnapshot);
    expect(sortRes.errors).toEqual([]);
    expect(sortRes.valid).toBe(true);
    expect(sortSnapshot.correctAnswer).toBe(sorted[0].display);
  });
});

describe('validateQuestion negative guardrails', () => {
  const baseQ: Question = {
    id: 'q_test',
    topic: 2,
    semester: 'hk2',
    level: 'truong',
    promptText: 'Tính: 12 + 5 = ?',
    highlightKeywords: ['Tính'],
    answerType: 'multiple_choice',
    correctAnswer: '17',
    options: ['15', '16', '17', '18'],
    kidExplanationSteps: ['12 + 5 = 17'],
    hintText: 'Cộng hàng đơn vị trước.',
  };

  it('catches illegal carry when allowCarryOver10 is false', () => {
    const q: Question = { ...baseQ, promptText: 'Tính: 17 + 8 = ?', correctAnswer: '25', options: ['24', '25', '26', '27'] };
    expect(validateQuestion(q, { allowCarryOver10: false }).valid).toBe(false);
  });

  it('catches negative intermediate in chain expression', () => {
    const q: Question = { ...baseQ, promptText: 'Tính: 3 - 7 + 8 = ?', correctAnswer: '4', options: ['3', '4', '5', '6'] };
    expect(validateQuestion(q, { allowCarryOver10: false }).valid).toBe(false);
  });

  it('catches duplicate options or missing correctAnswer', () => {
    const dup: Question = { ...baseQ, options: ['17', '17', '16', '15'] };
    expect(validateQuestion(dup).valid).toBe(false);
    const missing: Question = { ...baseQ, options: ['14', '15', '16', '18'] };
    expect(validateQuestion(missing).valid).toBe(false);
  });

  it('catches uninterpolated template markers, duplicate units, negative steps, and out-of-grade operators', () => {
    expect(
      validateQuestion({ ...baseQ, hintText: 'Cộng thêm ${k} đơn vị.' }).valid,
    ).toBe(false);
    expect(
      validateQuestion({ ...baseQ, promptText: 'Đáp án là 7 cm cm.' }).valid,
    ).toBe(false);
    expect(
      validateQuestion({
        ...baseQ,
        correctAnswer: '7 cm',
        options: ['6 cm', '7 cm', '8 cm', '9 cm'],
        unit: 'cm',
      }).valid,
    ).toBe(false);
    expect(
      validateQuestion({
        ...baseQ,
        kidExplanationSteps: ['Trừ hàng đơn vị: 0 - 5 = -5.', 'Vậy 10 - 5 = 5.'],
      }).valid,
    ).toBe(false);
    expect(
      validateQuestion({
        ...baseQ,
        kidExplanationSteps: ['Đếm các ô vuông 1×1: có 4 ô.'],
      }).valid,
    ).toBe(false);
    expect(
      validateQuestion({
        ...baseQ,
        kidExplanationSteps: ['Lấy 6 : 2 = 3.'],
      }).valid,
    ).toBe(false);
    // Vietnamese punctuation colons like "Tính:" and "Bước 1:" must NOT false-positive
    expect(
      validateQuestion({
        ...baseQ,
        promptText: 'Tính: 12 + 5 = ?',
        kidExplanationSteps: ['Bước 1: 12 + 5 = 17.'],
      }).valid,
    ).toBe(true);
  });
});

describe('Grade 1 curriculum compliance regressions (Gói A–D)', () => {
  it('B1: HK1 SortingGrid strictly stays within 0..10 and 9 items (3x3) across all 4 levels', () => {
    let seed = 101000;
    for (const level of LEVELS) {
      for (let i = 0; i < 40; i++) {
        seed++;
        const set = generateSortingGrid({ semester: 'hk1', level, seed });
        expect(set.items.length).toBe(9);
        expect(set.gridCols).toBe(3);
        for (const item of set.items) {
          expect(item.numericValue).toBeGreaterThanOrEqual(0);
          expect(item.numericValue).toBeLessThanOrEqual(10);
          expect(item.display).not.toMatch(/\bcm\b/i);
          expect(item.display).not.toMatch(/mười\s+(một|hai|ba|bốn|lăm|sáu|bảy|tám|chín)/i);
          const nums = item.display.match(/\d+/g)?.map(Number) ?? [];
          for (const n of nums) {
            expect(n).toBeLessThanOrEqual(10);
          }
        }
      }
    }
  });

  it('B2 & B3: HK1 Topic 5 & Topic 8 never leak cm, rulers, clocks, or weekdays across all 4 levels', () => {
    const forbiddenRe = /\b(cm|xăng-ti-mét|thước kẻ|đồng hồ|giờ|thứ hai|thứ ba|thứ tư|thứ năm|thứ sáu|thứ bảy|chủ nhật)\b/i;
    let seed = 102000;
    for (const topic of [5, 8] as const) {
      for (const level of LEVELS) {
        for (let i = 0; i < 60; i++) {
          seed++;
          const q = generateTopicQuestion(topic, { semester: 'hk1', level, seed });
          expect(validateQuestion(q, { allowCarryOver10: false }).valid).toBe(true);
          expect(q.visualPayload?.kind).not.toBe('ruler');
          expect(q.visualPayload?.kind).not.toBe('clock');
          const allText = [q.promptText, ...(q.options ?? []), q.hintText, ...q.kidExplanationSteps].join(' ');
          expect(allText).not.toMatch(forbiddenRe);
        }
      }
    }
  });

  it('B5: allowCarryOver10=true is strictly blocked in HK1 even at quoc_gia', () => {
    for (let i = 0; i < 200; i++) {
      const q = generateTopicQuestion(2, {
        semester: 'hk1',
        level: 'quoc_gia',
        seed: 103000 + i,
        allowCarryOver10: true,
      });
      expect(validateQuestion(q, { allowCarryOver10: false }).valid).toBe(true);
      const nums = [q.promptText, q.correctAnswer, ...(q.options ?? [])]
        .join(' ')
        .match(/\d+/g)
        ?.map(Number) ?? [];
      for (const n of nums) {
        expect(n).toBeLessThanOrEqual(10);
      }
    }
  });

  it('H4: ALL HK1 MC options across Topics 1–8 stay within 0..10 with no teen/tens-ones leaks', () => {
    let seed = 104000;
    for (const topic of TOPICS) {
      for (const level of LEVELS) {
        for (let i = 0; i < 40; i++) {
          seed++;
          const q = generateTopicQuestion(topic, { semester: 'hk1', level, seed });
          if (q.options) {
            for (const opt of q.options) {
              const nums = opt.match(/\d+/g)?.map(Number) ?? [];
              for (const n of nums) {
                expect(n).toBeLessThanOrEqual(10);
              }
              expect(opt).not.toMatch(/mười\s+(một|hai|ba|bốn|lăm|sáu|bảy|tám|chín)/i);
            }
          }
          if (topic === 1) {
            const text = [...q.kidExplanationSteps, q.hintText].join(' ');
            expect(text).not.toMatch(/hàng chục|hàng đơn vị/i);
          }
        }
      }
    }
  });

  it('B4, H1, H2, H3, H5, H14: zero negative steps, zero out-of-grade terms/operators, zero double units', () => {
    const outOfGradeRe = /×|chia đều|số chẵn|số lẻ|số bị trừ|số hạng chưa biết|vế trái|vế phải|giá trị biểu thức|số tự nhiên/i;
    let seed = 105000;
    for (const topic of TOPICS) {
      for (const semester of SEMESTERS) {
        for (const level of LEVELS) {
          for (let i = 0; i < 30; i++) {
            seed++;
            const q = generateTopicQuestion(topic, {
              semester,
              level,
              seed,
              allowCarryOver10: false,
            });
            const v = validateQuestion(q, { allowCarryOver10: false });
            expect(v.errors).toEqual([]);
            const allText = [q.promptText, ...(q.options ?? []), q.hintText, ...q.kidExplanationSteps].join(' ');
            expect(allText).not.toMatch(/=\s*-\d+/);
            expect(allText).not.toMatch(outOfGradeRe);
            if (q.answerType === 'multiple_choice' && q.unit) {
              expect(q.correctAnswer.trim().endsWith(q.unit)).toBe(false);
            }
          }
        }
      }
    }
  });

  it('H13: createMistakeQuestionFromPair avoids visual placeholders and deduplicates options by numeric value', () => {
    const matching = generateMatchingSet({ semester: 'hk1', level: 'huyen', seed: 106000 });
    for (const pair of matching.pairs) {
      const snapshot = createMistakeQuestionFromPair(pair, 'Đếm hình (1)', 'hk1', 'huyen');
      expect(validateQuestion(snapshot).valid).toBe(true);
      const joined = [snapshot.promptText, ...(snapshot.options ?? []), snapshot.hintText, ...snapshot.kidExplanationSteps].join(' ');
      expect(joined).not.toMatch(/Đếm hình \(\d+\)|Đồng hồ/);
      for (const opt of snapshot.options ?? []) {
        const nums = opt.match(/\d+/g)?.map(Number) ?? [];
        for (const n of nums) expect(n).toBeLessThanOrEqual(10);
      }
    }
  });
});
