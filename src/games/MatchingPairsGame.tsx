import React, { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { CheckCircle2, Heart, Sparkles, Volume2 } from 'lucide-react';
import type { GameRoundOutcome, MatchingPairsGameProps } from '../contracts';
import { createMistakeQuestionFromPair } from '../generators';
import type { MatchingCard, Question } from '../types';
import { playClick, playCorrect, playRoundComplete, playWrong } from '../utils/sound';
import { speakVietnamese, stopSpeech } from '../utils/tts';
import { VisualRenderer } from '../visuals/VisualRenderer';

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

export const MatchingPairsGame: React.FC<MatchingPairsGameProps> = ({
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
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);
  const [matchedPairIds, setMatchedPairIds] = useState<Set<string>>(() => new Set());
  const [justMatchedPairId, setJustMatchedPairId] = useState<string | null>(null);
  const [wrongCardIds, setWrongCardIds] = useState<[string, string] | null>(null);
  const [shakePhase, setShakePhase] = useState<0 | 1 | 2>(0);
  const [score, setScore] = useState(0);
  const [mistakeCount, setMistakeCount] = useState(0);
  const [feedbackNote, setFeedbackNote] = useState<string | null>(null);

  const mistakesRef = useRef<Array<{ question: Question; wrongAnswer: string }>>([]);
  const startTimeRef = useRef<number>(Date.now());
  const completedRef = useRef<boolean>(false);
  const resolvingRef = useRef<boolean>(false);
  const timeoutsRef = useRef<number[]>([]);

  const pairById = useMemo(() => {
    const map = new Map(gameSet.pairs.map((p) => [p.pairId, p]));
    return map;
  }, [gameSet.pairs]);

  const cardById = useMemo(() => {
    const map = new Map(gameSet.cards.map((c) => [c.id, c]));
    return map;
  }, [gameSet.cards]);

  useEffect(() => {
    // Reset cleanly if gameSet changes
    setSelectedCardId(null);
    setMatchedPairIds(new Set());
    setJustMatchedPairId(null);
    setWrongCardIds(null);
    setShakePhase(0);
    setScore(0);
    setMistakeCount(0);
    setFeedbackNote(null);
    mistakesRef.current = [];
    startTimeRef.current = Date.now();
    completedRef.current = false;
    resolvingRef.current = false;

    return () => {
      for (const id of timeoutsRef.current) {
        window.clearTimeout(id);
      }
      timeoutsRef.current = [];
      resolvingRef.current = false;
      stopSpeech();
    };
  }, [gameSet]);

  const scheduleTimeout = (fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timeoutsRef.current.push(id);
  };

  const finishRound = (finalScore: number, correctPairs: number) => {
    if (completedRef.current) return;
    completedRef.current = true;
    const elapsedSeconds = Math.max(
      1,
      Math.round((Date.now() - startTimeRef.current) / 1000),
    );
    const outcome: GameRoundOutcome = {
      score: Math.min(100, finalScore),
      maxScore: 100,
      correctCount: correctPairs,
      totalCount: gameSet.pairs.length,
      elapsedSeconds,
      mistakes: [...mistakesRef.current],
    };
    onComplete(outcome);
  };

  const handleSpeakInstructions = () => {
    playClick();
    speakVietnamese(
      effectiveGrade === 4
        ? 'Hãy chọn hai ô có giá trị tương đương để ghép thành một cặp chính xác!'
        : 'Bé hãy chọn hai ô có giá trị bằng nhau để ghép thành một cặp nhé!',
      { force: true },
    );
  };

  const handleCardClick = (card: MatchingCard) => {
    if (completedRef.current) return;
    if (resolvingRef.current || justMatchedPairId !== null) return;
    if (matchedPairIds.has(card.pairId)) return;
    if (wrongCardIds !== null) return;

    // Deselect if clicking the same card
    if (selectedCardId === card.id) {
      playClick();
      setSelectedCardId(null);
      return;
    }

    // First selection
    if (selectedCardId === null) {
      playClick();
      setSelectedCardId(card.id);
      setFeedbackNote(null);
      return;
    }

    // Second selection
    const firstCard = cardById.get(selectedCardId);
    if (!firstCard) {
      setSelectedCardId(card.id);
      return;
    }

    if (firstCard.pairId === card.pairId) {
      // Matched pair!
      resolvingRef.current = true;
      playCorrect();
      const matchedIdx = matchedPairIds.size;
      const pointsEarned = gameSet.pairPoints[matchedIdx] ?? 0;
      const nextScore = Math.min(100, score + pointsEarned);
      const nextMatchedCount = matchedIdx + 1;

      setSelectedCardId(null);
      setJustMatchedPairId(card.pairId);
      setScore(nextScore);
      setFeedbackNote(`Chính xác! +${pointsEarned} điểm`);

      scheduleTimeout(() => {
        setMatchedPairIds((prev) => {
          const next = new Set(prev);
          next.add(card.pairId);
          return next;
        });
        setJustMatchedPairId(null);
        resolvingRef.current = false;

        if (nextMatchedCount >= gameSet.pairs.length) {
          playRoundComplete();
          triggerCelebrationConfetti();
          scheduleTimeout(() => {
            finishRound(nextScore, nextMatchedCount);
          }, 420);
        }
      }, 340);
    } else {
      // Wrong pair!
      resolvingRef.current = true;
      playWrong();
      const targetPair = pairById.get(firstCard.pairId);
      if (targetPair) {
        const mistakeQ = createMistakeQuestionFromPair(
          targetPair,
          card.display,
          semester,
          level,
          effectiveGrade,
        );
        mistakesRef.current.push({ question: mistakeQ, wrongAnswer: card.display });
        onMistake?.(mistakeQ, card.display);

        if (mode === 'practice') {
          setFeedbackNote(`Chưa khớp rồi! Gợi ý: ${targetPair.explainText}`);
        } else {
          setFeedbackNote('Hai ô này chưa có giá trị bằng nhau.');
        }
      }

      const nextMistakes = mistakeCount + 1;
      setMistakeCount(nextMistakes);
      setWrongCardIds([firstCard.id, card.id]);
      setShakePhase(1);

      scheduleTimeout(() => setShakePhase(2), 110);
      scheduleTimeout(() => setShakePhase(0), 220);

      scheduleTimeout(() => {
        setWrongCardIds(null);
        setSelectedCardId(null);
        resolvingRef.current = false;

        if (mode === 'exam' && nextMistakes >= maxMistakes) {
          finishRound(score, matchedPairIds.size);
        }
      }, 620);
    }
  };

  const totalPairs = gameSet.pairs.length;
  const matchedCount = matchedPairIds.size;
  const isLargeGrid = gameSet.cards.length > 12;
  const remainingHearts = Math.max(0, maxMistakes - mistakeCount);

  return (
    <section aria-label="Trò chơi Cặp Bằng Nhau" className="w-full space-y-4">
      {/* Top status bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border-2 border-line bg-surface-elevated px-4 py-3 shadow-card">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-1.5 rounded-pill bg-mint-soft px-3.5 py-1.5 font-num text-sm sm:text-base font-bold text-mint-strong">
            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              Đã ghép {matchedCount} / {totalPairs} cặp
            </span>
          </span>

          <span className="inline-flex items-center gap-1.5 rounded-pill bg-honey-soft px-3.5 py-1.5 font-num text-sm sm:text-base font-bold text-honey-strong">
            <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{score} / 100 điểm</span>
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          {mode === 'exam' && (
            <div
              aria-label={`Còn ${remainingHearts} lượt sai`}
              className="flex items-center gap-1 rounded-pill border border-line bg-paper px-3 py-1.5"
            >
              {Array.from({ length: maxMistakes }).map((_, idx) => {
                const active = idx < remainingHearts;
                return (
                  <Heart
                    key={idx}
                    className={`h-5 w-5 transition-colors ${
                      active
                        ? 'fill-peach text-peach-strong'
                        : 'text-line-strong'
                    }`}
                    aria-hidden="true"
                  />
                );
              })}
            </div>
          )}

          {ttsEnabled && (
            <button
              type="button"
              onClick={handleSpeakInstructions}
              className="flex min-h-[44px] items-center gap-1.5 rounded-pill border-2 border-sky bg-sky-soft px-3.5 py-1.5 font-display text-sm font-bold text-sky-strong transition-tactile hover:bg-sky hover:text-on-accent"
            >
              <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">Nghe luật chơi</span>
            </button>
          )}
        </div>
      </div>

      {/* Instruction / Feedback Banner */}
      <div
        role="status"
        aria-live="polite"
        className={`rounded-card border-2 px-4 py-2.5 text-center font-display text-base sm:text-lg font-bold transition-colors ${
          feedbackNote
            ? wrongCardIds
              ? 'border-danger bg-danger-soft text-danger-strong'
              : 'border-mint bg-mint-soft text-mint-strong'
            : 'border-line bg-surface text-ink'
        }`}
      >
        {feedbackNote ?? 'Chọn 2 ô có kết quả bằng nhau để ghép cặp!'}
      </div>

      {/* Cards Grid: 4x3 (6 pairs) or 5x4 (10 pairs) */}
      <div
        className={`grid gap-2.5 sm:gap-3 ${
          isLargeGrid
            ? 'grid-cols-4 sm:grid-cols-5'
            : 'grid-cols-3 sm:grid-cols-4'
        }`}
      >
        {gameSet.cards.map((card) => {
          const isMatched = matchedPairIds.has(card.pairId);
          const isJustMatched = justMatchedPairId === card.pairId;
          const isSelected = selectedCardId === card.id;
          const isWrong =
            wrongCardIds !== null &&
            (wrongCardIds[0] === card.id || wrongCardIds[1] === card.id);

          if (isMatched) {
            return (
              <div
                key={card.id}
                aria-hidden="true"
                className="min-h-[84px] sm:min-h-[96px] rounded-card border-2 border-dashed border-line/50 bg-surface/40 opacity-35 transition-opacity"
              />
            );
          }

          let shakeClass = '';
          if (isWrong && shakePhase === 1) shakeClass = '-translate-x-1.5';
          if (isWrong && shakePhase === 2) shakeClass = 'translate-x-1.5';

          let toneClass =
            'border-line-strong bg-surface-elevated text-ink hover:border-sky hover:bg-sky-soft';
          if (isJustMatched) {
            toneClass = 'border-success bg-success-soft text-success-strong scale-105';
          } else if (isWrong) {
            toneClass = 'border-danger bg-danger-soft text-danger-strong';
          } else if (isSelected) {
            toneClass = 'border-sky-strong bg-sky-soft text-sky-strong ring-2 ring-sky';
          }

          return (
            <button
              key={card.id}
              type="button"
              onClick={() => handleCardClick(card)}
              aria-pressed={isSelected}
              aria-label={`Ô ${card.display}`}
              className={`relative flex min-h-[84px] sm:min-h-[96px] min-w-[56px] flex-col items-center justify-center rounded-card border-2 p-2 sm:p-3 text-center shadow-btn transition-tactile active:translate-y-0.5 ${toneClass} ${shakeClass}`}
            >
              {isJustMatched && (
                <span className="pointer-events-none absolute right-2 top-2 text-success-strong">
                  <Sparkles className="h-5 w-5" aria-hidden="true" />
                </span>
              )}

              {card.subVisual ? (
                <div className="flex w-full items-center justify-center overflow-hidden">
                  <VisualRenderer
                    payload={card.subVisual}
                    compact
                    className="max-h-20 w-auto"
                  />
                </div>
              ) : (
                <span
                  className={`font-num font-bold leading-tight break-words ${
                    card.display.length > 9
                      ? 'text-base sm:text-lg'
                      : 'text-xl sm:text-2xl'
                  }`}
                >
                  {card.display}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
};

export default MatchingPairsGame;
