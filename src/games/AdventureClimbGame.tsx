import React, { useEffect, useMemo, useRef, useState } from 'react';
import confetti from 'canvas-confetti';
import { ChevronRight, Flame, Gift, Sparkles, Trophy } from 'lucide-react';
import type { AdventureClimbGameProps, GameRoundOutcome } from '../contracts';
import type { MascotMood, Question } from '../types';
import { evaluateAnswer } from '../utils/answerCheck';
import { playClick, playCorrect, playRoundComplete, playWrong } from '../utils/sound';
import { stopSpeech } from '../utils/tts';
import { ExplanationModal } from '../components/ExplanationModal';
import { Mascot } from '../components/Mascot';
import { QuestionCard } from '../components/QuestionCard';

const PRAISE_MESSAGES_G1 = [
  'Giỏi lắm bé ơi! Leo thêm một bậc rồi!',
  'Xuất sắc luôn! Bé tính thật nhanh!',
  'Chính xác! Cố lên nào, kho báu sắp tới rồi!',
  'Tuyệt vời quá! Bạn nhỏ của chúng ta thật tài!',
  'Chuẩn không cần chỉnh! Tiếp tục leo dốc nhé!',
] as const;

const PRAISE_MESSAGES_G4 = [
  'Chuẩn xác! Tiến thêm một chặng!',
  'Tư duy rất sắc! Tốc độ làm bài rất tốt!',
  'Xuất sắc! Tiếp tục giữ vững phong độ!',
  'Hoàn toàn chính xác! Chinh phục câu tiếp theo nào!',
  'Rất chắc chắn! Bạn đang dẫn đầu đường đua!',
] as const;

function buildQuestionPoints(count: number): number[] {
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
    particleCount: 60,
    spread: 68,
    origin: { y: 0.65 },
    disableForReducedMotion: true,
  });
}

