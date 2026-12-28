import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  AlertTriangle,
  Award,
  CheckCircle2,
  ChevronRight,
  Clock,
  Coins,
  Eye,
  EyeOff,
  Home,
  Medal,
  RefreshCw,
  ShieldCheck,
  Star,
  Timer,
  Volume2,
  X,
} from 'lucide-react';
import {
  LEVEL_LABELS,
  SEMESTER_LABELS,
  TRAP_LABELS,
  type GameRoundOutcome,
  type MockExamEngineProps,
} from '../contracts';
import {
  generateAdventureSet,
  generateMatchingSet,
  generateMixedFinalSet,
  generateSortingGrid,
  generateTreasureSet,
  mergeIntoRecentHistory,
} from '../generators';
import type {
  MatchingGameSet,
  MockExamConfig,
  MockExamResult,
  MockExamRoundResult,
  Question,
  RecentQuestionHistory,
  SortingGameSet,
} from '../types';
import { calculateExamReward, calculateMedalTitle } from '../utils/gamification';
import { playClick, playFanfare, playRoundComplete } from '../utils/sound';
import { speakVietnamese, stopSpeech } from '../utils/tts';
import { formatAnswerWithUnit } from '../pages/extraPrefs';
import { VisualRenderer } from '../visuals/VisualRenderer';
import { Mascot } from '../components/Mascot';
import { AdventureClimbGame } from './AdventureClimbGame';
import { MatchingPairsGame } from './MatchingPairsGame';
import { SortingGridGame } from './SortingGridGame';
import { TreasureFillGame } from './TreasureFillGame';

type RoundPayload =
  | { kind: 'matching'; data: MatchingGameSet }
  | { kind: 'sorting'; data: SortingGameSet }
  | { kind: 'adventure'; data: Question[] }
  | { kind: 'treasure'; data: Question[] };

function formatMMSS(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function buildRoundPayloads(
  config: MockExamConfig,
  opts: {
    allowCarryOver10: boolean;
    allowDivisibilityRules: boolean;
    highlightKeywords: boolean;
    recentHistory?: RecentQuestionHistory;
  },
): RoundPayload[] {
  const highlightKeywords =
    opts.highlightKeywords && (config.level === 'truong' || config.level === 'huyen');
  const baseOpts = {
    grade: config.grade,
    semester: config.semester,
    level: config.level,
    allowCarryOver10: opts.allowCarryOver10,
    allowDivisibilityRules: opts.allowDivisibilityRules,
    highlightKeywords,
    recentHistory: opts.recentHistory,
  };

  return config.rounds.map((round) => {
    switch (round.gameType) {
      case 'matching':
        return {
          kind: 'matching',
          data: generateMatchingSet(baseOpts),
        };
      case 'sorting':
        return {
          kind: 'sorting',
          data: generateSortingGrid(baseOpts),
        };
      case 'treasure':
        return {
          kind: 'treasure',
          data: generateTreasureSet({
            ...baseOpts,
            count: round.itemCount || 10,
          }),
        };
      case 'adventure':
      default: {
        const questions =
          round.roundIndex === 3
            ? generateMixedFinalSet({
                ...baseOpts,
                count: round.itemCount || 10,
              })
            : generateAdventureSet({
                ...baseOpts,
                count: round.itemCount || 10,
              });
        return {
          kind: 'adventure',
          data: questions,
        };
      }
    }
  });
}

function triggerExamFanfareConfetti(reducedMotionOverride: boolean): void {
  if (typeof window === 'undefined' || reducedMotionOverride) return;
  if (document.documentElement.getAttribute('data-reduced-motion') === 'true') return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }
  confetti({
    particleCount: 85,
    spread: 80,
    origin: { y: 0.6 },
    disableForReducedMotion: true,
  });
}

