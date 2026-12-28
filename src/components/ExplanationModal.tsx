import React, { useEffect } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronRight,
  Lightbulb,
  Volume2,
  X,
} from 'lucide-react';
import { TRAP_LABELS, type ExplanationModalProps } from '../contracts';
import { formatAnswerWithUnit } from '../pages/extraPrefs';
import { playClick } from '../utils/sound';
import { speakVietnamese, stopSpeech } from '../utils/tts';
import { VisualRenderer } from '../visuals/VisualRenderer';

export const ExplanationModal: React.FC<ExplanationModalProps> = ({
  open,
  grade,
  question,
  userAnswer,
  isCorrect,
  onClose,
  onNext,
  nextLabel = 'Câu tiếp theo',
}) => {
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        stopSpeech();
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      stopSpeech();
    };
  }, [open, onClose]);

  if (!open) return null;

  const effectiveGrade = question.grade ?? grade ?? 1;
  const isGrade4 = effectiveGrade === 4;
  const explainVisual = question.explainVisualPayload ?? question.visualPayload;
  const formattedCorrect = formatAnswerWithUnit(question.correctAnswer, question.unit);
  const formattedUser = userAnswer
    ? formatAnswerWithUnit(userAnswer, question.unit)
    : '(Chưa chọn)';
  const trapLabel = question.trapTag ? TRAP_LABELS[question.trapTag] : null;

  const headingTitle = isCorrect
    ? isGrade4
      ? 'Chuẩn xác!'
      : 'Tuyệt vời quá!'
    : isGrade4
      ? 'Phân tích lời giải'
      : 'Cùng xem lại nhé!';

  const headingSub = isCorrect
    ? isGrade4
      ? 'Tư duy rất sắc, con đã giải hoàn toàn chính xác.'
      : 'Bé đã giải thật chính xác câu hỏi này.'
    : isGrade4
      ? 'Xem kỹ từng bước giải để nhận diện nhanh dạng bài này ở vòng sau.'
      : 'Không sao đâu, hiểu rõ cách làm là lần sau bé làm đúng ngay!';

  const handleSpeakExplanation = () => {
    playClick();
    const parts: string[] = [
      isCorrect ? `${headingTitle} Đáp án đúng rồi.` : `${headingTitle}.`,
      `Đáp án đúng là ${formattedCorrect}.`,
    ];
    if (trapLabel) {
      parts.push(`Lưu ý bẫy đề thi: ${trapLabel}.`);
    }
    if (question.kidExplanationSteps.length > 0) {
      parts.push(question.kidExplanationSteps.join('. '));
    }
    speakVietnamese(parts.join(' '), { force: true });
  };

  const handleClose = () => {
    playClick();
    stopSpeech();
    onClose();
  };

  const handleNext = () => {
    playClick();
    stopSpeech();
    if (onNext) {
      onNext();
    } else {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-3 sm:p-5 overflow-y-auto"
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="explanation-modal-title"
        className="w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-[1.5rem] border-2 border-line-strong bg-paper shadow-floating animate-pop-in"
      >
        {/* Header strip */}
        <div
          className={`flex items-center justify-between gap-3 border-b-2 border-line px-5 py-4 ${
            isCorrect ? 'bg-success-soft' : 'bg-honey-soft'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full ${
                isCorrect ? 'bg-success text-on-accent' : 'bg-honey text-ink'
              }`}
            >
              {isCorrect ? (
                <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              ) : (
                <Lightbulb className="h-6 w-6" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <h2
                id="explanation-modal-title"
                className="font-display text-xl sm:text-2xl font-bold text-ink"
              >
                {headingTitle}
              </h2>
              <p className="text-sm text-ink-muted">{headingSub}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSpeakExplanation}
              className="flex min-h-[44px] items-center gap-1.5 rounded-pill border-2 border-sky bg-sky-soft px-3.5 py-1.5 font-display text-sm font-bold text-sky-strong transition-tactile hover:bg-sky hover:text-on-accent"
            >
              <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="hidden sm:inline whitespace-nowrap">Nghe giải thích</span>
            </button>
            <button
              type="button"
              onClick={handleClose}
              aria-label="Đóng bảng giải thích"
              className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-line bg-surface-elevated text-ink-muted transition-tactile hover:border-line-strong hover:text-ink"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="space-y-4 p-5">
          {/* Prompt recap */}
          <p className="font-display text-lg font-bold leading-snug text-ink">
            {question.promptText}
          </p>

          {/* Answer comparison pills */}
          <div className="flex flex-wrap items-center gap-3">
            <div
              className={`inline-flex items-center gap-2 rounded-pill border-2 px-4 py-2 ${
                isCorrect
                  ? 'border-success bg-success-soft text-success-strong'
                  : 'border-danger bg-danger-soft text-danger-strong'
              }`}
            >
              <span className="text-sm font-semibold">
                {isGrade4 ? 'Câu trả lời:' : 'Bé chọn:'}
              </span>
              <span className="font-num text-lg font-bold">
                {formattedUser}
              </span>
            </div>

            <div className="inline-flex items-center gap-2 rounded-pill border-2 border-mint bg-mint-soft px-4 py-2 text-mint-strong">
              <span className="text-sm font-semibold">Đáp án đúng:</span>
              <span className="font-num text-lg font-bold">
                {formattedCorrect}
              </span>
            </div>
          </div>

          {/* Trap warning if present */}
          {trapLabel && (
            <div className="flex items-start gap-3 rounded-card border-2 border-peach bg-peach-soft px-4 py-3 text-peach-strong">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-display text-sm font-bold">Cẩn thận bẫy đề thi</p>
                <p className="text-sm sm:text-base font-medium text-ink">{trapLabel}</p>
              </div>
            </div>
          )}

          {/* Interactive visual explanation */}
          {explainVisual && (
            <div className="rounded-card border border-line bg-surface p-3 sm:p-4">
              <VisualRenderer
                payload={explainVisual}
                interactive
                explainMode
                showAnswer
              />
            </div>
          )}

          {/* Step-by-step explanation */}
          {question.kidExplanationSteps.length > 0 && (
            <div className="space-y-2.5">
              <h3 className="font-display text-base font-bold text-ink">
                Các bước làm bài
              </h3>
              <ol className="space-y-2">
                {question.kidExplanationSteps.map((step, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-3 rounded-card bg-surface px-3.5 py-2.5"
                  >
                    <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-mint font-num text-sm font-bold text-on-accent">
                      {idx + 1}
                    </span>
                    <span className="text-base sm:text-lg leading-relaxed text-ink">
                      {step}
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          )}
        </div>

        {/* Footer actions */}
        <div className="flex flex-wrap items-center justify-end gap-3 border-t-2 border-line bg-surface px-5 py-4">
          {onNext ? (
            <>
              <button
                type="button"
                onClick={handleClose}
                className="flex min-h-[56px] items-center justify-center rounded-card border-2 border-line-strong bg-surface-elevated px-5 font-display text-base font-bold text-ink shadow-btn transition-tactile hover:bg-paper active:translate-y-0.5"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={handleNext}
                className="flex min-h-[56px] items-center justify-center gap-2 rounded-card border-2 border-mint-strong bg-mint px-6 font-display text-lg font-bold text-on-accent shadow-btn transition-tactile hover:bg-mint-strong active:translate-y-0.5"
              >
                <span>{nextLabel}</span>
                <ChevronRight className="h-5 w-5 shrink-0" aria-hidden="true" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleClose}
              className="flex min-h-[56px] items-center justify-center rounded-card border-2 border-mint-strong bg-mint px-7 font-display text-lg font-bold text-on-accent shadow-btn transition-tactile hover:bg-mint-strong active:translate-y-0.5"
            >
              Đóng
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default ExplanationModal;
