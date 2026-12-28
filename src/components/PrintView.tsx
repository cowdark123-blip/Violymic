import React from 'react';
import { ArrowLeft, Printer } from 'lucide-react';
import {
  LEVEL_LABELS,
  SEMESTER_LABELS,
  TRAP_LABELS,
  type PrintViewProps,
} from '../contracts';
import { formatAnswerWithUnit } from '../pages/extraPrefs';
import { playClick } from '../utils/sound';
import { VisualRenderer } from '../visuals/VisualRenderer';

const OPTION_LETTERS = ['A', 'B', 'C', 'D'] as const;

export const PrintView: React.FC<PrintViewProps> = ({
  config,
  questions,
  onClose,
}) => {
  const grade = config.grade ?? 1;
  const maxPoints = questions.length * 10;

  const handlePrint = () => {
    playClick();
    window.print();
  };

  const handleClose = () => {
    playClick();
    onClose();
  };

  return (
    <div className="min-h-screen bg-surface pb-12 print:bg-surface-elevated print:pb-0">
      {/* Screen-only toolbar */}
      <div className="sticky top-0 z-30 border-b-2 border-line bg-paper/95 backdrop-blur-sm no-print">
        <div className="mx-auto flex max-w-4xl items-center justify-between gap-3 px-4 py-3">
          <button
            type="button"
            onClick={handleClose}
            className="flex min-h-[48px] items-center gap-2 rounded-card border-2 border-line-strong bg-surface-elevated px-4 font-display text-base font-bold text-ink shadow-btn transition-tactile hover:bg-surface active:translate-y-0.5"
          >
            <ArrowLeft className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Quay lại</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="flex min-h-[48px] items-center gap-2 rounded-card border-2 border-mint-strong bg-mint px-5 font-display text-base font-bold text-on-accent shadow-btn transition-tactile hover:bg-mint-strong active:translate-y-0.5"
          >
            <Printer className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>In phiếu bài tập A4</span>
          </button>
        </div>
      </div>

      {/* Printable A4 Sheet */}
      <div className="mx-auto mt-6 max-w-[210mm] rounded-card border-2 border-line bg-surface-elevated p-6 sm:p-10 shadow-card print:mt-0 print:max-w-none print:rounded-none print:border-0 print:p-0 print:shadow-none">
        {/* Worksheet Header */}
        <header className="mb-6 border-b-2 border-line-strong pb-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h1 className="font-display text-2xl font-bold text-ink">
                {config.title ||
                  (grade === 4
                    ? 'PHIẾU LUYỆN TẬP VIOLYMPIC TOÁN LỚP 4'
                    : 'PHIẾU LUYỆN TẬP VIOLYMPIC TOÁN LỚP 1')}
              </h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm font-semibold text-ink-muted">
                <span className="rounded-pill border border-line bg-surface px-3 py-0.5">
                  {SEMESTER_LABELS[config.semester]}
                </span>
                <span className="rounded-pill border border-line bg-surface px-3 py-0.5">
                  {LEVEL_LABELS[config.level].name}
                </span>
                <span className="rounded-pill border border-line bg-surface px-3 py-0.5 font-num">
                  {questions.length} câu hỏi
                </span>
              </div>
            </div>

            <div className="rounded-card border-2 border-line-strong px-4 py-2 text-center">
              <p className="text-xs font-bold text-ink-muted">Điểm số</p>
              <p className="mt-1 font-num text-lg font-bold text-ink">
                ____ / {maxPoints}
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm sm:text-base text-ink">
            <div className="flex items-baseline gap-2">
              <span className="font-bold whitespace-nowrap">
                {grade === 4 ? 'Họ và tên học sinh:' : 'Họ và tên bé:'}
              </span>
              <span className="flex-1 border-b border-dashed border-line-strong pb-0.5 font-semibold">
                {config.studentName || ''}
              </span>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="font-bold whitespace-nowrap">Ngày làm bài:</span>
              <span className="flex-1 border-b border-dashed border-line-strong pb-0.5 font-num">
                ____ / ____ / ________
              </span>
            </div>
          </div>
        </header>

        {/* Questions List */}
        <ol className="space-y-5">
          {questions.map((question, index) => (
            <li
              key={question.id}
              className="print-avoid-break border-b border-line pb-5 last:border-b-0"
            >
              <div className="flex items-start gap-2.5">
                <span className="inline-flex h-7 min-w-[28px] shrink-0 items-center justify-center rounded-pill border border-line-strong bg-surface font-num text-sm font-bold text-ink">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1 space-y-3">
                  <p className="font-display text-base sm:text-lg font-bold leading-snug text-ink">
                    {question.promptText}
                  </p>

                  {config.includeVisuals && question.visualPayload && (
                    <div className="rounded-card border border-line bg-paper p-2.5">
                      <VisualRenderer payload={question.visualPayload} compact printMode />
                    </div>
                  )}

                  {question.answerType === 'multiple_choice' && question.options ? (
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                      {question.options.map((opt, optIdx) => (
                        <div
                          key={`${opt}-${optIdx}`}
                          className="flex items-center gap-2 rounded-lg border border-line-strong px-3 py-2"
                        >
                          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-line-strong font-display text-xs font-bold text-ink">
                            {OPTION_LETTERS[optIdx] ?? optIdx + 1}
                          </span>
                          <span className="font-num text-base font-bold text-ink">
                            {opt}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : question.answerType === 'fraction' ? (
                    <div className="flex items-center gap-3 pt-1">
                      <span className="text-sm font-bold text-ink-muted">Trả lời (phân số tối giản):</span>
                      <div
                        aria-label="Ô điền phân số"
                        className="inline-flex flex-col items-center gap-1"
                      >
                        <span className="inline-block h-7 w-16 rounded border border-line-strong bg-paper" />
                        <span className="block h-0.5 w-16 bg-ink" />
                        <span className="inline-block h-7 w-16 rounded border border-line-strong bg-paper" />
                      </div>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3 pt-1">
                      <span className="text-sm font-bold text-ink-muted">Trả lời:</span>
                      <span
                        aria-label="Ô điền đáp án"
                        className="inline-block h-10 w-36 rounded-lg border-2 border-line-strong bg-paper"
                      />
                      {question.unit && (
                        <span className="font-display text-base font-bold text-ink">
                          {question.unit}
                        </span>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ol>

        {/* Separate Answer Key Page for Parents */}
        {config.includeAnswerKey && (
          <section className="print-page-break mt-10 border-t-2 border-line-strong pt-6 print:mt-0 print:border-t-0 print:pt-0">
            <h2 className="font-display text-xl font-bold text-ink">
              ĐÁP ÁN VÀ HƯỚNG DẪN CHẤM
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Dành cho phụ huynh chấm bài và giải thích lại các câu dễ nhầm cho bé.
            </p>

            <div className="mt-4 overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b-2 border-line-strong bg-surface">
                    <th className="px-3 py-2 font-display font-bold text-ink w-14">Bài</th>
                    <th className="px-3 py-2 font-display font-bold text-ink w-28">Đáp án</th>
                    <th className="px-3 py-2 font-display font-bold text-ink w-48">Lưu ý bẫy đề</th>
                    <th className="px-3 py-2 font-display font-bold text-ink">Hướng dẫn giải</th>
                  </tr>
                </thead>
                <tbody>
                  {questions.map((q, idx) => (
                    <tr
                      key={`ans-${q.id}`}
                      className="print-avoid-break border-b border-line align-top"
                    >
                      <td className="px-3 py-2.5 font-num font-bold text-ink">
                        {idx + 1}
                      </td>
                      <td className="px-3 py-2.5 font-num font-bold text-mint-strong">
                        {formatAnswerWithUnit(q.correctAnswer, q.unit)}
                      </td>
                      <td className="px-3 py-2.5 text-ink-muted">
                        {q.trapTag ? TRAP_LABELS[q.trapTag] : '—'}
                      </td>
                      <td className="px-3 py-2.5 text-ink leading-relaxed">
                        {q.kidExplanationSteps.join(' ')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </div>
    </div>
  );
};

export default PrintView;
