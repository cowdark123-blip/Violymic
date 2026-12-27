import { Check, Coins, Lock, Palette, Sparkles, Star, Wand2 } from 'lucide-react';
import { Mascot } from '../components/Mascot';
import type { AccessoryId, GradeState, MascotId, PaperThemeId } from '../types';
import {
  ACCESSORIES,
  MASCOTS,
  PAPER_THEMES,
  STICKERS,
  type StickerDefinition,
} from '../utils/gamification';
import { playClick, playGift } from '../utils/sound';
import { fireGentleConfetti } from './extraPrefs';

export interface StickersPageProps {
  gradeState: GradeState;
  onUnlockSticker: (stickerId: string, priceCoins: number) => void;
  onSelectMascot: (mascotId: MascotId) => void;
  onUnlockOrSelectAccessory: (accessoryId: AccessoryId, priceCoins: number) => void;
  onUnlockOrSelectPaper: (paperId: PaperThemeId, priceCoins: number) => void;
}

function StickerSvgBadge({
  iconKey,
  label,
  unlocked,
}: {
  iconKey: StickerDefinition['iconKey'];
  label: string;
  unlocked: boolean;
}) {
  const opacityClass = unlocked ? 'opacity-100' : 'opacity-45';

  return (
    <svg
      viewBox="0 0 80 80"
      role="img"
      aria-label={label}
      className={`h-20 w-20 ${opacityClass}`}
    >
      {/* Soft badge backing */}
      <circle
        cx="40"
        cy="40"
        r="35"
        fill="var(--color-surface)"
        stroke="var(--color-line-strong)"
        strokeWidth="2.5"
      />

      {iconKey === 'star_gold' && (
        <polygon
          points="40,14 47,30 64,31 51,42 55,59 40,50 25,59 29,42 16,31 33,30"
          fill="var(--color-honey)"
          stroke="var(--color-ink)"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />
      )}

      {iconKey === 'sunflower' && (
        <g stroke="var(--color-ink)" strokeWidth="2.2">
          {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
            <ellipse
              key={deg}
              cx="40"
              cy="19"
              rx="6"
              ry="10"
              fill="var(--color-honey)"
              transform={`rotate(${deg} 40 40)`}
            />
          ))}
          <circle cx="40" cy="40" r="12" fill="var(--color-peach)" />
          <circle cx="36" cy="38" r="1.5" fill="var(--color-ink)" />
          <circle cx="44" cy="38" r="1.5" fill="var(--color-ink)" />
          <path d="M36 44 Q40 48 44 44" fill="none" strokeLinecap="round" />
        </g>
      )}

      {iconKey === 'butterfly' && (
        <g stroke="var(--color-ink)" strokeWidth="2.2">
          <ellipse cx="27" cy="33" rx="13" ry="11" fill="var(--color-peach)" />
          <ellipse cx="53" cy="33" rx="13" ry="11" fill="var(--color-peach)" />
          <ellipse cx="29" cy="49" rx="9" ry="8" fill="var(--color-honey)" />
          <ellipse cx="51" cy="49" rx="9" ry="8" fill="var(--color-honey)" />
          <rect x="37" y="25" width="6" height="30" rx="3" fill="var(--color-ink)" />
          <path d="M38 25 Q33 17 29 19" fill="none" strokeLinecap="round" />
          <path d="M42 25 Q47 17 51 19" fill="none" strokeLinecap="round" />
        </g>
      )}

      {iconKey === 'paper_plane' && (
        <g stroke="var(--color-ink)" strokeWidth="2.4" strokeLinejoin="round">
          <polygon points="15,42 64,20 48,60 36,46" fill="var(--color-sky)" />
          <polygon points="36,46 64,20 42,52" fill="var(--color-sky-soft)" />
        </g>
      )}

      {iconKey === 'rainbow' && (
        <g fill="none" strokeLinecap="round">
          <path d="M16 52 A24 24 0 0 1 64 52" stroke="var(--color-peach)" strokeWidth="6" />
          <path d="M22 52 A18 18 0 0 1 58 52" stroke="var(--color-honey)" strokeWidth="6" />
          <path d="M28 52 A12 12 0 0 1 52 52" stroke="var(--color-mint)" strokeWidth="6" />
          <circle cx="20" cy="54" r="6" fill="var(--color-surface-elevated)" stroke="var(--color-ink)" strokeWidth="2" />
          <circle cx="60" cy="54" r="6" fill="var(--color-surface-elevated)" stroke="var(--color-ink)" strokeWidth="2" />
        </g>
      )}

      {iconKey === 'bunny_math' && (
        <g stroke="var(--color-ink)" strokeWidth="2.2">
          <ellipse cx="32" cy="24" rx="5.5" ry="13" fill="var(--color-surface-elevated)" />
          <ellipse cx="48" cy="24" rx="5.5" ry="13" fill="var(--color-surface-elevated)" />
          <ellipse cx="32" cy="25" rx="2.5" ry="8" fill="var(--color-peach-soft)" stroke="none" />
          <ellipse cx="48" cy="25" rx="2.5" ry="8" fill="var(--color-peach-soft)" stroke="none" />
          <circle cx="40" cy="46" r="16" fill="var(--color-surface-elevated)" />
          <circle cx="34" cy="44" r="2" fill="var(--color-ink)" />
          <circle cx="46" cy="44" r="2" fill="var(--color-ink)" />
          <ellipse cx="40" cy="49" rx="3" ry="2" fill="var(--color-peach)" stroke="none" />
        </g>
      )}

      {iconKey === 'bear_honey' && (
        <g stroke="var(--color-ink)" strokeWidth="2.2">
          <circle cx="25" cy="28" r="7" fill="var(--color-honey)" />
          <circle cx="55" cy="28" r="7" fill="var(--color-honey)" />
          <circle cx="40" cy="44" r="17" fill="var(--color-honey)" />
          <ellipse cx="40" cy="49" rx="8" ry="6" fill="var(--color-honey-soft)" />
          <circle cx="34" cy="41" r="2" fill="var(--color-ink)" />
          <circle cx="46" cy="41" r="2" fill="var(--color-ink)" />
          <circle cx="40" cy="47" r="2.2" fill="var(--color-ink)" />
        </g>
      )}

      {iconKey === 'owl_scholar' && (
        <g stroke="var(--color-ink)" strokeWidth="2.2">
          <ellipse cx="40" cy="44" rx="17" ry="18" fill="var(--color-sky)" />
          <circle cx="33" cy="39" r="6.5" fill="var(--color-surface-elevated)" />
          <circle cx="47" cy="39" r="6.5" fill="var(--color-surface-elevated)" />
          <circle cx="33" cy="39" r="2.5" fill="var(--color-ink)" />
          <circle cx="47" cy="39" r="2.5" fill="var(--color-ink)" />
          <polygon points="40,43 36,48 44,48" fill="var(--color-honey)" />
          <polygon points="22,26 40,18 58,26 40,32" fill="var(--color-ink)" />
        </g>
      )}

      {iconKey === 'rocket' && (
        <g stroke="var(--color-ink)" strokeWidth="2.2" strokeLinejoin="round">
          <path d="M40 14 C50 24 52 38 48 52 L32 52 C28 38 30 24 40 14 Z" fill="var(--color-peach)" />
          <circle cx="40" cy="34" r="6" fill="var(--color-sky-soft)" />
          <polygon points="32,44 21,55 32,52" fill="var(--color-honey)" />
          <polygon points="48,44 59,55 48,52" fill="var(--color-honey)" />
          <polygon points="36,52 44,52 40,65" fill="var(--color-honey)" />
        </g>
      )}

      {iconKey === 'magic_wand' && (
        <g stroke="var(--color-ink)" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round">
          <line x1="20" y1="60" x2="46" y2="34" strokeWidth="5" stroke="var(--color-berry)" />
          <polygon
            points="51,16 54,25 63,26 56,32 58,41 51,36 44,41 46,32 39,26 48,25"
            fill="var(--color-honey)"
          />
        </g>
      )}

      {iconKey === 'medal_one' && (
        <g stroke="var(--color-ink)" strokeWidth="2.2" strokeLinejoin="round">
          <polygon points="28,16 36,16 40,34 32,34" fill="var(--color-peach)" />
          <polygon points="52,16 44,16 40,34 48,34" fill="var(--color-sky)" />
          <circle cx="40" cy="48" r="15" fill="var(--color-mint)" />
          <text
            x="40"
            y="54"
            textAnchor="middle"
            fontSize="18"
            fontWeight="700"
            fill="var(--color-on-accent)"
            stroke="none"
            style={{ fontFamily: 'var(--font-num)' }}
          >
            1
          </text>
        </g>
      )}

      {iconKey === 'diamond_heart' && (
        <path
          d="M40 61 C22 48 16 36 22 25 C27 17 36 19 40 27 C44 19 53 17 58 25 C64 36 58 48 40 61 Z"
          fill="var(--color-berry)"
          stroke="var(--color-ink)"
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
      )}

      {iconKey === 'trophy' && (
        <g stroke="var(--color-ink)" strokeWidth="2.2" strokeLinejoin="round">
          <path d="M25 22 H55 V35 C55 44 48 49 40 49 C32 49 25 44 25 35 Z" fill="var(--color-honey)" />
          <path d="M25 26 H18 C18 35 22 39 26 39" fill="none" />
          <path d="M55 26 H62 C62 35 58 39 54 39" fill="none" />
          <rect x="36" y="49" width="8" height="8" fill="var(--color-honey)" />
          <rect x="28" y="57" width="24" height="6" rx="2" fill="var(--color-peach)" />
        </g>
      )}

      {iconKey === 'crown_gem' && (
        <g stroke="var(--color-ink)" strokeWidth="2.3" strokeLinejoin="round">
          <polygon
            points="18,54 22,26 33,38 40,22 47,38 58,26 62,54"
            fill="var(--color-honey)"
          />
          <circle cx="40" cy="45" r="4" fill="var(--color-berry)" />
          <circle cx="28" cy="46" r="3" fill="var(--color-mint)" />
          <circle cx="52" cy="46" r="3" fill="var(--color-sky)" />
        </g>
      )}
    </svg>
  );
}

