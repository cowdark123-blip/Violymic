import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Database,
  Download,
  Lock,
  Printer,
  RotateCcw,
  Settings,
  ShieldCheck,
  Sliders,
  Sparkles,
  Trash2,
  Unlock,
  Upload,
} from 'lucide-react';
import {
  getTopicMeta,
  GRADE_LABELS,
  isTopicSupportedInSemester,
  LEVEL_LABELS,
  SEMESTER_LABELS,
  type WorksheetConfig,
} from '../contracts';
import { generateWorksheet } from '../generators';
import type {
  AppState,
  Grade,
  GradeState,
  Level,
  ParentSettings,
  Question,
  Semester,
  TopicId,
  TrapTag,
} from '../types';
import { getTopWeakAreas } from '../utils/spacedRepetition';
import {
  exportAppStateJson,
  importAppStateJson,
  resetAppState,
  resetGradeState,
} from '../utils/storage';
import { playClick, playCorrect, playWrong } from '../utils/sound';
import { formatElapsedTime, formatVietnameseDate } from './extraPrefs';
import type { TargetedPracticeRequest } from './PracticePage';

export interface ParentPageProps {
  appState: AppState;
  gradeState: GradeState;
  activeGrade: Grade;
  onUpdateSettings: (patch: Partial<ParentSettings>) => void;
  onReplaceAppState: (next: AppState) => void;
  onResetAll: (freshState: AppState) => void;
  onLaunchTargetedPractice: (request: TargetedPracticeRequest) => void;
  onOpenPrintWorksheet: (config: WorksheetConfig, questions: Question[]) => void;
  onRecordRecentQuestions?: (questions: readonly Question[]) => void;
  onClearRecentHistory?: () => void;
}

type ParentTab = 'analytics' | 'worksheet' | 'settings' | 'data';

interface GateChallenge {
  prompt: string;
  answer: number;
}

const GATE_CHALLENGES_G1: GateChallenge[] = [
  { prompt: '27 + 38 = ?', answer: 65 },
  { prompt: '7 × 8 = ?', answer: 56 },
  { prompt: '46 + 29 = ?', answer: 75 },
  { prompt: '9 × 6 = ?', answer: 54 },
  { prompt: '63 - 27 = ?', answer: 36 },
  { prompt: '8 × 9 = ?', answer: 72 },
  { prompt: '38 + 47 = ?', answer: 85 },
  { prompt: '74 - 29 = ?', answer: 45 },
];

const GATE_CHALLENGES_G4: GateChallenge[] = [
  { prompt: '14 × 13 = ?', answer: 182 },
  { prompt: '16 × 12 = ?', answer: 192 },
  { prompt: '23 × 11 = ?', answer: 253 },
  { prompt: '18 × 15 = ?', answer: 270 },
  { prompt: '17 × 14 = ?', answer: 238 },
  { prompt: '19 × 12 = ?', answer: 228 },
  { prompt: '24 × 13 = ?', answer: 312 },
  { prompt: '15 × 16 = ?', answer: 240 },
];

const TOPIC_IDS: TopicId[] = [1, 2, 3, 4, 5, 6, 7, 8];
const SEMESTERS: Semester[] = ['hk1', 'hk2', 'all'];
const LEVELS: Level[] = ['truong', 'huyen', 'tinh', 'quoc_gia'];

function pickRandomChallenge(grade: Grade, excludePrompt?: string): GateChallenge {
  const source = grade === 4 ? GATE_CHALLENGES_G4 : GATE_CHALLENGES_G1;
  const pool = source.filter((c) => c.prompt !== excludePrompt);
  return pool[Math.floor(Math.random() * pool.length)] ?? source[0];
}

