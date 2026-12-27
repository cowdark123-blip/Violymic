import React, { useEffect } from 'react';
import { Check, Delete } from 'lucide-react';
import type { NumberPadProps } from '../contracts';
import { playClick } from '../utils/sound';

const DIGIT_ROWS = [
  ['1', '2', '3'],
  ['4', '5', '6'],
  ['7', '8', '9'],
] as const;

function isEditableElement(el: Element | null): boolean {
  if (!el) return false;
  const tag = el.tagName.toUpperCase();
  if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return true;
  return (el as HTMLElement).isContentEditable === true;
}

export const NumberPad: React.FC<NumberPadProps> = ({
  value,
  maxLength = 4,
  unit,
  disabled = false,
  onChange,
  onSubmit,
  submitLabel = 'Trả lời',
}) => {
  const handleDigit = (digit: string) => {
    if (disabled) return;
    playClick();
    if (value === '0') {
      onChange(digit);
      return;
    }
    if (value.length >= maxLength) return;
    onChange(`${value}${digit}`);
  };

  const handleBackspace = () => {
    if (disabled || value.length === 0) return;
    playClick();
    onChange(value.slice(0, -1));
  };

  const handleSubmit = () => {
    if (disabled || value.trim().length === 0) return;
    playClick();
    onSubmit();
  };

  useEffect(() => {
    if (disabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (isEditableElement(document.activeElement)) return;

      if (event.key >= '0' && event.key <= '9') {
        event.preventDefault();
        playClick();
        if (value === '0') {
          onChange(event.key);
        } else if (value.length < maxLength) {
          onChange(`${value}${event.key}`);
        }
        return;
      }

      if (event.key === 'Backspace') {
        if (value.length > 0) {
          event.preventDefault();
          playClick();
          onChange(value.slice(0, -1));
        }
        return;
      }

      if (event.key === 'Delete') {
        if (value.length > 0) {
          event.preventDefault();
          playClick();
          onChange('');
        }
        return;
      }

      if (event.key === 'Enter') {
        if (value.trim().length > 0) {
          event.preventDefault();
          playClick();
          onSubmit();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [disabled, maxLength, onChange, onSubmit, value]);

  const canSubmit = !disabled && value.trim().length > 0;

  return (
    <div className="w-full max-w-sm mx-auto select-none">
      {/* Large tactile numeric readout */}
      <div
        role="status"
        aria-live="polite"
        aria-label={value ? `Đang nhập ${value}${unit ? ` ${unit}` : ''}` : 'Chưa nhập đáp án'}
        className="mb-3 flex min-h-[68px] items-center justify-center gap-2 rounded-card border-2 border-line-strong bg-surface-elevated px-5 py-2.5 shadow-card"
      >
        <span
          className={`font-num text-3xl sm:text-4xl font-bold tracking-tight ${
            value ? 'text-ink' : 'text-ink-muted/45'
          }`}
        >
          {value || '?'}
        </span>
        {unit && (
          <span className="rounded-pill bg-mint-soft px-3 py-1 font-display text-lg font-bold text-mint-strong">
            {unit}
          </span>
        )}
      </div>

      {/* 3x4 Virtual Keypad */}
      <div className="grid grid-cols-3 gap-2.5">
        {DIGIT_ROWS.flat().map((digit) => (
          <button
            key={digit}
            type="button"
            disabled={disabled}
            onClick={() => handleDigit(digit)}
            aria-label={`Số ${digit}`}
            className="flex min-h-[58px] min-w-[56px] items-center justify-center rounded-card border-2 border-line-strong bg-surface-elevated font-num text-2xl sm:text-3xl font-bold text-ink shadow-btn transition-tactile hover:bg-honey-soft hover:border-honey active:translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {digit}
          </button>
        ))}

        {/* Backspace / Xóa */}
        <button
          type="button"
          disabled={disabled || value.length === 0}
          onClick={handleBackspace}
          aria-label="Xóa một chữ số"
          className="flex min-h-[58px] min-w-[56px] items-center justify-center gap-1.5 rounded-card border-2 border-peach bg-peach-soft px-2 font-display text-base sm:text-lg font-bold text-peach-strong shadow-btn transition-tactile hover:bg-peach hover:text-on-accent active:translate-y-0.5 disabled:opacity-45 disabled:cursor-not-allowed"
        >
          <Delete className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span>Xóa</span>
        </button>

        {/* Zero */}
        <button
          type="button"
          disabled={disabled}
          onClick={() => handleDigit('0')}
          aria-label="Số 0"
          className="flex min-h-[58px] min-w-[56px] items-center justify-center rounded-card border-2 border-line-strong bg-surface-elevated font-num text-2xl sm:text-3xl font-bold text-ink shadow-btn transition-tactile hover:bg-honey-soft hover:border-honey active:translate-y-0.5 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          0
        </button>

        {/* Submit / Trả lời */}
        <button
          type="button"
          disabled={!canSubmit}
          onClick={handleSubmit}
          aria-label={submitLabel}
          className="flex min-h-[58px] min-w-[56px] items-center justify-center gap-1.5 rounded-card border-2 border-mint-strong bg-mint px-2 font-display text-base sm:text-lg font-bold text-on-accent shadow-btn transition-tactile hover:bg-mint-strong active:translate-y-0.5 disabled:opacity-45 disabled:cursor-not-allowed"
        >
          <Check className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className="whitespace-nowrap">{submitLabel}</span>
        </button>
      </div>
    </div>
  );
};

export default NumberPad;