export function StickersPage({
  gradeState,
  onUnlockSticker,
  onSelectMascot,
  onUnlockOrSelectAccessory,
  onUnlockOrSelectPaper,
}: StickersPageProps) {
  const { progress, settings } = gradeState;

  const handleStickerUnlock = (sticker: StickerDefinition) => {
    if (progress.unlockedStickers.includes(sticker.id)) return;
    if (progress.coins < sticker.priceCoins) return;
    playGift();
    fireGentleConfetti(settings.reducedMotionOverride);
    onUnlockSticker(sticker.id, sticker.priceCoins);
  };

  const handleAccessoryClick = (accId: AccessoryId, priceCoins: number) => {
    const unlocked = progress.unlockedAccessories.includes(accId);
    if (!unlocked) {
      if (progress.coins < priceCoins) return;
      playGift();
      fireGentleConfetti(settings.reducedMotionOverride);
    } else {
      playClick();
    }
    onUnlockOrSelectAccessory(accId, priceCoins);
  };

  const handlePaperClick = (paperId: PaperThemeId, priceCoins: number) => {
    const unlocked = progress.unlockedPapers.includes(paperId);
    if (!unlocked) {
      if (progress.coins < priceCoins) return;
      playGift();
      fireGentleConfetti(settings.reducedMotionOverride);
    } else {
      playClick();
    }
    onUnlockOrSelectPaper(paperId, priceCoins);
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 pb-28 pt-6 md:pb-12">
      {/* Top Wallet & Active Companion Preview */}
      <section className="rounded-card border-2 border-honey-strong bg-honey-soft p-5 shadow-card sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Mascot
              mascotId={progress.selectedMascot}
              accessory={progress.selectedAccessory}
              mood="happy"
              size="md"
              className="shrink-0"
            />
            <div>
              <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
                Kho Sticker & Góc Sáng Tạo
              </h1>
              <p className="mt-1 text-sm text-ink-muted">
                Dùng xu bé kiếm được để mở khóa huy hiệu, phụ kiện dễ thương và tông màu giấy
                học tập!
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-2 rounded-card border-2 border-honey-strong bg-surface-elevated px-4 py-2.5">
              <Coins className="h-5 w-5 text-honey-strong" aria-hidden="true" />
              <span className="font-num text-xl font-bold text-ink">{progress.coins}</span>
              <span className="text-xs font-semibold text-ink-muted">xu</span>
            </div>
            <div className="inline-flex items-center gap-2 rounded-card border-2 border-peach bg-surface-elevated px-4 py-2.5">
              <Star
                className="h-5 w-5 fill-current text-peach-strong"
                aria-hidden="true"
              />
              <span className="font-num text-xl font-bold text-ink">{progress.stars}</span>
              <span className="text-xs font-semibold text-ink-muted">sao</span>
            </div>
          </div>
        </div>
      </section>

      {/* Section 1: Sticker Collection (14 Vector SVG Badges) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-peach-strong" aria-hidden="true" />
            <h2 className="font-display text-2xl font-bold text-ink">
              Bộ Sưu Tập Huy Hiệu Sticker
            </h2>
          </div>
          <span className="rounded-pill bg-surface px-3.5 py-1 font-num text-sm font-bold text-ink">
            Đã mở khóa {progress.unlockedStickers.length}/{STICKERS.length}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
          {STICKERS.map((sticker) => {
            const unlocked = progress.unlockedStickers.includes(sticker.id);
            const canAfford = progress.coins >= sticker.priceCoins;

            return (
              <div
                key={sticker.id}
                className={`flex flex-col items-center justify-between rounded-card border-2 p-4 text-center shadow-card ${
                  unlocked
                    ? 'border-mint bg-surface-elevated'
                    : 'border-line bg-surface'
                }`}
              >
                <div className="flex flex-col items-center">
                  <StickerSvgBadge
                    iconKey={sticker.iconKey}
                    label={sticker.name}
                    unlocked={unlocked}
                  />
                  <h3 className="mt-2.5 font-display text-base font-bold text-ink">
                    {sticker.name}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-ink-muted">
                    {sticker.description}
                  </p>
                </div>

                <div className="mt-4 w-full">
                  {unlocked ? (
                    <span className="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-pill bg-mint-soft px-3 py-1.5 text-xs font-bold text-mint-strong">
                      <Check className="h-4 w-4" aria-hidden="true" />
                      <span>Đã sưu tập</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={!canAfford}
                      onClick={() => handleStickerUnlock(sticker)}
                      className={`transition-tactile inline-flex min-h-[42px] w-full items-center justify-center gap-1.5 rounded-pill border-2 px-3 py-1.5 text-xs font-bold ${
                        canAfford
                          ? 'border-honey-strong bg-honey text-ink hover:-translate-y-0.5'
                          : 'cursor-not-allowed border-line bg-surface-elevated text-ink-muted'
                      }`}
                    >
                      {!canAfford && <Lock className="h-3.5 w-3.5" aria-hidden="true" />}
                      <span>Mở khóa</span>
                      <span className="font-num">({sticker.priceCoins} xu)</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 2: Companion Mascots & Accessories */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 3 Mascots */}
        <div className="space-y-4 lg:col-span-6">
          <div className="flex items-center gap-2">
            <Wand2 className="h-5 w-5 text-sky-strong" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-ink">
              Chọn Bạn Đồng Hành
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {MASCOTS.map((m) => {
              const selected = progress.selectedMascot === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    playClick();
                    onSelectMascot(m.id);
                  }}
                  aria-pressed={selected}
                  className={`transition-tactile flex flex-col items-center rounded-card border-2 p-4 text-center shadow-card ${
                    selected
                      ? 'border-mint-strong bg-mint-soft'
                      : 'border-line bg-surface-elevated hover:border-mint'
                  }`}
                >
                  <Mascot
                    mascotId={m.id}
                    accessory={progress.selectedAccessory}
                    mood={selected ? 'happy' : 'idle'}
                    size="sm"
                  />
                  <span className="mt-2 font-display text-base font-bold text-ink">
                    {m.name}
                  </span>
                  <span className="mt-0.5 text-xs text-ink-muted">{m.title}</span>
                  <span
                    className={`mt-3 rounded-pill px-3 py-1 text-xs font-bold ${
                      selected
                        ? 'bg-mint text-on-accent'
                        : 'bg-surface text-ink-muted'
                    }`}
                  >
                    {selected ? 'Đang chọn' : 'Chọn bạn'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Accessories */}
        <div className="space-y-4 lg:col-span-6">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-berry-strong" aria-hidden="true" />
            <h2 className="font-display text-xl font-bold text-ink">
              Phụ Kiện Cho Bạn Đồng Hành
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {ACCESSORIES.map((acc) => {
              const unlocked = progress.unlockedAccessories.includes(acc.id);
              const selected = progress.selectedAccessory === acc.id;
              const canAfford = progress.coins >= acc.priceCoins;

              return (
                <button
                  key={acc.id}
                  type="button"
                  disabled={!unlocked && !canAfford}
                  onClick={() => handleAccessoryClick(acc.id, acc.priceCoins)}
                  className={`transition-tactile flex min-h-[76px] items-center justify-between gap-3 rounded-card border-2 px-4 py-3 text-left ${
                    selected
                      ? 'border-berry-strong bg-berry-soft shadow-card'
                      : unlocked
                        ? 'border-line bg-surface-elevated hover:border-berry'
                        : canAfford
                          ? 'border-honey-strong bg-honey-soft hover:-translate-y-0.5'
                          : 'cursor-not-allowed border-line bg-surface opacity-70'
                  }`}
                >
                  <div>
                    <p className="font-display text-sm font-bold text-ink">{acc.name}</p>
                    <p className="mt-0.5 text-xs text-ink-muted">{acc.description}</p>
                  </div>
                  <span
                    className={`shrink-0 rounded-pill px-2.5 py-1 font-num text-xs font-bold ${
                      selected
                        ? 'bg-berry text-on-accent'
                        : unlocked
                          ? 'bg-surface text-ink'
                          : 'bg-surface-elevated text-honey-strong'
                    }`}
                  >
                    {selected ? 'Đang đeo' : unlocked ? 'Đeo ngay' : `${acc.priceCoins} xu`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 3: Soft Paper Themes */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <Palette className="h-5 w-5 text-mint-strong" aria-hidden="true" />
          <h2 className="font-display text-xl font-bold text-ink">
            Tông Màu Giấy Dịu Mắt
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          {PAPER_THEMES.map((theme) => {
            const unlocked = progress.unlockedPapers.includes(theme.id);
            const selected = progress.selectedPaper === theme.id;
            const canAfford = progress.coins >= theme.priceCoins;

            return (
              <button
                key={theme.id}
                type="button"
                disabled={!unlocked && !canAfford}
                onClick={() => handlePaperClick(theme.id, theme.priceCoins)}
                className={`transition-tactile flex items-center justify-between gap-4 rounded-card border-2 p-4 text-left shadow-card ${
                  selected
                    ? 'border-mint-strong bg-surface-elevated'
                    : unlocked
                      ? 'border-line bg-surface-elevated hover:border-mint'
                      : canAfford
                        ? 'border-honey-strong bg-surface-elevated hover:-translate-y-0.5'
                        : 'cursor-not-allowed border-line bg-surface opacity-75'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className="h-12 w-12 shrink-0 rounded-card border-2 border-line-strong"
                    style={{ backgroundColor: theme.previewToken }}
                    aria-hidden="true"
                  />
                  <div>
                    <p className="font-display text-base font-bold text-ink">
                      {theme.name}
                    </p>
                    <p className="mt-0.5 text-xs text-ink-muted">{theme.description}</p>
                  </div>
                </div>
                <span
                  className={`shrink-0 rounded-pill px-3 py-1 font-num text-xs font-bold ${
                    selected
                      ? 'bg-mint text-on-accent'
                      : unlocked
                        ? 'bg-surface text-ink'
                        : 'bg-honey-soft text-honey-strong'
                  }`}
                >
                  {selected
                    ? 'Đang dùng'
                    : unlocked
                      ? 'Áp dụng'
                      : `${theme.priceCoins} xu`}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
