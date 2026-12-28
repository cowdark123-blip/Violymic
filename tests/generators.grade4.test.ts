import { afterEach, describe, expect, it, vi } from 'vitest';
import type { WorksheetConfig } from '../src/contracts';
import {
  createMistakeQuestionFromPair,
  createMistakeQuestionFromSorting,
  formatViNumber,
  generateAdventureSet,
  generateMatchingSet,
  generateMixedFinalSet,
  generatePracticeSet,
  generateSortingGrid,
  generateTopicQuestion,
  generateTreasureSet,
  generateWorksheet,
  normalizeNumericInput,
  numberToVietnameseLarge,
  validateMatchingSet,
  validateMatchingSet4,
  validateQuestion,
  validateQuestion4,
  validateSortingSet,
  validateSortingSet4,
} from '../src/generators';
import type { AppStateV1, Level, Question, Semester, TopicId } from '../src/types';
import {
  addFrac,
  checkFractionAnswer,
  compareExactKey,
  compareFrac,
  divFrac,
  formatFrac,
  gcd,
  isSimplified,
  lcm,
  mulFrac,
  parseFractionInput,
  simplify,
  subFrac,
} from '../src/utils/fraction';
import {
  EXTRA_PREFS_KEY_V1,
  STORAGE_KEY,
  STORAGE_KEY_V1,
  createDefaultState,
  createEmptyTopicStats,
  exportAppStateJson,
  importAppStateJson,
  loadAppState,
  migrateV1ToV2,
} from '../src/utils/storage';

const SEMESTERS: Semester[] = ['hk1', 'hk2', 'all'];
const LEVELS: Level[] = ['truong', 'huyen', 'tinh', 'quoc_gia'];
const TOPICS: TopicId[] = [1, 2, 3, 4, 5, 6, 7, 8];

describe('Fraction BigInt exact math utilities (src/utils/fraction.ts)', () => {
  it('computes gcd, lcm, and simplify accurately including 0/n and negative den', () => {
    expect(gcd(48, 18)).toBe(6);
    expect(gcd(0, 7)).toBe(7);
    expect(lcm(12, 18)).toBe(36);
    expect(lcm(0, 5)).toBe(0);

    expect(simplify({ num: 0, den: 5 })).toEqual({ num: 0, den: 1 });
    expect(simplify({ num: 6, den: 8 })).toEqual({ num: 3, den: 4 });
    expect(simplify({ num: 4, den: -6 })).toEqual({ num: -2, den: 3 });
    expect(simplify({ num: -6, den: -9 })).toEqual({ num: 2, den: 3 });
    expect(() => simplify({ num: 1, den: 0 })).toThrow();

    expect(isSimplified({ num: 0, den: 1 })).toBe(true);
    expect(isSimplified({ num: 0, den: 5 })).toBe(false);
    expect(isSimplified({ num: 3, den: 4 })).toBe(true);
    expect(isSimplified({ num: 6, den: 8 })).toBe(false);
  });

  it('performs exact addFrac, subFrac, mulFrac, divFrac and canonical formatFrac', () => {
    expect(addFrac({ num: 1, den: 6 }, { num: 1, den: 3 })).toEqual({ num: 1, den: 2 });
    expect(subFrac({ num: 5, den: 6 }, { num: 1, den: 3 })).toEqual({ num: 1, den: 2 });
    expect(subFrac({ num: 3, den: 4 }, { num: 3, den: 4 })).toEqual({ num: 0, den: 1 });
    expect(mulFrac({ num: 2, den: 3 }, { num: 9, den: 4 })).toEqual({ num: 3, den: 2 });
    expect(divFrac({ num: 3, den: 4 }, { num: 3, den: 8 })).toEqual({ num: 2, den: 1 });
    expect(() => divFrac({ num: 1, den: 2 }, { num: 0, den: 5 })).toThrow();

    expect(formatFrac({ num: 6, den: 8 })).toBe('3/4');
    expect(formatFrac({ num: 6, den: 3 })).toBe('2');
    expect(formatFrac({ num: 0, den: 9 })).toBe('0');
  });

  it('compares large denominators > 10^9 without floating-point precision loss', () => {
    const a = { num: 1_000_000_001, den: 1_000_000_002 };
    const b = { num: 1_000_000_002, den: 1_000_000_003 };
    expect(compareFrac(a, b)).toBe(-1);
    expect(compareFrac(b, a)).toBe(1);
    expect(compareFrac(a, { num: 2_000_000_002, den: 2_000_000_004 })).toBe(0);

    expect(
      compareExactKey(
        { sortKeyNum: 1_000_000_001, sortKeyDen: 1_000_000_002, numericValue: 1 },
        { sortKeyNum: 1_000_000_002, sortKeyDen: 1_000_000_003, numericValue: 1 },
      ),
    ).toBe(-1);
    expect(
      compareExactKey(
        { sortKeyNum: 2, sortKeyDen: 4, numericValue: 0.5 },
        { sortKeyNum: 3, sortKeyDen: 6, numericValue: 0.5 },
      ),
    ).toBe(0);
  });

  it('parses fraction inputs and checks answers with simplify and zeroDenominator states', () => {
    expect(parseFractionInput(' 3 / 4 ')).toEqual({ ok: true, fraction: { num: 3, den: 4 } });
    expect(parseFractionInput('3/0')).toEqual({ ok: false, zeroDenominator: true });
    expect(parseFractionInput('5')).toEqual({ ok: true, fraction: { num: 5, den: 1 } });
    expect(parseFractionInput('5/')).toEqual({ ok: true, fraction: { num: 5, den: 1 } });
    expect(parseFractionInput('')).toEqual({ ok: false });

    expect(checkFractionAnswer('3/4', '3/4', true)).toBe('correct');
    expect(checkFractionAnswer('6/8', '3/4', true)).toBe('needs_simplify');
    expect(checkFractionAnswer('6/8', '3/4', false)).toBe('correct');
    expect(checkFractionAnswer('3/0', '3/4', true)).toBe('zero_denominator');
    expect(checkFractionAnswer('2/3', '3/4', true)).toBe('wrong');
    expect(checkFractionAnswer('2', '2', true)).toBe('correct');
    expect(checkFractionAnswer('2/1', '2', true)).toBe('correct');
    expect(checkFractionAnswer('4/2', '2', true)).toBe('needs_simplify');
  });
});

