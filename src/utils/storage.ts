import {
  mergeIntoRecentHistory,
  RECENT_EXACT_LIMIT,
  RECENT_SKELETON_LIMIT,
  RECENT_TEMPLATE_LIMIT,
} from '../generators/diversity';
import { DAILY_MISSION_REWARD } from './gamification';
import type {
  AccessoryId,
  AppState,
  AppStateV1,
  Grade,
  GradeState,
  Level,
  MascotId,
  MistakeRecord,
  MockExamResult,
  PaperThemeId,
  ParentSettings,
  Question,
  RecentQuestionHistory,
  Semester,
  TopicId,
  TopicStat,
  TopicTimingEntry,
} from '../types';

export const STORAGE_KEY_V1 = 'violympic_toan1_state_v1';
export const EXTRA_PREFS_KEY_V1 = 'violympic_toan1_extra_prefs_v1';
export const STORAGE_KEY = 'violympic_toan_state_v2';
export const SCHEMA_VERSION = 2 as const;
const MAX_TOP_EXAMS = 5;

const ALL_TOPICS: TopicId[] = [1, 2, 3, 4, 5, 6, 7, 8];
const VALID_GRADES = new Set<Grade>([1, 4]);
const VALID_SEMESTERS = new Set<Semester>(['hk1', 'hk2', 'all']);
const VALID_LEVELS = new Set<Level>(['truong', 'huyen', 'tinh', 'quoc_gia']);
const VALID_MASCOTS = new Set<MascotId>(['tho_bong', 'cu_meo', 'gau_nho']);
const VALID_ACCESSORIES = new Set<AccessoryId>(['none', 'crown', 'glasses', 'bow', 'cape']);
const VALID_PAPERS = new Set<PaperThemeId>(['warm_cream', 'mint_breeze', 'sky_cloud']);

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getPreviousDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) - 1);
  return getLocalDateKey(dt);
}

export function createEmptyTopicStats(): Record<TopicId, TopicStat> {
  return {
    1: { topic: 1, attempted: 0, correct: 0, bestStreak: 0, lastPracticedAt: null },
    2: { topic: 2, attempted: 0, correct: 0, bestStreak: 0, lastPracticedAt: null },
    3: { topic: 3, attempted: 0, correct: 0, bestStreak: 0, lastPracticedAt: null },
    4: { topic: 4, attempted: 0, correct: 0, bestStreak: 0, lastPracticedAt: null },
    5: { topic: 5, attempted: 0, correct: 0, bestStreak: 0, lastPracticedAt: null },
    6: { topic: 6, attempted: 0, correct: 0, bestStreak: 0, lastPracticedAt: null },
    7: { topic: 7, attempted: 0, correct: 0, bestStreak: 0, lastPracticedAt: null },
    8: { topic: 8, attempted: 0, correct: 0, bestStreak: 0, lastPracticedAt: null },
  };
}

export function createEmptyTopicTiming(): Record<TopicId, TopicTimingEntry> {
  return {
    1: { totalSeconds: 0, count: 0 },
    2: { totalSeconds: 0, count: 0 },
    3: { totalSeconds: 0, count: 0 },
    4: { totalSeconds: 0, count: 0 },
    5: { totalSeconds: 0, count: 0 },
    6: { totalSeconds: 0, count: 0 },
    7: { totalSeconds: 0, count: 0 },
    8: { totalSeconds: 0, count: 0 },
  };
}

export function createEmptyRecentHistory(): RecentQuestionHistory {
  return {
    exactFingerprints: [],
    skeletonKeys: [],
    templateIds: [],
  };
}