type MockExamEngineInternalProps = MockExamEngineProps & {
  onRecordRecentQuestions?: (
    questions: readonly Question[],
    sortDirection?: 'asc' | 'desc',
  ) => void;
};

export const MockExamEngine: React.FC<MockExamEngineInternalProps> = ({
  config,
  gradeState,
  onRoundComplete,
  onExamComplete,
  onRecordRecentQuestions,
  onExit,
}) => {
  const [attemptKey, setAttemptKey] = useState(0);
  const [phase, setPhase] = useState<'playing' | 'transition' | 'summary'>('playing');
  const [activeRoundIdx, setActiveRoundIdx] = useState(0);
  const [roundResults, setRoundResults] = useState<MockExamRoundResult[]>([]);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [hideCountdown, setHideCountdown] = useState(!gradeState.settings.enableTimer);
  const [confirmExit, setConfirmExit] = useState(false);
  const [showMistakeReview, setShowMistakeReview] = useState(false);

  const examFinishedRef = useRef(false);
  const finalResultRef = useRef<MockExamResult | null>(null);
  const roundResultsRef = useRef<MockExamRoundResult[]>([]);
  const elapsedRef = useRef(0);
  const sessionRecentHistoryRef = useRef<RecentQuestionHistory | undefined>(
    gradeState.recentHistory,
  );

  const examHighlightKeywords =
    gradeState.settings.highlightKeywords &&
    (config.level === 'truong' || config.level === 'huyen');

  const payloads = useMemo(() => {
    const built = buildRoundPayloads(config, {
      allowCarryOver10: gradeState.settings.allowCarryOver10,
      allowDivisibilityRules: gradeState.settings.allowDivisibilityRules,
      highlightKeywords: gradeState.settings.highlightKeywords,
      recentHistory: sessionRecentHistoryRef.current,
    });
    const generatedQuestions: Question[] = [];
    let sortDirection: 'asc' | 'desc' | undefined;
    for (const p of built) {
      if (p.kind === 'adventure' || p.kind === 'treasure') {
        generatedQuestions.push(...p.data);
      } else if (p.kind === 'sorting') {
        sortDirection = p.data.direction;
      }
    }
    sessionRecentHistoryRef.current = mergeIntoRecentHistory(
      sessionRecentHistoryRef.current,
      generatedQuestions,
      sortDirection,
    );
    return built;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config, attemptKey]);

  useEffect(() => {
    if (!onRecordRecentQuestions) return;
    const generatedQuestions: Question[] = [];
    let sortDirection: 'asc' | 'desc' | undefined;
    for (const p of payloads) {
      if (p.kind === 'adventure' || p.kind === 'treasure') {
        generatedQuestions.push(...p.data);
      } else if (p.kind === 'sorting') {
        sortDirection = p.data.direction;
      }
    }
    if (generatedQuestions.length > 0 || sortDirection) {
      onRecordRecentQuestions(generatedQuestions, sortDirection);
    }
  }, [payloads, onRecordRecentQuestions]);

  const finalizeExam = useCallback(
    (collectedRounds: MockExamRoundResult[], finalElapsed: number) => {
      if (examFinishedRef.current) return;
      examFinishedRef.current = true;

      // Fill any unfinished rounds (e.g., if countdown expired) with 0 score entries
      const completeRounds: MockExamRoundResult[] = config.rounds.map((spec) => {
        const found = collectedRounds.find((r) => r.roundIndex === spec.roundIndex);
        if (found) return found;
        return {
          roundIndex: spec.roundIndex,
          gameType: spec.gameType,
          title: spec.title,
          score: 0,
          maxScore: 100,
          correctCount: 0,
          totalCount: spec.itemCount,
          elapsedSeconds: 0,
          mistakes: [],
        };
      });

      const totalScore = completeRounds.reduce((sum, r) => sum + r.score, 0);
      const medalTitle = calculateMedalTitle(totalScore, 300);

      const examResult: MockExamResult = {
        id: `exam_${Date.now()}`,
        grade: config.grade,
        level: config.level,
        semester: config.semester,
        totalScore,
        maxScore: 300,
        elapsedSeconds: Math.max(1, finalElapsed),
        completedAt: Date.now(),
        medalTitle,
        rounds: completeRounds,
      };

      finalResultRef.current = examResult;
      setRoundResults(completeRounds);
      roundResultsRef.current = completeRounds;
      setPhase('summary');

      playFanfare();
      triggerExamFanfareConfetti(gradeState.settings.reducedMotionOverride);
      onExamComplete(examResult);
    },
    [gradeState.settings.reducedMotionOverride, config, onExamComplete],
  );

  // Elapsed timer while actively playing
  useEffect(() => {
    if (phase !== 'playing') return;

    const timerId = window.setInterval(() => {
      setElapsedSeconds((prev) => {
        const next = prev + 1;
        elapsedRef.current = next;
        return next;
      });
    }, 1000);

    return () => window.clearInterval(timerId);
  }, [phase]);

  // Auto-submit when countdown expires (only when timer is enabled)
  useEffect(() => {
    if (
      phase === 'playing' &&
      gradeState.settings.enableTimer &&
      config.durationSeconds > 0 &&
      elapsedSeconds >= config.durationSeconds
    ) {
      finalizeExam(roundResultsRef.current, elapsedSeconds);
    }
  }, [
    phase,
    gradeState.settings.enableTimer,
    config.durationSeconds,
    elapsedSeconds,
    finalizeExam,
  ]);

  useEffect(() => {
    return () => {
      stopSpeech();
    };
  }, []);

  const handleRoundFinished = (outcome: GameRoundOutcome) => {
    const spec = config.rounds[activeRoundIdx];
    if (!spec) return;

    const roundResult: MockExamRoundResult = {
      roundIndex: spec.roundIndex,
      gameType: spec.gameType,
      title: spec.title,
      score: outcome.score,
      maxScore: 100,
      correctCount: outcome.correctCount,
      totalCount: outcome.totalCount,
      elapsedSeconds: outcome.elapsedSeconds,
      mistakes: outcome.mistakes,
    };

    const nextResults = [...roundResultsRef.current, roundResult];
    roundResultsRef.current = nextResults;
    setRoundResults(nextResults);
    onRoundComplete?.(roundResult);

    if (activeRoundIdx + 1 >= config.rounds.length) {
      finalizeExam(nextResults, elapsedRef.current);
    } else {
      playRoundComplete();
      setPhase('transition');
    }
  };

  const handleStartNextRound = () => {
    playClick();
    setActiveRoundIdx((prev) => prev + 1);
    setPhase('playing');
  };

  const handleRestartExam = () => {
    playClick();
    stopSpeech();
    examFinishedRef.current = false;
    finalResultRef.current = null;
    roundResultsRef.current = [];
    elapsedRef.current = 0;
    setRoundResults([]);
    setActiveRoundIdx(0);
    setElapsedSeconds(0);
    setConfirmExit(false);
    setShowMistakeReview(false);
    setPhase('playing');
    setAttemptKey((prev) => prev + 1);
  };

  const liveScore = roundResults.reduce((sum, r) => sum + r.score, 0);
  const remainingSeconds = Math.max(0, config.durationSeconds - elapsedSeconds);
  const lowTimeWarning = config.durationSeconds > 0 && remainingSeconds <= 60;

  // --- SUMMARY / CERTIFICATE VIEW ---
  if (phase === 'summary') {
    const summaryResult = finalResultRef.current;
    const totalScore = summaryResult?.totalScore ?? liveScore;
    const medalTitle = summaryResult?.medalTitle ?? calculateMedalTitle(totalScore, 300);
    const totalElapsed = summaryResult?.elapsedSeconds ?? elapsedSeconds;
    const reward = calculateExamReward({
      totalScore,
      maxScore: 300,
      level: config.level,
    });

    const allMistakes = roundResults.flatMap((r) =>
      r.mistakes.map((m) => ({ ...m, roundTitle: r.title })),
    );
    const totalItems = roundResults.reduce((sum, r) => sum + r.totalCount, 0);
    const secondsPerItem =
      totalItems > 0 ? Math.max(1, Math.round(totalElapsed / totalItems)) : 0;

    return (
      <div className="mx-auto max-w-3xl space-y-5">
        {/* Certificate Card */}
        <section
          aria-label="Giấy khen Violympic"
          className="rounded-[1.75rem] border-4 border-honey bg-surface-elevated p-5 sm:p-8 shadow-card animate-pop-in"
        >
          <div className="text-center">
            <div className="mx-auto mb-3 flex h-16 w-16 items-center justify-center rounded-full border-2 border-honey-strong bg-honey text-ink shadow-card">
              <Award className="h-9 w-9" aria-hidden="true" />
            </div>

            <p className="font-display text-sm font-bold text-honey-strong">
              GIẤY KHEN VIOLYMPIC TOÁN LỚP {config.grade}
            </p>
            <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-ink">
              {medalTitle}
            </h1>
            <p className="mt-1 text-base font-semibold text-ink-muted">
              Chúc mừng{' '}
              <span className="font-bold text-ink">
                {gradeState.settings.childName || 'Siêu Sao Nhí'}
              </span>{' '}
              đã hoàn thành vòng thi {LEVEL_LABELS[config.level].name} (
              {SEMESTER_LABELS[config.semester]})
            </p>
          </div>

          {/* Mascot + Big Total Score */}
          <div className="mt-5 flex flex-col sm:flex-row items-center justify-center gap-5 rounded-card border-2 border-line bg-paper p-5">
            <Mascot
              mascotId={gradeState.progress.selectedMascot}
              accessory={gradeState.progress.selectedAccessory}
              mood={totalScore >= 220 ? 'celebrate' : 'happy'}
              size="md"
            />
            <div className="text-center sm:text-left">
              <p className="font-display text-sm font-bold text-ink-muted">
                Tổng điểm 3 bài thi
              </p>
              <p className="font-num text-5xl font-bold text-mint-strong">
                {totalScore}
                <span className="text-2xl text-ink-muted"> / 300</span>
              </p>
              <div className="mt-2 flex flex-wrap items-center justify-center sm:justify-start gap-2">
                <span className="inline-flex items-center gap-1 rounded-pill bg-honey-soft px-3 py-1 font-num text-sm font-bold text-honey-strong">
                  <Coins className="h-4 w-4" aria-hidden="true" />
                  <span>+{reward.coins} xu</span>
                </span>
                <span className="inline-flex items-center gap-1 rounded-pill bg-mint-soft px-3 py-1 font-num text-sm font-bold text-mint-strong">
                  <Star className="h-4 w-4" aria-hidden="true" />
                  <span>+{reward.stars} sao</span>
                </span>
              </div>
            </div>
          </div>

          {/* Speed & Accuracy Stats */}
          <div className="mt-4 grid grid-cols-3 gap-2.5 text-center">
            <div className="rounded-card border border-line bg-surface p-3">
              <p className="text-xs font-bold text-ink-muted">Thời gian làm bài</p>
              <p className="mt-1 font-num text-xl font-bold text-ink">
                {formatMMSS(totalElapsed)}
              </p>
            </div>
            <div className="rounded-card border border-line bg-surface p-3">
              <p className="text-xs font-bold text-ink-muted">Tốc độ trung bình</p>
              <p className="mt-1 font-num text-xl font-bold text-sky-strong">
                {secondsPerItem} giây/câu
              </p>
            </div>
            <div className="rounded-card border border-line bg-surface p-3">
              <p className="text-xs font-bold text-ink-muted">Số lỗi nhầm</p>
              <p className="mt-1 font-num text-xl font-bold text-peach-strong">
                {allMistakes.length}
              </p>
            </div>
          </div>

          {/* 3-Round Breakdown */}
          <div className="mt-5 space-y-2">
            <h2 className="font-display text-base font-bold text-ink">
              Kết quả chi tiết từng bài thi
            </h2>
            <div className="divide-y divide-line rounded-card border border-line bg-paper">
              {roundResults.map((round) => (
                <div
                  key={round.roundIndex}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
                >
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-mint-soft font-num text-sm font-bold text-mint-strong">
                      {round.roundIndex}
                    </span>
                    <div>
                      <p className="font-display text-base font-bold text-ink">
                        {round.title}
                      </p>
                      <p className="font-num text-xs text-ink-muted">
                        Đúng {round.correctCount}/{round.totalCount} trong{' '}
                        {formatMMSS(round.elapsedSeconds)}
                      </p>
                    </div>
                  </div>
                  <span className="rounded-pill bg-mint-soft px-3.5 py-1 font-num text-base font-bold text-mint-strong">
                    {round.score} / 100
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Mistake Notebook Confirmation */}
          {allMistakes.length > 0 && (
            <div className="mt-4 flex items-center gap-2.5 rounded-card border border-mint bg-mint-soft px-4 py-3 text-sm font-semibold text-mint-strong">
              <ShieldCheck className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>
                Đã tự động thêm {allMistakes.length} câu làm nhầm vào Sổ ôn lỗi sai để bé luyện lại!
              </span>
            </div>
          )}

          {/* Action Buttons */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {allMistakes.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setShowMistakeReview((prev) => !prev);
                }}
                className="flex min-h-[56px] items-center gap-2 rounded-card border-2 border-peach-strong bg-peach-soft px-5 font-display text-base font-bold text-peach-strong shadow-btn transition-tactile hover:bg-peach hover:text-on-accent active:translate-y-0.5"
              >
                <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>
                  {showMistakeReview
                    ? 'Ẩn giải thích câu sai'
                    : `Xem giải thích toàn bộ câu sai (${allMistakes.length})`}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={handleRestartExam}
              className="flex min-h-[56px] items-center gap-2 rounded-card border-2 border-mint-strong bg-mint px-6 font-display text-base font-bold text-on-accent shadow-btn transition-tactile hover:bg-mint-strong active:translate-y-0.5"
            >
              <RefreshCw className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>Thi lại đề mới</span>
            </button>

            <button
              type="button"
              onClick={() => {
                playClick();
                stopSpeech();
                onExit();
              }}
              className="flex min-h-[56px] items-center gap-2 rounded-card border-2 border-line-strong bg-surface-elevated px-5 font-display text-base font-bold text-ink shadow-btn transition-tactile hover:bg-surface active:translate-y-0.5"
            >
              <Home className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>Về Trang chủ</span>
            </button>
          </div>
        </section>

        {/* Interactive Step-by-Step Mistake Explanations */}
        {showMistakeReview && allMistakes.length > 0 && (
          <section
            aria-label="Giải thích chi tiết các câu sai"
            className="space-y-4 rounded-[1.5rem] border-2 border-line bg-paper p-5 shadow-card"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-xl font-bold text-ink">
                Giải thích từng câu bé làm nhầm
              </h2>
              <span className="rounded-pill bg-peach-soft px-3 py-1 font-num text-sm font-bold text-peach-strong">
                {allMistakes.length} câu
              </span>
            </div>

            <div className="space-y-5">
              {allMistakes.map((entry, idx) => {
                const q = entry.question;
                const visual = q.explainVisualPayload ?? q.visualPayload;
                const trapLabel = q.trapTag ? TRAP_LABELS[q.trapTag] : null;
                const formattedCorrect = formatAnswerWithUnit(q.correctAnswer, q.unit);
                const formattedWrong = formatAnswerWithUnit(entry.wrongAnswer, q.unit);

                return (
                  <article
                    key={`${q.id}-${idx}`}
                    className="space-y-3 border-b-2 border-line pb-5 last:border-b-0 last:pb-0"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="inline-block rounded-pill bg-surface px-2.5 py-0.5 text-xs font-bold text-ink-muted">
                          {entry.roundTitle}
                        </span>
                        <h3 className="mt-1 font-display text-lg font-bold text-ink">
                          Câu {idx + 1}: {q.promptText}
                        </h3>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          playClick();
                          speakVietnamese(
                            `${q.promptText}. Đáp án đúng là ${formattedCorrect}. ${q.kidExplanationSteps.join('. ')}`,
                            { force: true },
                          );
                        }}
                        className="flex min-h-[40px] items-center gap-1.5 rounded-pill border border-sky bg-sky-soft px-3 py-1 font-display text-xs font-bold text-sky-strong hover:bg-sky hover:text-on-accent"
                      >
                        <Volume2 className="h-4 w-4" aria-hidden="true" />
                        <span>Nghe giải thích</span>
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-pill border border-danger bg-danger-soft px-3 py-1 font-num text-sm font-bold text-danger-strong">
                        Bé chọn: {formattedWrong || entry.wrongAnswer}
                      </span>
                      <span className="rounded-pill border border-mint bg-mint-soft px-3 py-1 font-num text-sm font-bold text-mint-strong">
                        Đáp án đúng: {formattedCorrect}
                      </span>
                    </div>

                    {trapLabel && (
                      <div className="flex items-center gap-2 rounded-card border border-peach bg-peach-soft px-3.5 py-2 text-sm font-semibold text-peach-strong">
                        <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>Bẫy đề thi: {trapLabel}</span>
                      </div>
                    )}

                    {visual && (
                      <div className="rounded-card border border-line bg-surface p-3">
                        <VisualRenderer
                          payload={visual}
                          interactive
                          explainMode
                          showAnswer
                        />
                      </div>
                    )}

                    {q.kidExplanationSteps.length > 0 && (
                      <ol className="space-y-1.5">
                        {q.kidExplanationSteps.map((step, sIdx) => (
                          <li
                            key={sIdx}
                            className="flex items-start gap-2.5 text-sm sm:text-base text-ink"
                          >
                            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-mint font-num text-xs font-bold text-on-accent">
                              {sIdx + 1}
                            </span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>
                    )}
                  </article>
                );
              })}
            </div>
          </section>
        )}
      </div>
    );
  }

  // --- TOP EXAM BAR + ACTIVE ROUND / TRANSITION ---
  const currentSpec = config.rounds[activeRoundIdx];
  const currentPayload = payloads[activeRoundIdx];
  const lastCompletedRound = roundResults[roundResults.length - 1];
  const nextSpec = config.rounds[activeRoundIdx + 1];

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      {/* Top Exam Control Bar */}
      <div className="rounded-card border-2 border-line bg-surface-elevated p-3.5 shadow-card">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* 3-Round Stepper */}
          <div className="flex flex-wrap items-center gap-1.5">
            {config.rounds.map((round, idx) => {
              const finished = roundResults.find(
                (r) => r.roundIndex === round.roundIndex,
              );
              const isCurrent = idx === activeRoundIdx && phase === 'playing';

              let pillClass = 'border-line bg-surface text-ink-muted';
              if (finished) {
                pillClass = 'border-mint bg-mint-soft text-mint-strong';
              } else if (isCurrent) {
                pillClass = 'border-sky-strong bg-sky text-on-accent';
              }

              return (
                <div
                  key={round.roundIndex}
                  className={`flex items-center gap-1.5 rounded-pill border-2 px-3 py-1 font-display text-xs sm:text-sm font-bold ${pillClass}`}
                >
                  {finished ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <Medal className="h-4 w-4 shrink-0" aria-hidden="true" />
                  )}
                  <span className="whitespace-nowrap">Bài {round.roundIndex}</span>
                  {finished && (
                    <span className="font-num">{finished.score}đ</span>
                  )}
                </div>
              );
            })}
          </div>

          {/* Score + Timers + Exit */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1 rounded-pill bg-honey-soft px-3 py-1.5 font-num text-sm font-bold text-honey-strong">
              <span>{liveScore} / 300đ</span>
            </span>

            {/* Elapsed time (always visible for Violympic speed tracking) */}
            <span
              title="Thời gian đã làm bài"
              className="inline-flex items-center gap-1 rounded-pill border border-line bg-paper px-3 py-1.5 font-num text-sm font-bold text-ink"
            >
              <Clock className="h-4 w-4 text-sky-strong" aria-hidden="true" />
              <span>{formatMMSS(elapsedSeconds)}</span>
            </span>

            {/* Optional Countdown */}
            {config.durationSeconds > 0 && !hideCountdown && (
              <span
                title="Thời gian còn lại"
                className={`inline-flex items-center gap-1 rounded-pill border-2 px-3 py-1.5 font-num text-sm font-bold ${
                  lowTimeWarning
                    ? 'border-danger bg-danger-soft text-danger-strong'
                    : 'border-peach bg-peach-soft text-peach-strong'
                }`}
              >
                <Timer className="h-4 w-4" aria-hidden="true" />
                <span>{formatMMSS(remainingSeconds)}</span>
              </span>
            )}

            {config.durationSeconds > 0 && (
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setHideCountdown((prev) => !prev);
                }}
                aria-label={hideCountdown ? 'Hiện đồng hồ đếm ngược' : 'Ẩn đồng hồ đếm ngược'}
                title={hideCountdown ? 'Hiện đồng hồ đếm ngược' : 'Ẩn đồng hồ đếm ngược'}
                className="flex h-10 w-10 items-center justify-center rounded-pill border border-line bg-surface text-ink-muted hover:text-ink"
              >
                {hideCountdown ? (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            )}

            {!confirmExit ? (
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setConfirmExit(true);
                }}
                className="flex min-h-[40px] items-center gap-1 rounded-pill border border-line bg-surface px-3 font-display text-xs sm:text-sm font-bold text-ink-muted hover:border-danger hover:text-danger-strong"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>Thoát</span>
              </button>
            ) : (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    stopSpeech();
                    onExit();
                  }}
                  className="min-h-[40px] rounded-pill bg-danger px-3 font-display text-xs font-bold text-on-accent"
                >
                  Xác nhận thoát
                </button>
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setConfirmExit(false);
                  }}
                  className="min-h-[40px] rounded-pill border border-line bg-surface px-3 font-display text-xs font-bold text-ink"
                >
                  Thi tiếp
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Transition Screen Between Rounds */}
      {phase === 'transition' && lastCompletedRound && nextSpec ? (
        <section className="mx-auto max-w-xl rounded-[1.5rem] border-2 border-mint bg-surface-elevated p-6 sm:p-8 text-center shadow-card animate-pop-in">
          <div className="mb-4 flex justify-center">
            <Mascot
              mascotId={gradeState.progress.selectedMascot}
              accessory={gradeState.progress.selectedAccessory}
              mood="happy"
              size="md"
            />
          </div>

          <p className="font-display text-sm font-bold text-mint-strong">
            Hoàn thành Bài {lastCompletedRound.roundIndex}
          </p>
          <h2 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-ink">
            Đạt {lastCompletedRound.score} / 100 điểm!
          </h2>
          <p className="mt-1 font-num text-base text-ink-muted">
            Thời gian bài thi: {formatMMSS(lastCompletedRound.elapsedSeconds)}
          </p>

          <div className="mt-5 rounded-card border border-line bg-surface p-4 text-left">
            <p className="font-display text-sm font-bold text-sky-strong">
              Bài tiếp theo
            </p>
            <p className="mt-0.5 font-display text-lg font-bold text-ink">
              {/^Bài\s+\d+\s*:/i.test(nextSpec.title)
                ? nextSpec.title
                : `Bài ${nextSpec.roundIndex}: ${nextSpec.title}`}
            </p>
            <p className="mt-1 text-sm text-ink-muted">{nextSpec.description}</p>
          </div>

          <button
            type="button"
            onClick={handleStartNextRound}
            className="mt-6 inline-flex min-h-[58px] items-center justify-center gap-2 rounded-card border-2 border-mint-strong bg-mint px-8 font-display text-lg font-bold text-on-accent shadow-btn transition-tactile hover:bg-mint-strong active:translate-y-0.5"
          >
            <span>Vào Bài {nextSpec.roundIndex}</span>
            <ChevronRight className="h-5 w-5 shrink-0" aria-hidden="true" />
          </button>
        </section>
      ) : (
        /* Active Mini-Game Round */
        currentSpec &&
        currentPayload && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1">
              <div>
                <h2 className="font-display text-xl sm:text-2xl font-bold text-ink">
                  {/^Bài\s+\d+\s*:/i.test(currentSpec.title)
                    ? currentSpec.title
                    : `Bài ${currentSpec.roundIndex}: ${currentSpec.title}`}
                </h2>
                <p className="text-sm text-ink-muted">{currentSpec.description}</p>
              </div>
              <span className="rounded-pill bg-sky-soft px-3 py-1 font-display text-xs sm:text-sm font-bold text-sky-strong">
                {LEVEL_LABELS[config.level].name}
              </span>
            </div>

            {currentPayload.kind === 'matching' && (
              <MatchingPairsGame
                key={`r-${attemptKey}-${activeRoundIdx}`}
                gameSet={currentPayload.data}
                grade={config.grade}
                level={config.level}
                semester={config.semester}
                mode="exam"
                maxMistakes={gradeState.settings.maxMistakesExam}
                ttsEnabled={gradeState.settings.ttsEnabled}
                onComplete={handleRoundFinished}
              />
            )}

            {currentPayload.kind === 'sorting' && (
              <SortingGridGame
                key={`r-${attemptKey}-${activeRoundIdx}`}
                gameSet={currentPayload.data}
                grade={config.grade}
                level={config.level}
                semester={config.semester}
                mode="exam"
                maxMistakes={gradeState.settings.maxMistakesExam}
                ttsEnabled={gradeState.settings.ttsEnabled}
                onComplete={handleRoundFinished}
              />
            )}

            {currentPayload.kind === 'adventure' && (
              <AdventureClimbGame
                key={`r-${attemptKey}-${activeRoundIdx}`}
                questions={currentPayload.data}
                grade={config.grade}
                level={config.level}
                semester={config.semester}
                mode="exam"
                requireSimplifiedFraction={gradeState.settings.requireSimplifiedFraction}
                highlightKeywords={examHighlightKeywords}
                ttsEnabled={gradeState.settings.ttsEnabled}
                mascotId={gradeState.progress.selectedMascot}
                onComplete={handleRoundFinished}
              />
            )}

            {currentPayload.kind === 'treasure' && (
              <TreasureFillGame
                key={`r-${attemptKey}-${activeRoundIdx}`}
                questions={currentPayload.data}
                grade={config.grade}
                level={config.level}
                semester={config.semester}
                mode="exam"
                requireSimplifiedFraction={gradeState.settings.requireSimplifiedFraction}
                highlightKeywords={examHighlightKeywords}
                ttsEnabled={gradeState.settings.ttsEnabled}
                onComplete={handleRoundFinished}
              />
            )}
          </div>
        )
      )}
    </div>
  );
};

export default MockExamEngine;
