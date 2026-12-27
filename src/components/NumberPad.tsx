import React, { useEffect, useState } from 'react';
import { AlertCircle, Check, Delete, Divide } from 'lucide-react';
import type { NumberPadProps } from '../contracts';
import { formatViNumber } from '../generators/vietnameseNumbers';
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

function splitFractionParts(value: string): { num: string; den: string; hasSlash: boolean } {
  const idx = value.indexOf('/');
  if (idx === -1) {
    return { num: value, den: '', hasSlash: false };
  }
  return {
    num: value.slice(0, idx),
    den: value.slice(idx + 1),
    hasSlash: true,
  };
}

export const NumberPad: React.FC<NumberPadProps> = ({
  value,
  answerType = 'number_input',
  maxLength,
  unit,
  disabled = false,
  nudgeMessage = null,
  onChange,
  onSubmit,
  submitLabel = 'Trả lời',
}) => {
  const isFraction = answerType === 'fraction';
  const effectiveMaxLen = maxLength ?? (isFraction ? 5 : 10);

  const [activeSlot, setActiveSlot] = useState<'num' | 'den'>('num');
  const [zeroDenWarning, setZeroDenWarning] = useState(false);

  const { num, den } = splitFractionParts(value);

  useEffect(() => {
    if (!value) {
      setActiveSlot('num');
      setZeroDenWarning(false);
    }
  }, [value]);

  const emitFraction = (nextNum: string, nextDen: string, forceSlash = false) => {
    setZeroDenWarning(false);
    if (!nextNum && !nextDen) {
      onChange('');
      return;
    }
    if (nextDen || forceSlash) {
      onChange(`${nextNum}/${nextDen}`);
    } else {
      onChange(nextNum);
    }
  };

  const handleDigit = (digit: string) => {
    if (disabled) return;
    playClick();

    if (isFraction) {
      if (activeSlot === 'num') {
        const nextNum = num === '0' ? digit : num.length < effectiveMaxLen ? `${num}${digit}` : num;
        emitFraction(nextNum, den, value.includes('/'));
      } else {
        if (den === '' && digit === '0') {
          setZeroDenWarning(true);
          return;
        }
        const nextDen = den.length < effectiveMaxLen ? `${den}${digit}` : den;
        if (nextDen === '0') {
          setZeroDenWarning(true);
          return;
        }
        emitFraction(num, nextDen, true);
      }
      return;
    }

    if (value === '0') {
      onChange(digit);
      return;
    }
    if (value.length >= effectiveMaxLen) return;
    onChange(`${value}${digit}`);
  };

  const handleSwitchToDen = () => {
    if (disabled || !isFraction) return;
    playClick();
    setZeroDenWarning(false);
    if (activeSlot === 'num') {
      setActiveSlot('den');
      if (num && !value.includes('/')) {
        onChange(`${num}/`);
      }
    } else {
      setActiveSlot('num');
    }
  };

  const handleBackspace = () => {
    if (disabled) return;

    if (isFraction) {
      if (activeSlot === 'den') {
        if (den.length > 0) {
          playClick();
          emitFraction(num, den.slice(0, -1), true);
        } else {
          // Constraint #2: Backspace on empty denominator shifts focus back to numerator
          playClick();
          setActiveSlot('num');
          emitFraction(num, '', false);
        }
        return;
      }
      if (num.length > 0) {
        playClick();
        emitFraction(num.slice(0, -1), den, Boolean(den));
      }
      return;
    }

    if (value.length === 0) return;
    playClick();
    onChange(value.slice(0, -1));
  };

  const handleSubmit = () => {
    if (disabled) return;
    if (isFraction) {
      if (!num.trim()) return;
      if (den.trim() === '0' || (den.trim() !== '' && Number(den) === 0)) {
        setZeroDenWarning(true);
        return;
      }
      playClick();
      // Constraint #2: Empty denominator treated as 1 cleanly
      if (value.endsWith('/')) {
        onChange(num);
      }
      onSubmit();
      return;
    }

    if (value.trim().length === 0) return;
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
        handleDigit(event.key);
        return;
      }

      if (isFraction && (event.key === '/' || event.key === 'ArrowDown')) {
        event.preventDefault();
        playClick();
        setZeroDenWarning(false);
        setActiveSlot('den');
        if (num && !value.includes('/')) {
          onChange(`${num}/`);
        }
        return;
      }

      if (isFraction && event.key === 'ArrowUp') {
        event.preventDefault();
        playClick();
        setActiveSlot('num');
        return;
      }

      if (isFraction && event.key === 'Tab') {
        event.preventDefault();
        handleSwitchToDen();
        return;
      }

      if (event.key === 'Backspace') {
        if (value.length > 0 || (isFraction && activeSlot === 'den')) {
          event.preventDefault();
          handleBackspace();
        }
        return;
      }

      if (event.key === 'Delete') {
        if (value.length > 0) {
          event.preventDefault();
          playClick();
          setActiveSlot('num');
          setZeroDenWarning(false);
          onChange('');
        }
        return;
      }

      if (event.key === 'Enter') {
        if ((isFraction && num.trim().length > 0) || (!isFraction && value.trim().length > 0)) {
          event.preventDefault();
          handleSubmit();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const canSubmit = !disabled && (isFraction ? num.trim().length > 0 : value.trim().length > 0);
  const formattedNumberDisplay =
    !isFraction && /^\d+$/.test(value) && value.length >= 4
      ? formatViNumber(Number(value))
      : value;

  return (
    <div className="w-full max-w-sm mx-auto select-none">
      {/* Readout area */}
      {isFraction ? (
        <div className="mb-3 flex flex-col items-center gap-2">
          <div
            role="group"
            aria-label="Ô nhập phân số gồm tử số và mẫu số"
            className="flex flex-col items-center gap-1.5 rounded-card border-2 border-line-strong bg-surface-elevated px-6 py-3 shadow-card"
          >
            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                playClick();
                setActiveSlot('num');
              }}
              aria-label={`Tử số: ${num || 'chưa nhập'}`}
              aria-pressed={activeSlot === 'num'}
              className={`flex min-h-[50px] min-w-[116px] items-center justify-center rounded-xl border-2 px-4 font-num text-3xl font-bold transition-colors ${
                activeSlot === 'num'
                  ? 'border-sky-strong bg-sky-soft text-sky-strong'
                  : 'border-line bg-paper text-ink hover:border-line-strong'
              }`}
            >
              {num || <span className="text-ink-muted/45 text-lg font-display">Tử số</span>}
            </button>

            <div className="h-1 w-28 rounded-full bg-ink" aria-hidden="true" />

            <button
              type="button"
              disabled={disabled}
              onClick={() => {
                playClick();
                setZeroDenWarning(false);
                setActiveSlot('den');
              }}
              aria-label={`Mẫu số: ${den || 'mặc định 1'}`}
              aria-pressed={activeSlot === 'den'}
              className={`flex min-h-[50px] min-w-[116px] items-center justify-center rounded-xl border-2 px-4 font-num text-3xl font-bold transition-colors ${
                activeSlot === 'den'
                  ? 'border-sky-strong bg-sky-soft text-sky-strong'
                  : 'border-line bg-paper text-ink hover:border-line-strong'
              }`}
            >
              {den || <span className="text-ink-muted/45 text-lg font-display">Mẫu số</span>}
            </button>
          </div>
          <p className="text-xs font-medium text-ink-muted">
            Bấm ô Tử số / Mẫu số (hoặc phím <span className="font-num font-bold">/</span>) để chuyển ô. Để trống mẫu số hiểu là số tự nhiên.
          </p>
        </div>
      ) : (
        <div
          role="status"
          aria-live="polite"
          aria-label={value ? `Đang nhập ${value}${unit ? ` ${unit}` : ''}` : 'Chưa nhập đáp án'}
          className="mb-3 flex min-h-[68px] items-center justify-center gap-2.5 rounded-card border-2 border-line-strong bg-surface-elevated px-5 py-2.5 shadow-card"
        >
          <span
            className={`font-num text-3xl sm:text-4xl font-bold tracking-tight ${
              value ? 'text-ink' : 'text-ink-muted/45'
            }`}
          >
            {formattedNumberDisplay || '?'}
          </span>
          {unit && (
            <span className="rounded-pill border border-mint bg-mint-soft px-3 py-1 font-display text-lg font-bold text-mint-strong">
              {unit}
            </span>
          )}
        </div>
      )}

      {/* Zero denominator warning or pedagogical simplify nudge */}
      {(zeroDenWarning || nudgeMessage) && (
        <div
          role="alert"
          className={`mb-3 flex items-start gap-2 rounded-card border-2 px-3.5 py-2.5 text-sm font-bold animate-pop-in ${
            zeroDenWarning
              ? 'border-danger bg-danger-soft text-danger-strong'
              : 'border-honey-strong bg-honey-soft text-honey-strong'
          }`}
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>
            {zeroDenWarning
              ? 'Mẫu số phải khác 0 nhé! Hãy nhập mẫu số lớn hơn 0.'
              : nudgeMessage}
          </span>
        </div>
      )}

      {/* Virtual Keypad */}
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
          disabled={disabled || (!value && !(isFraction && activeSlot === 'den'))}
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

        {/* Fraction toggle button OR Submit */}
        {isFraction ? (
          <button
            type="button"
            disabled={disabled}
            onClick={handleSwitchToDen}
            aria-label={activeSlot === 'num' ? 'Chuyển sang nhập Mẫu số' : 'Quay lại nhập Tử số'}
            className="flex min-h-[58px] min-w-[56px] items-center justify-center gap-1 rounded-card border-2 border-sky bg-sky-soft px-2 font-display text-sm sm:text-base font-bold text-sky-strong shadow-btn transition-tactile hover:bg-sky hover:text-on-accent active:translate-y-0.5 disabled:opacity-45"
          >
            <Divide className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>{activeSlot === 'num' ? 'Mẫu số' : 'Tử số'}</span>
          </button>
        ) : (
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
        )}
      </div>

      {/* Full-width submit button when in fraction mode */}
      {isFraction && (
        <button
          type="button"
          disabled={!canSubmit}
          onClick={handleSubmit}
          aria-label={submitLabel}
          className="mt-2.5 flex min-h-[58px] w-full items-center justify-center gap-2 rounded-card border-2 border-mint-strong bg-mint px-4 font-display text-lg font-bold text-on-accent shadow-btn transition-tactile hover:bg-mint-strong active:translate-y-0.5 disabled:opacity-45 disabled:cursor-not-allowed"
        >
          <Check className="h-5 w-5 shrink-0" aria-hidden="true" />
          <span className="whitespace-nowrap">{submitLabel}</span>
        </button>
      )}
    </div>
  );
};

export default NumberPad;
