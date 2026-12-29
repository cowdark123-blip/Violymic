import { useCallback, useEffect, useMemo, useState } from 'react';
import { AlertTriangle, ArrowLeft, Coins, RotateCcw, Star, Trophy } from 'lucide-react';
import {
  GRADE_LABELS,
  LEVEL_LABELS,
  SEMESTER_LABELS,
  TRACK_LABELS,
  type AppSubject,
  type AppTrack,
  type GameRoundOutcome,
  type WorksheetConfig,
} from './contracts';
import { TntvShell } from './tntv/pages/TntvShell';
import { BottomNav } from './components/BottomNav';
import { Header } from './components/Header';
import { Mascot } from './components/Mascot';
import { PrintView } from './components/PrintView';
import {
  AdventureClimbGame,
  MatchingPairsGame,
  SortingGridGame,
  TreasureFillGame,
} from './games';
import {
  generateAdventureSet,
  generateMatchingSet,
  generateSortingGrid,
  generateTreasureSet,
} from './generators';
import type {
  AccessoryId,
  AppState,
  GameType,
  Grade,
  Level,
  MascotId,
  MatchingGameSet,
  MockExamResult,
  NavTab,
  PaperThemeId,
  ParentSettings,
  Question,
  Semester,
  SortingGameSet,
  TopicId,
} from './types';
import { calculateExamReward, calculatePracticeReward } from './utils/gamification';
import {
  getDueMistakes,
  recordMistakeReview,
  upsertMistake,
} from './utils/spacedRepetition';
import {
  addCoinsAndStars,
  addExamResult,
  appendRecentHistory,
  clearRecentHistory,
  getActiveGradeState,
  loadAppState,
  recordTopicAttempt,
  recordTopicTiming,
  saveAppState,
  unlockAccessory,
  unlockPaperTheme,
  unlockSticker,
  updateDailyMissionAndStreak,
  updateGradeState,
} from './utils/storage';
import { playClick, playRoundComplete, setSoundEnabled } from './utils/sound';
import { setTtsEnabled, stopSpeech } from './utils/tts';
import { ExamPage } from './pages/ExamPage';
import { fireGentleConfetti, formatElapsedTime } from './pages/extraPrefs';
import { HomePage } from './pages/HomePage';
import { MistakesPage } from './pages/MistakesPage';
import { ParentPage } from './pages/ParentPage';
import { PracticePage, type TargetedPracticeRequest } from './pages/PracticePage';
import { StickersPage } from './pages/StickersPage';

type StandaloneGameSession =
  | {
      gameType: 'matching';
      title: string;
      grade: Grade;
      data: MatchingGameSet;
      outcome: GameRoundOutcome | null;
      reward: { coins: number; stars: number } | null;
    }
  | {
      gameType: 'sorting';
      title: string;
      grade: Grade;
      data: SortingGameSet;
      outcome: GameRoundOutcome | null;
      reward: { coins: number; stars: number } | null;
    }
  | {
      gameType: 'adventure';
      title: string;
      grade: Grade;
      data: Question[];
      outcome: GameRoundOutcome | null;
      reward: { coins: number; stars: number } | null;
    }
  | {
      gameType: 'treasure';
      title: string;
      grade: Grade;
      data: Question[];
      outcome: GameRoundOutcome | null;
      reward: { coins: number; stars: number } | null;
    };

const ACTIVE_SUBJECT_STORAGE_KEY = 'tntv1_active_subject_v1';

function loadInitialSubject(): AppSubject {
  if (typeof window === 'undefined') return 'math';
  try {
    return window.localStorage.getItem(ACTIVE_SUBJECT_STORAGE_KEY) === 'tntv1' ? 'tntv1' : 'math';
  } catch {
    return 'math';
  }
}