export function createDefaultGradeState(grade: Grade, now = Date.now()): GradeState {
  const todayKey = getLocalDateKey(new Date(now));
  const isGrade4 = grade === 4;

  const settings: ParentSettings = {
    childName: isGrade4 ? 'Chiến Binh Toán 4' : 'Bé Yêu Toán',
    soundEnabled: true,
    ttsEnabled: !isGrade4, // Default true for Grade 1, false for Grade 4
    defaultSemester: 'all',
    defaultLevel: 'truong',
    dailyGoalQuestions: 10,
    showTimerInPractice: false,
    reducedMotionOverride: false,
    highlightKeywords: true,
    allowCarryOver10: false,
    allowDivisibilityRules: true,
    requireSimplifiedFraction: true,
    maxMistakesExam: 3,
    examMinutes: isGrade4 ? 30 : 20,
    enableTimer: true,
  };

  return {
    grade,
    settings,
    progress: {
      coins: 0,
      stars: 0,
      totalAnswered: 0,
      totalCorrect: 0,
      currentStreakDays: 0,
      bestStreakDays: 0,
      lastActiveDate: null,
      selectedMascot: isGrade4 ? 'cu_meo' : 'tho_bong',
      selectedAccessory: 'none',
      selectedPaper: 'warm_cream',
      unlockedStickers: [],
      unlockedAccessories: ['none'],
      unlockedPapers: ['warm_cream'],
    },
    dailyMission: {
      dateKey: todayKey,
      questionsCompleted: 0,
      goalQuestions: 10,
      rewardClaimed: false,
    },
    topicStats: createEmptyTopicStats(),
    topicTiming: createEmptyTopicTiming(),
    mistakes: [],
    examHistory: [],
    recentHistory: createEmptyRecentHistory(),
    updatedAt: now,
  };
}

