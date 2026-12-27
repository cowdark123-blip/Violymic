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
  });
});
