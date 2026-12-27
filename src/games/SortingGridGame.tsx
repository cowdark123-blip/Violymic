import React, { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import {
  ArrowDownWideNarrow,
  ArrowUpNarrowWide,
  CheckCircle2,
  ChevronRight,
  Heart,
  Sparkles,
  Volume2,
} from 'lucide-react';
import type { GameRoundOutcome, SortingGridGameProps } from '../contracts';
import { createMistakeQuestionFromSorting } from '../generators';
import type { Question, SortingItem } from '../types';
import { compareExactKey } from '../utils/fraction';
import { playClick, playCorrect, playRoundComplete, playWrong } from '../utils/sound';
import { speakVietnamese, stopSpeech } from '../utils/tts';

function buildTilePoints(count: number): number[] {
  if (count <= 0) return [];
  const base = Math.floor(100 / count);
  const remainder = 100 - base * count;
  return Array.from({ length: count }, (_, idx) =>
    idx >= count - remainder ? base + 1 : base,
  );
}

function triggerCelebrationConfetti(): void {
  if (typeof window === 'undefined') return;
  if (document.documentElement.getAttribute('data-reduced-motion') === 'true') return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }
  confetti({
    particleCount: 55,
    spread: 65,
    origin: { y: 0.65 },
    disableForReducedMotion: true,
  });
}

