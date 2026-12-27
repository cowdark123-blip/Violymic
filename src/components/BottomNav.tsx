import React from 'react';
import { BookOpen, Home, RotateCcw, Sparkles, Trophy } from 'lucide-react';
import type { BottomNavProps } from '../contracts';
import type { NavTab } from '../types';
import { playClick } from '../utils/sound';

interface MobileNavItem {
  tab: NavTab;
  label: string;
  Icon: React.FC<{ className?: string }>;
}

const MOBILE_NAV_ITEMS: MobileNavItem[] = [
  { tab: 'home', label: 'Trang chủ', Icon: Home },
  { tab: 'exam', label: 'Thi thử', Icon: Trophy },
  { tab: 'practice', label: 'Luyện tập', Icon: BookOpen },
  { tab: 'mistakes', label: 'Ôn lỗi sai', Icon: RotateCcw },
  { tab: 'rewards', label: 'Sticker', Icon: Sparkles },
];

export const BottomNav: React.FC<BottomNavProps> = ({
  activeTab,
  dueMistakesCount,
  onNavigate,
}) => {
  return (
    <nav
      aria-label="Thanh điều hướng dưới"
      className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-line bg-paper/95 backdrop-blur-sm lg:hidden no-print"
    >
      <div className="mx-auto grid max-w-xl grid-cols-5 gap-1 px-1.5 py-1.5">
        {MOBILE_NAV_ITEMS.map(({ tab, label, Icon }) => {
          const isActive = activeTab === tab;
          const showBadge = tab === 'mistakes' && dueMistakesCount > 0;

          return (
            <button
              key={tab}
              type="button"
              onClick={() => {
                playClick();
                onNavigate(tab);
              }}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-h-[56px] flex-col items-center justify-center gap-1 rounded-card px-1 py-1.5 transition-tactile ${
                isActive
                  ? 'bg-mint-soft text-mint-strong'
                  : 'text-ink-muted hover:bg-surface hover:text-ink'
              }`}
            >
              <span className="relative flex items-center justify-center">
                <Icon className="h-5 w-5" aria-hidden="true" />
                {showBadge && (
                  <span className="absolute -right-3 -top-2 flex min-w-[18px] items-center justify-center rounded-pill bg-peach px-1 font-num text-[10px] font-bold leading-4 text-on-accent">
                    {dueMistakesCount > 99 ? '99+' : dueMistakesCount}
                  </span>
                )}
              </span>
              <span className="whitespace-nowrap font-display text-[11px] sm:text-xs font-bold leading-none">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};

export default BottomNav;
