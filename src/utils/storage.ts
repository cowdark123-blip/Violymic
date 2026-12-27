import { DAILY_MISSION_REWARD } from './gamification';
import type {
  AccessoryId,
  AppState,
  Level,
  MascotId,
  MistakeRecord,
  MockExamResult,
  PaperThemeId,
  Semester,
  TopicId,
  TopicStat,
} from '../types';

export const STORAGE_KEY = 'violympic_toan1_state_v1';
export const SCHEMA_VERSION = 1 as const;
const MAX_TOP_EXAMS = 5;

const ALL_TOPICS: TopicId[] = [1, 2, 3, 4, 5, 6, 7, 8];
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

function createEmptyTopicStats(): Record<TopicId, TopicStat> {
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

export function createDefaultState(now = Date.now()): AppState {
  const todayKey = getLocalDateKey(new Date(now));
  return {
    schemaVersion: SCHEMA_VERSION,
    settings: {
      childName: 'Bé Yêu Toán',
      soundEnabled: true,
      ttsEnabled: true,
      defaultSemester: 'all',
      defaultLevel: 'truong',
      dailyGoalQuestions: 10,
      showTimerInPractice: false,
      reducedMotionOverride: false,
    },
    progress: {
      coins: 0,
      stars: 0,
      totalAnswered: 0,
      totalCorrect: 0,
      currentStreakDays: 0,
      bestStreakDays: 0,
      lastActiveDate: null,
      selectedMascot: 'tho_bong',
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
    mistakes: [],
    examHistory: [],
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

function normalizeAndValidateState(raw: unknown): { ok: true; state: AppState } | { ok: false; error: string } {
  if (!isRecord(raw)) {
    return { ok: false, error: 'Dữ liệu không đúng định dạng đối tượng JSON.' };
  }

  if (raw.schemaVersion !== SCHEMA_VERSION) {
    return {
      ok: false,
      error: `Phiên bản dữ liệu không khớp (cần schemaVersion = ${SCHEMA_VERSION}).`,
    };
  }

  if (!isRecord(raw.settings) || !isRecord(raw.progress) || !isRecord(raw.topicStats)) {
    return { ok: false, error: 'Thiếu thông tin cài đặt, tiến độ hoặc thống kê chuyên đề.' };
  }

  if (!Array.isArray(raw.mistakes) || !Array.isArray(raw.examHistory)) {
    return { ok: false, error: 'Danh sách lỗi sai hoặc lịch sử thi thử không hợp lệ.' };
  }

  const defaults = createDefaultState();
  const s = raw.settings;
  const p = raw.progress;

  const dailyGoalQuestions =
    typeof s.dailyGoalQuestions === 'number' && s.dailyGoalQuestions >= 3 && s.dailyGoalQuestions <= 50
      ? Math.round(s.dailyGoalQuestions)
      : defaults.settings.dailyGoalQuestions;

  const settings: AppState['settings'] = {
    childName: typeof s.childName === 'string' && s.childName.trim() ? s.childName.trim().slice(0, 40) : defaults.settings.childName,
    soundEnabled: typeof s.soundEnabled === 'boolean' ? s.soundEnabled : defaults.settings.soundEnabled,
    ttsEnabled: typeof s.ttsEnabled === 'boolean' ? s.ttsEnabled : defaults.settings.ttsEnabled,
    defaultSemester: VALID_SEMESTERS.has(s.defaultSemester as Semester)
      ? (s.defaultSemester as Semester)
      : defaults.settings.defaultSemester,
    defaultLevel: VALID_LEVELS.has(s.defaultLevel as Level)
      ? (s.defaultLevel as Level)
      : defaults.settings.defaultLevel,
    dailyGoalQuestions,
    showTimerInPractice:
      typeof s.showTimerInPractice === 'boolean' ? s.showTimerInPractice : defaults.settings.showTimerInPractice,
    reducedMotionOverride:
      typeof s.reducedMotionOverride === 'boolean'
        ? s.reducedMotionOverride
        : defaults.settings.reducedMotionOverride,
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

  const progress: AppState['progress'] = {
    coins: typeof p.coins === 'number' && p.coins >= 0 ? Math.floor(p.coins) : 0,
    stars: typeof p.stars === 'number' && p.stars >= 0 ? Math.floor(p.stars) : 0,
    totalAnswered: typeof p.totalAnswered === 'number' && p.totalAnswered >= 0 ? Math.floor(p.totalAnswered) : 0,
    totalCorrect: typeof p.totalCorrect === 'number' && p.totalCorrect >= 0 ? Math.floor(p.totalCorrect) : 0,
    currentStreakDays:
      typeof p.currentStreakDays === 'number' && p.currentStreakDays >= 0 ? Math.floor(p.currentStreakDays) : 0,
    bestStreakDays:
      typeof p.bestStreakDays === 'number' && p.bestStreakDays >= 0 ? Math.floor(p.bestStreakDays) : 0,
    lastActiveDate: typeof p.lastActiveDate === 'string' ? p.lastActiveDate : null,
    selectedMascot: VALID_MASCOTS.has(p.selectedMascot as MascotId)
      ? (p.selectedMascot as MascotId)
      : 'tho_bong',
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
        attempted: typeof rawStat.attempted === 'number' && rawStat.attempted >= 0 ? Math.floor(rawStat.attempted) : 0,
        correct: typeof rawStat.correct === 'number' && rawStat.correct >= 0 ? Math.floor(rawStat.correct) : 0,
        bestStreak:
          typeof rawStat.bestStreak === 'number' && rawStat.bestStreak >= 0 ? Math.floor(rawStat.bestStreak) : 0,
        lastPracticedAt: typeof rawStat.lastPracticedAt === 'number' ? rawStat.lastPracticedAt : null,
      };
    }
  }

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

  const dailyMission: AppState['dailyMission'] = missionMatchesToday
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

  const sortedExams = sortTopExams(raw.examHistory as MockExamResult[]);

  return {
    ok: true,
    state: {
      schemaVersion: SCHEMA_VERSION,
      settings,
      progress,
      dailyMission,
      topicStats,
      mistakes: raw.mistakes as MistakeRecord[],
      examHistory: sortedExams,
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

export function loadAppState(): AppState {
  if (typeof window === 'undefined' || !('localStorage' in window)) {
    return createDefaultState();
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultState();
    const parsed: unknown = JSON.parse(raw);
    const validated = normalizeAndValidateState(parsed);
    return validated.ok ? validated.state : createDefaultState();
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
): { ok: true; state: AppState } | { ok: false; error: string } {
  try {
    const parsed: unknown = JSON.parse(rawJson);
    const validated = normalizeAndValidateState(parsed);
    if (!validated.ok) return validated;
    saveAppState(validated.state);
    return validated;
  } catch {
    return { ok: false, error: 'Tệp sao lưu không phải là JSON hợp lệ.' };
  }
}

export function resetAppState(): AppState {
  const fresh = createDefaultState();
  saveAppState(fresh);
  return fresh;
}

export function recordTopicAttempt(
  state: AppState,
  topic: TopicId,
  isCorrect: boolean,
  currentRunStreak = 0,
  now = Date.now(),
): AppState {
  const prev = state.topicStats[topic];
  const nextStat: TopicStat = {
    topic,
    attempted: prev.attempted + 1,
    correct: prev.correct + (isCorrect ? 1 : 0),
    bestStreak: Math.max(prev.bestStreak, isCorrect ? Math.max(1, currentRunStreak) : 0),
    lastPracticedAt: now,
  };

  return {
    ...state,
    progress: {
      ...state.progress,
      totalAnswered: state.progress.totalAnswered + 1,
      totalCorrect: state.progress.totalCorrect + (isCorrect ? 1 : 0),
    },
    topicStats: {
      ...state.topicStats,
      [topic]: nextStat,
    },
    updatedAt: now,
  };
}

export function addExamResult(state: AppState, result: MockExamResult): AppState {
  const nextHistory = sortTopExams([result, ...state.examHistory]);
  return {
    ...state,
    examHistory: nextHistory,
    updatedAt: Date.now(),
  };
}

export function updateDailyMissionAndStreak(
  state: AppState,
  questionsAdded: number,
  now = Date.now(),
): AppState {
  const todayKey = getLocalDateKey(new Date(now));
  const yesterdayKey = getPreviousDateKey(todayKey);

  const isSameDay = state.dailyMission.dateKey === todayKey;
  const baseCompleted = isSameDay ? state.dailyMission.questionsCompleted : 0;
  const alreadyClaimed = isSameDay ? state.dailyMission.rewardClaimed : false;

  const nextCompleted = baseCompleted + Math.max(0, questionsAdded);
  const goal = state.settings.dailyGoalQuestions;
  const shouldClaimNow = !alreadyClaimed && nextCompleted >= goal;

  let nextStreak = state.progress.currentStreakDays;
  if (questionsAdded > 0) {
    if (state.progress.lastActiveDate === todayKey) {
      nextStreak = Math.max(1, state.progress.currentStreakDays);
    } else if (state.progress.lastActiveDate === yesterdayKey) {
      nextStreak = state.progress.currentStreakDays + 1;
    } else {
      nextStreak = 1;
    }
  }

  return {
    ...state,
    progress: {
      ...state.progress,
      coins: state.progress.coins + (shouldClaimNow ? DAILY_MISSION_REWARD.coins : 0),
      stars: state.progress.stars + (shouldClaimNow ? DAILY_MISSION_REWARD.stars : 0),
      currentStreakDays: nextStreak,
      bestStreakDays: Math.max(state.progress.bestStreakDays, nextStreak),
      lastActiveDate: questionsAdded > 0 ? todayKey : state.progress.lastActiveDate,
    },
    dailyMission: {
      dateKey: todayKey,
      questionsCompleted: nextCompleted,
      goalQuestions: goal,
      rewardClaimed: alreadyClaimed || shouldClaimNow,
    },
    updatedAt: now,
  };
}

export function addCoinsAndStars(
  state: AppState,
  coinsDelta: number,
  starsDelta: number,
): AppState {
  return {
    ...state,
    progress: {
      ...state.progress,
      coins: Math.max(0, state.progress.coins + Math.round(coinsDelta)),
      stars: Math.max(0, state.progress.stars + Math.round(starsDelta)),
    },
    updatedAt: Date.now(),
  };
}

export function unlockSticker(
  state: AppState,
  stickerId: string,
  priceCoins: number,
): AppState {
  if (state.progress.unlockedStickers.includes(stickerId)) return state;
  if (state.progress.coins < priceCoins) return state;

  return {
    ...state,
    progress: {
      ...state.progress,
      coins: state.progress.coins - priceCoins,
      unlockedStickers: [...state.progress.unlockedStickers, stickerId],
    },
    updatedAt: Date.now(),
  };
}

export function unlockAccessory(
  state: AppState,
  accessoryId: AccessoryId,
  priceCoins: number,
): AppState {
  if (state.progress.unlockedAccessories.includes(accessoryId)) return state;
  if (state.progress.coins < priceCoins) return state;

  return {
    ...state,
    progress: {
      ...state.progress,
      coins: state.progress.coins - priceCoins,
      unlockedAccessories: [...state.progress.unlockedAccessories, accessoryId],
      selectedAccessory: accessoryId,
    },
    updatedAt: Date.now(),
  };
}

export function unlockPaperTheme(
  state: AppState,
  paperId: PaperThemeId,
  priceCoins: number,
): AppState {
  if (state.progress.unlockedPapers.includes(paperId)) return state;
  if (state.progress.coins < priceCoins) return state;

  return {
    ...state,
    progress: {
      ...state.progress,
      coins: state.progress.coins - priceCoins,
      unlockedPapers: [...state.progress.unlockedPapers, paperId],
      selectedPaper: paperId,
    },
    updatedAt: Date.now(),
  };
}
