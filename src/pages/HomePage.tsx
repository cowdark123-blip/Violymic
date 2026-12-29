import {
  ArrowUpDown,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
  Flame,
  Grid2X2,
  KeyRound,
  Mountain,
  Play,
  Sparkles,
  Target,
  Trophy,
} from 'lucide-react';
import { GRADE_LABELS, LEVEL_LABELS, SEMESTER_LABELS } from '../contracts';
import { Mascot } from '../components/Mascot';
import type { GameType, Grade, GradeState, Level, Semester } from '../types';
import { MASCOTS } from '../utils/gamification';
import { playClick } from '../utils/sound';
import { formatElapsedTime, formatVietnameseDate } from './extraPrefs';
import { TrackSwitcher } from '../tntv/components/TrackSwitcher';
import type { AppTrack } from '../contracts';

export interface HomePageProps {
  gradeState: GradeState;
  activeGrade: Grade;
  dueMistakesCount: number;
  onChangeGrade: (grade: Grade) => void;
  onChangeTrack?: (track: AppTrack) => void;
  onChangeSemester: (semester: Semester) => void;
  onChangeLevel: (level: Level) => void;
  onStartMockExam: () => void;
  onLaunchMiniGame: (gameType: GameType) => void;
  onOpenPractice: () => void;
  onOpenMistakes: () => void;
}

const SEMESTERS_BY_GRADE: Record<Grade, Array<{ id: Semester; subtitle: string }>> = {
  1: [
    { id: 'hk1', subtitle: 'Phạm vi 0 đến 10 và hình phẳng' },
    { id: 'hk2', subtitle: 'Phạm vi 20 đến 100, thước và giờ' },
    { id: 'all', subtitle: 'Tổng hợp toàn bộ Toán lớp 1' },
  ],
  4: [
    { id: 'hk1', subtitle: 'Lớp triệu, góc, Tổng–Hiệu, TBC, biểu đồ' },
    { id: 'hk2', subtitle: 'Phân số, diện tích hình ghép, quy luật' },
    { id: 'all', subtitle: 'Tổng hợp toàn bộ Toán lớp 4' },
  ],
};

const LEVELS: Level[] = ['truong', 'huyen', 'tinh', 'quoc_gia'];

interface MiniGameCardSpec {
  id: GameType;
  title: string;
  subtitle: string;
  roundHint: string;
  accentBg: string;
  accentBorder: string;
  accentText: string;
  iconBg: string;
  Icon: typeof Grid2X2;
}

const MINI_GAMES: MiniGameCardSpec[] = [
  {
    id: 'matching',
    title: 'Cặp Bằng Nhau',
    subtitle: 'Tìm hai thẻ có cùng giá trị để mở khóa bảng điểm.',
    roundHint: 'Thường gặp ở Bài thi số 1',
    accentBg: 'bg-mint-soft',
    accentBorder: 'border-mint',
    accentText: 'text-mint-strong',
    iconBg: 'bg-mint text-on-accent',
    Icon: Grid2X2,
  },
  {
    id: 'sorting',
    title: 'Sắp Xếp Tăng/Giảm Dần',
    subtitle: 'Chọn lần lượt các ô theo chiều tăng hoặc giảm thật chính xác.',
    roundHint: 'Thường gặp ở Bài thi số 2',
    accentBg: 'bg-sky-soft',
    accentBorder: 'border-sky',
    accentText: 'text-sky-strong',
    iconBg: 'bg-sky text-on-accent',
    Icon: ArrowUpDown,
  },
  {
    id: 'adventure',
    title: 'Vượt Chướng Ngại Vật',
    subtitle: 'Cùng bạn đồng hành leo dốc qua 10 thử thách đa chuyên đề.',
    roundHint: 'Luyện phản xạ nhanh đa dạng',
    accentBg: 'bg-honey-soft',
    accentBorder: 'border-honey',
    accentText: 'text-honey-strong',
    iconBg: 'bg-honey text-ink',
    Icon: Mountain,
  },
  {
    id: 'treasure',
    title: 'Đi Tìm Kho Báu',
    subtitle: 'Tự điền đáp án đúng bằng bàn phím số để mở rương báu vật.',
    roundHint: 'Rèn kỹ năng điền số bài cuối',
    accentBg: 'bg-peach-soft',
    accentBorder: 'border-peach',
    accentText: 'text-peach-strong',
    iconBg: 'bg-peach text-on-accent',
    Icon: KeyRound,
  },
];

