import React from 'react';
import {
  BookOpen,
  Coins,
  GraduationCap,
  Headphones,
  Home,
  Lock,
  RotateCcw,
  Sparkles,
  Star,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GRADE_LABELS, type HeaderProps } from '../contracts';
import { TrackSwitcher, currentTrack } from '../tntv/components/TrackSwitcher';
import type { Grade, NavTab } from '../types';
import { playClick } from '../utils/sound';
import { getDueMistakes } from '../utils/spacedRepetition';

interface DesktopNavItem {
  tab: NavTab;
  label: string;
  Icon: React.FC<{ className?: string }>;
}

const DESKTOP_NAV_ITEMS: DesktopNavItem[] = [
  { tab: 'home', label: 'Trang chủ', Icon: Home },
  { tab: 'exam', label: 'Thi thử', Icon: Trophy },
  { tab: 'practice', label: 'Luyện tập', Icon: BookOpen },
  { tab: 'mistakes', label: 'Ôn lỗi sai', Icon: RotateCcw },
  { tab: 'rewards', label: 'Sticker', Icon: Sparkles },
];

export const Header: React.FC<HeaderProps> = ({
  activeSubject = 'math',
  onChangeTrack,
  gradeState,
  activeGrade,
  activeTab,
  onChangeGrade,
  onNavigate,
  onToggleSound,
  onToggleTts,
}) => {
  const dueMistakesCount = getDueMistakes(gradeState.mistakes).length;
  const { soundEnabled, ttsEnabled } = gradeState.settings;
  const { coins, stars } = gradeState.progress;

  const handleNav = (tab: NavTab) => {
    playClick();
    onNavigate(tab);
  };

  const handleGradeClick = (g: Grade) => {
    if (g === activeGrade) return;
    playClick();
    onChangeGrade(g);
  };

  return (
    <header className="sticky top-0 z-30 border-b-2 border-line bg-paper/95 backdrop-blur-sm no-print">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-1.5 sm:gap-2.5 px-2.5 py-2 sm:px-4 sm:py-2.5">
        {/* Brand mark + compact Grade Switcher on sm+ */}
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={() => handleNav('home')}
            className="flex min-w-0 items-center gap-1.5 sm:gap-2 rounded-card py-1 pr-1 text-left transition-tactile hover:opacity-90"
          >
            <span
              className={`flex h-8 w-8 sm:h-9 sm:w-9 shrink-0 items-center justify-center rounded-card border-2 text-on-accent shadow-card ${
                activeSubject === 'tntv1'
                  ? 'border-peach-strong bg-peach'
                  : activeGrade === 4
                    ? 'border-sky-strong bg-sky'
                    : 'border-mint-strong bg-mint'
              }`}
            >
              <GraduationCap className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="truncate font-display text-sm sm:text-base xl:text-lg font-bold text-ink">
              {activeSubject === 'tntv1' ? 'Trạng Nguyên Tiếng Việt 1' : GRADE_LABELS[activeGrade].appTitle}
            </span>
          </button>

          {/* Compact L1 | L4 pill on sm+ (Home page hosts full switcher for 390px mobile) */}
          {onChangeTrack ? (
            <TrackSwitcher
              size="sm"
              className="hidden sm:inline-flex"
              active={currentTrack(activeSubject, activeGrade)}
              onChange={onChangeTrack}
            />
          ) : (
          <div
            role="group"
            aria-label="Chuyển khối lớp"
            className="hidden sm:inline-flex shrink-0 items-center rounded-pill border-2 border-line bg-surface p-0.5"
          >
            {([1, 4] as Grade[]).map((g) => {
              const selected = activeGrade === g;
              return (
                <button
                  key={g}
                  type="button"
                  onClick={() => handleGradeClick(g)}
                  aria-pressed={selected}
                  aria-label={`Chuyển sang ${GRADE_LABELS[g].name}`}
                  className={`min-h-[32px] rounded-pill px-2.5 py-0.5 font-display text-xs font-bold whitespace-nowrap transition-colors ${
                    selected
                      ? g === 4
                        ? 'bg-sky text-on-accent'
                        : 'bg-mint text-on-accent'
                      : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {GRADE_LABELS[g].shortName}
                </button>
              );
            })}
          </div>
          )}
        </div>

        {/* Desktop navigation tabs */}
        <nav
          aria-label="Điều hướng chính"
          className="hidden lg:flex shrink-0 items-center gap-1"
        >
          {DESKTOP_NAV_ITEMS.map(({ tab, label, Icon }) => {
            const isActive = activeTab === tab;
            const showBadge = tab === 'mistakes' && dueMistakesCount > 0;

            return (
              <button
                key={tab}
                type="button"
                onClick={() => handleNav(tab)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative flex min-h-[40px] items-center gap-1.5 rounded-pill border-2 px-2.5 xl:px-3 py-1.5 font-display text-xs xl:text-sm font-bold whitespace-nowrap transition-tactile ${
                  isActive
                    ? activeGrade === 4
                      ? 'border-sky-strong bg-sky text-on-accent shadow-card'
                      : 'border-mint-strong bg-mint text-on-accent shadow-card'
                    : 'border-transparent bg-transparent text-ink-muted hover:bg-surface hover:text-ink'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{label}</span>
                {showBadge && (
                  <span
                    className={`inline-flex min-w-[20px] items-center justify-center rounded-pill px-1.5 py-0.5 font-num text-xs font-bold ${
                      isActive
                        ? 'bg-surface-elevated text-mint-strong'
                        : 'bg-peach text-on-accent'
                    }`}
                  >
                    {dueMistakesCount > 99 ? '99+' : dueMistakesCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right utilities */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          {/* Coins & Stars pill */}
          <button
            type="button"
            onClick={() => handleNav('rewards')}
            aria-label={`Đang có ${coins} xu và ${stars} sao`}
            className="flex min-h-[36px] sm:min-h-[38px] items-center gap-1.5 sm:gap-2 rounded-pill border-2 border-honey bg-honey-soft px-2 sm:px-2.5 py-1 font-num text-xs sm:text-sm font-bold text-honey-strong transition-tactile hover:bg-honey hover:text-ink"
          >
            <span className="inline-flex items-center gap-0.5 sm:gap-1">
              <Coins className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" aria-hidden="true" />
              <span>{coins}</span>
            </span>
            <span className="inline-flex items-center gap-0.5 sm:gap-1">
              <Star className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" aria-hidden="true" />
              <span>{stars}</span>
            </span>
          </button>

          {/* Sound toggle */}
          <button
            type="button"
            onClick={onToggleSound}
            aria-pressed={soundEnabled}
            aria-label={soundEnabled ? 'Tắt âm thanh hiệu ứng' : 'Bật âm thanh hiệu ứng'}
            title={soundEnabled ? 'Âm thanh: Đang bật' : 'Âm thanh: Đang tắt'}
            className={`flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-pill border-2 transition-tactile ${
              soundEnabled
                ? 'border-mint bg-mint-soft text-mint-strong hover:bg-mint hover:text-on-accent'
                : 'border-line bg-surface text-ink-muted hover:border-line-strong'
            }`}
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
            ) : (
              <VolumeX className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
            )}
          </button>

          {/* TTS toggle */}
          <button
            type="button"
            onClick={() => {
              playClick();
              onToggleTts();
            }}
            aria-pressed={ttsEnabled}
            aria-label={ttsEnabled ? 'Tắt giọng đọc đề bài' : 'Bật giọng đọc đề bài'}
            title={ttsEnabled ? 'Đọc đề: Đang bật' : 'Đọc đề: Đang tắt'}
            className={`flex h-9 w-9 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-pill border-2 transition-tactile ${
              ttsEnabled
                ? 'border-sky bg-sky-soft text-sky-strong hover:bg-sky hover:text-on-accent'
                : 'border-line bg-surface text-ink-muted hover:border-line-strong'
            }`}
          >
            <Headphones className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
          </button>

          {/* Discreet Parent Corner lock button */}
          <button
            type="button"
            onClick={() => handleNav('parent')}
            aria-current={activeTab === 'parent' ? 'page' : undefined}
            aria-label="Góc Phụ huynh"
            title="Góc Phụ huynh"
            className={`flex h-9 w-9 sm:h-10 sm:w-10 xl:w-auto xl:px-3 shrink-0 items-center justify-center gap-1.5 rounded-pill border-2 font-display text-xs xl:text-sm font-bold whitespace-nowrap transition-tactile ${
              activeTab === 'parent'
                ? 'border-ink bg-ink text-on-accent'
                : 'border-line bg-surface text-ink-muted hover:border-line-strong hover:text-ink'
            }`}
          >
            <Lock className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="hidden xl:inline">Phụ huynh</span>
          </button>
        </div>
      </div>
    </header>
  );
};

export default Header;
