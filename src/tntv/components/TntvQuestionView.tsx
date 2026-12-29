import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Eraser, Delete, Inbox, Volume2 } from 'lucide-react';
import type {
  TntvAnagramPayload,
  TntvAnswer,
  TntvClassifyBasketsPayload,
  TntvMatchPairsPayload,
  TntvMcqPayload,
  TntvMultiSelectPayload,
  TntvQuestion,
  TntvSentenceOrderPayload,
  TntvSortOrderPayload,
} from '../types';
import { playClick } from '../../utils/sound';
import { speakVietnamese, stopSpeech } from '../../utils/tts';
import { TntvVisualIcon } from '../visuals/TntvVisualIcon';
import {
  TntvColoredTokens,
  TntvLetterGrid,
  TntvLetterShowcase,
  TntvMazeVisual,
  TntvPassage,
  TntvRebusCard,
  TntvSceneStrip,
  TntvWordBox,
} from '../visuals/TntvInteractiveVisuals';

const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const PAIR_COLORS = [
  'border-mint-strong bg-mint-soft text-mint-strong',
  'border-sky-strong bg-sky-soft text-sky-strong',
  'border-peach-strong bg-peach-soft text-peach-strong',
  'border-berry-strong bg-berry-soft text-berry-strong',
  'border-honey-strong bg-honey-soft text-honey-strong',
  'border-success-strong bg-success-soft text-success-strong',
];

const NUDGE = 'Con hãy hoàn thành đủ các ô/cặp trước khi kiểm tra nhé!';

type OnChange = (answer: TntvAnswer | null) => void;

interface BodyProps<P> {
  payload: P;
  question: TntvQuestion;
  locked: boolean;
  reveal: boolean;
  initial: TntvAnswer | null | undefined;
  onChange: OnChange;
}

const tapBtn =
  'transition-tactile min-h-[52px] rounded-card border-2 px-3 py-2 font-display text-lg font-bold select-none disabled:cursor-default';