export function HomePage({
  gradeState,
  activeGrade,
  dueMistakesCount,
  onChangeGrade,
  onChangeTrack,
  onChangeSemester,
  onChangeLevel,
  onStartMockExam,
  onLaunchMiniGame,
  onOpenPractice,
  onOpenMistakes,
}: HomePageProps) {
  const { settings, progress, dailyMission, examHistory } = gradeState;
  const isGrade4 = activeGrade === 4;
  const semesters = SEMESTERS_BY_GRADE[activeGrade];
  const activeMascot =
    MASCOTS.find((m) => m.id === progress.selectedMascot) ?? MASCOTS[0];

  const missionProgress = Math.min(
    dailyMission.questionsCompleted,
    dailyMission.goalQuestions,
  );
  const missionPercent =
    dailyMission.goalQuestions > 0
      ? Math.min(100, Math.round((missionProgress / dailyMission.goalQuestions) * 100))
      : 0;
  const missionDone = dailyMission.questionsCompleted >= dailyMission.goalQuestions;

  const speechText = isGrade4
    ? missionDone
      ? `Tuyệt vời ${settings.childName}! Mục tiêu hôm nay đã hoàn tất, hãy thử sức bài Thi Thử 300 điểm!`
      : dueMistakesCount > 0
        ? `Chào ${settings.childName}! Có ${dueMistakesCount} câu dễ nhầm đang chờ ôn lại để giữ vững phong độ.`
        : 'Sẵn sàng chinh phục lớp triệu, phân số, góc và các dạng bẫy Violympic Toán 4!'
    : missionDone
      ? `Hoan hô ${settings.childName}! Bé đã hoàn thành mục tiêu hôm nay rồi, thử sức thi thử nhé!`
      : dueMistakesCount > 0
        ? `Chào ${settings.childName}! Có ${dueMistakesCount} câu dễ nhầm đang chờ bé ôn lại cho thật vững đó.`
        : activeMascot.greeting;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-7 px-4 pb-28 pt-5 md:pb-12">
      {/* Prominent Grade Switcher Bar (Always visible on 390px Mobile, Tablet, Desktop) */}
      <section
        aria-label="Chọn khối lớp học"
        className="flex flex-wrap items-center justify-between gap-3 rounded-card border-2 border-line bg-surface-elevated px-4 py-3 shadow-card"
      >
        <div className="min-w-0">
          <p className="font-display text-sm font-bold text-ink">
            Chương trình Violympic đang luyện
          </p>
          <p className="text-xs text-ink-muted">{GRADE_LABELS[activeGrade].tagline}</p>
        </div>
        {onChangeTrack ? (
          <TrackSwitcher
            active={activeGrade === 4 ? 'math_4' : 'math_1'}
            onChange={onChangeTrack}
          />
        ) : (
        <div
          role="group"
          aria-label="Chuyển đổi Lớp 1 và Lớp 4"
          className="inline-flex shrink-0 items-center rounded-pill border-2 border-line-strong bg-surface p-1"
        >
          {([1, 4] as Grade[]).map((g) => {
            const active = activeGrade === g;
            return (
              <button
                key={g}
                type="button"
                onClick={() => {
                  if (g === activeGrade) return;
                  playClick();
                  onChangeGrade(g);
                }}
                aria-pressed={active}
                className={`min-h-[42px] rounded-pill px-4 py-1.5 font-display text-sm font-bold whitespace-nowrap transition-tactile ${
                  active
                    ? g === 4
                      ? 'bg-sky text-on-accent shadow-card'
                      : 'bg-mint text-on-accent shadow-card'
                    : 'text-ink-muted hover:text-ink'
                }`}
              >
                {GRADE_LABELS[g].name}
              </button>
            );
          })}
        </div>
        )}
      </section>

      {/* Hero Greeting + Mascot + Daily Mission Strip */}
      <section className="rounded-card border-2 border-line bg-surface-elevated p-5 shadow-card sm:p-7">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <Mascot
              mascotId={progress.selectedMascot}
              accessory={progress.selectedAccessory}
              mood={missionDone ? 'celebrate' : 'happy'}
              size="lg"
              className="shrink-0"
            />
            <div className="space-y-2">
              <div
                className={`inline-flex items-center gap-2 rounded-pill px-3 py-1 text-sm font-semibold ${
                  isGrade4
                    ? 'bg-sky-soft text-sky-strong'
                    : 'bg-mint-soft text-mint-strong'
                }`}
              >
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isGrade4
                    ? 'Phòng luyện thi Violympic Toán 4'
                    : 'Chào mừng bé đến với phòng luyện Toán 1'}
                </span>
              </div>
              <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
                Xin chào {settings.childName}!
              </h1>
              <p className="max-w-xl rounded-card bg-surface px-4 py-2.5 text-base leading-relaxed text-ink">
                {speechText}
              </p>
            </div>
          </div>

          {/* Daily Mission & Streak Strip (flat tinted block, not nested shadow card) */}
          <div className="flex w-full flex-col gap-3 rounded-card bg-honey-soft p-4 lg:w-80 lg:shrink-0">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-honey-strong">
                <Target className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Nhiệm vụ hôm nay</span>
              </div>
              <div className="inline-flex items-center gap-1.5 rounded-pill bg-surface-elevated px-2.5 py-1 text-xs font-bold text-peach-strong">
                <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="font-num">{progress.currentStreakDays}</span>
                <span>ngày liên tiếp</span>
              </div>
            </div>

            <p className="text-sm text-ink">
              Hoàn thành{' '}
              <span className="font-num font-bold">{dailyMission.goalQuestions}</span> câu
              hoặc 1 vòng thi hôm nay
            </p>

            <div className="space-y-1.5">
              <div
                className="h-3 w-full overflow-hidden rounded-pill bg-surface-elevated"
                role="progressbar"
                aria-valuenow={missionProgress}
                aria-valuemin={0}
                aria-valuemax={dailyMission.goalQuestions}
                aria-label="Tiến độ nhiệm vụ hằng ngày"
              >
                <div
                  className="h-full rounded-pill bg-mint transition-transform"
                  style={{ width: `${missionPercent}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs font-semibold text-ink-muted">
                <span className="font-num">
                  {missionProgress}/{dailyMission.goalQuestions} câu
                </span>
                {missionDone ? (
                  <span className="inline-flex items-center gap-1 text-success-strong">
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Đã nhận thưởng hôm nay
                  </span>
                ) : (
                  <span>Thưởng 20 xu và 3 sao</span>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Primary Prominent CTA Banner: Mock Exam 300 points */}
      <section className="rounded-card border-2 border-mint-strong bg-mint-soft p-5 shadow-card sm:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <div className="inline-flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-pill bg-mint px-3 py-1 text-xs font-bold text-on-accent">
                <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                Chuẩn cấu trúc 3 vòng thi
              </span>
              <span className="rounded-pill bg-surface-elevated px-3 py-1 text-xs font-bold text-ink">
                {SEMESTER_LABELS[settings.defaultSemester]}
              </span>
              <span className="rounded-pill bg-surface-elevated px-3 py-1 text-xs font-bold text-mint-strong">
                {LEVEL_LABELS[settings.defaultLevel].name}
              </span>
            </div>
            <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">
              Thi Thử Violympic Trọn Vẹn (300 điểm)
            </h2>
            <p className="max-w-2xl text-base text-ink-muted">
              Chinh phục 3 vòng thi liên tiếp tính điểm và bấm giờ thật, nhận Giấy khen huy
              chương và lưu ngay câu dễ nhầm vào Sổ ôn tập.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 lg:shrink-0">
            <button
              type="button"
              onClick={() => {
                playClick();
                onStartMockExam();
              }}
              className="transition-tactile inline-flex min-h-[56px] items-center justify-center gap-2.5 rounded-card border-2 border-mint-strong bg-mint px-6 py-3.5 text-lg font-bold text-on-accent shadow-btn hover:-translate-y-0.5 active:translate-y-0"
            >
              <Play className="h-5 w-5 fill-current" aria-hidden="true" />
              <span>Bắt đầu thi thử ngay</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playClick();
                onOpenPractice();
              }}
              className="transition-tactile inline-flex min-h-[56px] items-center justify-center gap-2 rounded-card border-2 border-line-strong bg-surface-elevated px-5 py-3.5 text-base font-bold text-ink hover:border-mint-strong hover:text-mint-strong"
            >
              <BookOpen className="h-5 w-5" aria-hidden="true" />
              <span>Luyện theo chuyên đề</span>
            </button>
          </div>
        </div>
      </section>

      {/* Semester & Level Selectors (Persisted immediately to localStorage) */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Phạm vi kiến thức (Học kỳ) */}
        <div className="space-y-3 lg:col-span-5">
          <div className="flex items-center gap-2">
            <Compass className="h-5 w-5 text-sky-strong" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-ink">
              Phạm vi kiến thức
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3 lg:grid-cols-1">
            {semesters.map((sem) => {
              const active = settings.defaultSemester === sem.id;
              return (
                <button
                  key={sem.id}
                  type="button"
                  onClick={() => {
                    playClick();
                    onChangeSemester(sem.id);
                  }}
                  aria-pressed={active}
                  className={`transition-tactile flex min-h-[60px] flex-col items-start justify-center rounded-card border-2 px-4 py-3 text-left ${
                    active
                      ? 'border-sky-strong bg-sky-soft shadow-card'
                      : 'border-line bg-surface-elevated hover:border-sky'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="text-base font-bold text-ink">
                      {SEMESTER_LABELS[sem.id]}
                    </span>
                    {active && (
                      <span className="rounded-pill bg-sky px-2.5 py-0.5 text-xs font-bold text-on-accent">
                        Đang chọn
                      </span>
                    )}
                  </div>
                  <span className="mt-0.5 text-xs text-ink-muted">{sem.subtitle}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 4 Cấp độ Violympic */}
        <div className="space-y-3 lg:col-span-7">
          <div className="flex items-center gap-2">
            <Award className="h-5 w-5 text-peach-strong" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-ink">
              Chọn cấp độ Violympic
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {LEVELS.map((lvl) => {
              const info = LEVEL_LABELS[lvl];
              const active = settings.defaultLevel === lvl;
              return (
                <button
                  key={lvl}
                  type="button"
                  onClick={() => {
                    playClick();
                    onChangeLevel(lvl);
                  }}
                  aria-pressed={active}
                  className={`transition-tactile flex min-h-[88px] flex-col items-start justify-between rounded-card border-2 p-4 text-left ${
                    active
                      ? 'border-peach-strong bg-peach-soft shadow-card'
                      : 'border-line bg-surface-elevated hover:border-peach'
                  }`}
                >
                  <div className="flex w-full items-center justify-between gap-2">
                    <span className="font-display text-lg font-bold text-ink">
                      {info.name}
                    </span>
                    <span
                      className={`rounded-pill px-2.5 py-0.5 text-xs font-bold ${
                        active
                          ? 'bg-peach text-on-accent'
                          : 'bg-surface text-ink-muted'
                      }`}
                    >
                      {info.badge}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-muted">
                    {info.description}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4 Mini-Games Direct Launch Grid */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold text-ink">
              4 Trò Chơi Violympic Tự Luyện
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Chơi trực tiếp theo {SEMESTER_LABELS[settings.defaultSemester]} và{' '}
              {LEVEL_LABELS[settings.defaultLevel].name}, tích xu sao và lưu lỗi sai tự động.
            </p>
          </div>
          {dueMistakesCount > 0 && (
            <button
              type="button"
              onClick={() => {
                playClick();
                onOpenMistakes();
              }}
              className="transition-tactile inline-flex min-h-[44px] items-center gap-2 rounded-pill border-2 border-peach-strong bg-peach-soft px-4 py-2 text-sm font-bold text-peach-strong hover:-translate-y-0.5"
            >
              <span>Ôn {dueMistakesCount} câu dễ nhầm</span>
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {MINI_GAMES.map((game) => {
            const IconComp = game.Icon;
            return (
              <button
                key={game.id}
                type="button"
                onClick={() => {
                  playClick();
                  onLaunchMiniGame(game.id);
                }}
                className={`transition-tactile group flex flex-col justify-between rounded-card border-2 ${game.accentBorder} bg-surface-elevated p-5 text-left shadow-card hover:-translate-y-1`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`inline-flex h-12 w-12 items-center justify-center rounded-card ${game.iconBg}`}
                    >
                      <IconComp className="h-6 w-6" aria-hidden="true" />
                    </span>
                    <span
                      className={`rounded-pill px-2.5 py-1 text-xs font-bold ${game.accentBg} ${game.accentText}`}
                    >
                      100 điểm
                    </span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-ink">
                    {game.title}
                  </h3>
                  <p className="text-sm leading-relaxed text-ink-muted">
                    {game.subtitle}
                  </p>
                </div>

                <div className="mt-5 flex items-center justify-between gap-2 border-t border-line pt-3">
                  <span className="text-xs font-medium text-ink-muted">
                    {game.roundHint}
                  </span>
                  <span
                    className={`shrink-0 whitespace-nowrap text-sm font-bold ${game.accentText}`}
                  >
                    Chơi ngay
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Top 5 Mock Exam Records */}
      <section className="rounded-card border-2 border-line bg-surface-elevated p-5 shadow-card sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-card bg-honey-soft text-honey-strong">
              <Trophy className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-xl font-bold text-ink">
                Top 5 Kỷ Lục Thi Thử
              </h2>
              <p className="text-xs text-ink-muted">
                Xếp hạng theo điểm cao nhất, nếu bằng điểm sẽ ưu tiên thời gian nhanh hơn.
              </p>
            </div>
          </div>
        </div>

        {examHistory.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 py-10 text-center">
            <Mascot
              mascotId={progress.selectedMascot}
              accessory={progress.selectedAccessory}
              mood="encouraging"
              size="md"
            />
            <p className="font-display text-lg font-bold text-ink">
              Bảng vàng đang chờ kỷ lục đầu tiên của bé!
            </p>
            <p className="max-w-md text-sm text-ink-muted">
              Hãy thử hoàn thành một bài Thi Thử Violympic Trọn Vẹn 300 điểm để ghi tên vào
              Top 5 nhé.
            </p>
            <button
              type="button"
              onClick={() => {
                playClick();
                onStartMockExam();
              }}
              className="transition-tactile mt-1 inline-flex min-h-[48px] items-center gap-2 rounded-pill border-2 border-mint-strong bg-mint px-5 py-2.5 text-sm font-bold text-on-accent hover:-translate-y-0.5"
            >
              <Play className="h-4 w-4 fill-current" aria-hidden="true" />
              <span>Thi thử vòng đầu tiên</span>
            </button>
          </div>
        ) : (
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-line text-ink-muted">
                  <th className="py-2.5 pr-3 font-semibold">Hạng</th>
                  <th className="px-3 py-2.5 font-semibold">Danh hiệu</th>
                  <th className="px-3 py-2.5 font-semibold">Cấp độ & Học kỳ</th>
                  <th className="px-3 py-2.5 font-semibold">Điểm số</th>
                  <th className="px-3 py-2.5 font-semibold">Thời gian</th>
                  <th className="py-2.5 pl-3 text-right font-semibold">Ngày thi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {examHistory.slice(0, 5).map((record, idx) => (
                  <tr key={record.id} className="hover:bg-surface">
                    <td className="py-3 pr-3">
                      <span
                        className={`font-num inline-flex h-8 w-8 items-center justify-center rounded-pill text-sm font-bold ${
                          idx === 0
                            ? 'bg-honey text-ink'
                            : idx === 1
                              ? 'bg-sky-soft text-sky-strong'
                              : idx === 2
                                ? 'bg-peach-soft text-peach-strong'
                                : 'bg-surface text-ink-muted'
                        }`}
                      >
                        {idx + 1}
                      </span>
                    </td>
                    <td className="px-3 py-3 font-bold text-ink">{record.medalTitle}</td>
                    <td className="px-3 py-3">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="rounded-pill bg-mint-soft px-2.5 py-0.5 text-xs font-semibold text-mint-strong">
                          {LEVEL_LABELS[record.level].name}
                        </span>
                        <span className="rounded-pill bg-surface px-2.5 py-0.5 text-xs font-medium text-ink-muted">
                          {SEMESTER_LABELS[record.semester]}
                        </span>
                      </div>
                    </td>
                    <td className="px-3 py-3">
                      <span className="font-num text-base font-bold text-mint-strong">
                        {record.totalScore}
                      </span>
                      <span className="font-num text-xs text-ink-muted">
                        /{record.maxScore}
                      </span>
                    </td>
                    <td className="px-3 py-3">
                      <span className="inline-flex items-center gap-1 font-num font-semibold text-ink">
                        <Clock className="h-3.5 w-3.5 text-ink-muted" aria-hidden="true" />
                        {formatElapsedTime(record.elapsedSeconds)}
                      </span>
                    </td>
                    <td className="py-3 pl-3 text-right font-num text-xs text-ink-muted">
                      {formatVietnameseDate(record.completedAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
