import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Lightbulb, Volume2, XCircle } from 'lucide-react';
import { getTopicMeta, type QuestionCardProps } from '../contracts';
import { formatAnswerWithUnit } from '../pages/extraPrefs';
import { evaluateAnswer } from '../utils/answerCheck';
import { playClick } from '../utils/sound';
import { speakVietnamese } from '../utils/tts';
import { VisualRenderer } from '../visuals/VisualRenderer';
import { NumberPad } from './NumberPad';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function renderHighlightedPrompt(
  promptText: string,
  keywords: string[],
  shouldHighlight: boolean,
): React.ReactNode {
  if (!shouldHighlight || !keywords.length) {
    return promptText;
  }

  const cleaned = Array.from(
    new Set(keywords.map((kw) => kw.trim()).filter((kw) => kw.length > 0)),
  ).sort((a, b) => b.length - a.length);

  if (cleaned.length === 0) return promptText;

  const pattern = new RegExp(`(${cleaned.map(escapeRegExp).join('|')})`, 'gi');
  const lowerSet = new Set(cleaned.map((kw) => kw.toLowerCase()));
  const parts = promptText.split(pattern);

  return parts.map((part, idx) => {
    if (lowerSet.has(part.toLowerCase())) {
      return (
        <mark
          key={`${idx}-${part}`}
          className="rounded-md border-b-2 border-honey bg-honey-soft px-1.5 py-0.5 text-honey-strong font-bold"
        >
          {part}
        </mark>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

function isCompactMathOption(option: string): boolean {
  return option.trim().length <= 14;
}

export const QuestionCard: React.FC<QuestionCardProps> = ({
  question,
  grade,
  mode = 'practice',
  requireSimplifiedFraction = true,
  questionIndex,
  totalQuestions,
  selectedAnswer,
  submitted = false,
  isCorrect = null,
  showHint,
  allowHints = true,
  highlightKeywords = true,
  onAnswerChange,
  onSubmit,
  onToggleHint,
  onSpeakPrompt,
}) => {
  const [localShowHint, setLocalShowHint] = useState(false);
  const [nudgeMessage, setNudgeMessage] = useState<string | null>(null);

  useEffect(() => {
    setLocalShowHint(false);
    setNudgeMessage(null);
  }, [question.id]);

  const effectiveGrade = question.grade ?? grade ?? 1;
  const effectiveShowHint = allowHints
    ? showHint !== undefined
      ? showHint
      : localShowHint
    : false;

  const topicMeta = getTopicMeta(effectiveGrade, question.topic);

  const promptContent = useMemo(
    () =>
      renderHighlightedPrompt(
        question.promptText,
        question.highlightKeywords,
        highlightKeywords !== false,
      ),
    [question.promptText, question.highlightKeywords, highlightKeywords],
  );

  const handleSpeak = () => {
    playClick();
    if (onSpeakPrompt) {
      onSpeakPrompt(question.promptText);
    } else {
      speakVietnamese(question.promptText, { force: true });
    }
  };

  const handleToggleHint = () => {
    playClick();
    if (onToggleHint) {
      onToggleHint();
    } else {
      setLocalShowHint((prev) => !prev);
    }
  };

  const handleSpeakHint = () => {
    playClick();
    speakVietnamese(question.hintText, { force: true });
  };

  const handleOptionSelect = (option: string) => {
    if (submitted) return;
    playClick();
    setNudgeMessage(null);
    onAnswerChange(option);
    onSubmit(option);
  };

  const handleNumberPadChange = (nextVal: string) => {
    setNudgeMessage(null);
    onAnswerChange(nextVal);
  };

  const handleNumberPadSubmit = () => {
    if (submitted) return;
    const raw = selectedAnswer.trim().replace(/\/$/, '');
    if (!raw) return;

    if (question.answerType === 'fraction') {
      const verdict = evaluateAnswer(question, raw, requireSimplifiedFraction);
      if (verdict === 'zero_denominator') {
        setNudgeMessage('Mẫu số phải khác 0 nhé! Hãy nhập mẫu số lớn hơn 0.');
        return;
      }
      if (verdict === 'needs_simplify' && mode === 'practice') {
        setNudgeMessage('Giá trị đúng rồi! Con hãy rút gọn về phân số tối giản nhé!');
        return;
      }
    }

    if (raw !== selectedAnswer) {
      onAnswerChange(raw);
    }
    setNudgeMessage(null);
    onSubmit(raw);
  };

  const normalizedCorrect = question.correctAnswer.trim().toLowerCase();

  return (
    <section
      aria-label="Nội dung câu hỏi"
      className="w-full rounded-[1.5rem] border-2 border-line bg-surface-elevated p-4 sm:p-6 shadow-card"
    >
      {/* Top control strip */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {questionIndex !== undefined && totalQuestions !== undefined && (
            <span className="inline-flex items-center rounded-pill bg-mint-soft px-3.5 py-1 font-num text-sm font-bold text-mint-strong">
              Câu {questionIndex + 1} / {totalQuestions}
            </span>
          )}
          <span className="inline-flex items-center rounded-pill bg-surface px-3 py-1 text-xs sm:text-sm font-semibold text-ink-muted">
            {topicMeta.shortTitle}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleSpeak}
            aria-label="Nghe đọc đề bài"
            className="flex min-h-[44px] items-center gap-1.5 rounded-pill border-2 border-sky bg-sky-soft px-3.5 py-1.5 font-display text-sm font-bold text-sky-strong transition-tactile hover:bg-sky hover:text-on-accent active:translate-y-0.5"
          >
            <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">Nghe đề bài</span>
          </button>

          {allowHints !== false && question.hintText && (
            <button
              type="button"
              onClick={handleToggleHint}
              aria-expanded={effectiveShowHint}
              aria-label="Xem gợi ý"
              className={`flex min-h-[44px] items-center gap-1.5 rounded-pill border-2 px-3.5 py-1.5 font-display text-sm font-bold transition-tactile active:translate-y-0.5 ${
                effectiveShowHint
                  ? 'border-honey-strong bg-honey text-ink'
                  : 'border-honey bg-honey-soft text-honey-strong hover:bg-honey hover:text-ink'
              }`}
            >
              <Lightbulb className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">Gợi ý</span>
            </button>
          )}
        </div>
      </div>

      {/* Question prompt */}
      <h2 className="mb-3 font-display text-xl sm:text-2xl font-bold leading-snug text-ink">
        {promptContent}
      </h2>

      {/* Optional hint bar */}
      {allowHints !== false && effectiveShowHint && question.hintText && (
        <div className="mb-4 flex items-start justify-between gap-3 rounded-card border-2 border-honey bg-honey-soft px-4 py-3 animate-pop-in">
          <div className="flex items-start gap-2.5">
            <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-honey-strong" aria-hidden="true" />
            <p className="text-base font-medium leading-relaxed text-ink">
              {question.hintText}
            </p>
          </div>
          <button
            type="button"
            onClick={handleSpeakHint}
            aria-label="Nghe đọc gợi ý"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-honey bg-surface-elevated text-honey-strong transition-tactile hover:bg-honey hover:text-ink"
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Visual payload */}
      {question.visualPayload && (
        <div className="my-3 flex justify-center rounded-card border border-line bg-surface p-3 sm:p-4">
          <VisualRenderer payload={question.visualPayload} />
        </div>
      )}

      {/* Answer Interaction */}
      <div className="mt-4">
        {question.answerType === 'multiple_choice' && question.options ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {question.options.map((option, idx) => {
              const letter = OPTION_LETTERS[idx] ?? String(idx + 1);
              const isSelected = selectedAnswer === option;
              const isOptionCorrect = option.trim().toLowerCase() === normalizedCorrect;
              const compactNum = isCompactMathOption(option);

              let buttonTone =
                'border-line-strong bg-paper text-ink hover:border-sky hover:bg-sky-soft';
              let badgeTone = 'bg-surface text-ink-muted border border-line';

              if (submitted) {
                if (isOptionCorrect) {
                  buttonTone = 'border-success bg-success-soft text-success-strong';
                  badgeTone = 'bg-success text-on-accent border border-success';
                } else if (isSelected && !isOptionCorrect) {
                  buttonTone = 'border-danger bg-danger-soft text-danger-strong';
                  badgeTone = 'bg-danger text-on-accent border border-danger';
                } else {
                  buttonTone = 'border-line bg-surface text-ink-muted opacity-65';
                }
              } else if (isSelected) {
                buttonTone = 'border-sky bg-sky-soft text-sky-strong';
                badgeTone = 'bg-sky text-on-accent border border-sky';
              }

              return (
                <button
                  key={`${option}-${idx}`}
                  type="button"
                  disabled={submitted}
                  onClick={() => handleOptionSelect(option)}
                  className={`flex min-h-[64px] min-w-[56px] items-center justify-between gap-3 rounded-card border-2 px-4 py-3 text-left shadow-btn transition-tactile active:translate-y-0.5 disabled:cursor-default ${buttonTone}`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-display text-base font-bold ${badgeTone}`}
                    >
                      {letter}
                    </span>
                    <span
                      className={`font-bold leading-snug break-words ${
                        compactNum
                          ? 'font-num text-xl sm:text-2xl'
                          : 'font-display text-base sm:text-lg'
                      }`}
                    >
                      {option}
                    </span>
                  </div>

                  {submitted && isOptionCorrect && (
                    <CheckCircle2
                      className="h-6 w-6 shrink-0 text-success-strong"
                      aria-hidden="true"
                    />
                  )}
                  {submitted && isSelected && !isOptionCorrect && (
                    <XCircle
                      className="h-6 w-6 shrink-0 text-danger-strong"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>
        ) : (
          <div className="space-y-3">
            <NumberPad
              value={selectedAnswer}
              answerType={question.answerType}
              unit={question.unit}
              disabled={submitted}
              nudgeMessage={nudgeMessage}
              onChange={handleNumberPadChange}
              onSubmit={handleNumberPadSubmit}
            />

            {submitted && isCorrect !== null && (
              <div
                className={`flex items-center justify-center gap-2 rounded-card border-2 px-4 py-2.5 font-display text-base font-bold ${
                  isCorrect
                    ? 'border-success bg-success-soft text-success-strong'
                    : 'border-danger bg-danger-soft text-danger-strong'
                }`}
              >
                {isCorrect ? (
                  <>
                    <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>
                      Chính xác! Đáp án là{' '}
                      {formatAnswerWithUnit(question.correctAnswer, question.unit)}.
                    </span>
                  </>
                ) : (
                  <>
                    <XCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
                    <span>
                      Đáp án đúng là{' '}
                      {formatAnswerWithUnit(question.correctAnswer, question.unit)}.
                    </span>
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

export default QuestionCard;
