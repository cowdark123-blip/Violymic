import { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Coins, RotateCcw, Star, Trophy } from 'lucide-react';
import { LEVEL_LABELS, SEMESTER_LABELS, type WorksheetConfig } from './contracts';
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
  Level,
  MascotId,
  MatchingGameSet,
  MockExamResult,
  NavTab,
  PaperThemeId,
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
  loadAppState,
  recordTopicAttempt,
  saveAppState,
  unlockAccessory,
  unlockPaperTheme,
  unlockSticker,
  updateDailyMissionAndStreak,
} from './utils/storage';
import { playClick, playRoundComplete, setSoundEnabled } from './utils/sound';
import { setTtsEnabled, stopSpeech } from './utils/tts';
import { ExamPage } from './pages/ExamPage';
import {
  fireGentleConfetti,
  formatElapsedTime,
  loadExtraPrefs,
  saveExtraPrefs,
  type ExtraPrefs,
} from './pages/extraPrefs';
import { HomePage } from './pages/HomePage';
import { MistakesPage } from './pages/MistakesPage';
import { ParentPage } from './pages/ParentPage';
import { PracticePage, type TargetedPracticeRequest } from './pages/PracticePage';
import { StickersPage } from './pages/StickersPage';
import type { GameRoundOutcome } from './contracts';

type StandaloneGameSession =
  | {
      gameType: 'matching';
      title: string;
      data: MatchingGameSet;
      outcome: GameRoundOutcome | null;
      reward: { coins: number; stars: number } | null;
    }
  | {
      gameType: 'sorting';
      title: string;
      data: SortingGameSet;
      outcome: GameRoundOutcome | null;
      reward: { coins: number; stars: number } | null;
    }
  | {
      gameType: 'adventure';
      title: string;
      data: Question[];
      outcome: GameRoundOutcome | null;
      reward: { coins: number; stars: number } | null;
    }
  | {
      gameType: 'treasure';
      title: string;
      data: Question[];
      outcome: GameRoundOutcome | null;
      reward: { coins: number; stars: number } | null;
    };