/* ================= MCQ ================= */
const McqBody: React.FC<BodyProps<TntvMcqPayload>> = ({ payload: p, question, locked, reveal, initial, onChange }) => {
  const [sel, setSel] = useState<string | null>(initial?.kind === 'mcq' ? initial.value : null);
  useEffect(() => {
    onChange(sel === null ? null : { kind: 'mcq', value: sel });
  }, [sel, onChange]);
  const correctValue = question.answer.kind === 'mcq' ? question.answer.value : null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col items-center gap-3">
        {p.iconKey && <TntvVisualIcon iconKey={p.iconKey} size="xl" />}
        {p.letterShowcase && <TntvLetterShowcase data={p.letterShowcase} />}
        {p.rebus && <TntvRebusCard rebus={p.rebus} />}
        {p.passage && <TntvPassage passage={p.passage} />}
        {p.coloredTokens && <TntvColoredTokens tokens={p.coloredTokens} />}
        {p.wordBox && <TntvWordBox words={p.wordBox} highlight={p.highlightTarget} />}
        {p.maze && <TntvMazeVisual maze={p.maze} />}
        {p.grid4x4 && <TntvLetterGrid cells={p.grid4x4.cells} label="Bảng chữ 4 × 4" />}
        {p.wordSearch5x5 && (
          <TntvLetterGrid cells={p.wordSearch5x5.cells} label={`Ô chữ 5 × 5 · ${p.wordSearch5x5.themeLabel}`} />
        )}
      </div>
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2" role="radiogroup" aria-label="Các đáp án">
        {p.options.map((opt, i) => {
          const picked = sel === opt;
          let cls = 'border-line-strong bg-surface-elevated text-ink hover:bg-surface';
          if (picked) cls = 'border-sky-strong bg-sky-soft text-sky-strong shadow-btn';
          if (locked && reveal) {
            if (opt === correctValue) cls = 'border-success-strong bg-success-soft text-success-strong';
            else if (picked) cls = 'border-danger-strong bg-danger-soft text-danger-strong';
          }
          return (
            <button
              key={`${opt}-${i}`}
              type="button"
              role="radio"
              aria-checked={picked}
              disabled={locked}
              onClick={() => {
                playClick();
                setSel(opt);
              }}
              className={`${tapBtn} flex items-center gap-3 text-left ${cls}`}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-paper font-num text-base font-extrabold">
                {LETTERS[i]}
              </span>
              <span className="min-w-0 break-words text-xl">{opt}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* ================= MULTI SELECT ================= */
const MultiBody: React.FC<BodyProps<TntvMultiSelectPayload>> = ({ payload: p, question, locked, reveal, initial, onChange }) => {
  const [sel, setSel] = useState<string[]>(initial?.kind === 'multi_select' ? initial.values : []);
  useEffect(() => {
    onChange(sel.length === 0 ? null : { kind: 'multi_select', values: sel });
  }, [sel, onChange]);
  const correct = question.answer.kind === 'multi_select' ? question.answer.values : [];
  return (
    <div className="flex flex-col gap-3">
      {p.targetHint && <p className="text-center text-sm font-bold text-sky-strong">{p.targetHint}</p>}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {p.options.map((o, i) => {
          const picked = sel.includes(o.id);
          let cls = picked
            ? 'border-sky-strong bg-sky-soft text-sky-strong shadow-btn'
            : 'border-line-strong bg-surface-elevated text-ink hover:bg-surface';
          if (locked && reveal) {
            if (correct.includes(o.id)) cls = 'border-success-strong bg-success-soft text-success-strong';
            else if (picked) cls = 'border-danger-strong bg-danger-soft text-danger-strong';
          }
          return (
            <button
              key={o.id}
              type="button"
              aria-pressed={picked}
              disabled={locked}
              onClick={() => {
                playClick();
                setSel((s) => (s.includes(o.id) ? s.filter((x) => x !== o.id) : [...s, o.id]));
              }}
              className={`${tapBtn} flex items-center gap-3 text-left ${cls}`}
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-paper font-num text-base font-extrabold">
                {picked ? <Check className="h-5 w-5" aria-hidden="true" /> : LETTERS[i]}
              </span>
              {o.iconKey && <TntvVisualIcon iconKey={o.iconKey} size="sm" bare />}
              <span className="min-w-0 break-words text-xl">{o.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* ================= ANAGRAM ================= */
const AnagramBody: React.FC<BodyProps<TntvAnagramPayload>> = ({ payload: p, locked, initial, onChange }) => {
  const total = p.wordLengths.reduce((a, b) => a + b, 0);
  const [picked, setPicked] = useState<number[]>([]);
  const built = useMemo(() => picked.map((i) => p.letters[i]), [picked, p.letters]);

  useEffect(() => {
    // Restore a previous exam answer by greedy matching onto unused letter tokens
    if (initial?.kind === 'anagram') {
      const chars = Array.from(initial.value.replace(/\s+/g, ''));
      const used: number[] = [];
      for (const ch of chars) {
        const idx = p.letters.findIndex((l, i) => l === ch && !used.includes(i));
        if (idx >= 0) used.push(idx);
      }
      setPicked(used);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (built.length !== total) {
      onChange(null);
      return;
    }
    let pos = 0;
    const words = p.wordLengths.map((len) => {
      const w = built.slice(pos, pos + len).join('');
      pos += len;
      return w;
    });
    onChange({ kind: 'anagram', value: words.join(' ') });
  }, [built, total, p.wordLengths, onChange]);

  let cursor = 0;
  return (
    <div className="flex flex-col items-center gap-4">
      <TntvVisualIcon iconKey={p.iconKey} size="xl" />
      {p.topicHint && <p className="text-sm font-bold text-sky-strong">{p.topicHint}</p>}
      <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-3" aria-label="Các ô chữ cần điền">
        {p.wordLengths.map((len, wi) => {
          const start = cursor;
          cursor += len;
          return (
            <div key={wi} className="flex gap-1.5">
              {Array.from({ length: len }, (_, k) => {
                const ch = built[start + k];
                return (
                  <span
                    key={k}
                    className={`flex h-12 w-10 items-center justify-center rounded-lg border-2 font-display text-2xl font-extrabold sm:h-14 sm:w-12 ${
                      ch ? 'border-sky-strong bg-sky-soft text-sky-strong' : 'border-dashed border-line-strong bg-surface text-ink-muted'
                    }`}
                  >
                    {ch ?? ''}
                  </span>
                );
              })}
            </div>
          );
        })}
      </div>
      <div className="flex flex-wrap justify-center gap-2" aria-label="Các chữ cái xáo trộn">
        {p.letters.map((l, i) => {
          const used = picked.includes(i);
          return (
            <button
              key={i}
              type="button"
              disabled={locked || used}
              onClick={() => {
                playClick();
                setPicked((s) => (s.length >= total ? s : [...s, i]));
              }}
              className={`transition-tactile h-14 w-12 rounded-card border-2 font-display text-2xl font-extrabold ${
                used
                  ? 'border-line bg-surface text-line-strong opacity-50'
                  : 'border-honey-strong bg-honey-soft text-honey-strong shadow-btn active:translate-y-0.5'
              }`}
            >
              {l}
            </button>
          );
        })}
      </div>
      {!locked && (
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              playClick();
              setPicked((s) => s.slice(0, -1));
            }}
            disabled={picked.length === 0}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-pill border-2 border-line-strong bg-surface px-4 font-display text-sm font-bold text-ink disabled:opacity-40"
          >
            <Delete className="h-4 w-4" aria-hidden="true" /> Xóa chữ cuối
          </button>
          <button
            type="button"
            onClick={() => {
              playClick();
              setPicked([]);
            }}
            disabled={picked.length === 0}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-pill border-2 border-line-strong bg-surface px-4 font-display text-sm font-bold text-ink disabled:opacity-40"
          >
            <Eraser className="h-4 w-4" aria-hidden="true" /> Xóa hết
          </button>
        </div>
      )}
    </div>
  );
};

/* ================= MATCH PAIRS ================= */
const MatchBody: React.FC<BodyProps<TntvMatchPairsPayload>> = ({ payload: p, question, locked, reveal, initial, onChange }) => {
  const [pairs, setPairs] = useState<Record<string, string>>(initial?.kind === 'match_pairs' ? initial.pairs : {});
  const [selLeft, setSelLeft] = useState<string | null>(null);
  useEffect(() => {
    onChange(Object.keys(pairs).length === p.leftItems.length ? { kind: 'match_pairs', pairs } : null);
  }, [pairs, p.leftItems.length, onChange]);

  const leftIdx = (id: string) => p.leftItems.findIndex((x) => x.id === id);
  const rightOwner = (rid: string) => Object.keys(pairs).find((l) => pairs[l] === rid);
  const truth = question.answer.kind === 'match_pairs' ? question.answer.pairs : {};

  const cardStyle = (item: { textStyle?: string }) =>
    item.textStyle === 'uppercase' ? 'uppercase' : item.textStyle === 'cursive' ? 'italic font-serif' : '';

  const tag = (leftId: string) => {
    const i = leftIdx(leftId);
    return PAIR_COLORS[i % PAIR_COLORS.length];
  };
  const verdictCls = (leftId: string) =>
    locked && reveal ? (pairs[leftId] === truth[leftId] ? 'ring-4 ring-success' : 'ring-4 ring-danger') : '';

  return (
    <div className="flex flex-col gap-2">
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-2.5">
          <p className="text-center text-xs font-bold text-ink-muted">{p.leftTitle ?? 'Cột trái'}</p>
          {p.leftItems.map((it, i) => {
            const paired = pairs[it.id] !== undefined;
            const selected = selLeft === it.id;
            return (
              <button
                key={it.id}
                type="button"
                disabled={locked}
                aria-pressed={selected || paired}
                onClick={() => {
                  playClick();
                  if (paired) {
                    setPairs((s) => {
                      const n = { ...s };
                      delete n[it.id];
                      return n;
                    });
                    setSelLeft(null);
                  } else setSelLeft(selected ? null : it.id);
                }}
                className={`${tapBtn} flex items-center justify-between gap-2 ${
                  paired ? tag(it.id) : selected ? 'border-sky-strong bg-sky-soft text-sky-strong shadow-btn' : 'border-line-strong bg-surface-elevated text-ink'
                } ${verdictCls(it.id)}`}
              >
                {it.iconKey && <TntvVisualIcon iconKey={it.iconKey} size="sm" bare />}
                <span className={`min-w-0 flex-1 break-words text-lg ${cardStyle(it)}`}>{it.label}</span>
                {paired && <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-paper font-num text-sm font-extrabold">{i + 1}</span>}
              </button>
            );
          })}
        </div>
        <div className="flex flex-col gap-2.5">
          <p className="text-center text-xs font-bold text-ink-muted">{p.rightTitle ?? 'Cột phải'}</p>
          {p.rightItems.map((it) => {
            const owner = rightOwner(it.id);
            return (
              <button
                key={it.id}
                type="button"
                disabled={locked}
                aria-pressed={owner !== undefined}
                onClick={() => {
                  playClick();
                  if (owner !== undefined) {
                    setPairs((s) => {
                      const n = { ...s };
                      delete n[owner];
                      return n;
                    });
                  } else if (selLeft) {
                    setPairs((s) => ({ ...s, [selLeft]: it.id }));
                    setSelLeft(null);
                  }
                }}
                className={`${tapBtn} flex items-center justify-between gap-2 ${
                  owner !== undefined ? tag(owner) : 'border-line-strong bg-surface-elevated text-ink'
                } ${owner !== undefined ? verdictCls(owner) : ''}`}
              >
                {owner !== undefined && (
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-paper font-num text-sm font-extrabold">
                    {leftIdx(owner) + 1}
                  </span>
                )}
                <span className={`min-w-0 flex-1 break-words text-lg ${cardStyle(it)}`}>{it.label}</span>
                {it.iconKey && <TntvVisualIcon iconKey={it.iconKey} size="sm" bare />}
              </button>
            );
          })}
        </div>
      </div>
      {!locked && (
        <p className="text-center text-xs text-ink-muted">
          Chạm một ô bên trái, rồi chạm ô bên phải để nối. Chạm lại ô đã nối để bỏ nối. ({Object.keys(pairs).length}/{p.leftItems.length} cặp)
        </p>
      )}
    </div>
  );
};

/* ================= CLASSIFY BASKETS ================= */
const ClassifyBody: React.FC<BodyProps<TntvClassifyBasketsPayload>> = ({ payload: p, question, locked, reveal, initial, onChange }) => {
  const [map, setMap] = useState<Record<string, string>>(initial?.kind === 'classify_baskets' ? initial.mapping : {});
  const [sel, setSel] = useState<string | null>(null);
  useEffect(() => {
    onChange(Object.keys(map).length === p.items.length ? { kind: 'classify_baskets', mapping: map } : null);
  }, [map, p.items.length, onChange]);
  const truth = question.answer.kind === 'classify_baskets' ? question.answer.mapping : {};
  const loose = p.items.filter((i) => map[i.id] === undefined);

  const chip = (it: TntvClassifyBasketsPayload['items'][number], extra: string, onClick: () => void) => (
    <button
      key={it.id}
      type="button"
      disabled={locked}
      onClick={() => {
        playClick();
        onClick();
      }}
      className={`transition-tactile inline-flex min-h-[48px] items-center gap-1.5 rounded-card border-2 px-3 py-1.5 font-display text-lg font-bold ${extra}`}
    >
      {it.iconKey && <TntvVisualIcon iconKey={it.iconKey} size="sm" bare />}
      {it.label}
    </button>
  );

  return (
    <div className="flex flex-col gap-3">
      {p.sceneIcons && p.sceneIcons.length > 0 && <TntvSceneStrip iconKeys={p.sceneIcons} />}
      <div className="flex min-h-[64px] flex-wrap justify-center gap-2 rounded-card border-2 border-dashed border-line-strong bg-surface p-2.5">
        {loose.length === 0 && <span className="self-center text-sm text-ink-muted">Đã xếp hết các thẻ!</span>}
        {loose.map((it) =>
          chip(
            it,
            sel === it.id ? 'border-sky-strong bg-sky-soft text-sky-strong shadow-btn' : 'border-line-strong bg-surface-elevated text-ink',
            () => setSel(sel === it.id ? null : it.id),
          ),
        )}
      </div>
      <div className={`grid gap-2.5 ${p.baskets.length >= 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2'}`}>
        {p.baskets.map((b, bi) => {
          const inside = p.items.filter((i) => map[i.id] === b.id);
          return (
            <div
              key={b.id}
              className={`rounded-card border-2 p-2 ${PAIR_COLORS[bi % PAIR_COLORS.length]}`}
            >
              <button
                type="button"
                disabled={locked || !sel}
                onClick={() => {
                  if (!sel) return;
                  playClick();
                  setMap((s) => ({ ...s, [sel]: b.id }));
                  setSel(null);
                }}
                className="mb-2 flex min-h-[48px] w-full items-center justify-center gap-1 rounded-lg border-2 border-dashed border-current bg-paper/70 px-2 font-display text-base font-extrabold disabled:cursor-default"
              >
                <Inbox className="h-5 w-5 shrink-0" aria-hidden="true" /> {b.label}
              </button>
              <div className="flex min-h-[48px] flex-wrap gap-1.5">
                {inside.map((it) =>
                  chip(
                    it,
                    locked && reveal
                      ? truth[it.id] === b.id
                        ? 'border-success-strong bg-success-soft text-success-strong'
                        : 'border-danger-strong bg-danger-soft text-danger-strong'
                      : 'border-line-strong bg-surface-elevated text-ink',
                    () =>
                      setMap((s) => {
                        const n = { ...s };
                        delete n[it.id];
                        return n;
                      }),
                  ),
                )}
              </div>
            </div>
          );
        })}
      </div>
      {!locked && (
        <p className="text-center text-xs text-ink-muted">
          Chạm một thẻ, rồi chạm giỏ để bỏ vào. Chạm thẻ trong giỏ để lấy ra.
        </p>
      )}
    </div>
  );
};

/* ================= SORT ORDER ================= */
const SortBody: React.FC<BodyProps<TntvSortOrderPayload>> = ({ payload: p, question, locked, reveal, initial, onChange }) => {
  const [order, setOrder] = useState<string[]>(initial?.kind === 'sort_order' ? initial.orderedIds : []);
  useEffect(() => {
    onChange(order.length === p.items.length ? { kind: 'sort_order', orderedIds: order } : null);
  }, [order, p.items.length, onChange]);
  const truth = question.answer.kind === 'sort_order' ? question.answer.orderedIds : [];
  const byId = (id: string) => p.items.find((i) => i.id === id)!;
  return (
    <div className="flex flex-col gap-3">
      <p className="text-center font-display text-base font-bold text-sky-strong">{p.directionLabel}</p>
      <div className="flex flex-wrap justify-center gap-2" aria-label="Thứ tự đã xếp">
        {p.items.map((_, i) => {
          const id = order[i];
          const it = id ? byId(id) : null;
          const ok = locked && reveal && it ? truth[i] === it.id : null;
          return (
            <button
              key={i}
              type="button"
              disabled={locked || !it}
              onClick={() => {
                playClick();
                setOrder((s) => s.filter((x) => x !== id));
              }}
              className={`transition-tactile flex min-h-[64px] min-w-[72px] flex-col items-center justify-center rounded-card border-2 px-2 font-display text-xl font-extrabold ${
                it
                  ? ok === true
                    ? 'border-success-strong bg-success-soft text-success-strong'
                    : ok === false
                      ? 'border-danger-strong bg-danger-soft text-danger-strong'
                      : 'border-sky-strong bg-sky-soft text-sky-strong'
                  : 'border-dashed border-line-strong bg-surface text-ink-muted'
              }`}
            >
              <span className="font-num text-xs font-bold opacity-70">{i + 1}</span>
              <span>{it ? it.label : ''}</span>
            </button>
          );
        })}
      </div>
      <div className="flex flex-wrap justify-center gap-2 rounded-card border-2 border-dashed border-line-strong bg-surface p-2.5">
        {p.items.map((it) => {
          const used = order.includes(it.id);
          return (
            <button
              key={it.id}
              type="button"
              disabled={locked || used}
              onClick={() => {
                playClick();
                setOrder((s) => [...s, it.id]);
              }}
              className={`${tapBtn} flex items-center gap-1.5 text-2xl ${
                used ? 'border-line bg-surface text-line-strong opacity-40' : 'border-honey-strong bg-honey-soft text-honey-strong shadow-btn'
              }`}
            >
              {it.iconKey && <TntvVisualIcon iconKey={it.iconKey} size="sm" bare />}
              {it.label}
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* ================= SENTENCE ORDER ================= */
const SentenceBody: React.FC<BodyProps<TntvSentenceOrderPayload>> = ({ payload: p, locked, initial, onChange }) => {
  const [picked, setPicked] = useState<number[]>([]);
  useEffect(() => {
    if (initial?.kind === 'sentence_order') {
      const used: number[] = [];
      for (const t of initial.orderedTokens) {
        const idx = p.tokens.findIndex((x, i) => x === t && !used.includes(i));
        if (idx >= 0) used.push(idx);
      }
      setPicked(used);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (picked.length !== p.tokens.length) {
      onChange(null);
      return;
    }
    const orderedTokens = picked.map((i) => p.tokens[i]);
    onChange({ kind: 'sentence_order', sentence: orderedTokens.join(' '), orderedTokens });
  }, [picked, p.tokens, onChange]);
  return (
    <div className="flex flex-col items-center gap-3">
      {p.iconKey && <TntvVisualIcon iconKey={p.iconKey} size="lg" />}
      <div
        className="flex min-h-[76px] w-full flex-wrap items-center gap-2 rounded-card border-2 border-sky bg-sky-soft/40 p-2.5"
        aria-label="Câu con đang xếp"
      >
        {picked.length === 0 && <span className="w-full text-center text-sm text-ink-muted">Chạm các thẻ bên dưới để xếp câu</span>}
        {picked.map((ti, pos) => (
          <button
            key={`${ti}-${pos}`}
            type="button"
            disabled={locked}
            onClick={() => {
              playClick();
              setPicked((s) => s.filter((x) => x !== ti));
            }}
            className={`${tapBtn} border-sky-strong bg-surface-elevated text-xl text-sky-strong shadow-btn`}
          >
            {p.tokens[ti]}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap justify-center gap-2 rounded-card border-2 border-dashed border-line-strong bg-surface p-2.5">
        {p.tokens.map((t, i) => {
          const used = picked.includes(i);
          return (
            <button
              key={i}
              type="button"
              disabled={locked || used}
              onClick={() => {
                playClick();
                setPicked((s) => [...s, i]);
              }}
              className={`${tapBtn} text-xl ${
                used ? 'border-line bg-surface text-line-strong opacity-40' : 'border-honey-strong bg-honey-soft text-honey-strong shadow-btn'
              }`}
            >
              {t}
            </button>
          );
        })}
      </div>
      {!locked && picked.length > 0 && (
        <button
          type="button"
          onClick={() => {
            playClick();
            setPicked([]);
          }}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-pill border-2 border-line-strong bg-surface px-4 font-display text-sm font-bold text-ink"
        >
          <Eraser className="h-4 w-4" aria-hidden="true" /> Xóa hết
        </button>
      )}
    </div>
  );
};

/* ================= MAIN VIEW ================= */
export interface TntvQuestionViewProps {
  question: TntvQuestion;
  ttsEnabled: boolean;
  /** Previously submitted answer (exam navigation) */
  initialAnswer?: TntvAnswer | null;
  /** Freeze input (after feedback) */
  locked?: boolean;
  /** Colour right/wrong options when locked */
  reveal?: boolean;
  /** Hide submit button (parent drives next steps) */
  hideSubmit?: boolean;
  submitLabel?: string;
  onSubmit: (answer: TntvAnswer) => void;
}

export const TntvQuestionView: React.FC<TntvQuestionViewProps> = ({
  question,
  ttsEnabled,
  initialAnswer,
  locked = false,
  reveal = false,
  hideSubmit = false,
  submitLabel = 'Kiểm tra',
  onSubmit,
}) => {
  const [current, setCurrent] = useState<TntvAnswer | null>(initialAnswer ?? null);
  const [nudge, setNudge] = useState(false);
  const onChange = useCallback<OnChange>((a) => {
    setCurrent(a);
    if (a) setNudge(false);
  }, []);

  // Auto TTS: never for isolated phonics / spelling questions
  useEffect(() => {
    if (ttsEnabled && !question.disableAutoTts) {
      speakVietnamese(question.ttsPrompt ?? question.prompt);
    }
    return () => stopSpeech();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question.id]);

  const handleSubmit = () => {
    if (!current) {
      playClick();
      setNudge(true);
      return;
    }
    onSubmit(current);
  };

  const p = question.payload;
  const common = { question, locked, reveal, initial: initialAnswer, onChange };
  let body: React.ReactNode;
  switch (p.kind) {
    case 'mcq':
      body = <McqBody payload={p} {...common} />;
      break;
    case 'multi_select':
      body = <MultiBody payload={p} {...common} />;
      break;
    case 'anagram':
      body = <AnagramBody payload={p} {...common} />;
      break;
    case 'match_pairs':
      body = <MatchBody payload={p} {...common} />;
      break;
    case 'classify_baskets':
      body = <ClassifyBody payload={p} {...common} />;
      break;
    case 'sort_order':
      body = <SortBody payload={p} {...common} />;
      break;
    case 'sentence_order':
      body = <SentenceBody payload={p} {...common} />;
      break;
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start gap-3 rounded-card border-2 border-line bg-surface-elevated p-3.5 shadow-card">
        <button
          type="button"
          onClick={() => {
            playClick();
            speakVietnamese(question.ttsPrompt ?? question.prompt, { force: true });
          }}
          aria-label="Nghe đọc đề bài"
          title="Nghe đọc đề bài"
          className="transition-tactile flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-sky-strong bg-sky text-on-accent shadow-btn active:translate-y-0.5"
        >
          <Volume2 className="h-6 w-6" aria-hidden="true" />
        </button>
        <h2 className="min-w-0 flex-1 break-words font-display text-xl font-bold leading-snug text-ink sm:text-2xl">
          {question.prompt}
        </h2>
      </div>

      {body}

      {nudge && (
        <p role="alert" className="rounded-card border-2 border-honey bg-honey-soft px-4 py-2.5 text-center text-sm font-bold text-honey-strong">
          {NUDGE}
        </p>
      )}

      {!hideSubmit && !locked && (
        <button
          type="button"
          onClick={handleSubmit}
          className="transition-tactile min-h-[56px] rounded-card border-2 border-mint-strong bg-mint px-6 py-3 font-display text-lg font-bold text-on-accent shadow-btn active:translate-y-0.5"
        >
          {submitLabel}
        </button>
      )}
    </div>
  );
};

export default TntvQuestionView;