export const SortingGridGame: React.FC<SortingGridGameProps> = ({
  gameSet,
  grade,
  level,
  semester,
  mode,
  maxMistakes = 3,
  ttsEnabled = true,
  onComplete,
  onMistake,
}) => {
  const effectiveGrade = gameSet.grade ?? grade ?? 1;
  const [pickedItems, setPickedItems] = useState<SortingItem[]>([]);
  const [wrongTileId, setWrongTileId] = useState<string | null>(null);
  const [shakePhase, setShakePhase] = useState<0 | 1 | 2>(0);
  const [score, setScore] = useState(0);
  const [mistakeCount, setMistakeCount] = useState(0);
  const [consecutiveWrong, setConsecutiveWrong] = useState(0);
  const [feedbackNote, setFeedbackNote] = useState<string | null>(null);

  const mistakesRef = useRef<Array<{ question: Question; wrongAnswer: string }>>([]);
  const startTimeRef = useRef<number>(Date.now());
  const completedRef = useRef<boolean>(false);
  const timeoutsRef = useRef<number[]>([]);

  const sortedSequence = useMemo(() => {
    return [...gameSet.items].sort((a, b) =>
      gameSet.direction === 'asc' ? compareExactKey(a, b) : compareExactKey(b, a),
    );
  }, [gameSet.direction, gameSet.items]);

  const tilePoints = useMemo(
    () => buildTilePoints(gameSet.items.length),
    [gameSet.items.length],
  );

  const pickedIdSet = useMemo(
    () => new Set(pickedItems.map((item) => item.id)),
    [pickedItems],
  );

  const directionSpeech =
    effectiveGrade === 4
      ? gameSet.direction === 'asc'
        ? 'Hãy chọn các ô theo thứ tự tăng dần, từ bé đến lớn!'
        : 'Hãy chọn các ô theo thứ tự giảm dần, từ lớn đến bé!'
      : gameSet.direction === 'asc'
        ? 'Bé hãy chọn các ô theo thứ tự tăng dần, từ bé đến lớn nhé!'
        : 'Bé hãy chọn các ô theo thứ tự giảm dần, từ lớn đến bé nhé!';

  useEffect(() => {
    setPickedItems([]);
    setWrongTileId(null);
    setShakePhase(0);
    setScore(0);
    setMistakeCount(0);
    setConsecutiveWrong(0);
    setFeedbackNote(null);
    mistakesRef.current = [];
    startTimeRef.current = Date.now();
    completedRef.current = false;

    if (ttsEnabled) {
      speakVietnamese(directionSpeech);
    }

    return () => {
      for (const id of timeoutsRef.current) {
        window.clearTimeout(id);
      }
      timeoutsRef.current = [];
      stopSpeech();
    };
  }, [gameSet, ttsEnabled, directionSpeech]);

  const scheduleTimeout = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timeoutsRef.current.push(id);
  };

  const finishRound = (finalScore: number, correctCount: number) => {
    if (completedRef.current) return;
    completedRef.current = true;
    const elapsedSeconds = Math.max(
      1,
      Math.round((Date.now() - startTimeRef.current) / 1000),
    );
    const outcome: GameRoundOutcome = {
      score: Math.min(100, finalScore),
      maxScore: 100,
      correctCount,
      totalCount: gameSet.items.length,
      elapsedSeconds,
      mistakes: [...mistakesRef.current],
    };
    onComplete(outcome);
  };

  const expectedItem = sortedSequence[pickedItems.length];

  const handleTileClick = (item: SortingItem) => {
    if (completedRef.current) return;
    if (pickedIdSet.has(item.id)) return;
    if (wrongTileId !== null) return;
    if (!expectedItem) return;

    if (compareExactKey(item, expectedItem) === 0) {
      // Correct tile!
      playCorrect();
      const stepIndex = pickedItems.length;
      const pts = tilePoints[stepIndex] ?? 0;
      const nextScore = Math.min(100, score + pts);
      const nextPicked = [...pickedItems, item];

      setPickedItems(nextPicked);
      setScore(nextScore);
      setConsecutiveWrong(0);
      setFeedbackNote(`Đúng rồi! ${item.display} (+${pts} điểm)`);

      if (nextPicked.length >= gameSet.items.length) {
        playRoundComplete();
        triggerCelebrationConfetti();
        scheduleTimeout(() => {
          finishRound(nextScore, nextPicked.length);
        }, 480);
      }
    } else {
      // Wrong tile!
      playWrong();
      const mistakeQ = createMistakeQuestionFromSorting(
        expectedItem,
        item,
        gameSet.direction,
        semester,
        level,
        effectiveGrade,
      );
      mistakesRef.current.push({ question: mistakeQ, wrongAnswer: item.display });
      onMistake?.(mistakeQ, item.display);

      const nextMistakes = mistakeCount + 1;
      const nextConsecutive = consecutiveWrong + 1;
      setMistakeCount(nextMistakes);
      setConsecutiveWrong(nextConsecutive);
      setWrongTileId(item.id);
      setShakePhase(1);

      if (mode === 'practice') {
        setFeedbackNote(
          gameSet.direction === 'asc'
            ? 'Chưa đúng rồi! Bé hãy tìm ô có giá trị BÉ NHẤT còn lại nhé.'
            : 'Chưa đúng rồi! Bé hãy tìm ô có giá trị LỚN NHẤT còn lại nhé.',
        );
      } else {
        setFeedbackNote('Ô này chưa đúng thứ tự rồi.');
      }

      scheduleTimeout(() => setShakePhase(2), 110);
      scheduleTimeout(() => setShakePhase(0), 220);

      scheduleTimeout(() => {
        setWrongTileId(null);
        if (mode === 'exam' && nextMistakes >= maxMistakes) {
          finishRound(score, pickedItems.length);
        }
      }, 560);
    }
  };

  const handleSpeakDirection = () => {
    playClick();
    speakVietnamese(directionSpeech, { force: true });
  };

  const isAsc = gameSet.direction === 'asc';
  const totalCount = gameSet.items.length;
  const remainingHearts = Math.max(0, maxMistakes - mistakeCount);
  const showGentleHintId =
    mode === 'practice' && consecutiveWrong >= 2 && expectedItem
      ? expectedItem.id
      : null;

  return (
    <section aria-label="Trò chơi Sắp Xếp" className="w-full space-y-4">
      {/* Prominent Direction Banner */}
      <div
        className={`flex flex-wrap items-center justify-between gap-3 rounded-card border-2 px-4 py-3.5 shadow-card ${
          gameSet.highlightDirection
            ? isAsc
              ? 'border-mint-strong bg-mint-soft text-mint-strong'
              : 'border-peach-strong bg-peach-soft text-peach-strong'
            : 'border-line-strong bg-surface-elevated text-ink'
        }`}
      >
        <div className="flex items-center gap-3">
          <span
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
              isAsc
                ? 'bg-mint text-on-accent'
                : 'bg-peach text-on-accent'
            }`}
          >
            {isAsc ? (
              <ArrowUpNarrowWide className="h-6 w-6" aria-hidden="true" />
            ) : (
              <ArrowDownWideNarrow className="h-6 w-6" aria-hidden="true" />
            )}
          </span>
          <div>
            <p className="font-display text-lg sm:text-xl font-bold leading-snug text-ink">
              {isAsc ? (
                <>
                  Chọn các ô theo thứ tự{' '}
                  <span className="rounded-md bg-honey-soft px-2 py-0.5 text-honey-strong">
                    TĂNG DẦN
                  </span>{' '}
                  (từ bé đến lớn)
                </>
              ) : (
                <>
                  Chọn các ô theo thứ tự{' '}
                  <span className="rounded-md bg-peach px-2 py-0.5 text-on-accent">
                    GIẢM DẦN
                  </span>{' '}
                  (từ lớn đến bé)
                </>
              )}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleSpeakDirection}
          className="flex min-h-[44px] items-center gap-1.5 rounded-pill border-2 border-sky bg-sky-soft px-3.5 py-1.5 font-display text-sm font-bold text-sky-strong transition-tactile hover:bg-sky hover:text-on-accent"
        >
          <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="whitespace-nowrap">Nghe yêu cầu</span>
        </button>
      </div>

      {/* Status Row */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-pill bg-mint-soft px-3.5 py-1.5 font-num text-sm sm:text-base font-bold text-mint-strong">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Tiến độ {pickedItems.length} / {totalCount}
            </span>
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-pill bg-honey-soft px-3.5 py-1.5 font-num text-sm sm:text-base font-bold text-honey-strong">
            <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{score} / 100 điểm</span>
          </span>
        </div>

        {mode === 'exam' && (
          <div
            aria-label={`Còn ${remainingHearts} lượt sai`}
            className="flex items-center gap-1 rounded-pill border border-line bg-surface-elevated px-3 py-1.5"
          >
            {Array.from({ length: maxMistakes }).map((_, idx) => (
              <Heart
                key={idx}
                className={`h-5 w-5 transition-colors ${
                  idx < remainingHearts
                    ? 'fill-peach text-peach-strong'
                    : 'text-line-strong'
                }`}
                aria-hidden="true"
              />
            ))}
          </div>
        )}
      </div>

      {feedbackNote && (
        <div
          role="status"
          aria-live="polite"
          className={`rounded-card border-2 px-4 py-2 text-center font-display text-base font-bold ${
            wrongTileId
              ? 'border-danger bg-danger-soft text-danger-strong'
              : 'border-mint bg-mint-soft text-mint-strong'
          }`}
        >
          {feedbackNote}
        </div>
      )}

      {/* Clickable Grid */}
      <div
        className={`grid gap-2.5 sm:gap-3 ${
          gameSet.gridCols === 3
            ? 'grid-cols-3'
            : 'grid-cols-3 sm:grid-cols-4'
        }`}
      >
        {gameSet.items.map((item) => {
          const isPicked = pickedIdSet.has(item.id);
          const isWrong = wrongTileId === item.id;
          const isHinted = showGentleHintId === item.id;

          if (isPicked) {
            return (
              <div
                key={item.id}
                aria-hidden="true"
                className="min-h-[74px] sm:min-h-[84px] rounded-card border-2 border-dashed border-line/50 bg-surface/40 opacity-35 transition-opacity"
              />
            );
          }

          let shakeClass = '';
          if (isWrong && shakePhase === 1) shakeClass = '-translate-x-1.5';
          if (isWrong && shakePhase === 2) shakeClass = 'translate-x-1.5';

          let toneClass =
            'border-line-strong bg-surface-elevated text-ink hover:border-sky hover:bg-sky-soft';
          if (isWrong) {
            toneClass = 'border-danger bg-danger-soft text-danger-strong';
          } else if (isHinted) {
            toneClass =
              'border-honey-strong bg-honey-soft text-honey-strong ring-2 ring-honey';
          }

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleTileClick(item)}
              aria-label={`Chọn ô ${item.display}`}
              className={`flex min-h-[74px] sm:min-h-[84px] min-w-[56px] items-center justify-center rounded-card border-2 p-2.5 text-center shadow-btn transition-tactile active:translate-y-0.5 ${toneClass} ${shakeClass}`}
            >
              <span
                className={`font-num font-bold leading-tight break-words ${
                  item.display.length > 8
                    ? 'text-lg sm:text-xl'
                    : 'text-2xl sm:text-3xl'
                }`}
              >
                {item.display}
              </span>
            </button>
          );
        })}
      </div>

      {/* Verification Strip */}
      <div className="rounded-card border-2 border-line bg-surface p-3.5">
        <div className="mb-2 flex items-center justify-between">
          <span className="font-display text-sm font-bold text-ink-muted">
            {effectiveGrade === 4 ? 'Dãy đã chọn' : 'Dãy bé đã chọn'} ({isAsc ? 'bé đến lớn' : 'lớn đến bé'})
          </span>
          <span className="font-num text-sm font-bold text-mint-strong">
            {pickedItems.length}/{totalCount}
          </span>
        </div>

        {pickedItems.length === 0 ? (
          <p className="text-sm text-ink-muted">
            Các ô bé chọn đúng sẽ lần lượt xếp hàng tại đây.
          </p>
        ) : (
          <div className="flex flex-wrap items-center gap-1.5">
            {pickedItems.map((item, idx) => (
              <React.Fragment key={item.id}>
                <span className="inline-flex items-center rounded-pill border border-mint bg-mint-soft px-3 py-1 font-num text-base font-bold text-mint-strong animate-pop-in">
                  {item.display}
                </span>
                {idx < pickedItems.length - 1 && (
                  <ChevronRight
                    className="h-4 w-4 shrink-0 text-ink-muted"
                    aria-hidden="true"
                  />
                )}
              </React.Fragment>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

export default SortingGridGame;