export function App() {
  const [appState, setAppState] = useState<AppState>(() => loadAppState());
  const [extraPrefs, setExtraPrefs] = useState<ExtraPrefs>(() => loadExtraPrefs());
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [standaloneGame, setStandaloneGame] = useState<StandaloneGameSession | null>(null);
  const [targetedRequest, setTargetedRequest] = useState<TargetedPracticeRequest | null>(
    null,
  );
  const [printPayload, setPrintPayload] = useState<{
    config: WorksheetConfig;
    questions: Question[];
  } | null>(null);

  useEffect(() => {
    document.documentElement.dataset.paper = appState.progress.selectedPaper;
    document.documentElement.dataset.reducedMotion = String(
      appState.settings.reducedMotionOverride,
    );
    setSoundEnabled(appState.settings.soundEnabled);
    setTtsEnabled(appState.settings.ttsEnabled);
    saveAppState(appState);
  }, [appState]);

  useEffect(() => {
    saveExtraPrefs(extraPrefs);
  }, [extraPrefs]);

  const dueMistakesCount = useMemo(
    () => getDueMistakes(appState.mistakes).length,
    [appState.mistakes],
  );

  const handleNavigate = useCallback((tab: NavTab) => {
    stopSpeech();
    setStandaloneGame(null);
    setActiveTab(tab);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const handleToggleSound = useCallback(() => {
    setAppState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        soundEnabled: !prev.settings.soundEnabled,
      },
    }));
  }, []);

  const handleToggleTts = useCallback(() => {
    setAppState((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        ttsEnabled: !prev.settings.ttsEnabled,
      },
    }));
  }, []);

  const handleChangeSemester = useCallback((semester: Semester) => {
    setAppState((prev) => ({
      ...prev,
      settings: { ...prev.settings, defaultSemester: semester },
    }));
  }, []);

  const handleChangeLevel = useCallback((level: Level) => {
    setAppState((prev) => ({
      ...prev,
      settings: { ...prev.settings, defaultLevel: level },
    }));
  }, []);

  const handleUpdateSettings = useCallback((patch: Partial<AppState['settings']>) => {
    setAppState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const handleUpdateExtraPrefs = useCallback((patch: Partial<ExtraPrefs>) => {
    setExtraPrefs((prev) => ({ ...prev, ...patch }));
  }, []);

  const launchStandaloneMiniGame = useCallback(
    (gameType: GameType) => {
      const options = {
        semester: appState.settings.defaultSemester,
        level: appState.settings.defaultLevel,
        allowCarryOver10: extraPrefs.allowCarryOver10,
        highlightKeywords: extraPrefs.highlightKeywords,
      };

      stopSpeech();
      window.scrollTo({ top: 0, behavior: 'auto' });

      if (gameType === 'matching') {
        setStandaloneGame({
          gameType: 'matching',
          title: 'Cặp Bằng Nhau',
          data: generateMatchingSet(options),
          outcome: null,
          reward: null,
        });
      } else if (gameType === 'sorting') {
        setStandaloneGame({
          gameType: 'sorting',
          title: 'Sắp Xếp Tăng/Giảm Dần',
          data: generateSortingGrid(options),
          outcome: null,
          reward: null,
        });
      } else if (gameType === 'adventure') {
        setStandaloneGame({
          gameType: 'adventure',
          title: 'Vượt Chướng Ngại Vật',
          data: generateAdventureSet(options),
          outcome: null,
          reward: null,
        });
      } else {
        setStandaloneGame({
          gameType: 'treasure',
          title: 'Đi Tìm Kho Báu',
          data: generateTreasureSet(options),
          outcome: null,
          reward: null,
        });
      }
    },
    [appState.settings.defaultSemester, appState.settings.defaultLevel, extraPrefs],
  );

  const handleStandaloneMistake = useCallback(
    (gameType: GameType, question: Question, wrongAnswer: string) => {
      setAppState((prev) => ({
        ...prev,
        mistakes: upsertMistake(prev.mistakes, {
          question,
          source: gameType,
          wrongAnswer,
        }),
      }));
    },
    [],
  );

  const handleStandaloneComplete = useCallback(
    (gameType: GameType, outcome: GameRoundOutcome) => {
      const reward = calculatePracticeReward({
        correctCount: outcome.correctCount,
        totalCount: Math.max(1, outcome.totalCount),
        level: appState.settings.defaultLevel,
      });

      playRoundComplete();
      if (outcome.score >= 70) {
        fireGentleConfetti(appState.settings.reducedMotionOverride);
      }

      setAppState((prev) => {
        let next = addCoinsAndStars(prev, reward.coins, reward.stars);
        next = updateDailyMissionAndStreak(next, Math.max(1, outcome.totalCount));
        let nextMistakes = next.mistakes;
        for (const m of outcome.mistakes) {
          nextMistakes = upsertMistake(nextMistakes, {
            question: m.question,
            source: gameType,
            wrongAnswer: m.wrongAnswer,
          });
        }
        return { ...next, mistakes: nextMistakes };
      });

      setStandaloneGame((prev) => (prev ? { ...prev, outcome, reward } : null));
    },
    [appState.settings.defaultLevel, appState.settings.reducedMotionOverride],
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
        let next = recordTopicAttempt(prev, question.topic, isCorrect, comboStreak);
        if (!isCorrect) {
          next = {
            ...next,
            mistakes: upsertMistake(next.mistakes, {
              question,
              source: 'practice',
              wrongAnswer,
            }),
          };
        }
        return next;
      });

      setExtraPrefs((prev) => {
        const prevTopic = prev.topicTiming[question.topic];
        return {
          ...prev,
          topicTiming: {
            ...prev.topicTiming,
            [question.topic]: {
              totalSeconds: prevTopic.totalSeconds + Math.max(1, elapsedSeconds),
              count: prevTopic.count + 1,
            },
          },
        };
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
        let next = addCoinsAndStars(prev, summary.coins, summary.stars);
        next = updateDailyMissionAndStreak(next, summary.totalCount);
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
      let next = addExamResult(prev, result);
      next = addCoinsAndStars(next, reward.coins, reward.stars);

      const totalQuestionsInExam = result.rounds.reduce(
        (sum, r) => sum + Math.max(1, r.totalCount),
        0,
      );
      next = updateDailyMissionAndStreak(
        next,
        Math.max(next.settings.dailyGoalQuestions, totalQuestionsInExam),
      );

      // Update topic stats & persist all exam mistakes
      let nextMistakes = next.mistakes;
      for (const round of result.rounds) {
        const roundMistakeIds = new Set<string>();
        for (const m of round.mistakes) {
          roundMistakeIds.add(m.question.id);
          next = recordTopicAttempt(next, m.question.topic, false, 0);
          nextMistakes = upsertMistake(nextMistakes, {
            question: m.question,
            source: 'mock_exam',
            wrongAnswer: m.wrongAnswer,
          });
        }
        // Approximate topic credit for correct answers across the round
        const defaultTopic: TopicId =
          round.gameType === 'matching'
            ? 2
            : round.gameType === 'sorting'
              ? 3
              : round.gameType === 'adventure'
                ? 6
                : 1;
        const creditCount = Math.max(0, round.correctCount);
        for (let i = 0; i < creditCount; i += 1) {
          next = recordTopicAttempt(next, defaultTopic, true, 1);
        }
      }

      return { ...next, mistakes: nextMistakes };
    });
  }, []);

  const handleReviewAnswer = useCallback(
    (mistakeId: string, isCorrect: boolean, wrongAnswer: string) => {
      setAppState((prev) => {
        let next: AppState = {
          ...prev,
          mistakes: recordMistakeReview(prev.mistakes, mistakeId, isCorrect, wrongAnswer),
        };
        if (isCorrect) {
          next = addCoinsAndStars(next, 2, 0);
        }
        next = updateDailyMissionAndStreak(next, 1);
        return next;
      });
    },
    [],
  );

  const handleUnlockSticker = useCallback((stickerId: string, priceCoins: number) => {
    setAppState((prev) => unlockSticker(prev, stickerId, priceCoins));
  }, []);

  const handleSelectMascot = useCallback((mascotId: MascotId) => {
    setAppState((prev) => ({
      ...prev,
      progress: { ...prev.progress, selectedMascot: mascotId },
    }));
  }, []);

  const handleUnlockOrSelectAccessory = useCallback(
    (accessoryId: AccessoryId, priceCoins: number) => {
      setAppState((prev) => {
        if (prev.progress.unlockedAccessories.includes(accessoryId)) {
          return {
            ...prev,
            progress: { ...prev.progress, selectedAccessory: accessoryId },
          };
        }
        return unlockAccessory(prev, accessoryId, priceCoins);
      });
    },
    [],
  );

  const handleUnlockOrSelectPaper = useCallback(
    (paperId: PaperThemeId, priceCoins: number) => {
      setAppState((prev) => {
        if (prev.progress.unlockedPapers.includes(paperId)) {
          return {
            ...prev,
            progress: { ...prev.progress, selectedPaper: paperId },
          };
        }
        return unlockPaperTheme(prev, paperId, priceCoins);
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
          appState={appState}
          activeTab={activeTab}
          onNavigate={handleNavigate}
          onToggleSound={handleToggleSound}
          onToggleTts={handleToggleTts}
        />
      </div>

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
                <span className="rounded-pill bg-mint-soft px-2.5 py-0.5 text-xs font-bold text-mint-strong">
                  {LEVEL_LABELS[appState.settings.defaultLevel].name}
                </span>
                <span className="rounded-pill bg-surface px-2.5 py-0.5 text-xs font-semibold text-ink-muted">
                  {SEMESTER_LABELS[appState.settings.defaultSemester]}
                </span>
              </div>
            </div>

            {standaloneGame.outcome && standaloneGame.reward ? (
              <section className="rounded-card border-2 border-mint-strong bg-surface-elevated p-6 text-center shadow-card sm:p-8">
                <div className="flex justify-center">
                  <Mascot
                    mascotId={appState.progress.selectedMascot}
                    accessory={appState.progress.selectedAccessory}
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
                level={appState.settings.defaultLevel}
                semester={appState.settings.defaultSemester}
                mode="practice"
                ttsEnabled={appState.settings.ttsEnabled}
                onMistake={(q, wrong) => handleStandaloneMistake('matching', q, wrong)}
                onComplete={(outcome) => handleStandaloneComplete('matching', outcome)}
              />
            ) : standaloneGame.gameType === 'sorting' ? (
              <SortingGridGame
                gameSet={standaloneGame.data}
                level={appState.settings.defaultLevel}
                semester={appState.settings.defaultSemester}
                mode="practice"
                ttsEnabled={appState.settings.ttsEnabled}
                onMistake={(q, wrong) => handleStandaloneMistake('sorting', q, wrong)}
                onComplete={(outcome) => handleStandaloneComplete('sorting', outcome)}
              />
            ) : standaloneGame.gameType === 'adventure' ? (
              <AdventureClimbGame
                questions={standaloneGame.data}
                level={appState.settings.defaultLevel}
                semester={appState.settings.defaultSemester}
                mode="practice"
                ttsEnabled={appState.settings.ttsEnabled}
                mascotId={appState.progress.selectedMascot}
                onMistake={(q, wrong) => handleStandaloneMistake('adventure', q, wrong)}
                onComplete={(outcome) => handleStandaloneComplete('adventure', outcome)}
              />
            ) : (
              <TreasureFillGame
                questions={standaloneGame.data}
                level={appState.settings.defaultLevel}
                semester={appState.settings.defaultSemester}
                mode="practice"
                ttsEnabled={appState.settings.ttsEnabled}
                onMistake={(q, wrong) => handleStandaloneMistake('treasure', q, wrong)}
                onComplete={(outcome) => handleStandaloneComplete('treasure', outcome)}
              />
            )}
          </div>
        ) : activeTab === 'home' ? (
          <HomePage
            appState={appState}
            dueMistakesCount={dueMistakesCount}
            onChangeSemester={handleChangeSemester}
            onChangeLevel={handleChangeLevel}
            onStartMockExam={() => handleNavigate('exam')}
            onLaunchMiniGame={launchStandaloneMiniGame}
            onOpenPractice={() => handleNavigate('practice')}
            onOpenMistakes={() => handleNavigate('mistakes')}
          />
        ) : activeTab === 'practice' ? (
          <PracticePage
            appState={appState}
            allowCarryOver10={extraPrefs.allowCarryOver10}
            highlightKeywords={extraPrefs.highlightKeywords}
            targetedRequest={targetedRequest}
            onConsumeTargetedRequest={() => setTargetedRequest(null)}
            onRecordAttempt={handlePracticeAttempt}
            onSessionComplete={handlePracticeSessionComplete}
            onToggleTts={handleToggleTts}
          />
        ) : activeTab === 'exam' ? (
          <ExamPage
            appState={appState}
            defaultExamMinutes={extraPrefs.examMinutes}
            onChangeSemester={handleChangeSemester}
            onChangeLevel={handleChangeLevel}
            onChangeExamMinutes={(mins) => handleUpdateExtraPrefs({ examMinutes: mins })}
            onExamComplete={handleExamComplete}
            onExitToHome={() => handleNavigate('home')}
          />
        ) : activeTab === 'mistakes' ? (
          <MistakesPage
            appState={appState}
            highlightKeywords={extraPrefs.highlightKeywords}
            onReviewAnswer={handleReviewAnswer}
            onGoPractice={() => handleNavigate('practice')}
          />
        ) : activeTab === 'rewards' ? (
          <StickersPage
            appState={appState}
            onUnlockSticker={handleUnlockSticker}
            onSelectMascot={handleSelectMascot}
            onUnlockOrSelectAccessory={handleUnlockOrSelectAccessory}
            onUnlockOrSelectPaper={handleUnlockOrSelectPaper}
          />
        ) : (
          <ParentPage
            appState={appState}
            extraPrefs={extraPrefs}
            onUpdateSettings={handleUpdateSettings}
            onUpdateExtraPrefs={handleUpdateExtraPrefs}
            onReplaceAppState={setAppState}
            onResetAll={(freshState, freshPrefs) => {
              setAppState(freshState);
              setExtraPrefs(freshPrefs);
            }}
            onLaunchTargetedPractice={handleLaunchTargetedPractice}
            onOpenPrintWorksheet={(config, questions) =>
              setPrintPayload({ config, questions })
            }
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