describe('numberToVietnameseLarge (0..999_999_999 exact SGK orthography)', () => {
  const cases: Array<[number, string]> = [
    [0, 'không'],
    [105, 'một trăm linh năm'],
    [1_005, 'một nghìn không trăm linh năm'],
    [20_014, 'hai mươi nghìn không trăm mười bốn'],
    [305_215, 'ba trăm linh năm nghìn hai trăm mười lăm'],
    [1_000_000, 'một triệu'],
    [1_000_005, 'một triệu không trăm linh năm'],
    [1_005_000, 'một triệu không trăm linh năm nghìn'],
    [1_020_000, 'một triệu không trăm hai mươi nghìn'],
    [1_000_020, 'một triệu không trăm hai mươi'],
    [1_000_024, 'một triệu không trăm hai mươi tư'],
    [12_345_678, 'mười hai triệu ba trăm bốn mươi lăm nghìn sáu trăm bảy mươi tám'],
    [100_000_000, 'một trăm triệu'],
  ];

  it.each(cases)('formats %i as "%s" without duplicate "không trăm"', (n, expected) => {
    const out = numberToVietnameseLarge(n);
    expect(out).toBe(expected);
    expect(out).not.toMatch(/không trăm\s+không trăm/);
  });

  it('formatViNumber and normalizeNumericInput round-trip cleanly', () => {
    expect(formatViNumber(12_345_678)).toBe('12 345 678');
    expect(normalizeNumericInput('12 345 678')).toBe('12345678');
  });
});

