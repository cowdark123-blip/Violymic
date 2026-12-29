import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Clock,
  Layers,
  ListChecks,
  RotateCcw,
  Sparkles,
  Trash2,
  Trophy,
  XCircle,
} from 'lucide-react';
import type { NavTab } from '../../types';
import type { AppTrack } from '../../contracts';
import { playClick, playCorrect, playRoundComplete, playWrong } from '../../utils/sound';
import { stopSpeech } from '../../utils/tts';
import { TntvQuestionView } from '../components/TntvQuestionView';
import { TrackSwitcher } from '../components/TrackSwitcher';
import { TntvVisualIcon } from '../visuals/TntvVisualIcon';
import '../tntv.css';
import {
  checkTntvAnswer,
  generateTntvPracticeSet,
  generateV8Exam,
  getTntvBankStats,
} from '../examEngine';
import {
  appendTntvRecentHistory,
  clearTntvRecentHistory,
  loadTntvState,
  recordTntvAttempt,
  recordTntvExamResult,
  resolveTntvMistake,
  saveTntvState,
} from '../storage';
import {
  TNTV_CATEGORIES,
  TNTV_CATEGORY_ORDER,
  type TntvAnswer,
  type TntvCategory,
  type TntvExamResult,
  type TntvMistakeRecord,
  type TntvQuestion,
  type TntvState,
} from '../types';

export interface TntvShellProps {
  tab: NavTab;
  ttsEnabled: boolean;
  onNavigate: (tab: NavTab) => void;
  onChangeTrack: (track: AppTrack) => void;
  onSessionActiveChange?: (active: boolean) => void;
}

type PracticeTarget = TntvCategory | 'all';

const CATEGORY_ICON: Record<TntvCategory, string> = {
  am_van_cau_tao: 'cai_chuong',
  dien_khuyet_chinh_ta: 'but_chi',
  sap_xep_chu_cai_thanh_tu: 'qua_trung',
  noi_ghep_cap: 'doi_dua',
  phan_loai_sap_xep_nhom: 'cai_bat',
  sap_xep_tu_thanh_cau: 'quyen_vo',
  dem_va_o_chu: 'thuoc_ke',
  tu_vung_tranh_va_doc_hieu: 'quyen_sach',
  nhan_dien_chu_cai: 'cai_kinh',
  duoi_hinh_bat_chu: 'hoa_si',
};

const PAGE = 'tntv-page mx-auto flex w-full max-w-3xl flex-col gap-5 px-4 pt-5';
const CARD = 'tntv-surface rounded-card p-4';
const CARD_BTN = 'tntv-card-btn rounded-card p-4';
const BTN_PRIMARY =
  'tntv-btn-primary inline-flex min-h-[52px] items-center justify-center gap-2 rounded-card bg-mint px-5 py-2.5 font-display text-base font-bold text-on-accent';
const BTN_SECONDARY =
  'tntv-btn-secondary inline-flex min-h-[48px] items-center justify-center gap-2 rounded-card px-4 py-2 font-display text-sm font-bold text-ink';

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
}

function answerToText(q: TntvQuestion): string | null {
  const a = q.answer;
  const p = q.payload;
  switch (a.kind) {
    case 'mcq':
      return a.value;
    case 'anagram':
      return a.value;
    case 'sentence_order':
      return a.sentence;
    case 'multi_select':
      if (p.kind !== 'multi_select') return null;
      return a.values.map((v) => p.options.find((o) => o.id === v)?.label ?? v).join(', ');
    case 'sort_order':
      if (p.kind !== 'sort_order') return null;
      return a.orderedIds.map((id) => p.items.find((i) => i.id === id)?.label ?? id).join(' → ');
    case 'match_pairs':
      if (p.kind !== 'match_pairs') return null;
      return Object.entries(a.pairs)
        .map(
          ([l, r]) =>
            `${p.leftItems.find((i) => i.id === l)?.label ?? l} – ${p.rightItems.find((i) => i.id === r)?.label ?? r}`,
        )
        .join('; ');
    case 'classify_baskets':
      if (p.kind !== 'classify_baskets') return null;
      return p.baskets
        .map(
          (b) =>
            `${b.label}: ${Object.entries(a.mapping)
              .filter(([, bid]) => bid === b.id)
              .map(([iid]) => p.items.find((i) => i.id === iid)?.label ?? iid)
              .join(', ')}`,
        )
        .join(' | ');
    default:
      return null;
  }
}

/* ---------------- Feedback + single-question runner ---------------- */

