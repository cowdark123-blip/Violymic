import { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Award,
  CheckCircle2,
  Clock,
  Grid2X2,
  KeyRound,
  Mountain,
  Play,
  ShieldCheck,
  SlidersHorizontal,
  Trophy,
} from 'lucide-react';
import { GRADE_LABELS, LEVEL_LABELS, SEMESTER_LABELS } from '../contracts';
import { MockExamEngine } from '../games';
import type {
  GameType,
  Grade,
  GradeState,
  Level,
  MockExamConfig,
  MockExamResult,
  MockExamRoundSpec,
  Semester,
} from '../types';
import { playClick } from '../utils/sound';

export interface ExamPageProps {
  gradeState: GradeState;
  activeGrade: Grade;
  onChangeSemester: (semester: Semester) => void;
  onChangeLevel: (level: Level) => void;
  onChangeExamMinutes: (minutes: 15 | 20 | 30 | 40) => void;
  onExamActiveChange: (active: boolean) => void;
  onExamComplete: (result: MockExamResult) => void;
  onExitToHome: () => void;
}

const DURATIONS_BY_GRADE: Record<Grade, Array<15 | 20 | 30 | 40>> = {
  1: [15, 20, 30],
  4: [20, 30, 40],
};
const SEMESTERS: Semester[] = ['hk1', 'hk2', 'all'];
const LEVELS: Level[] = ['truong', 'huyen', 'tinh', 'quoc_gia'];

const GAME_CATALOG: Record<
  GameType,
  {
    name: string;
    round3Name: string;
    description: string;
    Icon: typeof Grid2X2;
    badgeBg: string;
  }
> = {
  matching: {
    name: 'Cặp Bằng Nhau',
    round3Name: 'Cặp Bằng Nhau',
    description: 'Tìm nhanh hai ô có giá trị bằng nhau để ghi trọn 100 điểm.',
    Icon: Grid2X2,
    badgeBg: 'bg-mint-soft text-mint-strong',
  },
  sorting: {
    name: 'Sắp Xếp Tăng/Giảm Dần',
    round3Name: 'Sắp Xếp Tăng/Giảm Dần',
    description: 'Chọn lần lượt từng ô theo đúng chiều yêu cầu ở bảng số.',
    Icon: ArrowUpDown,
    badgeBg: 'bg-sky-soft text-sky-strong',
  },
  adventure: {
    name: 'Vượt Chướng Ngại Vật',
    round3Name: 'Hỗn hợp Leo Dốc & Điền Số',
    description: '10 câu hỏi chọn đáp án và điền số tăng dần độ khó.',
    Icon: Mountain,
    badgeBg: 'bg-honey-soft text-honey-strong',
  },
  treasure: {
    name: 'Đi Tìm Kho Báu',
    round3Name: 'Hỗn hợp Leo Dốc & Điền Số',
    description: '10 thử thách điền số trực tiếp bằng bàn phím số.',
    Icon: KeyRound,
    badgeBg: 'bg-peach-soft text-peach-strong',
  },
};

const ALL_GAME_TYPES: GameType[] = ['matching', 'sorting', 'adventure', 'treasure'];

function getItemCountForGame(gameType: GameType, level: Level): number {
  if (gameType === 'matching') {
    return level === 'truong' ? 6 : 10;
  }
  if (gameType === 'sorting') {
    if (level === 'truong') return 9;
    if (level === 'quoc_gia') return 16;
    return 12;
  }
  return 10;
}