describe('storage.ts v1 -> v2 migration and backward-compatible JSON import', () => {
  const makeV1State = (): AppStateV1 => ({
    schemaVersion: 1,
    settings: {
      childName: 'Bé An',
      soundEnabled: true,
      ttsEnabled: true,
      defaultSemester: 'hk2',
      defaultLevel: 'huyen',
      dailyGoalQuestions: 15,
      showTimerInPractice: true,
      reducedMotionOverride: false,
    },
    progress: {
      coins: 420,
      stars: 85,
      totalAnswered: 120,
      totalCorrect: 108,
      currentStreakDays: 6,
      bestStreakDays: 9,
      lastActiveDate: '2026-05-01',
      selectedMascot: 'tho_bong',
      selectedAccessory: 'crown',
      selectedPaper: 'mint_breeze',
      unlockedStickers: ['s1', 's2', 's3'],
      unlockedAccessories: ['none', 'crown'],
      unlockedPapers: ['warm_cream', 'mint_breeze'],
    },
    dailyMission: {
      dateKey: '2026-05-01',
      questionsCompleted: 8,
      goalQuestions: 15,
      rewardClaimed: false,
    },
    topicStats: createEmptyTopicStats(),
    mistakes: [
      {
        id: 'm1',
        questionSnapshot: {
          id: 'q1',
          topic: 2,
          semester: 'hk2',
          level: 'huyen',
          promptText: '12 + 5 = ?',
          highlightKeywords: [],
          answerType: 'number_input',
          correctAnswer: '17',
          kidExplanationSteps: ['12 + 5 = 17'],
          hintText: 'Cộng đơn vị.',
        },
        source: 'practice',
        wrongAnswer: '18',
        wrongCount: 1,
        consecutiveCorrect: 0,
        graduated: false,
        createdAt: 1000,
        lastWrongAt: 1000,
        nextReviewAt: 2000,
      },
    ],
    examHistory: [
      {
        id: 'ex1',
        level: 'huyen',
        semester: 'hk2',
        totalScore: 280,
        maxScore: 300,
        elapsedSeconds: 510,
        completedAt: 3000,
        medalTitle: 'Huy Chương Vàng',
        rounds: [],
      },
    ],
    updatedAt: 5000,
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('migrates valid v1 + valid extraPrefs preserving all Grade 1 progress & extraPrefs', () => {
    const v1 = makeV1State();
    const extraPrefs = JSON.stringify({
      highlightKeywords: false,
      allowCarryOver10: true,
      maxMistakesExam: 5,
      examMinutes: 15,
      enableTimer: false,
    });
    const res = migrateV1ToV2(v1, extraPrefs);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.state.schemaVersion).toBe(2);
      expect(res.state.activeGrade).toBe(1);
      expect(res.state.byGrade[1].progress.coins).toBe(420);
      expect(res.state.byGrade[1].progress.unlockedStickers).toEqual(['s1', 's2', 's3']);
      expect(res.state.byGrade[1].mistakes.length).toBe(1);
      expect(res.state.byGrade[1].examHistory.length).toBe(1);
      expect(res.state.byGrade[1].settings.highlightKeywords).toBe(false);
      expect(res.state.byGrade[1].settings.allowCarryOver10).toBe(true);
      expect(res.state.byGrade[1].settings.maxMistakesExam).toBe(5);
      expect(res.state.byGrade[1].settings.examMinutes).toBe(15);
      expect(res.state.byGrade[1].settings.enableTimer).toBe(false);
      // Grade 4 defaults initialized cleanly
      expect(res.state.byGrade[4].settings.ttsEnabled).toBe(false);
      expect(res.state.byGrade[4].settings.examMinutes).toBe(30);
    }
  });

  it('migrates valid v1 + missing extraPrefs cleanly', () => {
    const res = migrateV1ToV2(makeV1State(), null);
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.state.byGrade[1].progress.coins).toBe(420);
      expect(res.state.byGrade[1].settings.highlightKeywords).toBe(true);
      expect(res.state.byGrade[1].settings.examMinutes).toBe(20);
    }
  });

  it('migrates valid v1 + corrupted JSON extraPrefs WITHOUT losing v1 coins, stickers, history, or mistakes', () => {
    const res = migrateV1ToV2(makeV1State(), '{corrupted_json!!!');
    expect(res.ok).toBe(true);
    if (res.ok) {
      expect(res.state.byGrade[1].progress.coins).toBe(420);
      expect(res.state.byGrade[1].progress.unlockedStickers).toEqual(['s1', 's2', 's3']);
      expect(res.state.byGrade[1].examHistory.length).toBe(1);
      expect(res.state.byGrade[1].mistakes.length).toBe(1);
    }
  });

  it('loadAppState migrates from localStorage v1 -> v2 while keeping BOTH old v1 keys intact', () => {
    const store = new Map<string, string>();
    const mockStorage = {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => {
        store.set(k, v);
      },
      removeItem: (k: string) => {
        store.delete(k);
      },
      clear: () => store.clear(),
    };
    vi.stubGlobal('window', { localStorage: mockStorage });

    const v1Json = JSON.stringify(makeV1State());
    const extraJson = JSON.stringify({ maxMistakesExam: 5 });
    store.set(STORAGE_KEY_V1, v1Json);
    store.set(EXTRA_PREFS_KEY_V1, extraJson);

    const loaded = loadAppState();
    expect(loaded.schemaVersion).toBe(2);
    expect(loaded.byGrade[1].progress.coins).toBe(420);
    expect(loaded.byGrade[1].settings.maxMistakesExam).toBe(5);
    // v2 persisted AND both v1 keys kept intact as backup!
    expect(store.has(STORAGE_KEY)).toBe(true);
    expect(store.get(STORAGE_KEY_V1)).toBe(v1Json);
    expect(store.get(EXTRA_PREFS_KEY_V1)).toBe(extraJson);
  });

  it('importAppStateJson accepts both v1 and v2 backup JSON', () => {
    const store = new Map<string, string>();
    vi.stubGlobal('window', {
      localStorage: {
        getItem: (k: string) => store.get(k) ?? null,
        setItem: (k: string, v: string) => store.set(k, v),
        removeItem: (k: string) => store.delete(k),
        clear: () => store.clear(),
      },
    });

    const impV1 = importAppStateJson(JSON.stringify(makeV1State()));
    expect(impV1.ok).toBe(true);
    if (impV1.ok) {
      expect(impV1.migratedFromV1).toBe(true);
      expect(impV1.state.byGrade[1].progress.coins).toBe(420);
    }

    const v2 = createDefaultState();
    v2.activeGrade = 4;
    v2.byGrade[4].progress.coins = 777;
    const impV2 = importAppStateJson(exportAppStateJson(v2));
    expect(impV2.ok).toBe(true);
    if (impV2.ok) {
      expect(impV2.migratedFromV1).toBe(false);
      expect(impV2.state.activeGrade).toBe(4);
      expect(impV2.state.byGrade[4].progress.coins).toBe(777);
    }
  });
});