const FeedbackPanel: React.FC<{ question: TntvQuestion; correct: boolean }> = ({ question, correct }) => {
  const text = answerToText(question);
  return (
    <div
      role="status"
      className={`rounded-card border-2 p-4 ${
        correct ? 'border-success-strong bg-success-soft' : 'border-danger-strong bg-danger-soft'
      }`}
    >
      <p
        className={`flex items-center gap-2 font-display text-xl font-extrabold ${
          correct ? 'text-success-strong' : 'text-danger-strong'
        }`}
      >
        {correct ? <CheckCircle2 className="h-6 w-6" aria-hidden="true" /> : <XCircle className="h-6 w-6" aria-hidden="true" />}
        {correct ? 'Đúng rồi, giỏi quá!' : 'Chưa đúng, con xem lại nhé!'}
      </p>
      {!correct && text && (
        <p className="mt-1.5 text-base font-bold text-ink">
          Đáp án đúng: <span className="text-success-strong">{text}</span>
        </p>
      )}
      <p className="mt-1.5 text-sm leading-relaxed text-ink">{question.explanation}</p>
    </div>
  );
};

const QuestionRunner: React.FC<{
  question: TntvQuestion;
  ttsEnabled: boolean;
  nextLabel: string;
  onChecked: (correct: boolean, answer: TntvAnswer) => void;
  onNext: () => void;
}> = ({ question, ttsEnabled, nextLabel, onChecked, onNext }) => {
  const [result, setResult] = useState<{ correct: boolean } | null>(null);
  const [incompleteMsg, setIncompleteMsg] = useState<string | null>(null);

  const submit = (answer: TntvAnswer) => {
    const res = checkTntvAnswer(question, answer);
    if (res.isIncomplete) {
      setIncompleteMsg(res.message ?? 'Con hãy hoàn thành đủ các ô/cặp trước khi kiểm tra nhé!');
      return;
    }
    setIncompleteMsg(null);
    if (res.isCorrect) playCorrect();
    else playWrong();
    setResult({ correct: res.isCorrect });
    onChecked(res.isCorrect, answer);
  };

  return (
    <div className="flex flex-col gap-4">
      <TntvQuestionView
        key={question.id}
        question={question}
        ttsEnabled={ttsEnabled}
        locked={result !== null}
        reveal={result !== null}
        onSubmit={submit}
      />
      {incompleteMsg && (
        <p role="alert" className="rounded-card border-2 border-honey bg-honey-soft px-4 py-2.5 text-center text-sm font-bold text-honey-strong">
          {incompleteMsg}
        </p>
      )}
      {result && (
        <>
          <FeedbackPanel question={question} correct={result.correct} />
          <button type="button" className={BTN_PRIMARY} onClick={() => { playClick(); stopSpeech(); onNext(); }}>
            {nextLabel} <ArrowRight className="h-5 w-5" aria-hidden="true" />
          </button>
        </>
      )}
    </div>
  );
};

/* ---------------- Screen 1: Home ---------------- */

