import React, { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { ChevronRight, Gift, KeyRound, Sparkles } from 'lucide-react';
import type { GameRoundOutcome, TreasureFillGameProps } from '../contracts';
import type { Question } from '../types';
import { evaluateAnswer } from '../utils/answerCheck';
import { playClick, playCorrect, playGift, playRoundComplete, playWrong } from '../utils/sound';
import { stopSpeech } from '../utils/tts';
import { ExplanationModal } from '../components/ExplanationModal';
import { QuestionCard } from '../components/QuestionCard';

function buildQuestionPoints(count: number): number[] {
  if (count <= 0) return [];
  const base = Math.floor(100 / count);
  const remainder = 100 - base * count;
  return Array.from({ length: count }, (_, idx) =>
    idx >= count - remainder ? base + 1 : base,
  );
}

function triggerTreasureConfetti(): void {
  if (typeof window === 'undefined') return;
  if (document.documentElement.getAttribute('data-reduced-motion') === 'true') return;
  if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return;
  }
  confetti({
    particleCount: 65,
    spread: 70,
    origin: { y: 0.62 },
    disableForReducedMotion: true,
  });
}

export const TreasureFillGame: React.FC<TreasureFillGameProps> = ({
  questions,
  grade,
  level,
  mode,
  requireSimplifiedFraction = true,
  highlightKeywords,
  ttsEnabled = true,
  onComplete,
  onMistake,
}) => {
  const effectiveGrade = grade ?? questions[0]?.grade ?? 1;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [showExplainModal, setShowExplainModal] = useState(false);
  const [results, setResults] = useState<Array<'correct' | 'wrong' | 'pending'>>(() =>
    questions.map(() => 'pending'),
  );
  const [score, setScore] = useState(0);
  const [keysCollected, setKeysCollected] = useState(0);

  const mistakesRef = useRef<Array<{ question: Question; wrongAnswer: string }>>([]);
  const startTimeRef = useRef<number>(Date.now());
  const completedRef = useRef<boolean>(false);
  const advanceTimeoutRef = useRef<number | null>(null);

  const questionPoints = useMemo(
    () => buildQuestionPoints(questions.length),
    [questions.length],
  );

  useEffect(() => {
    setCurrentIndex(0);
    setSelectedAnswer('');
    setSubmitted(false);
    setIsCorrect(null);
    setShowExplainModal(false);
    setResults(questions.map(() => 'pending'));
    setScore(0);
    setKeysCollected(0);
    mistakesRef.current = [];
    startTimeRef.current = Date.now();
    completedRef.current = false;

    return () => {
      if (advanceTimeoutRef.current !== null) {
        window.clearTimeout(advanceTimeoutRef.current);
        advanceTimeoutRef.current = null;
      }
      stopSpeech();
    };
  }, [questions]);

  const currentQuestion = questions[currentIndex];
  const isExam = mode === 'exam';
  const allowKeywords =
    highlightKeywords !== undefined
      ? highlightKeywords
      : isExam
        ? level === 'truong' || level === 'huyen'
        : true;

  const finishRound = (finalScore: number, finalKeys: number) => {
    if (completedRef.current) return;
    completedRef.current = true;
    if (finalKeys >= Math.ceil(questions.length * 0.6)) {
      playGift();
      triggerTreasureConfetti();
    } else {
      playRoundComplete();
    }
    const elapsedSeconds = Math.max(
      1,
      Math.round((Date.now() - startTimeRef.current) / 1000),
    );
    const outcome: GameRoundOutcome = {
      score: Math.min(100, finalScore),
      maxScore: 100,
      correctCount: finalKeys,
      totalCount: questions.length,
      elapsedSeconds,
      mistakes: [...mistakesRef.current],
    };
    onComplete(outcome);
  };

  const advanceToNext = (latestScore: number, latestKeys: number) => {
    stopSpeech();
    setShowExplainModal(false);

    if (currentIndex + 1 >= questions.length) {
      finishRound(latestScore, latestKeys);
      return;
    }

    setCurrentIndex((prev) => prev + 1);
    setSelectedAnswer('');
    setSubmitted(false);
    setIsCorrect(null);
  };

  const handleSubmit = (rawAnswer: string) => {
    if (!currentQuestion || submitted || completedRef.current) return;
    const answer = rawAnswer.trim();
    if (!answer) return;

    const verdict = evaluateAnswer(currentQuestion, answer, requireSimplifiedFraction);
    const correct = verdict === 'correct';
    const pts = correct ? (questionPoints[currentIndex] ?? 0) : 0;
    const nextScore = Math.min(100, score + pts);
    const nextKeys = correct ? keysCollected + 1 : keysCollected;

    setSelectedAnswer(answer);
    setSubmitted(true);
    setIsCorrect(correct);
    setScore(nextScore);
    setKeysCollected(nextKeys);
    setResults((prev) => {
      const next = [...prev];
      next[currentIndex] = correct ? 'correct' : 'wrong';
      return next;
    });

    if (correct) {
      playCorrect();
    } else {
      playWrong();
      const taggedQuestion: Question =
        verdict === 'needs_simplify'
          ? { ...currentQuestion, trapTag: 'phan_so_chua_toi_gian' }
          : currentQuestion;
      mistakesRef.current.push({ question: taggedQuestion, wrongAnswer: answer });
      onMistake?.(taggedQuestion, answer);
    }

    if (isExam) {
      if (advanceTimeoutRef.current !== null) {
        window.clearTimeout(advanceTimeoutRef.current);
      }
      advanceTimeoutRef.current = window.setTimeout(() => {
        advanceTimeoutRef.current = null;
        advanceToNext(nextScore, nextKeys);
      }, 240);
    } else if (!correct) {
      setShowExplainModal(true);
    }
  };

  if (!currentQuestion) {
    return null;
  }

  const chestUnlocked = keysCollected >= questions.length;

  return (
    <section aria-label="Đi Tìm Kho Báu" className="w-full space-y-4">
      {/* Treasure Chest & Keys Progress Bar */}
      <div className="rounded-card border-2 border-line bg-surface-elevated p-4 shadow-card">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-pill bg-honey-soft px-3.5 py-1 font-num text-sm sm:text-base font-bold text-honey-strong">
              <KeyRound className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                Chìa khóa {keysCollected} / {questions.length}
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-pill bg-mint-soft px-3.5 py-1 font-num text-sm sm:text-base font-bold text-mint-strong">
              <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{score} / 100 điểm</span>
            </span>
          </div>

          <div
            className={`inline-flex items-center gap-1.5 rounded-pill border-2 px-3 py-1 font-display text-sm font-bold ${
              chestUnlocked
                ? 'border-honey-strong bg-honey text-ink'
                : 'border-line bg-surface text-ink-muted'
            }`}
          >
            <Gift className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{chestUnlocked ? 'Rương kho báu đã mở!' : 'Rương kho báu'}</span>
          </div>
        </div>

        {/* Key slots row */}
        <div className="grid grid-cols-5 sm:grid-cols-10 gap-1.5">
          {questions.map((q, idx) => {
            const status = results[idx];
            const isCurrent = idx === currentIndex;

            let slotTone = 'border-line bg-surface text-ink-muted';
            if (status === 'correct') {
              slotTone = 'border-honey-strong bg-honey text-ink';
            } else if (status === 'wrong') {
              slotTone = 'border-peach bg-peach-soft text-peach-strong';
            } else if (isCurrent) {
              slotTone = 'border-sky-strong bg-sky-soft text-sky-strong ring-2 ring-sky';
            }

            return (
              <div
                key={q.id}
                aria-label={`Câu ${idx + 1}`}
                className={`flex h-9 items-center justify-center rounded-lg border-2 font-num text-xs font-bold transition-colors ${slotTone}`}
              >
                {status === 'correct' ? (
                  <KeyRound className="h-4 w-4" aria-hidden="true" />
                ) : (
                  idx + 1
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Question Card with integrated NumberPad */}
      <QuestionCard
        question={currentQuestion}
        grade={effectiveGrade}
        mode={mode}
        requireSimplifiedFraction={requireSimplifiedFraction}
        questionIndex={currentIndex}
        totalQuestions={questions.length}
        selectedAnswer={selectedAnswer}
        submitted={submitted}
        isCorrect={isCorrect}
        allowHints={!isExam}
        highlightKeywords={allowKeywords}
        ttsEnabled={ttsEnabled}
        onAnswerChange={setSelectedAnswer}
        onSubmit={handleSubmit}
      />

      {/* Practice Mode Key Collected Banner */}
      {!isExam && submitted && isCorrect && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border-2 border-success bg-success-soft px-4 py-3 animate-pop-in">
          <div className="flex items-center gap-2 font-display text-base sm:text-lg font-bold text-success-strong">
            <KeyRound className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>
              {effectiveGrade === 4
                ? 'Chuẩn xác! Thu thập thêm 1 chìa khóa mở rương!'
                : 'Chính xác! Bé vừa nhặt được thêm 1 chìa khóa vàng!'}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              playClick();
              advanceToNext(score, keysCollected);
            }}
            className="flex min-h-[56px] items-center gap-2 rounded-card border-2 border-mint-strong bg-mint px-6 font-display text-lg font-bold text-on-accent shadow-btn transition-tactile hover:bg-mint-strong active:translate-y-0.5"
          >
            <span>
              {currentIndex + 1 >= questions.length ? 'Mở rương kho báu' : 'Câu tiếp theo'}
            </span>
            <ChevronRight className="h-5 w-5 shrink-0" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Practice Mode Explanation Modal on wrong answer */}
      {!isExam && (
        <ExplanationModal
          open={showExplainModal}
          grade={effectiveGrade}
          question={currentQuestion}
          userAnswer={selectedAnswer}
          isCorrect={false}
          ttsEnabled={ttsEnabled}
          onClose={() => advanceToNext(score, keysCollected)}
          onNext={() => advanceToNext(score, keysCollected)}
          nextLabel={
            currentIndex + 1 >= questions.length ? 'Mở rương kho báu' : 'Câu tiếp theo'
          }
        />
      )}
    </section>
  );
};

export default TreasureFillGame;
