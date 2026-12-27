import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  BookMarked,
  CheckCircle2,
  GraduationCap,
  Play,
  Sparkles,
  Tag,
} from 'lucide-react';
import { getTopicMeta, GRADE_LABELS, TRAP_LABELS } from '../contracts';
import { ExplanationModal } from '../components/ExplanationModal';
import { Mascot } from '../components/Mascot';
import { QuestionCard } from '../components/QuestionCard';
import type { Grade, GradeState, MistakeRecord, TrapTag } from '../types';
import { evaluateAnswer } from '../utils/answerCheck';
import { getActiveMistakes, getDueMistakes } from '../utils/spacedRepetition';
import { playClick, playCorrect, playGift, playWrong } from '../utils/sound';
import { speakVietnamese, stopSpeech } from '../utils/tts';
import { fireGentleConfetti } from './extraPrefs';

export interface MistakesPageProps {
  gradeState: GradeState;
  activeGrade: Grade;
  onReviewAnswer: (mistakeId: string, isCorrect: boolean, wrongAnswer: string) => void;
  onGoPractice: () => void;
}

export function MistakesPage({
  gradeState,
  activeGrade,
  onReviewAnswer,
  onGoPractice,
}: MistakesPageProps) {
  const { settings, progress, mistakes } = gradeState;

  const activeMistakes = useMemo(() => getActiveMistakes(mistakes), [mistakes]);
  const dueMistakes = useMemo(() => getDueMistakes(mistakes), [mistakes]);
  const graduatedMistakes = useMemo(
    () => mistakes.filter((m) => m.graduated),
    [mistakes],
  );

  const [filterTrap, setFilterTrap] = useState<TrapTag | 'all'>('all');
  const [showTab, setShowTab] = useState<'active' | 'graduated'>('active');

  // Review session state
  const [reviewQueue, setReviewQueue] = useState<MistakeRecord[]>([]);
  const [reviewIndex, setReviewIndex] = useState<number>(0);
  const [reviewing, setReviewing] = useState<boolean>(false);
  const [selectedAnswer, setSelectedAnswer] = useState<string>('');
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [showExplanation, setShowExplanation] = useState<boolean>(false);
  const [justGraduated, setJustGraduated] = useState<boolean>(false);
  const [sessionGraduatedCount, setSessionGraduatedCount] = useState<number>(0);
  const [reviewDone, setReviewDone] = useState<boolean>(false);

  const trapCounts = useMemo(() => {
    const counts = new Map<TrapTag, number>();
    for (const m of activeMistakes) {
      if (m.trapTag) {
        counts.set(m.trapTag, (counts.get(m.trapTag) ?? 0) + 1);
      }
    }
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  }, [activeMistakes]);

  const visibleList = useMemo(() => {
    const base = showTab === 'active' ? activeMistakes : graduatedMistakes;
    if (filterTrap === 'all') return base;
    return base.filter((m) => m.trapTag === filterTrap);
  }, [showTab, activeMistakes, graduatedMistakes, filterTrap]);

  const currentRecord = reviewQueue[reviewIndex] ?? null;

  useEffect(() => {
    setReviewing(false);
    setFilterTrap('all');
  }, [activeGrade]);

  useEffect(() => {
    if (!reviewing || reviewDone || !currentRecord) return;
    if (settings.ttsEnabled) {
      speakVietnamese(currentRecord.questionSnapshot.promptText);
    }
    return () => {
      stopSpeech();
    };
  }, [reviewing, reviewDone, currentRecord, settings.ttsEnabled]);

  const startReviewSession = (items: MistakeRecord[]) => {
    if (items.length === 0) return;
    playClick();
    setReviewQueue(items.slice(0, 12));
    setReviewIndex(0);
    setSelectedAnswer('');
    setSubmitted(false);
    setIsCorrect(null);
    setShowHint(false);
    setShowExplanation(false);
    setJustGraduated(false);
    setSessionGraduatedCount(0);
    setReviewDone(false);
    setReviewing(true);
  };

  const handleSubmitReview = (rawAnswer: string) => {
    if (!currentRecord || submitted) return;
    const trimmed = rawAnswer.trim();
    if (!trimmed) return;

    const q = currentRecord.questionSnapshot;
    const verdict = evaluateAnswer(q, trimmed, settings.requireSimplifiedFraction);
    const right = verdict === 'correct';

    setSelectedAnswer(trimmed);
    setSubmitted(true);
    setIsCorrect(right);

    onReviewAnswer(currentRecord.id, right, trimmed);

    if (right) {
      const nextConsecutive = currentRecord.consecutiveCorrect + 1;
      if (nextConsecutive >= 2) {
        setJustGraduated(true);
        setSessionGraduatedCount((prev) => prev + 1);
        playGift();
        fireGentleConfetti(settings.reducedMotionOverride);
      } else {
        setJustGraduated(false);
        playCorrect();
      }
    } else {
      setJustGraduated(false);
      playWrong();
      setShowExplanation(true);
    }
  };

  const handleNextReview = () => {
    playClick();
    stopSpeech();
    setShowExplanation(false);
    if (reviewIndex + 1 >= reviewQueue.length) {
      setReviewDone(true);
      return;
    }
    setReviewIndex((prev) => prev + 1);
    setSelectedAnswer('');
    setSubmitted(false);
    setIsCorrect(null);
    setShowHint(false);
    setJustGraduated(false);
  };

  // Active Review Session View
  if (reviewing) {
    if (reviewDone) {
      return (
        <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 pb-28 pt-8 md:pb-12">
          <section className="rounded-card border-2 border-mint-strong bg-surface-elevated p-6 text-center shadow-card sm:p-8">
            <div className="flex justify-center">
              <Mascot
                mascotId={progress.selectedMascot}
                accessory={progress.selectedAccessory}
                mood="celebrate"
                size="lg"
              />
            </div>
            <h1 className="mt-4 font-display text-3xl font-bold text-ink">
              Bé đã hoàn thành lượt ôn lỗi sai!
            </h1>
            <p className="mt-2 text-base text-ink-muted">
              Đã ôn xong{' '}
              <span className="font-num font-bold text-ink">{reviewQueue.length}</span> câu
              và có{' '}
              <span className="font-num font-bold text-mint-strong">
                {sessionGraduatedCount}
              </span>{' '}
              câu tốt nghiệp xuất sắc.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setReviewing(false);
                }}
                className="transition-tactile min-h-[52px] rounded-card border-2 border-mint-strong bg-mint px-6 py-3 text-base font-bold text-on-accent shadow-btn hover:-translate-y-0.5"
              >
                Quay lại Sổ ôn tập
              </button>
            </div>
          </section>
        </div>
      );
    }

    if (currentRecord) {
      const q = currentRecord.questionSnapshot;
      const liveConsecutive = submitted
        ? isCorrect
          ? Math.min(2, currentRecord.consecutiveCorrect + 1)
          : 0
        : currentRecord.consecutiveCorrect;

      return (
        <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-4 pb-28 pt-5 md:pb-12">
          {/* Review Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border-2 border-line bg-surface-elevated px-4 py-3 shadow-card">
            <button
              type="button"
              onClick={() => {
                playClick();
                stopSpeech();
                setReviewing(false);
              }}
              className="transition-tactile inline-flex min-h-[44px] items-center gap-1.5 rounded-pill border-2 border-line bg-surface px-3.5 py-2 text-sm font-bold text-ink hover:border-line-strong"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Về Sổ ôn tập</span>
            </button>

            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center gap-1.5 rounded-pill bg-honey-soft px-3 py-1 text-xs font-bold text-honey-strong">
                <span>Độ thuộc:</span>
                <span className="font-num">{liveConsecutive}/2</span>
                <span className="ml-1 inline-flex items-center gap-1">
                  <span
                    className={`h-2.5 w-2.5 rounded-pill ${
                      liveConsecutive >= 1 ? 'bg-mint' : 'bg-line-strong'
                    }`}
                  />
                  <span
                    className={`h-2.5 w-2.5 rounded-pill ${
                      liveConsecutive >= 2 ? 'bg-mint' : 'bg-line-strong'
                    }`}
                  />
                </span>
              </div>
              <span className="rounded-pill bg-mint-soft px-3 py-1 font-num text-sm font-bold text-mint-strong">
                Câu {reviewIndex + 1}/{reviewQueue.length}
              </span>
            </div>
          </div>

          {currentRecord.trapTag && (
            <div className="flex items-center gap-2 rounded-card bg-peach-soft px-4 py-2.5 text-sm font-semibold text-peach-strong">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Điểm dễ nhầm: {TRAP_LABELS[currentRecord.trapTag]}</span>
            </div>
          )}

          <QuestionCard
            question={q}
            grade={activeGrade}
            mode="practice"
            requireSimplifiedFraction={settings.requireSimplifiedFraction}
            questionIndex={reviewIndex}
            totalQuestions={reviewQueue.length}
            selectedAnswer={selectedAnswer}
            submitted={submitted}
            isCorrect={isCorrect}
            showHint={showHint}
            allowHints={true}
            highlightKeywords={settings.highlightKeywords}
            ttsEnabled={settings.ttsEnabled}
            onAnswerChange={setSelectedAnswer}
            onSubmit={handleSubmitReview}
            onToggleHint={() => {
              playClick();
              setShowHint((prev) => !prev);
            }}
            onSpeakPrompt={(text) => speakVietnamese(text, { force: true })}
          />

          {submitted && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border-2 border-line bg-surface-elevated p-4 shadow-card">
              <div className="flex items-center gap-2.5">
                {justGraduated ? (
                  <GraduationCap className="h-6 w-6 text-mint-strong" aria-hidden="true" />
                ) : (
                  <CheckCircle2
                    className={`h-6 w-6 ${
                      isCorrect ? 'text-success-strong' : 'text-peach-strong'
                    }`}
                    aria-hidden="true"
                  />
                )}
                <span className="text-base font-bold text-ink">
                  {justGraduated
                    ? 'Tuyệt vời! Câu này đã tốt nghiệp (2/2 lần đúng liên tiếp)!'
                    : isCorrect
                      ? 'Đúng rồi (1/2)! Lần ôn sau trả lời đúng thêm 1 lần nữa là tốt nghiệp nhé.'
                      : 'Chưa đúng, mốc đã đặt lại 0/2 để bé ôn kỹ hơn nhé.'}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setShowExplanation(true);
                  }}
                  className="transition-tactile min-h-[46px] rounded-card border-2 border-sky-strong bg-sky-soft px-4 py-2 text-sm font-bold text-sky-strong"
                >
                  Xem giải thích
                </button>
                <button
                  type="button"
                  onClick={handleNextReview}
                  className="transition-tactile min-h-[46px] rounded-card border-2 border-mint-strong bg-mint px-5 py-2 text-base font-bold text-on-accent shadow-btn"
                >
                  {reviewIndex + 1 >= reviewQueue.length ? 'Hoàn thành' : 'Câu tiếp theo'}
                </button>
              </div>
            </div>
          )}

          <ExplanationModal
            open={showExplanation}
            grade={activeGrade}
            question={q}
            userAnswer={selectedAnswer}
            isCorrect={Boolean(isCorrect)}
            onClose={() => setShowExplanation(false)}
            onNext={handleNextReview}
            nextLabel={
              reviewIndex + 1 >= reviewQueue.length ? 'Hoàn thành' : 'Câu tiếp theo'
            }
            ttsEnabled={settings.ttsEnabled}
          />
        </div>
      );
    }
  }

  // Main Notebook Overview
  const reviewTarget = dueMistakes.length > 0 ? dueMistakes : activeMistakes;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pb-28 pt-6 md:pb-12">
      {/* Header & Prominent Review Action */}
      <section className="rounded-card border-2 border-peach-strong bg-peach-soft p-5 shadow-card sm:p-7">
        <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-pill bg-surface-elevated px-3 py-1 text-xs font-bold text-peach-strong">
              <BookMarked className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Sổ Ôn Lỗi Sai ({GRADE_LABELS[activeGrade].name})</span>
            </div>
            <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
              Biến Câu Nhầm Thành Điểm Mạnh
            </h1>
            <p className="max-w-2xl text-sm text-ink-muted sm:text-base">
              Mỗi câu làm sai được lưu trọn vẹn cả hình vẽ và lời giải. Trả lời đúng 2 lần
              liên tiếp câu hỏi sẽ được đánh dấu tốt nghiệp!
            </p>
          </div>

          <button
            type="button"
            disabled={reviewTarget.length === 0}
            onClick={() => startReviewSession(reviewTarget)}
            className={`transition-tactile inline-flex min-h-[56px] shrink-0 items-center justify-center gap-2 rounded-card border-2 px-6 py-3 text-base font-bold ${
              reviewTarget.length > 0
                ? 'border-peach-strong bg-peach text-on-accent shadow-btn hover:-translate-y-0.5'
                : 'cursor-not-allowed border-line bg-surface text-ink-muted'
            }`}
          >
            <Play className="h-5 w-5 fill-current" aria-hidden="true" />
            <span>
              Ôn ngay các câu chưa thuộc
              {reviewTarget.length > 0 ? ` (${reviewTarget.length})` : ''}
            </span>
          </button>
        </div>
      </section>

      {/* Summary Strip */}
      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <div className="rounded-card border-2 border-line bg-surface-elevated p-4 shadow-card">
          <p className="text-sm font-semibold text-ink-muted">Câu đang cần ôn</p>
          <p className="mt-1 font-num text-3xl font-bold text-peach-strong">
            {activeMistakes.length}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Trong đó <span className="font-num font-bold">{dueMistakes.length}</span> câu
            đến hạn ôn ngay
          </p>
        </div>
        <div className="rounded-card border-2 border-line bg-surface-elevated p-4 shadow-card">
          <p className="text-sm font-semibold text-ink-muted">Đã tốt nghiệp (2/2)</p>
          <p className="mt-1 font-num text-3xl font-bold text-mint-strong">
            {graduatedMistakes.length}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Trả lời đúng 2 lần liên tiếp
          </p>
        </div>
        <div className="rounded-card border-2 border-line bg-surface-elevated p-4 shadow-card">
          <p className="text-sm font-semibold text-ink-muted">Nhóm bẫy cần chú ý</p>
          <p className="mt-1 font-num text-3xl font-bold text-sky-strong">
            {trapCounts.length}
          </p>
          <p className="mt-1 text-xs text-ink-muted">
            Phân loại tự động theo dạng bẫy Violympic
          </p>
        </div>
      </section>

      {/* Empty State when no mistakes at all */}
      {mistakes.length === 0 ? (
        <section className="flex flex-col items-center justify-center gap-4 rounded-card border-2 border-line bg-surface-elevated p-10 text-center shadow-card">
          <Mascot
            mascotId={progress.selectedMascot}
            accessory={progress.selectedAccessory}
            mood="happy"
            size="lg"
          />
          <h2 className="font-display text-2xl font-bold text-ink">
            Sổ ôn tập đang sạch bong!
          </h2>
          <p className="max-w-md text-sm leading-relaxed text-ink-muted">
            Bé chưa có câu nào làm nhầm. Khi luyện tập hoặc thi thử, nếu có câu nào chưa
            chắc chắn, hệ thống sẽ tự động lưu lại vào đây để bé ôn thật dễ dàng.
          </p>
          <button
            type="button"
            onClick={() => {
              playClick();
              onGoPractice();
            }}
            className="transition-tactile inline-flex min-h-[50px] items-center gap-2 rounded-card border-2 border-mint-strong bg-mint px-6 py-2.5 text-base font-bold text-on-accent shadow-btn hover:-translate-y-0.5"
          >
            <Sparkles className="h-5 w-5" aria-hidden="true" />
            <span>Đi luyện tập ngay</span>
          </button>
        </section>
      ) : (
        <section className="rounded-card border-2 border-line bg-surface-elevated p-5 shadow-card sm:p-6">
          {/* Tabs & Trap Filter */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setShowTab('active');
                }}
                className={`transition-tactile min-h-[42px] rounded-pill px-4 py-1.5 text-sm font-bold ${
                  showTab === 'active'
                    ? 'bg-peach text-on-accent'
                    : 'bg-surface text-ink-muted hover:text-ink'
                }`}
              >
                Cần ôn ({activeMistakes.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setShowTab('graduated');
                }}
                className={`transition-tactile min-h-[42px] rounded-pill px-4 py-1.5 text-sm font-bold ${
                  showTab === 'graduated'
                    ? 'bg-mint text-on-accent'
                    : 'bg-surface text-ink-muted hover:text-ink'
                }`}
              >
                Đã tốt nghiệp ({graduatedMistakes.length})
              </button>
            </div>

            {trapCounts.length > 0 && showTab === 'active' && (
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setFilterTrap('all');
                  }}
                  className={`rounded-pill px-3 py-1 text-xs font-bold ${
                    filterTrap === 'all'
                      ? 'bg-ink text-on-accent'
                      : 'bg-surface text-ink-muted hover:text-ink'
                  }`}
                >
                  Tất cả bẫy
                </button>
                {trapCounts.map(([tag, count]) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => {
                      playClick();
                      setFilterTrap(tag);
                    }}
                    className={`inline-flex items-center gap-1 rounded-pill px-3 py-1 text-xs font-bold ${
                      filterTrap === tag
                        ? 'bg-peach-strong text-on-accent'
                        : 'bg-peach-soft text-peach-strong'
                    }`}
                  >
                    <Tag className="h-3 w-3" aria-hidden="true" />
                    <span>{TRAP_LABELS[tag]}</span>
                    <span className="font-num">({count})</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Mistake List (clean hairline divider list, zero card-in-card) */}
          {visibleList.length === 0 ? (
            <div className="py-10 text-center text-sm text-ink-muted">
              Không có câu hỏi nào trong mục này.
            </div>
          ) : (
            <ul className="divide-y divide-line">
              {visibleList.map((item) => {
                const topicInfo = getTopicMeta(activeGrade, item.questionSnapshot.topic);
                const dots = Math.min(2, item.consecutiveCorrect);
                return (
                  <li
                    key={item.id}
                    className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-pill bg-surface px-2.5 py-0.5 text-xs font-semibold text-ink-muted">
                          {topicInfo.shortTitle}
                        </span>
                        {item.trapTag && (
                          <span className="rounded-pill bg-peach-soft px-2.5 py-0.5 text-xs font-bold text-peach-strong">
                            {TRAP_LABELS[item.trapTag]}
                          </span>
                        )}
                        <span className="font-num text-xs font-semibold text-ink-muted">
                          Nhầm {item.wrongCount} lần
                        </span>
                      </div>
                      <p className="text-base font-semibold text-ink">
                        {item.questionSnapshot.promptText}
                      </p>
                      <p className="text-xs text-ink-muted">
                        Lần gần nhất bé chọn:{' '}
                        <span className="font-num font-bold text-danger-strong">
                          {item.wrongAnswer}
                        </span>
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center justify-between gap-3 sm:justify-end">
                      {/* Graduation dots 0/2, 1/2, 2/2 */}
                      <div className="flex items-center gap-1.5 rounded-pill bg-surface px-3 py-1.5">
                        <span
                          className={`h-3 w-3 rounded-pill ${
                            dots >= 1 ? 'bg-mint' : 'bg-line-strong'
                          }`}
                          aria-hidden="true"
                        />
                        <span
                          className={`h-3 w-3 rounded-pill ${
                            dots >= 2 ? 'bg-mint' : 'bg-line-strong'
                          }`}
                          aria-hidden="true"
                        />
                        <span className="ml-1 font-num text-xs font-bold text-ink">
                          {item.graduated ? '2/2 Đã thuộc' : `${dots}/2`}
                        </span>
                      </div>

                      {!item.graduated && (
                        <button
                          type="button"
                          onClick={() => startReviewSession([item])}
                          className="transition-tactile min-h-[42px] rounded-pill border-2 border-mint-strong bg-mint-soft px-4 py-1.5 text-xs font-bold text-mint-strong hover:bg-mint hover:text-on-accent"
                        >
                          Ôn câu này
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