describe('All 8 Grade 4 topic generators (600 samples x 8 topics = 4,800 questions)', () => {
  for (const topic of TOPICS) {
    it(`Grade 4 Topic ${topic}: 600 samples across 3 semesters x 4 levels x allowDivisibilityRules(true/false) pass 100%`, () => {
      const failures: string[] = [];
      let total = 0;
      let seed = 400_000 + topic * 10_000;

      for (const semester of SEMESTERS) {
        for (const level of LEVELS) {
          for (let i = 0; i < 50; i++) {
            seed++;
            const allowDivisibilityRules = i % 2 === 0;
            const q = generateTopicQuestion(topic, {
              grade: 4,
              semester,
              level,
              seed,
              allowDivisibilityRules,
            });
            total++;

            const res = validateQuestion(q, { allowDivisibilityRules });
            if (!res.valid) {
              failures.push(
                `[G4 T${topic} ${semester}/${level} div=${allowDivisibilityRules} #${i}] ${q.promptText} -> ${res.errors.join(' | ')}`,
              );
            }

            // Extra mathematical invariant spot checks:
            // 1. Divisibility missing-digit `*` number_input uniqueness check
            if (q.trapTag === 'dau_hieu_chia_het' && q.answerType === 'number_input') {
              const starMatch = q.promptText.match(/\b([0-9*]{4})\b/);
              if (starMatch) {
                const pattern = starMatch[1];
                const checkMod = (n: number): boolean => {
                  if (q.promptText.includes('CẢ 2 VÀ 5')) return n % 2 === 0 && n % 5 === 0;
                  if (q.promptText.includes('chia hết cho 9')) return n % 9 === 0;
                  if (q.promptText.includes('chia hết cho 3')) return n % 3 === 0;
                  return true;
                };
                const sols: number[] = [];
                for (let d = 0; d <= 9; d++) {
                  const candidate = Number(pattern.replace('*', String(d)));
                  if (checkMod(candidate)) sols.push(d);
                }
                if (q.promptText.includes('LỚN NHẤT')) {
                  expect(Number(q.correctAnswer)).toBe(Math.max(...sols));
                } else {
                  expect(sols.length).toBe(1);
                  expect(Number(q.correctAnswer)).toBe(sols[0]);
                }
              }
            }

            // 2. Divisibility MCQ strictly 1 valid option
            if (q.trapTag === 'dau_hieu_chia_het' && q.answerType === 'multiple_choice' && q.options) {
              const parseOpt = (o: string) => Number(normalizeNumericInput(o));
              let predicate: ((n: number) => boolean) | null = null;
              if (q.promptText.includes('cả 2 và 9')) predicate = (n) => n % 2 === 0 && n % 9 === 0;
              else if (q.promptText.includes('cả 5 và 9')) predicate = (n) => n % 5 === 0 && n % 9 === 0;
              else if (q.promptText.includes('NHƯNG KHÔNG chia hết cho 9')) predicate = (n) => n % 3 === 0 && n % 9 !== 0;
              else if (q.promptText.includes('cả 2, 3 và 5')) predicate = (n) => n % 2 === 0 && n % 3 === 0 && n % 5 === 0;
              if (predicate) {
                const matching = q.options.filter((o) => predicate!(parseOpt(o)));
                expect(matching).toEqual([q.correctAnswer]);
              }
            }

            // 3. Round-century exact check
            if (q.trapTag === 'nam_tron_tram_the_ki') {
              const yrMatch = q.promptText.match(/Năm\s+(\d{4})/);
              if (yrMatch) {
                const yr = Number(yrMatch[1]);
                const expectedC = Math.ceil(yr / 100);
                if (yr === 1900) expect(q.correctAnswer).toBe('Thế kỉ XIX');
                if (yr === 2000) expect(q.correctAnswer).toBe('Thế kỉ XX');
                if (yr === 1901) expect(q.correctAnswer).toBe('Thế kỉ XX');
                expect(expectedC).toBeGreaterThanOrEqual(15);
              }
            }
          }
        }
      }

      expect(total).toBe(600);
      expect(failures).toEqual([]);
    });
  }
});

describe('Grade 4 Matching Sets (240 sets) & Sorting Grids (240 grids)', () => {
  it('validates 240 Grade 4 Matching sets with BigInt exact strict distinctness and 100-point sums', () => {
    const failures: string[] = [];
    let count6 = 0;
    let count10 = 0;
    let seed = 600_000;

    for (const semester of SEMESTERS) {
      for (const level of LEVELS) {
        for (let i = 0; i < 20; i++) {
          seed++;
          const set = generateMatchingSet({ grade: 4, semester, level, seed });
          const res = validateMatchingSet(set);
          if (!res.valid) {
            failures.push(`[G4 Match ${semester}/${level} #${i}] ${res.errors.join(' | ')}`);
          }
          expect(set.grade).toBe(4);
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
        }
      }
    }

    expect(count6).toBe(60);
    expect(count10).toBe(180);
    expect(failures).toEqual([]);
  });

  it('validates 240 Grade 4 Sorting grids with BigInt strict distinctness & single-dimension invariant', () => {
    const failures: string[] = [];
    let total = 0;
    let seed = 700_000;
    const seenDimensions = new Set<string>();

    for (const semester of SEMESTERS) {
      for (const level of LEVELS) {
        for (let i = 0; i < 20; i++) {
          seed++;
          const set = generateSortingGrid({ grade: 4, semester, level, seed });
          total++;
          const res = validateSortingSet(set);
          if (!res.valid) {
            failures.push(`[G4 Sort ${semester}/${level} #${i}] ${res.errors.join(' | ')}`);
          }
          expect(set.grade).toBe(4);

          if (level === 'truong') {
            expect(set.items.length).toBe(9);
            expect(set.gridCols).toBe(3);
          } else if (level === 'quoc_gia') {
            expect(set.items.length).toBe(16);
            expect(set.gridCols).toBe(4);
          } else {
            expect(set.items.length).toBe(12);
            expect(set.gridCols).toBe(4);
          }

          const dims = new Set(set.items.map((it) => it.dimension));
          expect(dims.size).toBe(1);
          for (const d of dims) {
            if (d) seenDimensions.add(d);
          }
        }
      }
    }

    expect(total).toBe(240);
    expect(seenDimensions.has('fraction')).toBe(true);
    expect(seenDimensions.has('mass')).toBe(true);
    expect(seenDimensions.has('time')).toBe(true);
    expect(seenDimensions.has('area')).toBe(true);
    expect(seenDimensions.has('number')).toBe(true);
    expect(failures).toEqual([]);
  });
});