export function createDefaultState(now = Date.now()): AppState {
  return {
    schemaVersion: SCHEMA_VERSION,
    activeGrade: 1,
    byGrade: {
      1: createDefaultGradeState(1, now),
      4: createDefaultGradeState(4, now),
    },
    updatedAt: now,
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isValidMistakeRecord(item: unknown): item is MistakeRecord {
  if (!isRecord(item)) return false;
  if (typeof item.id !== 'string' || !item.id) return false;
  if (!isRecord(item.questionSnapshot)) return false;
  const q = item.questionSnapshot;
  if (
    typeof q.id !== 'string' ||
    typeof q.promptText !== 'string' ||
    typeof q.correctAnswer !== 'string' ||
    typeof q.topic !== 'number' ||
    !ALL_TOPICS.includes(q.topic as TopicId)
  ) {
    return false;
  }
  return (
    typeof item.wrongAnswer === 'string' &&
    typeof item.wrongCount === 'number' &&
    typeof item.consecutiveCorrect === 'number' &&
    typeof item.graduated === 'boolean' &&
    typeof item.createdAt === 'number' &&
    typeof item.lastWrongAt === 'number' &&
    typeof item.nextReviewAt === 'number'
  );
}

function isValidExamResult(item: unknown): item is MockExamResult {
  if (!isRecord(item)) return false;
  return (
    typeof item.id === 'string' &&
    VALID_LEVELS.has(item.level as Level) &&
    VALID_SEMESTERS.has(item.semester as Semester) &&
    typeof item.totalScore === 'number' &&
    typeof item.maxScore === 'number' &&
    typeof item.elapsedSeconds === 'number' &&
    typeof item.completedAt === 'number' &&
    typeof item.medalTitle === 'string' &&
    Array.isArray(item.rounds)
  );
}

function normalizeExamMinutes(val: unknown, grade: Grade): 15 | 20 | 30 | 40 {
  if (grade === 4) {
    if (val === 20 || val === 30 || val === 40) return val;
    return 30;
  }
  if (val === 15 || val === 20 || val === 30) return val;
  return 20;
}

function normalizeTopicTiming(raw: unknown): Record<TopicId, TopicTimingEntry> {
  const timing = createEmptyTopicTiming();
  if (!isRecord(raw)) return timing;
  for (const id of ALL_TOPICS) {
    const entry = raw[String(id)];
    if (isRecord(entry) && typeof entry.totalSeconds === 'number' && typeof entry.count === 'number') {
      timing[id] = {
        totalSeconds: Math.max(0, entry.totalSeconds),
        count: Math.max(0, Math.floor(entry.count)),
      };
    }
  }
  return timing;
}

function normalizeRecentHistory(raw: unknown): RecentQuestionHistory {
  if (!isRecord(raw)) return createEmptyRecentHistory();
  const filterStrings = (val: unknown, cap: number): string[] => {
    if (!Array.isArray(val)) return [];
    const filtered = val.filter((item): item is string => typeof item === 'string' && item.length > 0);
    return filtered.length > cap ? filtered.slice(filtered.length - cap) : filtered;
  };
  const lastSortDirection =
    raw.lastSortDirection === 'asc' || raw.lastSortDirection === 'desc'
      ? raw.lastSortDirection
      : undefined;
  return {
    exactFingerprints: filterStrings(raw.exactFingerprints, RECENT_EXACT_LIMIT),
    skeletonKeys: filterStrings(raw.skeletonKeys, RECENT_SKELETON_LIMIT),
    templateIds: filterStrings(raw.templateIds, RECENT_TEMPLATE_LIMIT),
    ...(lastSortDirection ? { lastSortDirection } : {}),
  };
}

function normalizeGradeState(
  raw: unknown,
  grade: Grade,
  legacyExtraRaw?: unknown,
): { ok: true; gradeState: GradeState } | { ok: false; error: string } {
  if (!isRecord(raw)) {
    return { ok: false, error: `Dữ liệu khối Lớp ${grade} không đúng định dạng.` };
  }
  if (!isRecord(raw.settings) || !isRecord(raw.progress) || !isRecord(raw.topicStats)) {
    return { ok: false, error: `Thiếu cài đặt, tiến độ hoặc thống kê Lớp ${grade}.` };
  }
  if (!Array.isArray(raw.mistakes) || !Array.isArray(raw.examHistory)) {
    return { ok: false, error: `Danh sách lỗi sai hoặc lịch sử thi Lớp ${grade} không hợp lệ.` };
  }

  const defaults = createDefaultGradeState(grade);
  const s = raw.settings;
  const p = raw.progress;
  const extra = isRecord(legacyExtraRaw) ? legacyExtraRaw : {};

  const dailyGoalQuestions =
    typeof s.dailyGoalQuestions === 'number' && s.dailyGoalQuestions >= 3 && s.dailyGoalQuestions <= 50
      ? Math.round(s.dailyGoalQuestions)
      : defaults.settings.dailyGoalQuestions;

  const settings: ParentSettings = {
    childName:
      typeof s.childName === 'string' && s.childName.trim()
        ? s.childName.trim().slice(0, 40)
        : defaults.settings.childName,
    soundEnabled:
      typeof s.soundEnabled === 'boolean' ? s.soundEnabled : defaults.settings.soundEnabled,
    ttsEnabled: typeof s.ttsEnabled === 'boolean' ? s.ttsEnabled : defaults.settings.ttsEnabled,
    defaultSemester: VALID_SEMESTERS.has(s.defaultSemester as Semester)
      ? (s.defaultSemester as Semester)
      : defaults.settings.defaultSemester,
    defaultLevel: VALID_LEVELS.has(s.defaultLevel as Level)
      ? (s.defaultLevel as Level)
      : defaults.settings.defaultLevel,
    dailyGoalQuestions,
    showTimerInPractice:
      typeof s.showTimerInPractice === 'boolean'
        ? s.showTimerInPractice
        : defaults.settings.showTimerInPractice,
    reducedMotionOverride:
      typeof s.reducedMotionOverride === 'boolean'
        ? s.reducedMotionOverride
        : defaults.settings.reducedMotionOverride,
    highlightKeywords:
      typeof s.highlightKeywords === 'boolean'
        ? s.highlightKeywords
        : typeof extra.highlightKeywords === 'boolean'
          ? extra.highlightKeywords
          : defaults.settings.highlightKeywords,
    allowCarryOver10:
      typeof s.allowCarryOver10 === 'boolean'
        ? s.allowCarryOver10
        : typeof extra.allowCarryOver10 === 'boolean'
          ? extra.allowCarryOver10
          : defaults.settings.allowCarryOver10,
    allowDivisibilityRules:
      typeof s.allowDivisibilityRules === 'boolean'
        ? s.allowDivisibilityRules
        : defaults.settings.allowDivisibilityRules,
    requireSimplifiedFraction:
      typeof s.requireSimplifiedFraction === 'boolean'
        ? s.requireSimplifiedFraction
        : defaults.settings.requireSimplifiedFraction,
    maxMistakesExam:
      s.maxMistakesExam === 5 || extra.maxMistakesExam === 5 ? 5 : 3,
    examMinutes: normalizeExamMinutes(
      s.examMinutes !== undefined ? s.examMinutes : extra.examMinutes,
      grade,
    ),
    enableTimer:
      typeof s.enableTimer === 'boolean'
        ? s.enableTimer
        : typeof extra.enableTimer === 'boolean'
          ? extra.enableTimer
          : defaults.settings.enableTimer,
  };

  const unlockedAccessories: AccessoryId[] = Array.isArray(p.unlockedAccessories)
    ? Array.from(
        new Set<AccessoryId>([
          'none',
          ...p.unlockedAccessories.filter((id): id is AccessoryId =>
            VALID_ACCESSORIES.has(id as AccessoryId),
          ),
        ]),
      )
    : ['none'];

  const unlockedPapers: PaperThemeId[] = Array.isArray(p.unlockedPapers)
    ? Array.from(
        new Set<PaperThemeId>([
          'warm_cream',
          ...p.unlockedPapers.filter((id): id is PaperThemeId =>
            VALID_PAPERS.has(id as PaperThemeId),
          ),
        ]),
      )
    : ['warm_cream'];

  const unlockedStickers: string[] = Array.isArray(p.unlockedStickers)
    ? Array.from(new Set(p.unlockedStickers.filter((id): id is string => typeof id === 'string')))
    : [];

  const progress: GradeState['progress'] = {
    coins: typeof p.coins === 'number' && p.coins >= 0 ? Math.floor(p.coins) : 0,
    stars: typeof p.stars === 'number' && p.stars >= 0 ? Math.floor(p.stars) : 0,
    totalAnswered:
      typeof p.totalAnswered === 'number' && p.totalAnswered >= 0 ? Math.floor(p.totalAnswered) : 0,
    totalCorrect:
      typeof p.totalCorrect === 'number' && p.totalCorrect >= 0 ? Math.floor(p.totalCorrect) : 0,
    currentStreakDays:
      typeof p.currentStreakDays === 'number' && p.currentStreakDays >= 0
        ? Math.floor(p.currentStreakDays)
        : 0,
    bestStreakDays:
      typeof p.bestStreakDays === 'number' && p.bestStreakDays >= 0
        ? Math.floor(p.bestStreakDays)
        : 0,
    lastActiveDate: typeof p.lastActiveDate === 'string' ? p.lastActiveDate : null,
    selectedMascot: VALID_MASCOTS.has(p.selectedMascot as MascotId)
      ? (p.selectedMascot as MascotId)
      : defaults.progress.selectedMascot,
    selectedAccessory: VALID_ACCESSORIES.has(p.selectedAccessory as AccessoryId)
      ? (p.selectedAccessory as AccessoryId)
      : 'none',
    selectedPaper: VALID_PAPERS.has(p.selectedPaper as PaperThemeId)
      ? (p.selectedPaper as PaperThemeId)
      : 'warm_cream',
    unlockedStickers,
    unlockedAccessories,
    unlockedPapers,
  };

  const topicStats = createEmptyTopicStats();
  for (const topicId of ALL_TOPICS) {
    const rawStat = raw.topicStats[String(topicId)];
    if (isRecord(rawStat)) {
      topicStats[topicId] = {
        topic: topicId,
        attempted:
          typeof rawStat.attempted === 'number' && rawStat.attempted >= 0
            ? Math.floor(rawStat.attempted)
            : 0,
        correct:
          typeof rawStat.correct === 'number' && rawStat.correct >= 0
            ? Math.floor(rawStat.correct)
            : 0,
        bestStreak:
          typeof rawStat.bestStreak === 'number' && rawStat.bestStreak >= 0
            ? Math.floor(rawStat.bestStreak)
            : 0,
        lastPracticedAt: typeof rawStat.lastPracticedAt === 'number' ? rawStat.lastPracticedAt : null,
      };
    }
  }

  const topicTiming = normalizeTopicTiming(
    raw.topicTiming !== undefined ? raw.topicTiming : extra.topicTiming,
  );

  for (const m of raw.mistakes) {
    if (!isValidMistakeRecord(m)) {
      return { ok: false, error: 'Có bản ghi lỗi sai bị thiếu dữ liệu câu hỏi.' };
    }
  }

  for (const ex of raw.examHistory) {
    if (!isValidExamResult(ex)) {
      return { ok: false, error: 'Có bản ghi kết quả thi thử không hợp lệ.' };
    }
  }

  const todayKey = getLocalDateKey();
  const rawMission = isRecord(raw.dailyMission) ? raw.dailyMission : null;
  const missionMatchesToday = rawMission && rawMission.dateKey === todayKey;

  const dailyMission: GradeState['dailyMission'] = missionMatchesToday
    ? {
        dateKey: todayKey,
        questionsCompleted:
          typeof rawMission.questionsCompleted === 'number' && rawMission.questionsCompleted >= 0
            ? Math.floor(rawMission.questionsCompleted)
            : 0,
        goalQuestions: dailyGoalQuestions,
        rewardClaimed: typeof rawMission.rewardClaimed === 'boolean' ? rawMission.rewardClaimed : false,
      }
    : {
        dateKey: todayKey,
        questionsCompleted: 0,
        goalQuestions: dailyGoalQuestions,
        rewardClaimed: false,
      };

  const normalizedMistakes = (raw.mistakes as MistakeRecord[]).map((m) => ({
    ...m,
    grade: m.grade ?? grade,
    questionSnapshot: {
      ...m.questionSnapshot,
      grade: m.questionSnapshot.grade ?? grade,
    },
  }));

  const normalizedExams = sortTopExams(
    (raw.examHistory as MockExamResult[]).map((ex) => ({
      ...ex,
      grade: ex.grade ?? grade,
    })),
  );

  return {
    ok: true,
    gradeState: {
      grade,
      settings,
      progress,
      dailyMission,
      topicStats,
      topicTiming,
      mistakes: normalizedMistakes,
      examHistory: normalizedExams,
      recentHistory: normalizeRecentHistory(raw.recentHistory),
      updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : Date.now(),
    },
  };
}

/**
 * Pure v1 -> v2 migrator:
 * - Preserves all Grade 1 progress, coins, stickers, history, mistakes, settings.
 * - Safely tolerates missing or corrupted legacyExtraPrefsRaw without losing v1 state.
 * - Initializes Grade 4 cleanly with Grade 4 defaults (ttsEnabled: false, examMinutes: 30).
 */
export function migrateV1ToV2(
  rawV1: unknown,
  legacyExtraPrefsRaw?: string | Record<string, unknown> | null,
): { ok: true; state: AppState } | { ok: false; error: string } {
  let parsedExtra: unknown = undefined;
  if (typeof legacyExtraPrefsRaw === 'string') {
    try {
      parsedExtra = JSON.parse(legacyExtraPrefsRaw);
    } catch {
      // Corrupted extra_prefs v1 must never block migrating state v1
      parsedExtra = undefined;
    }
  } else if (isRecord(legacyExtraPrefsRaw)) {
    parsedExtra = legacyExtraPrefsRaw;
  }

  const normalizedG1 = normalizeGradeState(rawV1 as AppStateV1, 1, parsedExtra);
  if (!normalizedG1.ok) {
    return normalizedG1;
  }

  const now = Date.now();
  return {
    ok: true,
    state: {
      schemaVersion: SCHEMA_VERSION,
      activeGrade: 1,
      byGrade: {
        1: normalizedG1.gradeState,
        4: createDefaultGradeState(4, now),
      },
      updatedAt: now,
    },
  };
}

function normalizeAndValidateState(
  raw: unknown,
  legacyExtraPrefsRaw?: string | Record<string, unknown> | null,
): { ok: true; state: AppState } | { ok: false; error: string } {
  if (!isRecord(raw)) {
    return { ok: false, error: 'Dữ liệu không đúng định dạng đối tượng JSON.' };
  }

  if (raw.schemaVersion === 1) {
    return migrateV1ToV2(raw, legacyExtraPrefsRaw);
  }

  if (raw.schemaVersion !== SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Phiên bản dữ liệu không hỗ trợ (hỗ trợ schemaVersion 1 hoặc ${SCHEMA_VERSION}).`,
    };
  }

  if (!isRecord(raw.byGrade)) {
    return { ok: false, error: 'Thiếu dữ liệu theo khối lớp (byGrade).' };
  }

  const rawG1 = raw.byGrade['1'];
  const rawG4 = raw.byGrade['4'];

  const g1 = rawG1
    ? normalizeGradeState(rawG1, 1)
    : { ok: true as const, gradeState: createDefaultGradeState(1) };
  if (!g1.ok) return g1;

  const g4 = rawG4
    ? normalizeGradeState(rawG4, 4)
    : { ok: true as const, gradeState: createDefaultGradeState(4) };
  if (!g4.ok) return g4;

  const activeGrade: Grade = VALID_GRADES.has(raw.activeGrade as Grade)
    ? (raw.activeGrade as Grade)
    : 1;

  return {
    ok: true,
    state: {
      schemaVersion: SCHEMA_VERSION,
      activeGrade,
      byGrade: {
        1: g1.gradeState,
        4: g4.gradeState,
      },
      updatedAt: typeof raw.updatedAt === 'number' ? raw.updatedAt : Date.now(),
    },
  };
}

export function sortTopExams(results: MockExamResult[]): MockExamResult[] {
  return [...results]
    .sort((a, b) => {
      if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
      if (a.elapsedSeconds !== b.elapsedSeconds) return a.elapsedSeconds - b.elapsedSeconds;
      return b.completedAt - a.completedAt;
    })
    .slice(0, MAX_TOP_EXAMS);
}

/**
 * Loads v2 state from localStorage. If v2 key is absent, transparently migrates
 * legacy v1 keys (`violympic_toan1_state_v1` + `violympic_toan1_extra_prefs_v1`)
 * into `byGrade[1]` and saves v2 WITHOUT deleting the two old v1 keys (kept as backup).
 */
export function loadAppState(): AppState {
  if (typeof window === 'undefined' || !('localStorage' in window)) {
    return createDefaultState();
  }

  try {
    const rawV2 = window.localStorage.getItem(STORAGE_KEY);
    if (rawV2) {
      const parsed: unknown = JSON.parse(rawV2);
      const validated = normalizeAndValidateState(parsed);
      if (validated.ok) return validated.state;
    }

    const rawV1 = window.localStorage.getItem(STORAGE_KEY_V1);
    if (rawV1) {
      const parsedV1: unknown = JSON.parse(rawV1);
      const rawExtra = window.localStorage.getItem(EXTRA_PREFS_KEY_V1);
      const migrated = migrateV1ToV2(parsedV1, rawExtra);
      if (migrated.ok) {
        // Persist v2; deliberately DO NOT remove STORAGE_KEY_V1 or EXTRA_PREFS_KEY_V1
        saveAppState(migrated.state);
        return migrated.state;
      }
    }

    return createDefaultState();
  } catch {
    return createDefaultState();
  }
}

export function saveAppState(state: AppState): boolean {
  if (typeof window === 'undefined' || !('localStorage' in window)) {
    return false;
  }

  try {
    const payload: AppState = {
      ...state,
      schemaVersion: SCHEMA_VERSION,
      updatedAt: Date.now(),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    return true;
  } catch {
    return false;
  }
}

export function exportAppStateJson(state: AppState): string {
  return JSON.stringify(
    {
      ...state,
      schemaVersion: SCHEMA_VERSION,
    },
    null,
    2,
  );
}

export function importAppStateJson(
  rawJson: string,
): { ok: true; state: AppState; migratedFromV1?: boolean } | { ok: false; error: string } {
  try {
    const parsed: unknown = JSON.parse(rawJson);
    const isV1 = isRecord(parsed) && parsed.schemaVersion === 1;
    const validated = normalizeAndValidateState(parsed);
    if (!validated.ok) return validated;
    saveAppState(validated.state);
    return { ...validated, migratedFromV1: isV1 };
  } catch {
    return { ok: false, error: 'Tệp sao lưu không phải là JSON hợp lệ.' };
  }
}

export function resetAppState(): AppState {
  const fresh = createDefaultState();
  saveAppState(fresh);
  return fresh;
}

export function resetGradeState(state: AppState, grade: Grade): AppState {
  const next: AppState = {
    ...state,
    byGrade: {
      ...state.byGrade,
      [grade]: createDefaultGradeState(grade),
    },
    updatedAt: Date.now(),
  };
  saveAppState(next);
  return next;
}

export function getActiveGradeState(state: AppState): GradeState {
  return state.byGrade[state.activeGrade];
}

export function updateGradeState(
  state: AppState,
  grade: Grade,
  updater: (prev: GradeState) => GradeState,
): AppState {
  const updated = updater(state.byGrade[grade]);
  return {
    ...state,
    byGrade: {
      ...state.byGrade,
      [grade]: {
        ...updated,
        grade,
        updatedAt: Date.now(),
      },
    },
    updatedAt: Date.now(),
  };
}

export function recordTopicAttempt(
  state: AppState,
  topic: TopicId,
  isCorrect: boolean,
  currentRunStreak = 0,
  now = Date.now(),
  grade: Grade = state.activeGrade,
): AppState {
  return updateGradeState(state, grade, (gs) => {
    const prev = gs.topicStats[topic];
    const nextStat: TopicStat = {
      topic,
      attempted: prev.attempted + 1,
      correct: prev.correct + (isCorrect ? 1 : 0),
      bestStreak: Math.max(prev.bestStreak, isCorrect ? Math.max(1, currentRunStreak) : 0),
      lastPracticedAt: now,
    };

    return {
      ...gs,
      progress: {
        ...gs.progress,
        totalAnswered: gs.progress.totalAnswered + 1,
        totalCorrect: gs.progress.totalCorrect + (isCorrect ? 1 : 0),
      },
      topicStats: {
        ...gs.topicStats,
        [topic]: nextStat,
      },
      updatedAt: now,
    };
  });
}

export function recordTopicTiming(
  state: AppState,
  topic: TopicId,
  elapsedSeconds: number,
  grade: Grade = state.activeGrade,
): AppState {
  return updateGradeState(state, grade, (gs) => {
    const prev = gs.topicTiming[topic];
    return {
      ...gs,
      topicTiming: {
        ...gs.topicTiming,
        [topic]: {
          totalSeconds: prev.totalSeconds + Math.max(1, elapsedSeconds),
          count: prev.count + 1,
        },
      },
    };
  });
}

export function addExamResult(
  state: AppState,
  result: MockExamResult,
  grade: Grade = result.grade ?? state.activeGrade,
): AppState {
  return updateGradeState(state, grade, (gs) => ({
    ...gs,
    examHistory: sortTopExams([{ ...result, grade }, ...gs.examHistory]),
  }));
}

export function updateDailyMissionAndStreak(
  state: AppState,
  questionsAdded: number,
  now = Date.now(),
  grade: Grade = state.activeGrade,
): AppState {
  return updateGradeState(state, grade, (gs) => {
    const todayKey = getLocalDateKey(new Date(now));
    const yesterdayKey = getPreviousDateKey(todayKey);

    const isSameDay = gs.dailyMission.dateKey === todayKey;
    const baseCompleted = isSameDay ? gs.dailyMission.questionsCompleted : 0;
    const alreadyClaimed = isSameDay ? gs.dailyMission.rewardClaimed : false;

    const nextCompleted = baseCompleted + Math.max(0, questionsAdded);
    const goal = gs.settings.dailyGoalQuestions;
    const shouldClaimNow = !alreadyClaimed && nextCompleted >= goal;

    let nextStreak = gs.progress.currentStreakDays;
    if (questionsAdded > 0) {
      if (gs.progress.lastActiveDate === todayKey) {
        nextStreak = Math.max(1, gs.progress.currentStreakDays);
      } else if (gs.progress.lastActiveDate === yesterdayKey) {
        nextStreak = gs.progress.currentStreakDays + 1;
      } else {
        nextStreak = 1;
      }
    }

    return {
      ...gs,
      progress: {
        ...gs.progress,
        coins: gs.progress.coins + (shouldClaimNow ? DAILY_MISSION_REWARD.coins : 0),
        stars: gs.progress.stars + (shouldClaimNow ? DAILY_MISSION_REWARD.stars : 0),
        currentStreakDays: nextStreak,
        bestStreakDays: Math.max(gs.progress.bestStreakDays, nextStreak),
        lastActiveDate: questionsAdded > 0 ? todayKey : gs.progress.lastActiveDate,
      },
      dailyMission: {
        dateKey: todayKey,
        questionsCompleted: nextCompleted,
        goalQuestions: goal,
        rewardClaimed: alreadyClaimed || shouldClaimNow,
      },
      updatedAt: now,
    };
  });
}

export function addCoinsAndStars(
  state: AppState,
  coinsDelta: number,
  starsDelta: number,
  grade: Grade = state.activeGrade,
): AppState {
  return updateGradeState(state, grade, (gs) => ({
    ...gs,
    progress: {
      ...gs.progress,
      coins: Math.max(0, gs.progress.coins + Math.round(coinsDelta)),
      stars: Math.max(0, gs.progress.stars + Math.round(starsDelta)),
    },
  }));
}

export function unlockSticker(
  state: AppState,
  stickerId: string,
  priceCoins: number,
  grade: Grade = state.activeGrade,
): AppState {
  return updateGradeState(state, grade, (gs) => {
    if (gs.progress.unlockedStickers.includes(stickerId)) return gs;
    if (gs.progress.coins < priceCoins) return gs;
    return {
      ...gs,
      progress: {
        ...gs.progress,
        coins: gs.progress.coins - priceCoins,
        unlockedStickers: [...gs.progress.unlockedStickers, stickerId],
      },
    };
  });
}

export function unlockAccessory(
  state: AppState,
  accessoryId: AccessoryId,
  priceCoins: number,
  grade: Grade = state.activeGrade,
): AppState {
  return updateGradeState(state, grade, (gs) => {
    if (gs.progress.unlockedAccessories.includes(accessoryId)) return gs;
    if (gs.progress.coins < priceCoins) return gs;
    return {
      ...gs,
      progress: {
        ...gs.progress,
        coins: gs.progress.coins - priceCoins,
        unlockedAccessories: [...gs.progress.unlockedAccessories, accessoryId],
        selectedAccessory: accessoryId,
      },
    };
  });
}

export function unlockPaperTheme(
  state: AppState,
  paperId: PaperThemeId,
  priceCoins: number,
  grade: Grade = state.activeGrade,
): AppState {
  return updateGradeState(state, grade, (gs) => {
    if (gs.progress.unlockedPapers.includes(paperId)) return gs;
    if (gs.progress.coins < priceCoins) return gs;
    return {
      ...gs,
      progress: {
        ...gs.progress,
        coins: gs.progress.coins - priceCoins,
        unlockedPapers: [...gs.progress.unlockedPapers, paperId],
        selectedPaper: paperId,
      },
    };
  });
}

export function appendRecentHistory(
  state: AppState,
  questions: readonly Question[],
  sortDirection?: 'asc' | 'desc',
  grade: Grade = state.activeGrade,
): AppState {
  return updateGradeState(state, grade, (gs) => ({
    ...gs,
    recentHistory: mergeIntoRecentHistory(gs.recentHistory, questions, sortDirection),
  }));
}

export function clearRecentHistory(
  state: AppState,
  grade: Grade = state.activeGrade,
): AppState {
  return updateGradeState(state, grade, (gs) => ({
    ...gs,
    recentHistory: createEmptyRecentHistory(),
  }));
}