export const AdventureClimbGame: React.FC<AdventureClimbGameProps> = ({
  questions,
  grade,
  level,
  mode,
  requireSimplifiedFraction = true,
  highlightKeywords,
  ttsEnabled = true,
  mascotId = 'tho_bong',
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
  const [correctCount, setCorrectCount] = useState(0);
  const [combo, setCombo] = useState(0);
  const [praiseText, setPraiseText] = useState<string | null>(null);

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
    setCorrectCount(0);
    setCombo(0);
    setPraiseText(null);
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

  const finishRound = (finalScore: number, finalCorrect: number) => {
    if (completedRef.current) return;
    completedRef.current = true;
    playRoundComplete();
    if (finalCorrect >= Math.ceil(questions.length * 0.6)) {
      triggerCelebrationConfetti();
    }
    const elapsedSeconds = Math.max(
      1,
      Math.round((Date.now() - startTimeRef.current) / 1000),
    );
    const outcome: GameRoundOutcome = {
      score: Math.min(100, finalScore),
      maxScore: 100,
      correctCount: finalCorrect,
      totalCount: questions.length,
      elapsedSeconds,
      mistakes: [...mistakesRef.current],
    };
    onComplete(outcome);
  };

  const advanceToNext = (latestScore: number, latestCorrect: number) => {
    stopSpeech();
    setShowExplainModal(false);

    if (currentIndex + 1 >= questions.length) {
      finishRound(latestScore, latestCorrect);
      return;
    }

    setCurrentIndex((prev) => prev + 1);
    setSelectedAnswer('');
    setSubmitted(false);
    setIsCorrect(null);
    setPraiseText(null);
  };

  const handleSubmit = (rawAnswer: string) => {
    if (!currentQuestion || submitted || completedRef.current) return;
    const answer = rawAnswer.trim();
    if (!answer) return;

    const verdict = evaluateAnswer(currentQuestion, answer, requireSimplifiedFraction);
    const correct = verdict === 'correct';

    const pts = correct ? (questionPoints[currentIndex] ?? 0) : 0;
    const nextScore = Math.min(100, score + pts);
    const nextCorrect = correct ? correctCount + 1 : correctCount;

    setSelectedAnswer(answer);
    setSubmitted(true);
    setIsCorrect(correct);
    setScore(nextScore);
    setCorrectCount(nextCorrect);
    setResults((prev) => {
      const next = [...prev];
      next[currentIndex] = correct ? 'correct' : 'wrong';
      return next;
    });

    if (correct) {
      playCorrect();
      const nextCombo = combo + 1;
      setCombo(nextCombo);
      const pool = effectiveGrade === 4 ? PRAISE_MESSAGES_G4 : PRAISE_MESSAGES_G1;
      const praise = pool[(currentIndex + nextCombo) % pool.length];
      setPraiseText(praise);
    } else {
      playWrong();
      setCombo(0);
      setPraiseText(null);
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
        advanceToNext(nextScore, nextCorrect);
      }, 240);
    } else if (!correct) {
      setShowExplainModal(true);
    }
  };

  if (!currentQuestion) {
    return null;
  }

  let mascotMood: MascotMood = 'idle';
  if (submitted && isCorrect === true) mascotMood = combo >= 3 ? 'celebrate' : 'happy';
  else if (submitted && isCorrect === false) mascotMood = 'encouraging';
  else if (currentIndex > 0) mascotMood = 'thinking';

  return (
    <section aria-label="Vượt Chướng Ngại Vật Leo Dốc" className="w-full space-y-4">
      {/* Mountain Stepping-Stone Progress Track */}
      <div className="rounded-card border-2 border-line bg-surface-elevated p-4 shadow-card">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-pill bg-mint-soft px-3.5 py-1 font-num text-sm font-bold text-mint-strong">
              <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{score} / 100 điểm</span>
            </span>
            {!isExam && combo >= 2 && (
              <span className="inline-flex items-center gap-1 rounded-pill bg-peach-soft px-3 py-1 font-num text-sm font-bold text-peach-strong animate-pop-in">
                <Flame className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Chuỗi {combo} câu đúng</span>
              </span>
            )}
          </div>

          <span className="font-num text-sm font-bold text-ink-muted">
            Chặng {currentIndex + 1} / {questions.length}
          </span>
        </div>

        {/* Stepping stones climbing gently toward treasure summit */}
        <div className="flex items-end justify-between gap-1.5 overflow-x-auto pb-1 pt-2">
          {questions.map((q, idx) => {
            const status = results[idx];
            const isCurrent = idx === currentIndex;
            const elevationStep = Math.round((idx / Math.max(1, questions.length - 1)) * 18);

            let stoneTone = 'border-line bg-surface text-ink-muted';
            if (status === 'correct') {
              stoneTone = 'border-mint-strong bg-mint text-on-accent';
            } else if (status === 'wrong') {
              stoneTone = 'border-peach bg-peach-soft text-peach-strong';
            } else if (isCurrent) {
              stoneTone = 'border-sky-strong bg-sky-soft text-sky-strong ring-2 ring-sky';
            }

            return (
              <div
                key={q.id}
                className="flex min-w-[34px] flex-1 flex-col items-center gap-1"
                style={{ marginBottom: `${elevationStep}px` }}
              >
                {isCurrent && (
                  <div className="mb-0.5 animate-gentle-bounce">
                    <Mascot mascotId={mascotId} mood={mascotMood} size="sm" />
                  </div>
                )}
                <span
                  aria-label={`Bậc ${idx + 1}`}
                  className={`flex h-9 w-9 items-center justify-center rounded-full border-2 font-num text-sm font-bold transition-colors ${stoneTone}`}
                >
                  {idx + 1}
                </span>
              </div>
            );
          })}

          {/* Summit Treasure Icon */}
          <div
            className="flex shrink-0 flex-col items-center pl-1"
            style={{ marginBottom: '20px' }}
          >
            <span className="flex h-11 w-11 items-center justify-center rounded-card border-2 border-honey-strong bg-honey text-ink shadow-card">
              {currentIndex === questions.length - 1 && submitted ? (
                <Trophy className="h-6 w-6" aria-hidden="true" />
              ) : (
                <Gift className="h-6 w-6" aria-hidden="true" />
              )}
            </span>
          </div>
        </div>
      </div>

      {/* Active Question */}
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

      {/* Practice Mode Praise & Next Bar */}
      {!isExam && submitted && isCorrect && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border-2 border-success bg-success-soft px-4 py-3 animate-pop-in">
          <p className="font-display text-base sm:text-lg font-bold text-success-strong">
            {praiseText ?? 'Đúng rồi! Bé giỏi quá!'}
          </p>
          <button
            type="button"
            onClick={() => {
              playClick();
              advanceToNext(score, correctCount);
            }}
            className="flex min-h-[56px] items-center gap-2 rounded-card border-2 border-mint-strong bg-mint px-6 font-display text-lg font-bold text-on-accent shadow-btn transition-tactile hover:bg-mint-strong active:translate-y-0.5"
          >
            <span>
              {currentIndex + 1 >= questions.length ? 'Hoàn thành chặng' : 'Câu tiếp theo'}
            </span>
            <ChevronRight className="h-5 w-5 shrink-0" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Practice Mode Wrong Answer Explanation Modal */}
      {!isExam && (
        <ExplanationModal
          open={showExplainModal}
          grade={effectiveGrade}
          question={currentQuestion}
          userAnswer={selectedAnswer}
          isCorrect={false}
          ttsEnabled={ttsEnabled}
          onClose={() => advanceToNext(score, correctCount)}
          onNext={() => advanceToNext(score, correctCount)}
          nextLabel={
            currentIndex + 1 >= questions.length ? 'Hoàn thành chặng' : 'Câu tiếp theo'
          }
        />
      )}
    </section>
  );
};

export default AdventureClimbGame;