const HomeScreen: React.FC<{
  state: TntvState;
  onChangeTrack: (t: AppTrack) => void;
  onStartExam: () => void;
  onStartPractice: (t: PracticeTarget) => void;
  onOpenMistakes: () => void;
  onClearHistory: () => void;
}> = ({ state, onChangeTrack, onStartExam, onStartPractice, onOpenMistakes, onClearHistory }) => {
  const [confirmClear, setConfirmClear] = useState(false);
  const bank = useMemo(() => {
    try {
      return getTntvBankStats();
    } catch {
      return null;
    }
  }, []);
  const accuracy = state.totalAnswered > 0 ? Math.round((state.totalCorrect / state.totalAnswered) * 100) : 0;
  const best = state.examHistory.reduce((m, e) => Math.max(m, e.score), 0);
  const openMistakes = state.mistakes.filter((m) => !m.resolved).length;

  return (
    <div className={PAGE}>
      <section className="tntv-surface flex flex-wrap items-center justify-between gap-3 rounded-card px-4 py-3 sm:hidden">
        <div className="min-w-0">
          <p className="font-display text-sm font-bold text-ink">Chương trình đang luyện</p>
          <p className="text-xs text-ink-muted">Trạng Nguyên Tiếng Việt lớp 1 · Vòng 8</p>
        </div>
        <TrackSwitcher active="tntv_1" onChange={onChangeTrack} />
      </section>

      <section className="tntv-surface rounded-card border-peach/30 bg-peach-soft/85 p-5">
        <h1 className="font-display text-2xl font-extrabold text-ink sm:text-3xl">Trạng Nguyên Tiếng Việt 1</h1>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-muted sm:text-base">
          Luyện âm vần, chính tả, ghép chữ, nối cặp, xếp câu, ô chữ và đuổi hình bắt chữ — chạm là làm được!
        </p>
      </section>

      <section aria-label="Chọn chế độ luyện" className="grid gap-3">
        <button type="button" onClick={() => { playClick(); onStartExam(); }} className={`${CARD_BTN} flex items-center gap-4 text-left`}>
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-card bg-honey-soft text-honey-strong"><Trophy className="h-7 w-7" aria-hidden="true" /></span>
          <span className="min-w-0">
            <span className="block font-display text-lg font-bold text-ink">Đề bám sát Vòng 8</span>
            <span className="block text-sm text-ink-muted">30 câu · 300 điểm · tính giờ như thi thật</span>
          </span>
        </button>
        <button type="button" onClick={() => { playClick(); onStartPractice('all'); }} className={`${CARD_BTN} flex items-center gap-4 text-left`}>
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-card bg-mint-soft text-mint-strong"><Sparkles className="h-7 w-7" aria-hidden="true" /></span>
          <span className="min-w-0">
            <span className="block font-display text-lg font-bold text-ink">Luyện tổng hợp</span>
            <span className="block text-sm text-ink-muted">10 câu trộn đủ các dạng, có giải thích ngay</span>
          </span>
        </button>
        <button type="button" onClick={() => { playClick(); onNavigatePractice(); }} className={`${CARD_BTN} flex items-center gap-4 text-left`}>
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-card bg-sky-soft text-sky-strong"><Layers className="h-7 w-7" aria-hidden="true" /></span>
          <span className="min-w-0">
            <span className="block font-display text-lg font-bold text-ink">10 nhóm dạng bài</span>
            <span className="block text-sm text-ink-muted">Chọn từng dạng để luyện thật chắc</span>
          </span>
        </button>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label="Thống kê nhanh">
        {[
          { label: 'Đã làm', value: state.totalAnswered, cls: 'bg-sky-soft text-sky-strong' },
          { label: 'Chính xác', value: `${accuracy}%`, cls: 'bg-mint-soft text-mint-strong' },
          { label: 'Điểm thi cao nhất', value: `${best}/300`, cls: 'bg-honey-soft text-honey-strong' },
          { label: 'Câu cần ôn', value: openMistakes, cls: 'bg-peach-soft text-peach-strong' },
        ].map((s) => (
          <div key={s.label} className={`rounded-card p-3 text-center ${s.cls}`}>
            <p className="text-xs font-semibold">{s.label}</p>
            <p className="mt-1 font-num text-xl font-extrabold text-ink">{s.value}</p>
          </div>
        ))}
      </section>

      {openMistakes > 0 && (
        <button type="button" onClick={() => { playClick(); onOpenMistakes(); }} className={BTN_SECONDARY}>
          <RotateCcw className="h-4 w-4" aria-hidden="true" /> Ôn {openMistakes} câu trong Sổ lỗi sai
        </button>
      )}

      <section className={`${CARD} text-sm text-ink-muted`}>
        {bank && (
          <p>
            Kho đề: <strong className="text-ink">{bank.legacyCount + bank.curatedCount}</strong> câu chọn lọc,{' '}
            <strong className="text-ink">{bank.iconCount}</strong> hình minh họa. Đề luôn được đổi mới để không lặp lại.
          </p>
        )}
        {!confirmClear ? (
          <button type="button" onClick={() => setConfirmClear(true)} className="mt-2 inline-flex min-h-[44px] items-center gap-1.5 rounded-pill border-2 border-line-strong bg-surface px-3 font-display text-xs font-bold text-ink">
            <Trash2 className="h-4 w-4" aria-hidden="true" /> Xóa lịch sử chống lặp câu
          </button>
        ) : (
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <span className="font-bold text-ink">Xóa lịch sử để đề có thể lặp lại?</span>
            <button type="button" onClick={() => { onClearHistory(); setConfirmClear(false); }} className="min-h-[44px] rounded-pill border-2 border-danger-strong bg-danger px-4 font-display text-xs font-bold text-on-accent">Xóa</button>
            <button type="button" onClick={() => setConfirmClear(false)} className="min-h-[44px] rounded-pill border-2 border-line-strong bg-surface px-4 font-display text-xs font-bold text-ink">Giữ lại</button>
          </div>
        )}
      </section>
    </div>
  );

  function onNavigatePractice() {
    onStartPractice('__pick__' as PracticeTarget);
  }
};

/* ---------------- Screen 2: Exam ---------------- */

type ExamPhase = 'intro' | 'running' | 'result';