export function ParentPage({
  appState,
  gradeState,
  activeGrade,
  onUpdateSettings,
  onReplaceAppState,
  onResetAll,
  onLaunchTargetedPractice,
  onOpenPrintWorksheet,
  onRecordRecentQuestions,
  onClearRecentHistory,
}: ParentPageProps) {
  const { settings } = gradeState;
  const isGrade4 = activeGrade === 4;
  const examDurationChoices: Array<15 | 20 | 30 | 40> = isGrade4 ? [20, 30, 40] : [15, 20, 30];

  // Parental Gate state
  const [unlocked, setUnlocked] = useState<boolean>(false);
  const [challenge, setChallenge] = useState<GateChallenge>(() =>
    pickRandomChallenge(activeGrade),
  );
  const [gateInput, setGateInput] = useState<string>('');
  const [gateError, setGateError] = useState<string>('');

  // Active tab
  const [activeTab, setActiveTab] = useState<ParentTab>('analytics');

  // Worksheet builder state
  const [wsTitle, setWsTitle] = useState<string>(
    `Phiếu Luyện Tập Violympic Toán ${activeGrade}`,
  );
  const [wsTopics, setWsTopics] = useState<TopicId[]>([1, 2, 3, 4, 5, 6]);
  const [wsSemester, setWsSemester] = useState<Semester>(settings.defaultSemester);
  const [wsLevel, setWsLevel] = useState<Level>(settings.defaultLevel);
  const [wsCount, setWsCount] = useState<10 | 15 | 20>(10);
  const [wsIncludeAnswers, setWsIncludeAnswers] = useState<boolean>(true);
  const [wsIncludeVisuals, setWsIncludeVisuals] = useState<boolean>(true);

  // Settings form state
  const [childNameDraft, setChildNameDraft] = useState<string>(settings.childName);
  const [savedNotice, setSavedNotice] = useState<string>('');

  // Data import / reset state
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importFeedback, setImportFeedback] = useState<{
    kind: 'ok' | 'error';
    message: string;
  } | null>(null);
  const [recentClearedNotice, setRecentClearedNotice] = useState<string>('');
  const [confirmResetOpen, setConfirmResetOpen] = useState<boolean>(false);

  // Keep worksheet defaults & name draft synced when switching activeGrade
  useEffect(() => {
    setWsTitle(`Phiếu Luyện Tập Violympic Toán ${activeGrade}`);
    setWsSemester(gradeState.settings.defaultSemester);
    setWsLevel(gradeState.settings.defaultLevel);
    setChildNameDraft(gradeState.settings.childName);
    setChallenge(pickRandomChallenge(activeGrade));
  }, [
    activeGrade,
    gradeState.settings.childName,
    gradeState.settings.defaultSemester,
    gradeState.settings.defaultLevel,
  ]);

  const weakAreas = useMemo(
    () => getTopWeakAreas(gradeState.mistakes, 3, activeGrade),
    [gradeState.mistakes, activeGrade],
  );

  const handleUnlockSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(gateInput.trim());
    if (Number.isFinite(numeric) && numeric === challenge.answer) {
      playCorrect();
      setUnlocked(true);
      setGateError('');
      setGateInput('');
    } else {
      playWrong();
      setGateError('Kết quả chưa đúng, phụ huynh vui lòng thử lại phép tính mới.');
      setChallenge((prev) => pickRandomChallenge(activeGrade, prev.prompt));
      setGateInput('');
    }
  };

  const handleCreateTargetedRemediation = () => {
    playClick();
    const trapTags: TrapTag[] = [];
    const topics: TopicId[] = [];
    for (const area of weakAreas) {
      if (area.trapTag) trapTags.push(area.trapTag);
      if (area.topic) topics.push(area.topic);
    }
    if (topics.length === 0) {
      const fromMistakes = Array.from(
        new Set(gradeState.mistakes.map((m) => m.questionSnapshot.topic)),
      );
      topics.push(...(fromMistakes.length > 0 ? fromMistakes : ([8, 4, 5] as TopicId[])));
    }
    onLaunchTargetedPractice({
      id: Date.now(),
      title: `Bài Luyện Khắc Phục Điểm Dễ Nhầm - ${GRADE_LABELS[activeGrade].name} (10 câu)`,
      trapTags,
      topics,
      count: 10,
    });
  };

  const supportedWsTopicIds = useMemo(
    () =>
      TOPIC_IDS.filter((id) =>
        isTopicSupportedInSemester(activeGrade, id, wsSemester),
      ),
    [activeGrade, wsSemester],
  );

  const effectiveWsTopics = useMemo(
    () =>
      wsTopics.filter((id) =>
        isTopicSupportedInSemester(activeGrade, id, wsSemester),
      ),
    [wsTopics, activeGrade, wsSemester],
  );

  const handleToggleWorksheetTopic = (topicId: TopicId) => {
    if (!isTopicSupportedInSemester(activeGrade, topicId, wsSemester)) return;
    playClick();
    setWsTopics((prev) => {
      if (prev.includes(topicId)) {
        const remainingSupported = prev.filter(
          (id) =>
            id !== topicId && isTopicSupportedInSemester(activeGrade, id, wsSemester),
        );
        return remainingSupported.length >= 1
          ? prev.filter((id) => id !== topicId)
          : prev;
      }
      return [...prev, topicId].sort((a, b) => a - b);
    });
  };

  const handleGenerateWorksheet = () => {
    playClick();
    const finalTopics =
      effectiveWsTopics.length > 0 ? effectiveWsTopics : supportedWsTopicIds;
    const config: WorksheetConfig = {
      grade: activeGrade,
      title: wsTitle.trim() || `Phiếu Luyện Tập Violympic Toán ${activeGrade}`,
      studentName: settings.childName,
      semester: wsSemester,
      level: wsLevel,
      topics: finalTopics,
      questionCount: wsCount,
      includeAnswerKey: wsIncludeAnswers,
      includeVisuals: wsIncludeVisuals,
    };
    const worksheetOpts = {
      allowCarryOver10: settings.allowCarryOver10,
      allowDivisibilityRules: settings.allowDivisibilityRules,
      recentHistory: gradeState.recentHistory,
    };
    const questions = generateWorksheet(config, worksheetOpts);
    onRecordRecentQuestions?.(questions);
    onOpenPrintWorksheet(config, questions);
  };

  const handleSaveChildName = () => {
    const clean = childNameDraft.trim().slice(0, 40);
    if (!clean) return;
    playClick();
    onUpdateSettings({ childName: clean });
    setSavedNotice('Đã lưu tên học sinh!');
    window.setTimeout(() => setSavedNotice(''), 2500);
  };

  const handleExportJson = () => {
    playClick();
    const json = exportAppStateJson(appState);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `violympic-toan-saoluu-v2-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const result = importAppStateJson(text);
      if (result.ok) {
        playCorrect();
        onReplaceAppState(result.state);
        setChildNameDraft(result.state.byGrade[result.state.activeGrade].settings.childName);
        setImportFeedback({
          kind: 'ok',
          message: result.migratedFromV1
            ? 'Đã nhập và tự động nâng cấp tệp sao lưu v1 sang phiên bản v2 (giữ nguyên toàn bộ dữ liệu Lớp 1)!'
            : 'Khôi phục dữ liệu thành công! Toàn bộ tiến độ Lớp 1 và Lớp 4 đã được cập nhật.',
        });
      } else {
        playWrong();
        setImportFeedback({ kind: 'error', message: result.error });
      }
    } catch {
      playWrong();
      setImportFeedback({
        kind: 'error',
        message: 'Không thể đọc tệp đã chọn. Vui lòng chọn đúng tệp sao lưu JSON.',
      });
    } finally {
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleResetCurrentGrade = () => {
    playClick();
    const next = resetGradeState(appState, activeGrade);
    setChildNameDraft(next.byGrade[activeGrade].settings.childName);
    setConfirmResetOpen(false);
    setImportFeedback({
      kind: 'ok',
      message: `Đã đặt lại dữ liệu của ${GRADE_LABELS[activeGrade].name} về trạng thái ban đầu.`,
    });
    onResetAll(next);
  };

  const handleConfirmResetAll = () => {
    playClick();
    const freshState = resetAppState();
    setChildNameDraft(freshState.byGrade[freshState.activeGrade].settings.childName);
    setConfirmResetOpen(false);
    setImportFeedback({
      kind: 'ok',
      message: 'Đã đặt lại toàn bộ dữ liệu cả Lớp 1 và Lớp 4 về trạng thái ban đầu.',
    });
    onResetAll(freshState);
  };

  // Locked Parental Gate View
  if (!unlocked) {
    return (
      <div className="mx-auto flex w-full max-w-lg flex-col gap-6 px-4 pb-28 pt-10 md:pb-12">
        <section className="rounded-card border-2 border-line bg-surface-elevated p-6 shadow-card sm:p-8">
          <div className="flex items-center gap-3">
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-card bg-sky-soft text-sky-strong">
              <Lock className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <h1 className="font-display text-2xl font-bold text-ink">
                Cổng Khóa Phụ Huynh
              </h1>
              <p className="text-sm text-ink-muted">
                Giải nhanh phép tính dành cho người lớn để mở bảng điều khiển.
              </p>
            </div>
          </div>

          <form onSubmit={handleUnlockSubmit} className="mt-6 space-y-4">
            <div className="rounded-card bg-surface p-5 text-center">
              <p className="text-xs font-semibold text-ink-muted">
                Câu hỏi xác nhận phụ huynh
              </p>
              <p className="mt-2 font-num text-3xl font-bold text-ink">
                {challenge.prompt}
              </p>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="parent-gate-input"
                className="block text-sm font-bold text-ink"
              >
                Nhập đáp án
              </label>
              <input
                id="parent-gate-input"
                type="number"
                inputMode="numeric"
                value={gateInput}
                onChange={(e) => setGateInput(e.target.value)}
                placeholder="Nhập số kết quả..."
                className="min-h-[52px] w-full rounded-card border-2 border-line-strong bg-paper px-4 font-num text-xl font-bold text-ink"
                autoFocus
              />
            </div>

            {gateError && (
              <p className="rounded-card bg-danger-soft px-3.5 py-2 text-sm font-semibold text-danger-strong">
                {gateError}
              </p>
            )}

            <div className="flex items-center justify-between gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setChallenge((prev) => pickRandomChallenge(activeGrade, prev.prompt));
                  setGateError('');
                  setGateInput('');
                }}
                className="text-sm font-bold text-sky-strong hover:underline"
              >
                Đổi phép tính khác
              </button>

              <button
                type="submit"
                className="transition-tactile inline-flex min-h-[50px] items-center gap-2 rounded-card border-2 border-mint-strong bg-mint px-6 py-2.5 text-base font-bold text-on-accent shadow-btn hover:-translate-y-0.5"
              >
                <Unlock className="h-4 w-4" aria-hidden="true" />
                <span>Mở khóa</span>
              </button>
            </div>
          </form>
        </section>
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pb-28 pt-6 md:pb-12">
      {/* Unlocked Header */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-card border-2 border-line bg-surface-elevated p-5 shadow-card">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-11 w-11 items-center justify-center rounded-card bg-mint-soft text-mint-strong">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-display text-2xl font-bold text-ink">
              Bảng Điều Khiển Phụ Huynh ({GRADE_LABELS[activeGrade].name})
            </h1>
            <p className="text-sm text-ink-muted">
              Theo dõi tiến độ của {settings.childName}, in phiếu bài tập A4 và tùy
              chỉnh lộ trình học {GRADE_LABELS[activeGrade].name}.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            playClick();
            setUnlocked(false);
            setChallenge(pickRandomChallenge(activeGrade));
          }}
          className="transition-tactile inline-flex min-h-[44px] items-center gap-2 rounded-pill border-2 border-line-strong bg-surface px-4 py-2 text-sm font-bold text-ink hover:border-peach-strong hover:text-peach-strong"
        >
          <Lock className="h-4 w-4" aria-hidden="true" />
          <span>Khóa lại</span>
        </button>
      </section>

      {/* 4 Clean Tabs */}
      <nav
        aria-label="Mục quản lý phụ huynh"
        className="flex flex-wrap gap-2 rounded-card bg-surface p-1.5"
      >
        {(
          [
            { id: 'analytics', label: 'Phân tích tiến độ', Icon: BarChart3 },
            { id: 'worksheet', label: 'Phiếu bài tập A4', Icon: Printer },
            { id: 'settings', label: 'Cài đặt học tập', Icon: Settings },
            { id: 'data', label: 'Sao lưu & Dữ liệu', Icon: Database },
          ] as const
        ).map(({ id, label, Icon }) => {
          const active = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                playClick();
                setActiveTab(id);
              }}
              aria-current={active ? 'page' : undefined}
              className={`transition-tactile inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-card px-4 py-2 text-sm font-bold ${
                active
                  ? 'bg-surface-elevated text-mint-strong shadow-card'
                  : 'text-ink-muted hover:text-ink'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* TAB 1: ANALYTICS */}
      {activeTab === 'analytics' && (
        <div className="space-y-6">
          {/* Top 3 Weak Traps & One-click Remediation */}
          <section className="rounded-card border-2 border-peach-strong bg-peach-soft p-5 shadow-card sm:p-6">
            <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm font-bold text-peach-strong">
                  <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                  <span>Phát hiện tự động từ Sổ lỗi sai</span>
                </div>
                <h2 className="font-display text-xl font-bold text-ink">
                  Top 3 dạng bài bé hay nhầm nhất
                </h2>
                {weakAreas.length === 0 ? (
                  <p className="text-sm text-ink-muted">
                    Chưa ghi nhận lỗi sai lặp lại nào. Phụ huynh vẫn có thể tạo ngay 10 câu
                    luyện chống bẫy tổng hợp cho bé.
                  </p>
                ) : (
                  <ol className="mt-2 space-y-1.5 text-sm text-ink">
                    {weakAreas.map((area, index) => (
                      <li key={area.key} className="flex flex-wrap items-center gap-2">
                        <span className="font-num inline-flex h-6 w-6 items-center justify-center rounded-pill bg-peach text-xs font-bold text-on-accent">
                          {index + 1}
                        </span>
                        <span className="font-semibold">{area.label}</span>
                        <span className="rounded-pill bg-surface-elevated px-2.5 py-0.5 font-num text-xs font-bold text-peach-strong">
                          {area.count} lượt nhầm
                        </span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>

              <button
                type="button"
                onClick={handleCreateTargetedRemediation}
                className="transition-tactile inline-flex min-h-[54px] shrink-0 items-center justify-center gap-2 rounded-card border-2 border-peach-strong bg-peach px-5 py-3 text-sm font-bold text-on-accent shadow-btn hover:-translate-y-0.5 sm:text-base"
              >
                <Sparkles className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>Tạo ngay bài luyện tập 10 câu tập trung khắc phục</span>
              </button>
            </div>
          </section>

          {/* 8-Topic Accuracy & Speed Table/Bar */}
          <section className="rounded-card border-2 border-line bg-surface-elevated p-5 shadow-card sm:p-6">
            <h2 className="font-display text-xl font-bold text-ink">
              Thống Kê 8 Chuyên Đề Trọng Tâm
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Tỷ lệ làm đúng và thời gian trung bình trên mỗi câu hỏi.
            </p>

            <div className="mt-4 divide-y divide-line">
              {TOPIC_IDS.map((id) => {
                const meta = getTopicMeta(activeGrade, id);
                const stat = gradeState.topicStats[id];
                const timing = gradeState.topicTiming[id];
                const accuracy =
                  stat.attempted > 0
                    ? Math.round((stat.correct / stat.attempted) * 100)
                    : null;
                const avgSec =
                  timing && timing.count > 0
                    ? Math.round(timing.totalSeconds / timing.count)
                    : null;

                return (
                  <div
                    key={id}
                    className="grid grid-cols-1 items-center gap-3 py-3.5 md:grid-cols-12"
                  >
                    <div className="md:col-span-5">
                      <p className="text-sm font-bold text-ink">
                        <span className="font-num text-ink-muted">{id}. </span>
                        {meta.title}
                      </p>
                      <p className="text-xs text-ink-muted">
                        Đã làm{' '}
                        <span className="font-num font-bold text-ink">
                          {stat.attempted}
                        </span>{' '}
                        câu (Đúng{' '}
                        <span className="font-num font-bold text-mint-strong">
                          {stat.correct}
                        </span>
                        )
                      </p>
                    </div>

                    <div className="md:col-span-5">
                      <div className="h-3.5 w-full overflow-hidden rounded-pill bg-surface">
                        <div
                          className={`h-full rounded-pill ${
                            accuracy === null
                              ? 'bg-line'
                              : accuracy >= 80
                                ? 'bg-mint'
                                : accuracy >= 55
                                  ? 'bg-honey'
                                  : 'bg-peach'
                          }`}
                          style={{ width: `${accuracy ?? 0}%` }}
                        />
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-3 md:col-span-2 md:justify-end">
                      <span className="font-num text-sm font-bold text-ink">
                        {accuracy !== null ? `${accuracy}%` : 'Chưa có'}
                      </span>
                      <span className="rounded-pill bg-surface px-2.5 py-0.5 font-num text-xs font-semibold text-ink-muted">
                        {avgSec !== null ? `${avgSec} giây/câu` : '—'}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Exam History Table */}
          <section className="rounded-card border-2 border-line bg-surface-elevated p-5 shadow-card sm:p-6">
            <h2 className="font-display text-xl font-bold text-ink">
              Lịch Sử Thi Thử Violympic
            </h2>
            {gradeState.examHistory.length === 0 ? (
              <p className="mt-3 text-sm text-ink-muted">
                Chưa có bài thi thử trọn vẹn nào ở {GRADE_LABELS[activeGrade].name}.
              </p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[680px] border-collapse text-left text-sm">
                  <thead>
                    <tr className="border-b border-line text-ink-muted">
                      <th className="py-2.5 pr-3 font-semibold">Ngày thi</th>
                      <th className="px-3 py-2.5 font-semibold">Học kỳ & Cấp độ</th>
                      <th className="px-3 py-2.5 font-semibold">Điểm 3 vòng</th>
                      <th className="px-3 py-2.5 font-semibold">Tổng điểm</th>
                      <th className="px-3 py-2.5 font-semibold">Thời gian</th>
                      <th className="py-2.5 pl-3 text-right font-semibold">Số câu sai</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {gradeState.examHistory.map((ex) => {
                      const totalMistakes = ex.rounds.reduce(
                        (acc, r) => acc + r.mistakes.length,
                        0,
                      );
                      return (
                        <tr key={ex.id}>
                          <td className="py-3 pr-3 font-num text-xs text-ink-muted">
                            {formatVietnameseDate(ex.completedAt)}
                          </td>
                          <td className="px-3 py-3">
                            <span className="font-semibold text-ink">
                              {LEVEL_LABELS[ex.level].name}
                            </span>{' '}
                            <span className="text-xs text-ink-muted">
                              ({SEMESTER_LABELS[ex.semester]})
                            </span>
                          </td>
                          <td className="px-3 py-3 font-num text-xs text-ink">
                            {ex.rounds
                              .map((r) => `B${r.roundIndex}: ${r.score}`)
                              .join(' | ')}
                          </td>
                          <td className="px-3 py-3 font-num font-bold text-mint-strong">
                            {ex.totalScore}/{ex.maxScore}
                          </td>
                          <td className="px-3 py-3 font-num text-ink">
                            {formatElapsedTime(ex.elapsedSeconds)}
                          </td>
                          <td className="py-3 pl-3 text-right font-num font-semibold text-peach-strong">
                            {totalMistakes}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: A4 WORKSHEET GENERATOR */}
      {activeTab === 'worksheet' && (
        <section className="space-y-6 rounded-card border-2 border-line bg-surface-elevated p-5 shadow-card sm:p-6">
          <div>
            <h2 className="font-display text-xl font-bold text-ink">
              Tạo Phiếu Bài Tập Giấy A4 (In Ngoại Tuyến)
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Sinh đề ngẫu nhiên kèm hình vẽ SVG sắc nét và trang đáp án rời dành cho phụ
              huynh chấm bài.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="ws-title" className="block text-sm font-bold text-ink">
                Tiêu đề phiếu bài tập
              </label>
              <input
                id="ws-title"
                type="text"
                value={wsTitle}
                onChange={(e) => setWsTitle(e.target.value)}
                className="min-h-[48px] w-full rounded-card border-2 border-line-strong bg-paper px-3.5 text-sm font-semibold text-ink"
              />
            </div>

            <div className="space-y-1.5">
              <p className="text-sm font-bold text-ink">Số lượng câu hỏi</p>
              <div className="grid grid-cols-3 gap-2">
                {([10, 15, 20] as const).map((cnt) => (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => {
                      playClick();
                      setWsCount(cnt);
                    }}
                    className={`transition-tactile min-h-[48px] rounded-card border-2 font-num text-sm font-bold ${
                      wsCount === cnt
                        ? 'border-mint-strong bg-mint-soft text-mint-strong'
                        : 'border-line bg-surface text-ink-muted'
                    }`}
                  >
                    {cnt} câu
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-sm font-bold text-ink">Học kỳ</p>
              <div className="grid grid-cols-3 gap-2">
                {SEMESTERS.map((sem) => (
                  <button
                    key={sem}
                    type="button"
                    onClick={() => {
                      playClick();
                      setWsSemester(sem);
                    }}
                    className={`transition-tactile min-h-[44px] rounded-card border-2 text-sm font-bold ${
                      wsSemester === sem
                        ? 'border-sky-strong bg-sky-soft text-sky-strong'
                        : 'border-line bg-surface text-ink-muted'
                    }`}
                  >
                    {SEMESTER_LABELS[sem]}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5">
              <p className="text-sm font-bold text-ink">Cấp độ Violympic</p>
              <div className="grid grid-cols-2 gap-2">
                {LEVELS.map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => {
                      playClick();
                      setWsLevel(lvl);
                    }}
                    className={`transition-tactile min-h-[44px] rounded-card border-2 text-sm font-bold ${
                      wsLevel === lvl
                        ? 'border-peach-strong bg-peach-soft text-peach-strong'
                        : 'border-line bg-surface text-ink-muted'
                    }`}
                  >
                    {LEVEL_LABELS[lvl].name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Multi-select 8 Topics */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <p className="text-sm font-bold text-ink">
                Chọn chuyên đề đưa vào phiếu ({effectiveWsTopics.length}/{supportedWsTopicIds.length})
              </p>
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setWsTopics([...supportedWsTopicIds]);
                }}
                className="text-xs font-bold text-sky-strong hover:underline"
              >
                Chọn tất cả chuyên đề phù hợp
              </button>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
              {TOPIC_IDS.map((id) => {
                const supported = isTopicSupportedInSemester(
                  activeGrade,
                  id,
                  wsSemester,
                );
                const checked = supported && wsTopics.includes(id);
                return (
                  <button
                    key={id}
                    type="button"
                    disabled={!supported}
                    onClick={() => handleToggleWorksheetTopic(id)}
                    aria-pressed={checked}
                    className={`transition-tactile flex min-h-[48px] items-center justify-between gap-2 rounded-card border-2 px-3 py-2 text-left text-xs font-bold ${
                      !supported
                        ? 'border-line bg-surface/60 text-ink-muted opacity-65 cursor-not-allowed'
                        : checked
                          ? 'border-mint-strong bg-mint-soft text-mint-strong'
                          : 'border-line bg-surface text-ink-muted'
                    }`}
                  >
                    <span>
                      {id}. {getTopicMeta(activeGrade, id).shortTitle}
                    </span>
                    {!supported ? (
                      <span className="shrink-0 rounded-pill border border-honey-strong bg-honey-soft px-1.5 py-0.5 text-[10px] font-bold text-honey-strong whitespace-nowrap">
                        Chỉ có ở HK2
                      </span>
                    ) : (
                      checked && (
                        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      )
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Print Options */}
          <div className="flex flex-wrap gap-4 rounded-card bg-surface p-4">
            <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-ink">
              <input
                type="checkbox"
                checked={wsIncludeAnswers}
                onChange={(e) => setWsIncludeAnswers(e.target.checked)}
                className="h-5 w-5 accent-mint"
              />
              <span>Kèm trang Đáp án & Gợi ý ở cuối phiếu</span>
            </label>
            <label className="inline-flex cursor-pointer items-center gap-2.5 text-sm font-semibold text-ink">
              <input
                type="checkbox"
                checked={wsIncludeVisuals}
                onChange={(e) => setWsIncludeVisuals(e.target.checked)}
                className="h-5 w-5 accent-mint"
              />
              <span>Hiển thị đầy đủ hình minh họa trực quan</span>
            </label>
          </div>

          <button
            type="button"
            onClick={handleGenerateWorksheet}
            className="transition-tactile inline-flex min-h-[56px] items-center justify-center gap-2.5 rounded-card border-2 border-mint-strong bg-mint px-7 py-3 text-base font-bold text-on-accent shadow-btn hover:-translate-y-0.5"
          >
            <Printer className="h-5 w-5" aria-hidden="true" />
            <span>Tạo phiếu & Xem bản in A4</span>
          </button>
        </section>
      )}

      {/* TAB 3: LEARNING SETTINGS */}
      {activeTab === 'settings' && (
        <section className="space-y-6 rounded-card border-2 border-line bg-surface-elevated p-5 shadow-card sm:p-6">
          <div className="flex items-center gap-2">
            <Sliders className="h-5 w-5 text-mint-strong" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-ink">
              Cài Đặt Học Tập & Trải Nghiệm Của Bé
            </h2>
          </div>

          {/* Child Name */}
          <div className="space-y-2 border-b border-line pb-5">
            <label htmlFor="child-name-input" className="block text-sm font-bold text-ink">
              Tên gọi thân mật của bé
            </label>
            <div className="flex flex-wrap items-center gap-2.5">
              <input
                id="child-name-input"
                type="text"
                maxLength={40}
                value={childNameDraft}
                onChange={(e) => setChildNameDraft(e.target.value)}
                className="min-h-[48px] min-w-[240px] flex-1 rounded-card border-2 border-line-strong bg-paper px-3.5 text-base font-semibold text-ink"
              />
              <button
                type="button"
                onClick={handleSaveChildName}
                className="transition-tactile min-h-[48px] rounded-card border-2 border-mint-strong bg-mint px-5 py-2 text-sm font-bold text-on-accent"
              >
                Lưu tên
              </button>
            </div>
            {savedNotice && (
              <p className="text-xs font-bold text-success-strong">{savedNotice}</p>
            )}
          </div>

          {/* Toggles List */}
          <div className="divide-y divide-line">
            <div className="flex items-center justify-between gap-4 py-3.5">
              <div>
                <p className="text-sm font-bold text-ink">
                  Tự động đọc đề bài bằng giọng nói tiếng Việt (TTS) — {GRADE_LABELS[activeGrade].name}
                </p>
                <p className="text-xs text-ink-muted">
                  Mặc định Bật cho Lớp 1 (đang tập đọc) và Tắt cho Lớp 4 (tự đọc đề nhanh hơn).
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.ttsEnabled}
                onClick={() => {
                  playClick();
                  onUpdateSettings({ ttsEnabled: !settings.ttsEnabled });
                }}
                className={`transition-tactile min-h-[40px] min-w-[76px] rounded-pill border-2 px-4 text-xs font-bold ${
                  settings.ttsEnabled
                    ? 'border-mint-strong bg-mint text-on-accent'
                    : 'border-line bg-surface text-ink-muted'
                }`}
              >
                {settings.ttsEnabled ? 'Đang bật' : 'Đang tắt'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 py-3.5">
              <div>
                <p className="text-sm font-bold text-ink">
                  Hiển thị đồng hồ bấm giờ khi luyện tập & thi thử
                </p>
                <p className="text-xs text-ink-muted">
                  Tắt bớt nếu muốn làm bài thoải mái không áp lực thời gian.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.enableTimer}
                onClick={() => {
                  playClick();
                  const next = !settings.enableTimer;
                  onUpdateSettings({ enableTimer: next, showTimerInPractice: next });
                }}
                className={`transition-tactile min-h-[40px] min-w-[76px] rounded-pill border-2 px-4 text-xs font-bold ${
                  settings.enableTimer
                    ? 'border-mint-strong bg-mint text-on-accent'
                    : 'border-line bg-surface text-ink-muted'
                }`}
              >
                {settings.enableTimer ? 'Đang bật' : 'Đang tắt'}
              </button>
            </div>

            <div className="flex items-center justify-between gap-4 py-3.5">
              <div>
                <p className="text-sm font-bold text-ink">
                  Tô nổi từ khóa quan trọng trong đề bài
                </p>
                <p className="text-xs text-ink-muted">
                  Làm nổi bật các từ khóa bẫy như TĂNG DẦN, GIẢM DẦN, CÒN LẠI, KHÔNG phải khi luyện tập.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.highlightKeywords}
                onClick={() => {
                  playClick();
                  onUpdateSettings({
                    highlightKeywords: !settings.highlightKeywords,
                  });
                }}
                className={`transition-tactile min-h-[40px] min-w-[76px] rounded-pill border-2 px-4 text-xs font-bold ${
                  settings.highlightKeywords
                    ? 'border-mint-strong bg-mint text-on-accent'
                    : 'border-line bg-surface text-ink-muted'
                }`}
              >
                {settings.highlightKeywords ? 'Đang bật' : 'Đang tắt'}
              </button>
            </div>

            {activeGrade === 1 && (
              <div className="flex items-center justify-between gap-4 py-3.5">
                <div>
                  <p className="text-sm font-bold text-ink">
                    Mở rộng phép cộng/trừ qua 10 ở Cấp Quốc Gia (Lớp 1)
                  </p>
                  <p className="text-xs text-ink-muted">
                    Mặc định Tắt để tuân thủ chặt chẽ chương trình Toán 1 GDPT 2018 (chỉ cộng
                    trừ không nhớ). Chỉ bật khi bé đã vững và muốn thử thách nâng cao. Chỉ áp
                    dụng ở Học kì 2 và Cả năm (luôn tắt ở Học kì 1).
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={settings.allowCarryOver10}
                  onClick={() => {
                    playClick();
                    onUpdateSettings({
                      allowCarryOver10: !settings.allowCarryOver10,
                    });
                  }}
                  className={`transition-tactile min-h-[40px] min-w-[76px] rounded-pill border-2 px-4 text-xs font-bold ${
                    settings.allowCarryOver10
                      ? 'border-peach-strong bg-peach text-on-accent'
                      : 'border-line bg-surface text-ink-muted'
                  }`}
                >
                  {settings.allowCarryOver10 ? 'Đang bật' : 'Đang tắt'}
                </button>
              </div>
            )}

            {activeGrade === 4 && (
              <>
                <div className="flex items-center justify-between gap-4 py-3.5">
                  <div>
                    <p className="text-sm font-bold text-ink">
                      Bật chuyên đề dấu hiệu chia hết cho 2, 3, 5, 9 (Lớp 4)
                    </p>
                    <p className="text-xs text-ink-muted">
                      Chuyên đề mở rộng bồi dưỡng thi Violympic (mặc định Bật ở cấp Huyện–Quốc gia). Tắt nếu chỉ muốn luyện bám sát SGK cơ bản.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.allowDivisibilityRules}
                    onClick={() => {
                      playClick();
                      onUpdateSettings({
                        allowDivisibilityRules: !settings.allowDivisibilityRules,
                      });
                    }}
                    className={`transition-tactile min-h-[40px] min-w-[76px] rounded-pill border-2 px-4 text-xs font-bold ${
                      settings.allowDivisibilityRules
                        ? 'border-sky-strong bg-sky text-on-accent'
                        : 'border-line bg-surface text-ink-muted'
                    }`}
                  >
                    {settings.allowDivisibilityRules ? 'Đang bật' : 'Đang tắt'}
                  </button>
                </div>

                <div className="flex items-center justify-between gap-4 py-3.5">
                  <div>
                    <p className="text-sm font-bold text-ink">
                      Yêu cầu nhập phân số tối giản (Lớp 4)
                    </p>
                    <p className="text-xs text-ink-muted">
                      Khi bật: ở chế độ Luyện tập/Ôn lỗi sai sẽ nhắc rút gọn nhẹ nếu đúng giá trị; ở chế độ Thi Thử chấm sai đúng luật Violympic.
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={settings.requireSimplifiedFraction}
                    onClick={() => {
                      playClick();
                      onUpdateSettings({
                        requireSimplifiedFraction: !settings.requireSimplifiedFraction,
                      });
                    }}
                    className={`transition-tactile min-h-[40px] min-w-[76px] rounded-pill border-2 px-4 text-xs font-bold ${
                      settings.requireSimplifiedFraction
                        ? 'border-sky-strong bg-sky text-on-accent'
                        : 'border-line bg-surface text-ink-muted'
                    }`}
                  >
                    {settings.requireSimplifiedFraction ? 'Đang bật' : 'Đang tắt'}
                  </button>
                </div>
              </>
            )}

            <div className="flex items-center justify-between gap-4 py-3.5">
              <div>
                <p className="text-sm font-bold text-ink">Giảm hiệu ứng chuyển động</p>
                <p className="text-xs text-ink-muted">
                  Tắt pháo giấy và chuyển động nhún nhẹ để dịu mắt hơn.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={settings.reducedMotionOverride}
                onClick={() => {
                  playClick();
                  onUpdateSettings({
                    reducedMotionOverride: !settings.reducedMotionOverride,
                  });
                }}
                className={`transition-tactile min-h-[40px] min-w-[76px] rounded-pill border-2 px-4 text-xs font-bold ${
                  settings.reducedMotionOverride
                    ? 'border-sky-strong bg-sky text-on-accent'
                    : 'border-line bg-surface text-ink-muted'
                }`}
              >
                {settings.reducedMotionOverride ? 'Đang bật' : 'Đang tắt'}
              </button>
            </div>
          </div>

          {/* Numeric Exam Presets */}
          <div className="grid grid-cols-1 gap-4 border-t border-line pt-5 sm:grid-cols-2">
            <div className="space-y-2">
              <p className="text-sm font-bold text-ink">
                Số lần sai tối đa mỗi vòng thi (Cặp & Sắp xếp)
              </p>
              <div className="grid grid-cols-2 gap-2">
                {([3, 5] as const).map((n) => (
                  <button
                    key={n}
                    type="button"
                    onClick={() => {
                      playClick();
                      onUpdateSettings({ maxMistakesExam: n });
                    }}
                    className={`transition-tactile min-h-[46px] rounded-card border-2 font-num text-sm font-bold ${
                      settings.maxMistakesExam === n
                        ? 'border-peach-strong bg-peach-soft text-peach-strong'
                        : 'border-line bg-surface text-ink-muted'
                    }`}
                  >
                    {n} lần sai
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-bold text-ink">
                Thời gian thi thử mặc định ({GRADE_LABELS[activeGrade].name})
              </p>
              <div className="grid grid-cols-3 gap-2">
                {examDurationChoices.map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      playClick();
                      onUpdateSettings({ examMinutes: m });
                    }}
                    className={`transition-tactile min-h-[46px] rounded-card border-2 font-num text-sm font-bold ${
                      settings.examMinutes === m
                        ? 'border-honey-strong bg-honey-soft text-honey-strong'
                        : 'border-line bg-surface text-ink-muted'
                    }`}
                  >
                    {m} phút
                  </button>
                ))}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* TAB 4: BACKUP & DATA */}
      {activeTab === 'data' && (
        <section className="space-y-5 rounded-card border-2 border-line bg-surface-elevated p-5 shadow-card sm:p-6">
          <div>
            <h2 className="font-display text-xl font-bold text-ink">
              Sao Lưu & Quản Lý Dữ Liệu Ngoại Tuyến
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Toàn bộ tiến độ, huy hiệu, kỷ lục thi thử và sổ lỗi sai được lưu riêng tư ngay
              trên trình duyệt của thiết bị này.
            </p>
          </div>

          {importFeedback && (
            <div
              className={`rounded-card px-4 py-3 text-sm font-semibold ${
                importFeedback.kind === 'ok'
                  ? 'bg-success-soft text-success-strong'
                  : 'bg-danger-soft text-danger-strong'
              }`}
            >
              {importFeedback.message}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {/* Export */}
            <div className="flex flex-col justify-between gap-4 rounded-card bg-surface p-4">
              <div>
                <h3 className="font-display text-base font-bold text-ink">
                  Xuất tệp sao lưu (JSON)
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  Tải về một tệp JSON để lưu dự phòng hoặc chuyển tiến độ học của bé sang máy
                  tính bảng khác.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportJson}
                className="transition-tactile inline-flex min-h-[48px] items-center justify-center gap-2 rounded-card border-2 border-mint-strong bg-mint px-4 py-2 text-sm font-bold text-on-accent"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>Tải tệp sao lưu JSON</span>
              </button>
            </div>

            {/* Import */}
            <div className="flex flex-col justify-between gap-4 rounded-card bg-surface p-4">
              <div>
                <h3 className="font-display text-base font-bold text-ink">
                  Khôi phục từ tệp sao lưu
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  Chọn tệp JSON đã xuất trước đó. Hệ thống sẽ kiểm tra tính hợp lệ trước khi
                  nhập dữ liệu.
                </p>
              </div>
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleImportFile}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    fileInputRef.current?.click();
                  }}
                  className="transition-tactile inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-card border-2 border-sky-strong bg-sky-soft px-4 py-2 text-sm font-bold text-sky-strong"
                >
                  <Upload className="h-4 w-4" aria-hidden="true" />
                  <span>Chọn tệp JSON để nhập</span>
                </button>
              </div>
            </div>
          </div>

          {/* Refresh Recent Question Memory */}
          <div className="rounded-card border-2 border-line bg-surface p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display text-base font-bold text-ink">
                    Làm mới bộ nhớ câu đã gặp
                  </h3>
                  <span className="rounded-pill bg-sky-soft px-2.5 py-0.5 font-num text-xs font-bold text-sky-strong">
                    {gradeState.recentHistory?.exactFingerprints.length ?? 0} câu đang ghi nhớ
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                  Xóa danh sách câu hỏi vừa làm gần đây để bộ sinh đề tạo vòng mới hoàn toàn.
                  Không ảnh hưởng đến điểm số, xu, sticker hay sổ lỗi sai.
                </p>
                {recentClearedNotice && (
                  <p className="mt-1.5 text-xs font-bold text-success-strong">
                    {recentClearedNotice}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() => {
                  playClick();
                  onClearRecentHistory?.();
                  setRecentClearedNotice(
                    `Đã làm mới bộ nhớ câu đã gặp cho ${GRADE_LABELS[activeGrade].name}!`,
                  );
                  window.setTimeout(() => setRecentClearedNotice(''), 3000);
                }}
                className="transition-tactile inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-card border-2 border-sky-strong bg-sky-soft px-4 py-2 text-sm font-bold text-sky-strong"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Làm mới bộ nhớ câu đã gặp</span>
              </button>
            </div>
          </div>

          {/* Danger Zone: Reset All */}
          <div className="rounded-card border-2 border-danger bg-danger-soft p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="font-display text-base font-bold text-danger-strong">
                  Xóa toàn bộ dữ liệu học tập
                </h3>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Đặt lại xu, sao, sticker, kỷ lục thi thử và sổ lỗi sai về mốc ban đầu. Hành
                  động này không thể hoàn tác nếu chưa xuất bản sao lưu.
                </p>
              </div>
              {!confirmResetOpen ? (
                <button
                  type="button"
                  onClick={() => {
                    playClick();
                    setConfirmResetOpen(true);
                  }}
                  className="transition-tactile inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-card border-2 border-danger bg-surface-elevated px-4 py-2 text-sm font-bold text-danger-strong"
                >
                  <Trash2 className="h-4 w-4" aria-hidden="true" />
                  <span>Đặt lại dữ liệu</span>
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      setConfirmResetOpen(false);
                    }}
                    className="min-h-[44px] rounded-card border-2 border-line bg-surface-elevated px-4 py-2 text-xs font-bold text-ink"
                  >
                    Hủy bỏ
                  </button>
                  <button
                    type="button"
                    onClick={handleResetCurrentGrade}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-card border-2 border-peach-strong bg-peach px-4 py-2 text-xs font-bold text-on-accent"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Chỉ xóa {GRADE_LABELS[activeGrade].name}</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleConfirmResetAll}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-card border-2 border-danger-strong bg-danger px-4 py-2 text-xs font-bold text-on-accent"
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Xóa cả 2 lớp</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}