export function ExamPage({
  gradeState,
  activeGrade,
  onChangeSemester,
  onChangeLevel,
  onChangeExamMinutes,
  onExamActiveChange,
  onExamComplete,
  onExitToHome,
}: ExamPageProps) {
  const { settings } = gradeState;
  const durations = DURATIONS_BY_GRADE[activeGrade];
  const [durationMinutes, setDurationMinutes] = useState<15 | 20 | 30 | 40>(
    settings.examMinutes,
  );
  const [roundTypes, setRoundTypes] = useState<[GameType, GameType, GameType]>([
    'matching',
    'sorting',
    'adventure',
  ]);
  const [editingRound, setEditingRound] = useState<0 | 1 | 2 | null>(null);
  const [activeExamConfig, setActiveExamConfig] = useState<MockExamConfig | null>(null);

  useEffect(() => {
    setDurationMinutes(settings.examMinutes);
    setActiveExamConfig(null);
    onExamActiveChange(false);
  }, [activeGrade, settings.examMinutes, onExamActiveChange]);

  useEffect(() => {
    return () => {
      onExamActiveChange(false);
    };
  }, [onExamActiveChange]);

  const builtRounds = useMemo((): [
    MockExamRoundSpec,
    MockExamRoundSpec,
    MockExamRoundSpec,
  ] => {
    const makeSpec = (index: 0 | 1 | 2): MockExamRoundSpec => {
      const gameType = roundTypes[index];
      const info = GAME_CATALOG[gameType];
      const isDefaultRound3 = index === 2 && gameType === 'adventure';
      return {
        roundIndex: (index + 1) as 1 | 2 | 3,
        gameType,
        title: `Bài ${index + 1}: ${isDefaultRound3 ? info.round3Name : info.name}`,
        description: info.description,
        maxScore: 100,
        itemCount: getItemCountForGame(gameType, settings.defaultLevel),
      };
    };
    return [makeSpec(0), makeSpec(1), makeSpec(2)];
  }, [roundTypes, settings.defaultLevel]);

  const handleSelectDuration = (mins: 15 | 20 | 30 | 40) => {
    playClick();
    setDurationMinutes(mins);
    onChangeExamMinutes(mins);
  };

  const handleSwapRound = (roundIdx: 0 | 1 | 2, nextType: GameType) => {
    playClick();
    setRoundTypes((prev) => {
      const copy: [GameType, GameType, GameType] = [prev[0], prev[1], prev[2]];
      copy[roundIdx] = nextType;
      return copy;
    });
    setEditingRound(null);
  };

  const handleResetDefaultCombo = () => {
    playClick();
    setRoundTypes(['matching', 'sorting', 'adventure']);
    setEditingRound(null);
  };

  const handleStartExam = () => {
    playClick();
    onExamActiveChange(true);
    setActiveExamConfig({
      grade: activeGrade,
      level: settings.defaultLevel,
      semester: settings.defaultSemester,
      durationSeconds: durationMinutes * 60,
      maxTotalScore: 300,
      rounds: builtRounds,
    });
  };

  if (activeExamConfig) {
    return (
      <div className="mx-auto w-full max-w-6xl px-4 pb-28 pt-5 md:pb-12">
        <MockExamEngine
          config={activeExamConfig}
          gradeState={gradeState}
          onExamComplete={(result) => {
            onExamActiveChange(false);
            onExamComplete(result);
          }}
          onExit={() => {
            onExamActiveChange(false);
            setActiveExamConfig(null);
            onExitToHome();
          }}
        />
      </div>
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pb-28 pt-6 md:pb-12">
      {/* Header Banner */}
      <section className="rounded-card border-2 border-mint-strong bg-mint-soft p-5 shadow-card sm:p-7">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-pill bg-mint px-3 py-1 text-xs font-bold text-on-accent">
              <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Phòng Thi Thử {GRADE_LABELS[activeGrade].appTitle}</span>
            </div>
            <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
              Chuẩn Bị Vào Phòng Thi (Tổng 300 Điểm)
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-ink-muted sm:text-base">
              Trong lúc thi thật, gợi ý và giải thích sẽ tạm khóa để bé tự tin làm bài. Sau
              khi hoàn thành cả 3 vòng, bé sẽ nhận Giấy khen và xem lại chi tiết mọi câu sai.
            </p>
          </div>
          <button
            type="button"
            onClick={handleStartExam}
            className="transition-tactile inline-flex min-h-[58px] shrink-0 items-center justify-center gap-2.5 rounded-card border-2 border-mint-strong bg-mint px-7 py-3.5 text-lg font-bold text-on-accent shadow-btn hover:-translate-y-0.5"
          >
            <Play className="h-5 w-5 fill-current" aria-hidden="true" />
            <span>Vào thi ngay</span>
          </button>
        </div>
      </section>

      {/* Configuration Grid */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Semester, Level, Duration */}
        <section className="space-y-5 rounded-card border-2 border-line bg-surface-elevated p-5 shadow-card lg:col-span-5">
          <div className="flex items-center gap-2 border-b border-line pb-3">
            <SlidersHorizontal className="h-5 w-5 text-sky-strong" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-ink">
              Thông số phòng thi
            </h2>
          </div>

          {/* Semester */}
          <div className="space-y-2">
            <p className="text-sm font-bold text-ink">Học kỳ áp dụng</p>
            <div className="grid grid-cols-3 gap-2">
              {SEMESTERS.map((sem) => {
                const active = settings.defaultSemester === sem;
                return (
                  <button
                    key={sem}
                    type="button"
                    onClick={() => {
                      playClick();
                      onChangeSemester(sem);
                    }}
                    aria-pressed={active}
                    className={`transition-tactile min-h-[46px] rounded-card border-2 px-2.5 py-2 text-sm font-bold ${
                      active
                        ? 'border-sky-strong bg-sky-soft text-sky-strong'
                        : 'border-line bg-surface text-ink-muted hover:border-sky'
                    }`}
                  >
                    {SEMESTER_LABELS[sem]}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Level */}
          <div className="space-y-2">
            <p className="text-sm font-bold text-ink">Cấp độ đề thi</p>
            <div className="grid grid-cols-2 gap-2">
              {LEVELS.map((lvl) => {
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
                    className={`transition-tactile flex min-h-[54px] flex-col items-start justify-center rounded-card border-2 px-3.5 py-2 text-left ${
                      active
                        ? 'border-peach-strong bg-peach-soft text-peach-strong'
                        : 'border-line bg-surface text-ink hover:border-peach'
                    }`}
                  >
                    <span className="text-sm font-bold">{LEVEL_LABELS[lvl].name}</span>
                    <span className="text-xs text-ink-muted">
                      {LEVEL_LABELS[lvl].badge}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Duration */}
          <div className="space-y-2">
            <p className="text-sm font-bold text-ink">Thời gian làm bài</p>
            <div className="grid grid-cols-3 gap-2">
              {durations.map((mins) => {
                const active = durationMinutes === mins;
                return (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => handleSelectDuration(mins)}
                    aria-pressed={active}
                    className={`transition-tactile inline-flex min-h-[48px] items-center justify-center gap-1.5 rounded-card border-2 px-3 py-2 font-num text-sm font-bold ${
                      active
                        ? 'border-honey-strong bg-honey-soft text-honey-strong'
                        : 'border-line bg-surface text-ink-muted hover:border-honey'
                    }`}
                  >
                    <Clock className="h-4 w-4" aria-hidden="true" />
                    <span>{mins} phút</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Rules Note */}
          <div className="rounded-card bg-surface p-3.5 text-xs leading-relaxed text-ink-muted">
            <div className="flex items-center gap-1.5 font-bold text-ink">
              <ShieldCheck className="h-4 w-4 text-mint-strong" aria-hidden="true" />
              <span>Quy tắc chấm điểm chuẩn Violympic</span>
            </div>
            <ul className="mt-1.5 list-disc space-y-1 pl-5">
              <li>Tổng điểm tối đa 300 điểm, chia đều 100 điểm mỗi bài thi.</li>
              <li>Đồng hồ ghi nhận thời gian thực để xếp hạng Top 5 kỷ lục.</li>
              <li>
                Ở cấp Tỉnh và Quốc Gia, từ khóa sẽ không tô đậm để rèn thói quen đọc kỹ đề.
              </li>
            </ul>
          </div>
        </section>

        {/* Right: 3-Round Combo Customization */}
        <section className="space-y-4 rounded-card border-2 border-line bg-surface-elevated p-5 shadow-card lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
            <div className="flex items-center gap-2">
              <Award className="h-5 w-5 text-peach-strong" aria-hidden="true" />
              <h2 className="font-display text-xl font-bold text-ink">
                Cấu trúc 3 vòng thi (100 điểm/vòng)
              </h2>
            </div>
            <button
              type="button"
              onClick={handleResetDefaultCombo}
              className="text-xs font-bold text-sky-strong hover:underline"
            >
              Khôi phục mặc định chuẩn
            </button>
          </div>

          <div className="divide-y divide-line">
            {builtRounds.map((round, idx) => {
              const roundIdx = idx as 0 | 1 | 2;
              const catalog = GAME_CATALOG[round.gameType];
              const IconComp = catalog.Icon;
              const isEditing = editingRound === roundIdx;

              return (
                <div key={round.roundIndex} className="py-4 first:pt-1 last:pb-1">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <span
                        className={`inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-card ${catalog.badgeBg}`}
                      >
                        <IconComp className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="font-display text-base font-bold text-ink">
                            {round.title}
                          </h3>
                          <span className="rounded-pill bg-surface px-2.5 py-0.5 font-num text-xs font-bold text-ink-muted">
                            {round.maxScore} điểm
                          </span>
                        </div>
                        <p className="mt-0.5 text-sm text-ink-muted">
                          {round.description}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        playClick();
                        setEditingRound(isEditing ? null : roundIdx);
                      }}
                      className="transition-tactile min-h-[40px] rounded-pill border-2 border-line bg-surface px-3.5 py-1.5 text-xs font-bold text-ink hover:border-mint-strong hover:text-mint-strong"
                    >
                      {isEditing ? 'Đóng chọn' : 'Đổi trò chơi'}
                    </button>
                  </div>

                  {isEditing && (
                    <div className="mt-3 grid grid-cols-1 gap-2 rounded-card bg-surface p-3 sm:grid-cols-2">
                      {ALL_GAME_TYPES.map((gType) => {
                        const gInfo = GAME_CATALOG[gType];
                        const GIcon = gInfo.Icon;
                        const active = round.gameType === gType;
                        return (
                          <button
                            key={gType}
                            type="button"
                            onClick={() => handleSwapRound(roundIdx, gType)}
                            className={`transition-tactile flex min-h-[48px] items-center justify-between gap-2 rounded-card border-2 px-3 py-2 text-left text-sm font-bold ${
                              active
                                ? 'border-mint-strong bg-mint-soft text-mint-strong'
                                : 'border-line bg-surface-elevated text-ink hover:border-mint'
                            }`}
                          >
                            <span className="flex items-center gap-2">
                              <GIcon className="h-4 w-4 shrink-0" aria-hidden="true" />
                              <span>{gInfo.name}</span>
                            </span>
                            {active && (
                              <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="pt-2">
            <button
              type="button"
              onClick={handleStartExam}
              className="transition-tactile flex min-h-[58px] w-full items-center justify-center gap-2.5 rounded-card border-2 border-mint-strong bg-mint px-6 py-3.5 text-lg font-bold text-on-accent shadow-btn hover:-translate-y-0.5"
            >
              <Play className="h-5 w-5 fill-current" aria-hidden="true" />
              <span>
                Bắt đầu bài thi 300 điểm ({LEVEL_LABELS[settings.defaultLevel].name})
              </span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