const ExamScreen: React.FC<{
  state: TntvState;
  commit: (next: TntvState) => void;
  ttsEnabled: boolean;
  onActive: (a: boolean) => void;
  onHome: () => void;
}> = ({ state, commit, ttsEnabled, onActive, onHome }) => {
  const [phase, setPhase] = useState<ExamPhase>('intro');
  const [minutes, setMinutes] = useState<20 | 30>(state.examMinutes);
  const [questions, setQuestions] = useState<TntvQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, TntvAnswer>>({});
  const [idx, setIdx] = useState(0);
  const [endAt, setEndAt] = useState(0);
  const [startedAt, setStartedAt] = useState(0);
  const [remaining, setRemaining] = useState(0);
  const [confirmSubmit, setConfirmSubmit] = useState(false);
  const [result, setResult] = useState<{ exam: TntvExamResult; correctIdx: boolean[] } | null>(null);
  const jumpStripRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    onActive(phase === 'running');
    return () => onActive(false);
  }, [phase, onActive]);

  // Keep active question pill centered on mobile horizontal strip when advancing to Q10–Q30
  useEffect(() => {
    if (phase !== 'running') return;
    const activeBtn = jumpStripRef.current?.querySelector<HTMLButtonElement>('[aria-current="step"]');
    if (!activeBtn || typeof activeBtn.scrollIntoView !== 'function') return;
    const reduce = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    activeBtn.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', inline: 'center', block: 'nearest' });
  }, [idx, phase]);

  const stateRef = useRef(state);
  stateRef.current = state;

  const finish = useCallback(
    (qs: TntvQuestion[], ans: Record<number, TntvAnswer>, started: number) => {
      stopSpeech();
      const correctIdx = qs.map((q, i) => {
        const a = ans[i];
        if (!a) return false;
        try {
          return checkTntvAnswer(q, a).isCorrect;
        } catch {
          return false;
        }
      });
      const correctCount = correctIdx.filter(Boolean).length;
      const breakdown: TntvExamResult['categoryBreakdown'] = {};
      qs.forEach((q, i) => {
        const b = breakdown[q.category] ?? { correct: 0, total: 0 };
        b.total += 1;
        if (correctIdx[i]) b.correct += 1;
        breakdown[q.category] = b;
      });
      const exam: TntvExamResult = {
        id: `tntv-exam-${Date.now()}`,
        completedAt: Date.now(),
        mode: 'v8_exam',
        score: correctCount * 10,
        maxScore: qs.length * 10,
        correctCount,
        totalCount: qs.length,
        durationSeconds: Math.max(1, Math.round((Date.now() - started) / 1000)),
        categoryBreakdown: breakdown,
      };
      let next = stateRef.current;
      qs.forEach((q, i) => {
        next = recordTntvAttempt(next, q, correctIdx[i]);
      });
      next = recordTntvExamResult(next, exam);
      next = appendTntvRecentHistory(next, qs);
      next = { ...next, examMinutes: minutes };
      commit(next);
      playRoundComplete();
      setResult({ exam, correctIdx });
      setIdx(0);
      setPhase('result');
    },
    [commit, minutes],
  );

  // countdown
  useEffect(() => {
    if (phase !== 'running') return;
    const tick = () => {
      const left = Math.round((endAt - Date.now()) / 1000);
      setRemaining(left);
      if (left <= 0) finish(questions, answers, startedAt);
    };
    tick();
    const t = window.setInterval(tick, 1000);
    return () => window.clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, endAt, questions, startedAt]);

  const start = () => {
    playClick();
    const qs = generateV8Exam({
      history: state.recentHistory,
      flexSlotCursor: state.flexSlotCursor,
    });
    const now = Date.now();
    setQuestions(qs);
    setAnswers({});
    setIdx(0);
    setStartedAt(now);
    setEndAt(now + minutes * 60 * 1000);
    setRemaining(minutes * 60);
    setConfirmSubmit(false);
    setResult(null);
    setPhase('running');
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  if (phase === 'intro') {
    return (
      <div className={PAGE}>
        <section className={`${CARD} flex flex-col gap-3`}>
          <h1 className="flex items-center gap-2 font-display text-2xl font-extrabold text-ink">
            <Trophy className="h-7 w-7 text-honey-strong" aria-hidden="true" /> Thi thử Vòng 8
          </h1>
          <ul className="list-disc space-y-1 pl-5 text-sm text-ink-muted">
            <li>30 câu, mỗi câu 10 điểm, tối đa 300 điểm.</li>
            <li>Câu nhiều ý phải đúng hết mới được điểm.</li>
            <li>Có thể chạm số câu để quay lại sửa trước khi nộp bài.</li>
          </ul>
          <fieldset>
            <legend className="mb-1.5 text-sm font-bold text-ink">Thời gian làm bài</legend>
            <div className="flex gap-2">
              {([20, 30] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={minutes === m}
                  onClick={() => { playClick(); setMinutes(m); }}
                  className={`min-h-[48px] flex-1 rounded-card border-2 font-display text-base font-bold ${minutes === m ? 'border-mint-strong bg-mint text-on-accent' : 'border-line-strong bg-surface text-ink'}`}
                >
                  {m} phút
                </button>
              ))}
            </div>
          </fieldset>
          <button type="button" onClick={start} className={BTN_PRIMARY}>Bắt đầu làm bài</button>
          <button type="button" onClick={onHome} className={BTN_SECONDARY}>Về trang chủ TV 1</button>
        </section>
      </div>
    );
  }

  if (phase === 'result' && result) {
    const { exam, correctIdx } = result;
    const q = questions[idx];
    return (
      <div className={PAGE}>
        <section className="rounded-card border-2 border-honey-strong bg-honey-soft p-5 text-center shadow-card">
          <p className="font-display text-sm font-bold text-honey-strong">Kết quả thi thử Vòng 8</p>
          <p className="mt-1 font-num text-5xl font-extrabold text-ink">
            {exam.score}<span className="text-2xl text-ink-muted">/{exam.maxScore}</span>
          </p>
          <p className="mt-1 text-sm text-ink-muted">
            Đúng {exam.correctCount}/{exam.totalCount} câu · {formatClock(exam.durationSeconds)}
          </p>
        </section>
        <section className={CARD}>
          <h2 className="mb-2 font-display text-base font-bold text-ink">Theo từng dạng bài</h2>
          <ul className="space-y-1.5">
            {TNTV_CATEGORY_ORDER.filter((c) => exam.categoryBreakdown[c]).map((c) => {
              const b = exam.categoryBreakdown[c]!;
              return (
                <li key={c} className="flex items-center justify-between gap-2 text-sm">
                  <span className="min-w-0 truncate text-ink">{TNTV_CATEGORIES[c].shortTitle}</span>
                  <span className={`font-num font-bold ${b.correct === b.total ? 'text-success-strong' : 'text-peach-strong'}`}>{b.correct}/{b.total}</span>
                </li>
              );
            })}
          </ul>
        </section>
        <section className={`${CARD} flex flex-col gap-3`}>
          <h2 className="font-display text-base font-bold text-ink">Xem lại từng câu</h2>
          <div className="grid grid-cols-6 gap-1.5 sm:grid-cols-10">
            {questions.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => { playClick(); setIdx(i); }}
                aria-label={`Câu ${i + 1}: ${correctIdx[i] ? 'đúng' : 'sai'}`}
                className={`min-h-[44px] rounded-lg border-2 font-num text-sm font-bold ${correctIdx[i] ? 'border-success-strong bg-success-soft text-success-strong' : 'border-danger-strong bg-danger-soft text-danger-strong'} ${i === idx ? 'ring-4 ring-focus/40' : ''}`}
              >
                {i + 1}
              </button>
            ))}
          </div>
          <p className="text-xs font-bold text-ink-muted">Câu {idx + 1} · {TNTV_CATEGORIES[q.category].shortTitle}</p>
          <TntvQuestionView
            key={q.id}
            question={q}
            ttsEnabled={false}
            initialAnswer={answers[idx] ?? null}
            locked
            reveal
            hideSubmit
            onSubmit={() => undefined}
          />
          {!answers[idx] && <p className="text-sm font-bold text-peach-strong">Con chưa trả lời câu này.</p>}
          <FeedbackPanel question={q} correct={correctIdx[idx]} />
        </section>
        <div className="flex flex-wrap gap-2.5">
          <button type="button" onClick={start} className={BTN_PRIMARY}><RotateCcw className="h-5 w-5" aria-hidden="true" /> Làm đề mới</button>
          <button type="button" onClick={onHome} className={BTN_SECONDARY}>Về trang chủ TV 1</button>
        </div>
      </div>
    );
  }

  // running
  const q = questions[idx];
  const answeredCount = Object.keys(answers).length;
  const low = remaining <= 60;
  return (
    <div className={PAGE}>
      <div className="sticky top-[56px] z-20 flex items-center justify-between gap-2 rounded-card tntv-surface bg-paper/95 px-3.5 py-2 backdrop-blur-sm">
        <span className={`inline-flex items-center gap-1.5 font-num text-lg font-extrabold ${low ? 'text-danger-strong' : 'text-ink'}`} role="timer" aria-label={`Còn ${formatClock(remaining)}`}>
          <Clock className="h-5 w-5" aria-hidden="true" /> {formatClock(remaining)}
        </span>
        <span className="font-num text-sm font-bold text-ink-muted">Đã làm {answeredCount}/{questions.length}</span>
        <button type="button" onClick={() => { playClick(); setConfirmSubmit(true); }} className="tntv-btn-primary min-h-[44px] rounded-pill bg-honey px-4 font-display text-sm font-bold text-ink">Nộp bài</button>
      </div>

      <div ref={jumpStripRef} className="tntv-jump-strip sm:grid sm:grid-cols-10 sm:gap-1.5 sm:overflow-visible" aria-label="Danh sách câu hỏi">
        {questions.map((_, i) => (
          <button
            key={i}
            type="button"
            onClick={() => { playClick(); stopSpeech(); setIdx(i); }}
            aria-label={`Câu ${i + 1}${answers[i] ? ' đã làm' : ''}`}
            aria-current={i === idx ? 'step' : undefined}
            className={`tntv-opt-btn min-h-[44px] rounded-lg border font-num text-sm font-bold ${
              i === idx ? 'border-sky-strong bg-sky text-on-accent' : answers[i] ? 'border-mint bg-mint-soft text-mint-strong' : 'border-line bg-surface-elevated text-ink-muted'
            }`}
          >
            {i + 1}
          </button>
        ))}
      </div>

      <p className="text-xs font-bold text-ink-muted">Câu {idx + 1}/{questions.length} · {TNTV_CATEGORIES[q.category].shortTitle}</p>
      <TntvQuestionView
        key={q.id}
        question={q}
        ttsEnabled={ttsEnabled}
        initialAnswer={answers[idx] ?? null}
        submitLabel={idx < questions.length - 1 ? 'Xác nhận và sang câu sau' : 'Xác nhận'}
        onSubmit={(a) => {
          setAnswers((s) => ({ ...s, [idx]: a }));
          stopSpeech();
          if (idx < questions.length - 1) setIdx(idx + 1);
          window.scrollTo({ top: 0, behavior: 'auto' });
        }}
      />

      {confirmSubmit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4" role="presentation">
          <div role="dialog" aria-modal="true" className="w-full max-w-md rounded-card border-2 border-honey-strong bg-paper p-6 shadow-floating">
            <div className="flex items-start gap-3">
              <AlertTriangle className="mt-0.5 h-6 w-6 shrink-0 text-honey-strong" aria-hidden="true" />
              <div>
                <h2 className="font-display text-xl font-bold text-ink">Nộp bài ngay?</h2>
                <p className="mt-1 text-sm text-ink-muted">
                  {answeredCount < questions.length
                    ? `Con còn ${questions.length - answeredCount} câu chưa làm. Những câu đó sẽ không có điểm.`
                    : 'Con đã làm hết các câu rồi.'}
                </p>
              </div>
            </div>
            <div className="mt-5 flex flex-wrap justify-end gap-2.5">
              <button type="button" className={BTN_SECONDARY} onClick={() => setConfirmSubmit(false)}>Làm tiếp</button>
              <button type="button" className={BTN_PRIMARY} onClick={() => { setConfirmSubmit(false); finish(questions, answers, startedAt); }}>Nộp bài</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/* ---------------- Screen 3: Practice ---------------- */

const PRACTICE_COUNT = 10;

const PracticeScreen: React.FC<{
  state: TntvState;
  commit: (next: TntvState) => void;
  ttsEnabled: boolean;
  initialTarget: PracticeTarget | '__pick__' | null;
  onActive: (a: boolean) => void;
  onConsume: () => void;
  onHome: () => void;
}> = ({ state, commit, ttsEnabled, initialTarget, onActive, onConsume, onHome }) => {
  const [target, setTarget] = useState<PracticeTarget | null>(null);
  const [qs, setQs] = useState<TntvQuestion[]>([]);
  const [idx, setIdx] = useState(0);
  const [correct, setCorrect] = useState(0);
  const [done, setDone] = useState(false);
  const stateRef = useRef(state);
  stateRef.current = state;

  const running = target !== null && !done && qs.length > 0;
  useEffect(() => {
    onActive(running);
    return () => onActive(false);
  }, [running, onActive]);

  const begin = useCallback(
    (t: PracticeTarget) => {
      const set = generateTntvPracticeSet({
        mode: t === 'all' ? 'all' : 'by_category',
        category: t === 'all' ? undefined : t,
        count: PRACTICE_COUNT,
        history: stateRef.current.recentHistory,
      });
      commit(appendTntvRecentHistory(stateRef.current, set));
      setTarget(t);
      setQs(set);
      setIdx(0);
      setCorrect(0);
      setDone(false);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [commit],
  );

  const startedFor = useRef<string | null>(null);
  useEffect(() => {
    if (initialTarget && initialTarget !== '__pick__' && startedFor.current !== initialTarget) {
      startedFor.current = initialTarget;
      onConsume();
      begin(initialTarget);
    }
  }, [initialTarget, begin, onConsume]);

  if (!target) {
    const options: { id: PracticeTarget; title: string; desc: string; icon: string }[] = [
      { id: 'all', title: 'Tổng hợp', desc: 'Trộn đủ 10 dạng bài', icon: 'ngoi_sao' },
      ...TNTV_CATEGORY_ORDER.map((c) => ({
        id: c as PracticeTarget,
        title: TNTV_CATEGORIES[c].title,
        desc: TNTV_CATEGORIES[c].description,
        icon: CATEGORY_ICON[c],
      })),
    ];
    return (
      <div className={PAGE}>
        <h1 className="flex items-center gap-2 font-display text-2xl font-extrabold text-ink">
          <BookOpen className="h-7 w-7 text-sky-strong" aria-hidden="true" /> Luyện theo dạng bài
        </h1>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {options.map((o) => {
            const stat = o.id === 'all' ? null : state.statsByCategory[o.id as TntvCategory];
            return (
              <button key={o.id} type="button" onClick={() => { playClick(); begin(o.id); }} className={`${CARD_BTN} flex items-center gap-3 text-left`}>
                <TntvVisualIcon iconKey={o.icon} size="sm" />
                <span className="min-w-0 flex-1">
                  <span className="block font-display text-base font-bold text-ink">{o.title}</span>
                  <span className="block text-xs text-ink-muted">{o.desc}</span>
                  {stat && stat.attempted > 0 && (
                    <span className="mt-0.5 block font-num text-xs font-bold text-mint-strong">Đúng {stat.correct}/{stat.attempted}</span>
                  )}
                </span>
              </button>
            );
          })}
        </div>
        <button type="button" onClick={onHome} className={BTN_SECONDARY}>Về trang chủ TV 1</button>
      </div>
    );
  }

  if (done) {
    return (
      <div className={PAGE}>
        <section className="rounded-card border-2 border-mint-strong bg-mint-soft p-6 text-center shadow-card">
          <p className="font-display text-sm font-bold text-mint-strong">Hoàn thành!</p>
          <p className="mt-1 font-num text-5xl font-extrabold text-ink">{correct}<span className="text-2xl text-ink-muted">/{qs.length}</span></p>
          <p className="mt-1 text-sm text-ink-muted">câu đúng. Câu chưa đúng đã được lưu vào Sổ lỗi sai.</p>
        </section>
        <div className="flex flex-wrap gap-2.5">
          <button type="button" className={BTN_PRIMARY} onClick={() => { playClick(); begin(target); }}><RotateCcw className="h-5 w-5" aria-hidden="true" /> Luyện tiếp</button>
          <button type="button" className={BTN_SECONDARY} onClick={() => { playClick(); setTarget(null); setQs([]); startedFor.current = null; }}>Chọn dạng khác</button>
          <button type="button" className={BTN_SECONDARY} onClick={onHome}>Về trang chủ TV 1</button>
        </div>
      </div>
    );
  }

  const q = qs[idx];
  return (
    <div className={PAGE}>
      <div className="flex items-center justify-between gap-2">
        <button type="button" className="text-sm font-bold text-ink-muted underline" onClick={() => { stopSpeech(); setTarget(null); setQs([]); startedFor.current = null; }}>← Đổi dạng bài</button>
        <span className="rounded-pill bg-sky-soft px-3 py-1 font-num text-sm font-bold text-sky-strong">
          Câu {idx + 1}/{qs.length}
        </span>
      </div>
      <p className="text-xs font-bold text-ink-muted">{TNTV_CATEGORIES[q.category].title}</p>
      <QuestionRunner
        key={q.id}
        question={q}
        ttsEnabled={ttsEnabled}
        nextLabel={idx < qs.length - 1 ? 'Câu tiếp theo' : 'Xem kết quả'}
        onChecked={(ok) => {
          if (ok) setCorrect((c) => c + 1);
          commit(recordTntvAttempt(stateRef.current, q, ok));
        }}
        onNext={() => {
          if (idx < qs.length - 1) {
            setIdx(idx + 1);
            window.scrollTo({ top: 0, behavior: 'auto' });
          } else {
            playRoundComplete();
            setDone(true);
          }
        }}
      />
    </div>
  );
};

/* ---------------- Screen 4: Mistakes ---------------- */

const MistakesScreen: React.FC<{
  state: TntvState;
  commit: (next: TntvState) => void;
  ttsEnabled: boolean;
  onActive: (a: boolean) => void;
  onGoPractice: () => void;
}> = ({ state, commit, ttsEnabled, onActive, onGoPractice }) => {
  const [openId, setOpenId] = useState<string | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;
  const list = state.mistakes.filter((m) => !m.resolved);
  const open: TntvMistakeRecord | undefined = list.find((m) => m.id === openId);
  const [snapshot, setSnapshot] = useState<TntvQuestion | null>(null);

  useEffect(() => {
    onActive(snapshot !== null);
    return () => onActive(false);
  }, [snapshot, onActive]);

  if (snapshot) {
    return (
      <div className={PAGE}>
        <button type="button" className="self-start text-sm font-bold text-ink-muted underline" onClick={() => { stopSpeech(); setSnapshot(null); setOpenId(null); }}>← Về Sổ lỗi sai</button>
        <p className="text-xs font-bold text-ink-muted">{TNTV_CATEGORIES[snapshot.category].title}</p>
        <QuestionRunner
          key={snapshot.id}
          question={snapshot}
          ttsEnabled={ttsEnabled}
          nextLabel="Xong, về Sổ lỗi sai"
          onChecked={(ok) => commit(recordTntvAttempt(stateRef.current, snapshot, ok))}
          onNext={() => { setSnapshot(null); setOpenId(null); }}
        />
      </div>
    );
  }
  void open;

  return (
    <div className={PAGE}>
      <h1 className="flex items-center gap-2 font-display text-2xl font-extrabold text-ink">
        <ListChecks className="h-7 w-7 text-peach-strong" aria-hidden="true" /> Sổ lỗi sai TV 1
      </h1>
      {list.length === 0 ? (
        <section className={`${CARD} text-center`}>
          <p className="font-display text-lg font-bold text-ink">Sổ lỗi sai đang trống</p>
          <p className="mt-1 text-sm text-ink-muted">Làm sai câu nào, câu đó sẽ vào đây để con ôn lại. Làm đúng là tự biến mất!</p>
          <button type="button" className={`${BTN_PRIMARY} mt-3`} onClick={onGoPractice}>Đi luyện tập</button>
        </section>
      ) : (
        <ul className="grid gap-2.5">
          {list.map((m) => (
            <li key={m.id} className={`${CARD} flex flex-col gap-2`}>
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-pill bg-peach-soft px-2.5 py-0.5 text-xs font-bold text-peach-strong">{TNTV_CATEGORIES[m.question.category].shortTitle}</span>
                <span className="font-num text-xs font-bold text-ink-muted">Sai {m.wrongCount} lần</span>
              </div>
              <p className="break-words font-display text-base font-bold text-ink">{m.question.prompt}</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={BTN_PRIMARY} onClick={() => { playClick(); setOpenId(m.id); setSnapshot(m.question); }}>Ôn lại</button>
                <button type="button" className={BTN_SECONDARY} onClick={() => { playClick(); commit(resolveTntvMistake(stateRef.current, m.id)); }}>Gỡ khỏi sổ</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

/* ---------------- Shell ---------------- */

export const TntvShell: React.FC<TntvShellProps> = ({
  tab,
  ttsEnabled,
  onNavigate,
  onChangeTrack,
  onSessionActiveChange,
}) => {
  const [state, setState] = useState<TntvState>(() => loadTntvState());
  const [practiceTarget, setPracticeTarget] = useState<PracticeTarget | '__pick__' | null>(null);

  const commit = useCallback((next: TntvState) => {
    setState(next);
    saveTntvState(next);
  }, []);

  const active = useRef(false);
  const handleActive = useCallback(
    (a: boolean) => {
      if (active.current === a) return;
      active.current = a;
      onSessionActiveChange?.(a);
    },
    [onSessionActiveChange],
  );
  useEffect(() => () => onSessionActiveChange?.(false), [onSessionActiveChange]);
  useEffect(() => () => stopSpeech(), [tab]);

  const goHome = () => onNavigate('home');

  if (tab === 'exam') {
    return <ExamScreen state={state} commit={commit} ttsEnabled={ttsEnabled} onActive={handleActive} onHome={goHome} />;
  }
  if (tab === 'practice') {
    return (
      <PracticeScreen
        state={state}
        commit={commit}
        ttsEnabled={ttsEnabled}
        initialTarget={practiceTarget}
        onActive={handleActive}
        onConsume={() => setPracticeTarget(null)}
        onHome={goHome}
      />
    );
  }
  if (tab === 'mistakes') {
    return (
      <MistakesScreen
        state={state}
        commit={commit}
        ttsEnabled={ttsEnabled}
        onActive={handleActive}
        onGoPractice={() => { setPracticeTarget('__pick__'); onNavigate('practice'); }}
      />
    );
  }
  return (
    <HomeScreen
      state={state}
      onChangeTrack={onChangeTrack}
      onStartExam={() => onNavigate('exam')}
      onStartPractice={(t) => { setPracticeTarget(t === ('__pick__' as PracticeTarget) ? '__pick__' : t); onNavigate('practice'); }}
      onOpenMistakes={() => onNavigate('mistakes')}
      onClearHistory={() => commit(clearTntvRecentHistory(state))}
    />
  );
};

export default TntvShell;