export function App() {
  const [appState, setAppState] = useState<AppState>(() => loadAppState());
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [standaloneGame, setStandaloneGame] = useState<StandaloneGameSession | null>(null);
  const [examInProgress, setExamInProgress] = useState(false);
  const [practiceInProgress, setPracticeInProgress] = useState(false);
  const [pendingGradeSwitch, setPendingGradeSwitch] = useState<AppTrack | null>(null);
  const [activeSubject, setActiveSubject] = useState<AppSubject>(() => loadInitialSubject());
  const [tntvInProgress, setTntvInProgress] = useState(false);
  const [targetedRequest, setTargetedRequest] = useState<TargetedPracticeRequest | null>(
    null,
  );
  const [printPayload, setPrintPayload] = useState<{
    config: WorksheetConfig;
    questions: Question[];
  } | null>(null);

  const activeGrade = appState.activeGrade;
  const gradeState = getActiveGradeState(appState);

  useEffect(() => {
    document.documentElement.dataset.paper = gradeState.progress.selectedPaper;
    document.documentElement.dataset.reducedMotion = String(
      gradeState.settings.reducedMotionOverride,
    );
    document.title =
      activeSubject === 'tntv1'
        ? 'Trạng Nguyên Tiếng Việt Lớp 1'
        : `Chinh Phục ${GRADE_LABELS[activeGrade].appTitle}`;
    setSoundEnabled(gradeState.settings.soundEnabled);
    setTtsEnabled(gradeState.settings.ttsEnabled);
    saveAppState(appState);
    try {
      window.localStorage.setItem(ACTIVE_SUBJECT_STORAGE_KEY, activeSubject);
    } catch {
      // ignore storage quota/privacy errors
    }
  }, [appState, activeGrade, gradeState, activeSubject]);

  const dueMistakesCount = useMemo(
    () => getDueMistakes(gradeState.mistakes).length,
    [gradeState.mistakes],
  );

  const inActiveSession = Boolean(
    (standaloneGame && !standaloneGame.outcome) ||
      examInProgress ||
      practiceInProgress ||
      (activeSubject === 'tntv1' && tntvInProgress),
  );

  const applyGradeSwitch = useCallback((target: AppTrack) => {
    stopSpeech();
    setStandaloneGame(null);
    setExamInProgress(false);
    setPracticeInProgress(false);
    setTntvInProgress(false);
    setPendingGradeSwitch(null);
    setActiveTab('home');
    if (target === 'tntv_1') {
      setActiveSubject('tntv1');
    } else {
      const targetGrade: Grade = target === 'math_4' ? 4 : 1;
      setActiveSubject('math');
      setAppState((prev) =>
        prev.activeGrade === targetGrade
          ? prev
          : { ...prev, activeGrade: targetGrade, updatedAt: Date.now() },
      );
    }
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleRequestTrack = useCallback(
    (target: AppTrack) => {
      const current: AppTrack =
        activeSubject === 'tntv1' ? 'tntv_1' : activeGrade === 4 ? 'math_4' : 'math_1';
      if (target === current) return;
      if (inActiveSession) {
        // Constraint #6: Protect in-progress Mock Exam / mini-game / practice session
        setPendingGradeSwitch(target);
        return;
      }
      applyGradeSwitch(target);
    },
    [activeGrade, activeSubject, inActiveSession, applyGradeSwitch],
  );

  const handleRequestGradeChange = useCallback(
    (targetGrade: Grade) => handleRequestTrack(targetGrade === 4 ? 'math_4' : 'math_1'),
    [handleRequestTrack],
  );

  const handleNavigate = useCallback((tab: NavTab) => {
    stopSpeech();
    setStandaloneGame(null);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<ParentSettings>) => {
    setAppState((prev) =>
      updateGradeState(prev, prev.activeGrade, (gs) => ({
        ...gs,
        settings: { ...gs.settings, ...patch },
      })),
    );
  }, []);

  const handleToggleSound = useCallback(() => {
    setAppState((prev) =>
      updateGradeState(prev, prev.activeGrade, (gs) => ({
        ...gs,
        settings: { ...gs.settings, soundEnabled: !gs.settings.soundEnabled },
      })),
    );
  }, []);

  const handleToggleTts = useCallback(() => {
    setAppState((prev) =>
      updateGradeState(prev, prev.activeGrade, (gs) => ({
        ...gs,
        settings: { ...gs.settings, ttsEnabled: !gs.settings.ttsEnabled },
      })),
    );
  }, []);

  const handleChangeSemester = useCallback(
    (semester: Semester) => handleUpdateSettings({ defaultSemester: semester }),
    [handleUpdateSettings],
  );

  const handleChangeLevel = useCallback(
    (level: Level) => handleUpdateSettings({ defaultLevel: level }),
    [handleUpdateSettings],
  );

  const handleRecordRecentQuestions = useCallback(
    (questions: readonly Question[], sortDirection?: 'asc' | 'desc') => {
      if (questions.length === 0 && !sortDirection) return;
      setAppState((prev) =>
        appendRecentHistory(prev, questions, sortDirection, prev.activeGrade),
      );
    },
    [],
  );

  const handleClearRecentHistory = useCallback(() => {
    setAppState((prev) => clearRecentHistory(prev, prev.activeGrade));
  }, []);

  const launchStandaloneMiniGame = useCallback(
    (gameType: GameType) => {
      const options = {
        grade: activeGrade,
        semester: gradeState.settings.defaultSemester,
        level: gradeState.settings.defaultLevel,
        allowCarryOver10: gradeState.settings.allowCarryOver10,
        allowDivisibilityRules: gradeState.settings.allowDivisibilityRules,
        requireSimplifiedFraction: gradeState.settings.requireSimplifiedFraction,
        highlightKeywords: gradeState.settings.highlightKeywords,
        recentHistory: gradeState.recentHistory,
      };

      stopSpeech();
      window.scrollTo({ top: 0, behavior: 'auto' });

      if (gameType === 'matching') {
        const data = generateMatchingSet(options);
        setStandaloneGame({
          gameType: 'matching',
          title: 'Cặp Bằng Nhau',
          grade: activeGrade,
          data,
          outcome: null,
          reward: null,
        });
      } else if (gameType === 'sorting') {
        const data = generateSortingGrid(options);
        handleRecordRecentQuestions([], data.direction);
        setStandaloneGame({
          gameType: 'sorting',
          title: 'Sắp Xếp Tăng/Giảm Dần',
          grade: activeGrade,
          data,
          outcome: null,
          reward: null,
        });
      } else if (gameType === 'adventure') {
        const data = generateAdventureSet(options);
        handleRecordRecentQuestions(data);
        setStandaloneGame({
          gameType: 'adventure',
          title: 'Vượt Chướng Ngại Vật',
          grade: activeGrade,
          data,
          outcome: null,
          reward: null,
        });
      } else {
        const data = generateTreasureSet(options);
        handleRecordRecentQuestions(data);
        setStandaloneGame({
          gameType: 'treasure',
          title: 'Đi Tìm Kho Báu',
          grade: activeGrade,
          data,
          outcome: null,
          reward: null,
        });
      }
    },
    [
      activeGrade,
      gradeState.settings,
      gradeState.recentHistory,
      handleRecordRecentQuestions,
    ],
  );

  const handleStandaloneMistake = useCallback(
    (gameType: GameType, question: Question, wrongAnswer: string) => {
      setAppState((prev) =>
        updateGradeState(prev, prev.activeGrade, (gs) => ({
          ...gs,
          mistakes: upsertMistake(gs.mistakes, {
            question: { ...question, grade: question.grade ?? prev.activeGrade },
            source: gameType,
            wrongAnswer,
          }),
        })),
      );
    },
    [],
  );

  const handleStandaloneComplete = useCallback(
    (_gameType: GameType, outcome: GameRoundOutcome) => {
      const reward = calculatePracticeReward({
        correctCount: outcome.correctCount,
        totalCount: Math.max(1, outcome.totalCount),
        level: gradeState.settings.defaultLevel,
      });

      playRoundComplete();
      if (outcome.score >= 70) {
        fireGentleConfetti(gradeState.settings.reducedMotionOverride);
      }

      setAppState((prev) => {
        let next = addCoinsAndStars(prev, reward.coins, reward.stars, prev.activeGrade);
        next = updateDailyMissionAndStreak(
          next,
          Math.max(1, outcome.totalCount),
          Date.now(),
          prev.activeGrade,
        );
        return next;
      });

      setStandaloneGame((prev) => (prev ? { ...prev, outcome, reward } : null));
    },
    [gradeState.settings.defaultLevel, gradeState.settings.reducedMotionOverride],
  );

  const handlePracticeAttempt = useCallback(
    (
      question: Question,
      isCorrect: boolean,
      wrongAnswer: string,
      elapsedSeconds: number,
      comboStreak: number,
    ) => {
      setAppState((prev) => {
        const g = question.grade ?? prev.activeGrade;
        let next = recordTopicAttempt(prev, question.topic, isCorrect, comboStreak, Date.now(), g);
        next = recordTopicTiming(next, question.topic, elapsedSeconds, g);
        if (!isCorrect) {
          next = updateGradeState(next, g, (gs) => ({
            ...gs,
            mistakes: upsertMistake(gs.mistakes, {
              question: { ...question, grade: g },
              source: 'practice',
              wrongAnswer,
            }),
          }));
        }
        return next;
      });
    },
    [],
  );

  const handlePracticeSessionComplete = useCallback(
    (summary: {
      correctCount: number;
      totalCount: number;
      coins: number;
      stars: number;
    }) => {
      setAppState((prev) => {
        let next = addCoinsAndStars(prev, summary.coins, summary.stars, prev.activeGrade);
        next = updateDailyMissionAndStreak(
          next,
          summary.totalCount,
          Date.now(),
          prev.activeGrade,
        );
        return next;
      });
    },
    [],
  );

  const handleExamComplete = useCallback((result: MockExamResult) => {
    const reward = calculateExamReward({
      totalScore: result.totalScore,
      maxScore: result.maxScore,
      level: result.level,
    });

    setAppState((prev) => {
      const g = result.grade ?? prev.activeGrade;
      let next = addExamResult(prev, result, g);
      next = addCoinsAndStars(next, reward.coins, reward.stars, g);

      const totalQuestionsInExam = result.rounds.reduce(
        (sum, r) => sum + Math.max(1, r.totalCount),
        0,
      );
      next = updateDailyMissionAndStreak(
        next,
        Math.max(next.byGrade[g].settings.dailyGoalQuestions, totalQuestionsInExam),
        Date.now(),
        g,
      );

      for (const round of result.rounds) {
        for (const m of round.mistakes) {
          next = recordTopicAttempt(next, m.question.topic, false, 0, Date.now(), g);
          next = updateGradeState(next, g, (gs) => ({
            ...gs,
            mistakes: upsertMistake(gs.mistakes, {
              question: { ...m.question, grade: g },
              source: 'mock_exam',
              wrongAnswer: m.wrongAnswer,
            }),
          }));
        }
        const defaultTopic: TopicId =
          round.gameType === 'matching'
            ? 2
            : round.gameType === 'sorting'
              ? g === 4
                ? result.semester === 'hk1'
                  ? 1
                  : 5
                : 3
              : round.gameType === 'adventure'
                ? 6
                : 1;
        const creditCount = Math.max(0, round.correctCount);
        for (let i = 0; i < creditCount; i += 1) {
          next = recordTopicAttempt(next, defaultTopic, true, 1, Date.now(), g);
        }
      }

      const examMistakeQuestions = result.rounds.flatMap((r) =>
        r.mistakes.map((m) => m.question),
      );
      const hadSortingRound = result.rounds.some((r) => r.gameType === 'sorting');
      const nextSortDir: 'asc' | 'desc' | undefined = hadSortingRound
        ? next.byGrade[g].recentHistory?.lastSortDirection === 'asc'
          ? 'desc'
          : 'asc'
        : undefined;
      if (examMistakeQuestions.length > 0 || nextSortDir) {
        next = appendRecentHistory(next, examMistakeQuestions, nextSortDir, g);
      }

      return next;
    });
  }, []);

  const handleReviewAnswer = useCallback(
    (mistakeId: string, isCorrect: boolean, wrongAnswer: string) => {
      setAppState((prev) => {
        const g = prev.activeGrade;
        let next = updateGradeState(prev, g, (gs) => ({
          ...gs,
          mistakes: recordMistakeReview(gs.mistakes, mistakeId, isCorrect, wrongAnswer),
        }));
        if (isCorrect) {
          next = addCoinsAndStars(next, 2, 0, g);
        }
        next = updateDailyMissionAndStreak(next, 1, Date.now(), g);
        return next;
      });
    },
    [],
  );

  const handleUnlockSticker = useCallback((stickerId: string, priceCoins: number) => {
    setAppState((prev) => unlockSticker(prev, stickerId, priceCoins, prev.activeGrade));
  }, []);

  const handleSelectMascot = useCallback((mascotId: MascotId) => {
    setAppState((prev) =>
      updateGradeState(prev, prev.activeGrade, (gs) => ({
        ...gs,
        progress: { ...gs.progress, selectedMascot: mascotId },
      })),
    );
  }, []);

  const handleUnlockOrSelectAccessory = useCallback(
    (accessoryId: AccessoryId, priceCoins: number) => {
      setAppState((prev) => {
        const gs = prev.byGrade[prev.activeGrade];
        if (gs.progress.unlockedAccessories.includes(accessoryId)) {
          return updateGradeState(prev, prev.activeGrade, (curr) => ({
            ...curr,
            progress: { ...curr.progress, selectedAccessory: accessoryId },
          }));
        }
        return unlockAccessory(prev, accessoryId, priceCoins, prev.activeGrade);
      });
    },
    [],
  );

  const handleUnlockOrSelectPaper = useCallback(
    (paperId: PaperThemeId, priceCoins: number) => {
      setAppState((prev) => {
        const gs = prev.byGrade[prev.activeGrade];
        if (gs.progress.unlockedPapers.includes(paperId)) {
          return updateGradeState(prev, prev.activeGrade, (curr) => ({
            ...curr,
            progress: { ...curr.progress, selectedPaper: paperId },
          }));
        }
        return unlockPaperTheme(prev, paperId, priceCoins, prev.activeGrade);
      });
    },
    [],
  );

  const handleLaunchTargetedPractice = useCallback((req: TargetedPracticeRequest) => {
    setTargetedRequest(req);
    setStandaloneGame(null);
    setActiveTab('practice');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  // Full-screen PrintView mode for A4 worksheet preview & printing
  if (printPayload) {
    return (
      <div className="min-h-screen bg-paper text-ink">
        <PrintView
          config={printPayload.config}
          questions={printPayload.questions}
          onClose={() => setPrintPayload(null)}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-paper text-ink">
      <div className="no-print">
        <Header
          gradeState={gradeState}
          activeGrade={activeGrade}
          activeTab={activeTab}
          inActiveSession={inActiveSession}
          activeSubject={activeSubject}
          onChangeTrack={handleRequestTrack}
          onChangeGrade={handleRequestGradeChange}
          onNavigate={handleNavigate}
          onToggleSound={handleToggleSound}
          onToggleTts={handleToggleTts}
        />
      </div>

      {/* Constraint #6: Grade Switch Protection Confirmation Modal */}
      {pendingGradeSwitch !== null && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4"
          role="presentation"
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="grade-switch-confirm-title"
            className="w-full max-w-md rounded-card border-2 border-peach-strong bg-paper p-6 shadow-floating animate-pop-in"
          >
            <div className="flex items-start gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-peach-soft text-peach-strong">
                <AlertTriangle className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <h2
                  id="grade-switch-confirm-title"
                  className="font-display text-xl font-bold text-ink"
                >
                  Đang làm dở bài!
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-muted">
                  Chuyển sang{' '}
                  <strong className="text-ink">
                    {TRACK_LABELS[pendingGradeSwitch].name}
                  </strong>{' '}
                  ngay lúc này sẽ thoát khỏi bài đang làm dở. Bạn có muốn chuyển không?
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setPendingGradeSwitch(null);
                }}
                className="min-h-[48px] rounded-card border-2 border-line-strong bg-surface-elevated px-5 py-2 font-display text-sm font-bold text-ink hover:bg-surface"
              >
                Tiếp tục làm bài
              </button>
              <button
                type="button"
                onClick={() => {
                  playClick();
                  applyGradeSwitch(pendingGradeSwitch);
                }}
                className="min-h-[48px] rounded-card border-2 border-peach-strong bg-peach px-5 py-2 font-display text-sm font-bold text-on-accent shadow-btn"
              >
                Chuyển sang {TRACK_LABELS[pendingGradeSwitch].name}
              </button>
            </div>
          </div>
        </div>
      )}

      <main className="min-h-[calc(100vh-4rem)]">
        {/* Standalone Mini-Game Mode launched from HomePage */}
        {standaloneGame ? (
          <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 pb-28 pt-5 md:pb-12">
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border-2 border-line bg-surface-elevated px-4 py-3 shadow-card">
              <button
                type="button"
                onClick={() => {
                  playClick();
                  stopSpeech();
                  setStandaloneGame(null);
                }}
                className="transition-tactile inline-flex min-h-[44px] items-center gap-1.5 rounded-pill border-2 border-line bg-surface px-3.5 py-2 text-sm font-bold text-ink hover:border-line-strong"
              >
                <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                <span>Về Trang chủ</span>
              </button>

              <div className="flex flex-wrap items-center gap-2">
                <span className="font-display text-base font-bold text-ink">
                  {standaloneGame.title}
                </span>
                <span
                  className={`rounded-pill px-2.5 py-0.5 text-xs font-bold ${
                    standaloneGame.grade === 4
                      ? 'bg-sky-soft text-sky-strong'
                      : 'bg-mint-soft text-mint-strong'
                  }`}
                >
                  {GRADE_LABELS[standaloneGame.grade].name}
                </span>
                <span className="rounded-pill bg-mint-soft px-2.5 py-0.5 text-xs font-bold text-mint-strong">
                  {LEVEL_LABELS[gradeState.settings.defaultLevel].name}
                </span>
                <span className="rounded-pill bg-surface px-2.5 py-0.5 text-xs font-semibold text-ink-muted">
                  {SEMESTER_LABELS[gradeState.settings.defaultSemester]}
                </span>
              </div>
            </div>

            {standaloneGame.outcome && standaloneGame.reward ? (
              <section className="rounded-card border-2 border-mint-strong bg-surface-elevated p-6 text-center shadow-card sm:p-8">
                <div className="flex justify-center">
                  <Mascot
                    mascotId={gradeState.progress.selectedMascot}
                    accessory={gradeState.progress.selectedAccessory}
                    mood={standaloneGame.outcome.score >= 70 ? 'celebrate' : 'encouraging'}
                    size="lg"
                  />
                </div>
                <h1 className="mt-4 font-display text-3xl font-bold text-ink">
                  Hoàn thành {standaloneGame.title}!
                </h1>
                <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="rounded-card bg-mint-soft p-4">
                    <p className="text-xs font-semibold text-mint-strong">Điểm số</p>
                    <p className="mt-1 font-num text-2xl font-bold text-ink">
                      {standaloneGame.outcome.score}/100
                    </p>
                  </div>
                  <div className="rounded-card bg-sky-soft p-4">
                    <p className="text-xs font-semibold text-sky-strong">Thời gian</p>
                    <p className="mt-1 font-num text-2xl font-bold text-ink">
                      {formatElapsedTime(standaloneGame.outcome.elapsedSeconds)}
                    </p>
                  </div>
                  <div className="rounded-card bg-honey-soft p-4">
                    <p className="text-xs font-semibold text-honey-strong">Xu thưởng</p>
                    <p className="mt-1 inline-flex items-center justify-center gap-1 font-num text-2xl font-bold text-honey-strong">
                      <Coins className="h-5 w-5" aria-hidden="true" />+
                      {standaloneGame.reward.coins}
                    </p>
                  </div>
                  <div className="rounded-card bg-peach-soft p-4">
                    <p className="text-xs font-semibold text-peach-strong">Sao thưởng</p>
                    <p className="mt-1 inline-flex items-center justify-center gap-1 font-num text-2xl font-bold text-peach-strong">
                      <Star className="h-5 w-5 fill-current" aria-hidden="true" />+
                      {standaloneGame.reward.stars}
                    </p>
                  </div>
                </div>

                {standaloneGame.outcome.mistakes.length > 0 && (
                  <p className="mt-4 rounded-card bg-surface px-4 py-2.5 text-sm text-ink-muted">
                    Đã tự động lưu{' '}
                    <span className="font-num font-bold text-ink">
                      {standaloneGame.outcome.mistakes.length}
                    </span>{' '}
                    câu làm nhầm vào Sổ ôn lỗi sai.
                  </p>
                )}

                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      launchStandaloneMiniGame(standaloneGame.gameType);
                    }}
                    className="transition-tactile inline-flex min-h-[52px] items-center gap-2 rounded-card border-2 border-mint-strong bg-mint px-6 py-3 text-base font-bold text-on-accent shadow-btn hover:-translate-y-0.5"
                  >
                    <RotateCcw className="h-5 w-5" aria-hidden="true" />
                    <span>Chơi lượt mới</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setStandaloneGame(null);
                      setActiveTab('exam');
                    }}
                    className="transition-tactile inline-flex min-h-[52px] items-center gap-2 rounded-card border-2 border-honey-strong bg-honey-soft px-6 py-3 text-base font-bold text-honey-strong"
                  >
                    <Trophy className="h-5 w-5" aria-hidden="true" />
                    <span>Thử sức Thi Thử 300 điểm</span>
                  </button>
                </div>
              </section>
            ) : standaloneGame.gameType === 'matching' ? (
              <MatchingPairsGame
                gameSet={standaloneGame.data}
                grade={standaloneGame.grade}
                level={gradeState.settings.defaultLevel}
                semester={gradeState.settings.defaultSemester}
                mode="practice"
                ttsEnabled={gradeState.settings.ttsEnabled}
                onMistake={(q, wrong) => handleStandaloneMistake('matching', q, wrong)}
                onComplete={(outcome) => handleStandaloneComplete('matching', outcome)}
              />
            ) : standaloneGame.gameType === 'sorting' ? (
              <SortingGridGame
                gameSet={standaloneGame.data}
                grade={standaloneGame.grade}
                level={gradeState.settings.defaultLevel}
                semester={gradeState.settings.defaultSemester}
                mode="practice"
                ttsEnabled={gradeState.settings.ttsEnabled}
                onMistake={(q, wrong) => handleStandaloneMistake('sorting', q, wrong)}
                onComplete={(outcome) => handleStandaloneComplete('sorting', outcome)}
              />
            ) : standaloneGame.gameType === 'adventure' ? (
              <AdventureClimbGame
                questions={standaloneGame.data}
                grade={standaloneGame.grade}
                level={gradeState.settings.defaultLevel}
                semester={gradeState.settings.defaultSemester}
                mode="practice"
                requireSimplifiedFraction={gradeState.settings.requireSimplifiedFraction}
                highlightKeywords={gradeState.settings.highlightKeywords}
                ttsEnabled={gradeState.settings.ttsEnabled}
                mascotId={gradeState.progress.selectedMascot}
                onMistake={(q, wrong) => handleStandaloneMistake('adventure', q, wrong)}
                onComplete={(outcome) => handleStandaloneComplete('adventure', outcome)}
              />
            ) : (
              <TreasureFillGame
                questions={standaloneGame.data}
                grade={standaloneGame.grade}
                level={gradeState.settings.defaultLevel}
                semester={gradeState.settings.defaultSemester}
                mode="practice"
                requireSimplifiedFraction={gradeState.settings.requireSimplifiedFraction}
                highlightKeywords={gradeState.settings.highlightKeywords}
                ttsEnabled={gradeState.settings.ttsEnabled}
                onMistake={(q, wrong) => handleStandaloneMistake('treasure', q, wrong)}
                onComplete={(outcome) => handleStandaloneComplete('treasure', outcome)}
              />
            )}
          </div>
        ) : activeSubject === 'tntv1' &&
          (activeTab === 'home' ||
            activeTab === 'exam' ||
            activeTab === 'practice' ||
            activeTab === 'mistakes') ? (
          <TntvShell
            tab={activeTab}
            ttsEnabled={gradeState.settings.ttsEnabled}
            onNavigate={handleNavigate}
            onChangeTrack={handleRequestTrack}
            onSessionActiveChange={setTntvInProgress}
          />
        ) : activeTab === 'home' ? (
          <HomePage
            gradeState={gradeState}
            activeGrade={activeGrade}
            dueMistakesCount={dueMistakesCount}
            onChangeGrade={handleRequestGradeChange}
            onChangeTrack={handleRequestTrack}
            onChangeSemester={handleChangeSemester}
            onChangeLevel={handleChangeLevel}
            onStartMockExam={() => handleNavigate('exam')}
            onLaunchMiniGame={launchStandaloneMiniGame}
            onOpenPractice={() => handleNavigate('practice')}
            onOpenMistakes={() => handleNavigate('mistakes')}
          />
        ) : activeTab === 'practice' ? (
          <PracticePage
            gradeState={gradeState}
            activeGrade={activeGrade}
            targetedRequest={targetedRequest}
            onConsumeTargetedRequest={() => setTargetedRequest(null)}
            onPracticeActiveChange={setPracticeInProgress}
            onRecordAttempt={handlePracticeAttempt}
            onSessionComplete={handlePracticeSessionComplete}
            onRecordRecentQuestions={handleRecordRecentQuestions}
            onToggleTts={handleToggleTts}
            onSwitchToHk2={() => handleChangeSemester('hk2')}
          />
        ) : activeTab === 'exam' ? (
          <ExamPage
            gradeState={gradeState}
            activeGrade={activeGrade}
            onChangeSemester={handleChangeSemester}
            onChangeLevel={handleChangeLevel}
            onChangeExamMinutes={(mins) => handleUpdateSettings({ examMinutes: mins })}
            onExamActiveChange={setExamInProgress}
            onExamComplete={handleExamComplete}
            onExitToHome={() => handleNavigate('home')}
          />
        ) : activeTab === 'mistakes' ? (
          <MistakesPage
            gradeState={gradeState}
            activeGrade={activeGrade}
            onReviewAnswer={handleReviewAnswer}
            onGoPractice={() => handleNavigate('practice')}
          />
        ) : activeTab === 'rewards' ? (
          <StickersPage
            gradeState={gradeState}
            onUnlockSticker={handleUnlockSticker}
            onSelectMascot={handleSelectMascot}
            onUnlockOrSelectAccessory={handleUnlockOrSelectAccessory}
            onUnlockOrSelectPaper={handleUnlockOrSelectPaper}
          />
        ) : (
          <ParentPage
            appState={appState}
            gradeState={gradeState}
            activeGrade={activeGrade}
            onUpdateSettings={handleUpdateSettings}
            onReplaceAppState={setAppState}
            onResetAll={(freshState) => setAppState(freshState)}
            onLaunchTargetedPractice={handleLaunchTargetedPractice}
            onOpenPrintWorksheet={(config, questions) =>
              setPrintPayload({ config, questions })
            }
            onRecordRecentQuestions={handleRecordRecentQuestions}
            onClearRecentHistory={handleClearRecentHistory}
          />
        )}
      </main>

      <div className="no-print">
        <BottomNav
          activeTab={activeTab}
          dueMistakesCount={dueMistakesCount}
          onNavigate={handleNavigate}
        />
      </div>
    </div>
  );
}

export default App;