describe('Grade 4 Game Sets, Practice, Worksheet, Mistake Snapshots, and Guardrails', () => {
  it('generateAdventureSet, generateTreasureSet, and generateMixedFinalSet pass validateQuestion4', () => {
    for (const level of LEVELS) {
      const adv = generateAdventureSet({ grade: 4, semester: 'all', level, seed: 800 + level.length });
      expect(adv.length).toBe(10);
      for (const q of adv) {
        expect(q.grade).toBe(4);
        expect(q.answerType).toBe('multiple_choice');
        expect(validateQuestion4(q).errors).toEqual([]);
      }

      const treas = generateTreasureSet({ grade: 4, semester: 'hk2', level, seed: 900 + level.length });
      expect(treas.length).toBe(10);
      const types = new Set(treas.map((q) => q.answerType));
      expect(types.has('fraction')).toBe(true);
      expect(types.has('number_with_unit')).toBe(true);
      expect(types.has('number_input')).toBe(true);
      for (const q of treas) {
        expect(validateQuestion4(q).errors).toEqual([]);
      }

      const mixed = generateMixedFinalSet({ grade: 4, semester: 'all', level, seed: 1000 + level.length });
      expect(mixed.length).toBe(10);
      expect(mixed.filter((q) => q.answerType === 'multiple_choice').length).toBe(5);
      expect(mixed.filter((q) => q.answerType !== 'multiple_choice').length).toBe(5);
      for (const q of mixed) {
        expect(validateQuestion4(q).errors).toEqual([]);
      }
    }
  });

  it('generatePracticeSet, generateWorksheet, and Grade 4 Mistake Snapshots pass validation', () => {
    const practice = generatePracticeSet({
      grade: 4,
      semester: 'all',
      level: 'tinh',
      count: 16,
      seed: 4444,
    });
    expect(practice.length).toBe(16);
    expect(practice.every((q) => validateQuestion4(q).valid)).toBe(true);

    const cfg: WorksheetConfig = {
      grade: 4,
      title: 'Phiếu ôn luyện Toán 4',
      studentName: 'Minh Quân',
      semester: 'all',
      level: 'huyen',
      topics: [1, 2, 3, 4, 5, 6, 7, 8],
      questionCount: 16,
      includeAnswerKey: true,
      includeVisuals: true,
    };
    const ws = generateWorksheet(cfg, { allowDivisibilityRules: false });
    expect(ws.length).toBe(16);
    expect(ws.every((q) => validateQuestion4(q, { allowDivisibilityRules: false }).valid)).toBe(true);

    const matching = generateMatchingSet({ grade: 4, semester: 'all', level: 'tinh', seed: 5555 });
    for (let i = 0; i < matching.pairs.length; i++) {
      const pair = matching.pairs[i];
      const wrong = matching.pairs[(i + 1) % matching.pairs.length].right.display;
      const snap = createMistakeQuestionFromPair(pair, wrong, 'all', 'tinh', 4);
      expect(validateQuestion4(snap).errors).toEqual([]);
      expect(snap.grade).toBe(4);
      expect(snap.correctAnswer).toBe(pair.right.display);
    }

    const sorting = generateSortingGrid({ grade: 4, semester: 'all', level: 'huyen', seed: 6666 });
    const sorted = [...sorting.items].sort((a, b) =>
      sorting.direction === 'asc' ? compareExactKey(a, b) : compareExactKey(b, a),
    );
    const sortSnap = createMistakeQuestionFromSorting(
      sorted[0],
      sorted[2],
      sorting.direction,
      'all',
      'huyen',
      4,
    );
    expect(validateQuestion4(sortSnap).errors).toEqual([]);
    expect(sortSnap.grade).toBe(4);
    expect(sortSnap.correctAnswer).toBe(sorted[0].display);
  });

  it('validateQuestion4, validateMatchingSet4, and validateSortingSet4 catch invalid inputs', () => {
    const badFrac: Question = {
      id: 'q_bad_frac',
      grade: 4,
      topic: 3,
      semester: 'hk2',
      level: 'truong',
      promptText: 'Rút gọn 4/8',
      highlightKeywords: [],
      answerType: 'fraction',
      correctAnswer: '2/4', // not simplified!
      kidExplanationSteps: ['...'],
      hintText: '...',
    };
    expect(validateQuestion4(badFrac).valid).toBe(false);

    const badLShape: Question = {
      id: 'q_bad_l',
      grade: 4,
      topic: 4,
      semester: 'hk2',
      level: 'tinh',
      promptText: 'Tính diện tích hình chữ L',
      highlightKeywords: [],
      visualPayload: {
        kind: 'rect_composite',
        shape: 'l_shape',
        unit: 'cm',
        totalW: 6,
        totalH: 8,
        cutW: 6, // invalid: totalW <= cutW!
        cutH: 2,
      },
      answerType: 'number_with_unit',
      unit: 'cm²',
      correctAnswer: '36',
      kidExplanationSteps: ['...'],
      hintText: '...',
    };
    expect(validateQuestion4(badLShape).valid).toBe(false);

    const badDiv: Question = {
      id: 'q_bad_div',
      grade: 4,
      topic: 7,
      semester: 'all',
      level: 'huyen',
      promptText: 'Số nào chia hết cho 9?',
      highlightKeywords: [],
      answerType: 'multiple_choice',
      correctAnswer: '18',
      options: ['18', '19', '20', '21'],
      trapTag: 'dau_hieu_chia_het',
      kidExplanationSteps: ['...'],
      hintText: '...',
    };
    expect(validateQuestion4(badDiv, { allowDivisibilityRules: false }).valid).toBe(false);

    // Duplicate exact rational value in matching set (2/4 === 1/2)
    const dupMatch = generateMatchingSet({ grade: 4, semester: 'all', level: 'truong', seed: 111 });
    dupMatch.pairs[0].sortKeyNum = 1;
    dupMatch.pairs[0].sortKeyDen = 2;
    dupMatch.pairs[0].left.sortKeyNum = 1;
    dupMatch.pairs[0].left.sortKeyDen = 2;
    dupMatch.pairs[0].right.sortKeyNum = 1;
    dupMatch.pairs[0].right.sortKeyDen = 2;
    dupMatch.pairs[1].sortKeyNum = 2;
    dupMatch.pairs[1].sortKeyDen = 4;
    dupMatch.pairs[1].left.sortKeyNum = 2;
    dupMatch.pairs[1].left.sortKeyDen = 4;
    dupMatch.pairs[1].right.sortKeyNum = 2;
    dupMatch.pairs[1].right.sortKeyDen = 4;
    expect(validateMatchingSet4(dupMatch).valid).toBe(false);

    // Mixed dimensions in sorting grid
    const mixedSort = generateSortingGrid({ grade: 4, semester: 'all', level: 'truong', seed: 222 });
    mixedSort.items[0].dimension = 'mass';
    mixedSort.items[1].dimension = 'time';
    expect(validateSortingSet4(mixedSort).valid).toBe(false);

    // New Gói D text quality checks in validateQuestion4
    const makeBaseQ = (overrides: Partial<Question>): Question => ({
      id: 'q_test_quality',
      grade: 4,
      topic: 2,
      semester: 'hk2',
      level: 'huyen',
      promptText: 'Tính: 12 + 8 = ?',
      highlightKeywords: [],
      answerType: 'number_input',
      correctAnswer: '20',
      kidExplanationSteps: ['12 + 8 = 20.'],
      hintText: 'Cộng hai số lại.',
      ...overrides,
    });

    expect(validateQuestion4(makeBaseQ({ hintText: 'Cộng thêm ${k}.' })).valid).toBe(false);
    expect(validateQuestion4(makeBaseQ({ promptText: 'Độ dài là 7 cm cm.' })).valid).toBe(false);
    expect(validateQuestion4(makeBaseQ({ kidExplanationSteps: ['0 - 5 = -5.'] })).valid).toBe(false);
    expect(validateQuestion4(makeBaseQ({ promptText: 'Tính 3 * 4 = ?' })).valid).toBe(false);
    expect(
      validateQuestion4(makeBaseQ({ kidExplanationSteps: ['Ta có (4 : 2) / (6 : 2) = 2/3.'] })).valid,
    ).toBe(false);
  });
});

describe('Grade 4 Curriculum Audit Regression Locks (Gói A, B, C, D)', () => {
  const MENTAL_POW10 = new Set([10, 100, 1_000, 10_000, 100_000, 1_000_000]);

  function findTwoDigitMulOrDiv(text: string): string | null {
    // Match `A × B` with Vietnamese space-grouped integers
    const mulRe = /(\d+(?:\s+\d{3})*)\s*×\s*(\d+(?:\s+\d{3})*)/g;
    let m: RegExpExecArray | null;
    while ((m = mulRe.exec(text)) !== null) {
      const a = Number(normalizeNumericInput(m[1]));
      const b = Number(normalizeNumericInput(m[2]));
      if (a >= 10 && b >= 10 && !MENTAL_POW10.has(a) && !MENTAL_POW10.has(b)) {
        return `${m[1]} × ${m[2]}`;
      }
    }
    // Match division `A : B` (requires space before `:` so "Bước 1: 36" and "1×1: 12" are not matched)
    const divRe = /(\d+(?:\s+\d{3})*)\s+:\s+(\d+(?:\s+\d{3})*)/g;
    while ((m = divRe.exec(text)) !== null) {
      const b = Number(normalizeNumericInput(m[2]));
      if (b >= 10 && !MENTAL_POW10.has(b)) {
        return `${m[1]} : ${m[2]}`;
      }
    }
    return null;
  }

  function hasGeneralFraction(q: Question): boolean {
    if (q.topic === 3 || q.answerType === 'fraction') return true;
    if (q.visualPayload?.kind === 'fraction_model' || q.explainVisualPayload?.kind === 'fraction_model') {
      return true;
    }
    // Allow Grade-3 unit time fractions like "1/4 giờ", "1/2 ngày", "1/5 phút" in Topic 5/8
    const stripped = q.promptText.replace(
      /(?:^|[^\d])1\/[2345]\s*(?:giờ|ngày|phút)(?=$|\s|[.,!?:;)])/gi,
      ' ',
    );
    return /\b\d+\/\d+\b/.test(stripped);
  }

  it('Gói A: HK1 has 0 general fractions in T8, Matching, Sorting, Adventure, Treasure, MixedFinal, Practice, Worksheet', () => {
    let seed = 910_000;
    for (const level of LEVELS) {
      for (let i = 0; i < 30; i++) {
        seed++;
        const q8 = generateTopicQuestion(8, {
          grade: 4,
          semester: 'hk1',
          level,
          seed,
          allowDivisibilityRules: i % 2 === 0,
        });
        expect(hasGeneralFraction(q8)).toBe(false);
      }

      for (let i = 0; i < 15; i++) {
        seed++;
        const match = generateMatchingSet({ grade: 4, semester: 'hk1', level, seed });
        expect(validateMatchingSet4(match).errors).toEqual([]);
        for (const p of match.pairs) {
          expect(p.left.subVisual?.kind).not.toBe('fraction_model');
          expect(p.right.subVisual?.kind).not.toBe('fraction_model');
          expect(p.left.display).not.toMatch(/\d+\/\d+/);
          expect(p.right.display).not.toMatch(/\d+\/\d+/);
        }

        const sort = generateSortingGrid({ grade: 4, semester: 'hk1', level, seed });
        expect(validateSortingSet4(sort).errors).toEqual([]);
        for (const item of sort.items) {
          expect(item.dimension).not.toBe('fraction');
          expect(item.display).not.toContain('/');
        }
      }

      const adv = generateAdventureSet({ grade: 4, semester: 'hk1', level, seed: seed + 1 });
      const treas = generateTreasureSet({ grade: 4, semester: 'hk1', level, seed: seed + 2 });
      const mixed = generateMixedFinalSet({ grade: 4, semester: 'hk1', level, seed: seed + 3 });
      const prac = generatePracticeSet({ grade: 4, semester: 'hk1', level, count: 14, seed: seed + 4 });
      const ws = generateWorksheet({
        grade: 4,
        title: 'Phiếu HK1',
        studentName: 'Bé Minh',
        semester: 'hk1',
        level,
        topics: [1, 2, 3, 4, 5, 6], // intentionally includes Topic 3 to verify HK1 filter!
        questionCount: 14,
        includeAnswerKey: true,
        includeVisuals: true,
      });

      for (const q of [...adv, ...treas, ...mixed, ...prac, ...ws]) {
        expect(hasGeneralFraction(q)).toBe(false);
      }
    }
  });

  it('Gói A: HK1 has 0 two-digit × two-digit or division by two-digit across T2, T4, T6, T7, T8, Matching', () => {
    const violations: string[] = [];
    let seed = 920_000;

    for (const topic of [2, 4, 6, 7, 8] as TopicId[]) {
      for (const level of LEVELS) {
        for (let i = 0; i < 40; i++) {
          seed++;
          const q = generateTopicQuestion(topic, {
            grade: 4,
            semester: 'hk1',
            level,
            seed,
            allowDivisibilityRules: false,
          });
          const texts = [q.promptText, ...q.kidExplanationSteps];
          for (const t of texts) {
            const bad = findTwoDigitMulOrDiv(t);
            if (bad) {
              violations.push(`[T${topic}/${level}] ${bad} in "${t}"`);
            }
          }
        }
      }
    }

    for (const level of LEVELS) {
      for (let i = 0; i < 20; i++) {
        seed++;
        const match = generateMatchingSet({ grade: 4, semester: 'hk1', level, seed });
        for (const p of match.pairs) {
          for (const t of [p.left.display, p.right.display, p.explainText]) {
            const bad = findTwoDigitMulOrDiv(t);
            if (bad) {
              violations.push(`[Matching/${level}] ${bad} in "${t}"`);
            }
          }
        }
      }
    }

    expect(violations).toEqual([]);
  });

  it('Gói B: createMistakeQuestionFromPair4 has EXACTLY 1 mathematically equivalent option across 200 samples & no visual placeholders', () => {
    const normalizeComparable = (opt: string): { kind: string; num: number; den: number } | null => {
      const s = opt.trim();
      if (/^\d+\/\d+$/.test(s)) {
        const p = parseFractionInput(s);
        if (p.ok && p.fraction) {
          const simp = simplify(p.fraction);
          return { kind: 'frac', num: simp.num, den: simp.den };
        }
      }
      const massM = s.match(/^(\d+(?:\s+\d{3})*)\s*(kg|g|tấn|tạ|yến)$/i);
      if (massM) {
        const mult: Record<string, number> = { tấn: 1_000_000, tạ: 100_000, yến: 10_000, kg: 1_000, g: 1 };
        return { kind: 'mass', num: Number(normalizeNumericInput(massM[1])) * mult[massM[2].toLowerCase()], den: 1 };
      }
      const norm = normalizeNumericInput(s);
      if (/^\d+$/.test(norm)) {
        return { kind: 'num', num: Number(norm), den: 1 };
      }
      return null;
    };

    const isEquiv = (a: string, b: string): boolean => {
      if (a.trim() === b.trim()) return true;
      const ka = normalizeComparable(a);
      const kb = normalizeComparable(b);
      if (!ka || !kb) return false;
      if (ka.kind === kb.kind || (ka.kind === 'frac' && kb.kind === 'num') || (ka.kind === 'num' && kb.kind === 'frac')) {
        return compareFrac({ num: ka.num, den: ka.den }, { num: kb.num, den: kb.den }) === 0;
      }
      return false;
    };

    // 1. Direct regression for B9: 5/10 <-> 1/2 with empty/equivalent wrongCardDisplay
    const halfPair = {
      pairId: 'p_half',
      numericValue: 0.5,
      sortKeyNum: 1,
      sortKeyDen: 2,
      left: { id: 'l1', pairId: 'p_half', display: '5/10', numericValue: 0.5, sortKeyNum: 1, sortKeyDen: 2 },
      right: { id: 'r1', pairId: 'p_half', display: '1/2', numericValue: 0.5, sortKeyNum: 1, sortKeyDen: 2 },
      explainText: 'Rút gọn 5/10 = 1/2.',
    };
    for (let i = 0; i < 40; i++) {
      const q = createMistakeQuestionFromPair(halfPair, i % 2 === 0 ? '' : '2/4', 'hk2', 'huyen', 4);
      expect(validateQuestion4(q).errors).toEqual([]);
      const matching = (q.options ?? []).filter((o) => isEquiv(o, q.correctAnswer));
      expect(matching).toEqual(['1/2']);
    }

    // 2. Direct regression for unit equivalence: 2 kg vs 2 000 g
    const massPair = {
      pairId: 'p_mass',
      numericValue: 2000,
      sortKeyNum: 2000,
      sortKeyDen: 1,
      left: { id: 'l2', pairId: 'p_mass', display: '2 kg', numericValue: 2000, sortKeyNum: 2000, sortKeyDen: 1 },
      right: { id: 'r2', pairId: 'p_mass', display: '2 000 g', numericValue: 2000, sortKeyNum: 2000, sortKeyDen: 1 },
      explainText: '2 kg = 2 000 g.',
    };
    const qMass = createMistakeQuestionFromPair(massPair, '2 kg', 'hk1', 'truong', 4);
    expect((qMass.options ?? []).filter((o) => isEquiv(o, qMass.correctAnswer))).toEqual(['2 000 g']);

    // 3. 200 samples from real generated matching sets
    let checked = 0;
    let seed = 930_000;
    while (checked < 200) {
      seed++;
      const sem = SEMESTERS[seed % 3];
      const lvl = LEVELS[seed % 4];
      const set = generateMatchingSet({ grade: 4, semester: sem, level: lvl, seed });
      for (let i = 0; i < set.pairs.length && checked < 200; i++) {
        const pair = set.pairs[i];
        const wrong = i % 3 === 0 ? 'Hình phân số (1)' : set.pairs[(i + 1) % set.pairs.length].right.display;
        const snap = createMistakeQuestionFromPair(pair, wrong, sem, lvl, 4);
        checked++;
        expect(validateQuestion4(snap).errors).toEqual([]);
        const matching = (snap.options ?? []).filter((o) => isEquiv(o, snap.correctAnswer));
        expect(matching.length).toBe(1);
        for (const text of [snap.promptText, ...(snap.options ?? []), ...snap.kidExplanationSteps]) {
          expect(text).not.toMatch(/Hình\s+(phân số|góc)\s*\(\d+\)/i);
        }
      }
    }
    expect(checked).toBe(200);
  });

  it('Gói B: createMistakeQuestionFromSorting4 assigns accurate topic by dimension', () => {
    const expectedTopicByDim: Record<string, TopicId> = {
      fraction: 3,
      mass: 5,
      time: 5,
      area: 5,
      number: 1,
    };
    const seen = new Set<string>();
    for (let seed = 940_000; seed < 940_100; seed++) {
      const grid = generateSortingGrid({ grade: 4, semester: 'all', level: 'huyen', seed });
      const dim = grid.items[0].dimension!;
      seen.add(dim);
      const sorted = [...grid.items].sort((a, b) =>
        grid.direction === 'asc' ? compareExactKey(a, b) : compareExactKey(b, a),
      );
      const snap = createMistakeQuestionFromSorting(sorted[0], sorted[1], grid.direction, 'all', 'huyen', 4);
      expect(snap.topic).toBe(expectedTopicByDim[dim]);
    }
    expect(seen.size).toBe(5);
  });

  it('Gói C & D: zero forbidden terms, zero dangling units, enrichment gated at truong, and HK1 + allowDivisibilityRules=false stability', () => {
    let seed = 950_000;

    // Scan all 8 topics across semesters & levels
    for (const topic of TOPICS) {
      for (const semester of SEMESTERS) {
        for (const level of LEVELS) {
          for (let i = 0; i < 20; i++) {
            seed++;
            const q = generateTopicQuestion(topic, {
              grade: 4,
              semester,
              level,
              seed,
              allowDivisibilityRules: true,
            });
            const allText = [q.promptText, q.hintText, ...(q.options ?? []), ...q.kidExplanationSteps].join('\n');
            expect(allText).not.toContain('${');
            expect(allText).not.toContain('ước chung lớn nhất');
            expect(allText).not.toContain('Hình thang vuông');
            expect(q.promptText).not.toMatch(/bằng:\s*(kg|g|phút|giây|giờ|dm²|cm²|m²|mm²)$/i);
            if (q.trapTag === 'nam_tron_tram_the_ki') {
              expect(allText).not.toContain('phần trăm');
            }
          }
        }
      }
    }

    // Enrichment strictly gated off at level='truong'
    for (let i = 0; i < 80; i++) {
      seed++;
      const q4 = generateTopicQuestion(4, { grade: 4, semester: 'hk2', level: 'truong', seed });
      if (q4.visualPayload?.kind === 'rect_composite') {
        expect(['parallelogram', 'rhombus', 'l_shape']).not.toContain(q4.visualPayload.shape);
      }

      const q7 = generateTopicQuestion(7, {
        grade: 4,
        semester: 'all',
        level: 'truong',
        seed,
        allowDivisibilityRules: true,
      });
      expect(q7.trapTag).not.toBe('dau_hieu_chia_het');
      expect(q7.trapTag).not.toBe('trong_cay_hai_dau');
      expect(q7.promptText).not.toMatch(/đánh số trang|CHỮ SỐ TẬN CÙNG|chữ số tận cùng|vừa gà vừa thỏ|tính tổng của dãy số/i);

      const q8 = generateTopicQuestion(8, {
        grade: 4,
        semester: 'all',
        level: 'truong',
        seed,
        allowDivisibilityRules: true,
      });
      expect(q8.trapTag).not.toBe('dau_hieu_chia_het');
      expect(q8.trapTag).not.toBe('trong_cay_hai_dau');
    }

    // Large sample HK1 + allowDivisibilityRules=false for T7 & T8 never exhausts pool or leaks divisibility
    for (const level of LEVELS) {
      for (let i = 0; i < 50; i++) {
        seed++;
        const q7 = generateTopicQuestion(7, {
          grade: 4,
          semester: 'hk1',
          level,
          seed,
          allowDivisibilityRules: false,
        });
        const q8 = generateTopicQuestion(8, {
          grade: 4,
          semester: 'hk1',
          level,
          seed,
          allowDivisibilityRules: false,
        });
        expect(validateQuestion4(q7, { allowDivisibilityRules: false }).errors).toEqual([]);
        expect(validateQuestion4(q8, { allowDivisibilityRules: false }).errors).toEqual([]);
      }
    }
  });
});
