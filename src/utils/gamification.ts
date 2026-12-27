import type { AccentToken } from '../contracts';
import type { AccessoryId, Level, MascotId, MedalTitle, PaperThemeId } from '../types';

export interface StickerDefinition {
  id: string;
  name: string;
  description: string;
  iconKey:
    | 'star_gold'
    | 'rocket'
    | 'rainbow'
    | 'trophy'
    | 'owl_scholar'
    | 'bunny_math'
    | 'bear_honey'
    | 'sunflower'
    | 'butterfly'
    | 'crown_gem'
    | 'medal_one'
    | 'paper_plane'
    | 'magic_wand'
    | 'diamond_heart';
  priceCoins: number;
  accent: AccentToken;
}

export const STICKERS: StickerDefinition[] = [
  {
    id: 'sticker_star_gold',
    name: 'Ngôi Sao Chăm Chỉ',
    description: 'Tặng bé làm bài thật đều đặn mỗi ngày.',
    iconKey: 'star_gold',
    priceCoins: 20,
    accent: 'honey',
  },
  {
    id: 'sticker_sunflower',
    name: 'Hoa Hướng Dương',
    description: 'Luôn rạng rỡ khi giải xong bài toán khó.',
    iconKey: 'sunflower',
    priceCoins: 25,
    accent: 'honey',
  },
  {
    id: 'sticker_butterfly',
    name: 'Bướm Nhỏ Ham Học',
    description: 'Nhẹ nhàng vượt qua từng câu đếm hình.',
    iconKey: 'butterfly',
    priceCoins: 25,
    accent: 'peach',
  },
  {
    id: 'sticker_paper_plane',
    name: 'Máy Bay Giấy',
    description: 'Tính nhẩm nhanh vèo như gió!',
    iconKey: 'paper_plane',
    priceCoins: 30,
    accent: 'sky',
  },
  {
    id: 'sticker_rainbow',
    name: 'Cầu Vồng Bảy Sắc',
    description: 'Phối màu thật đẹp cùng những dãy quy luật.',
    iconKey: 'rainbow',
    priceCoins: 35,
    accent: 'peach',
  },
  {
    id: 'sticker_bunny_math',
    name: 'Thỏ Bông Cà Rốt',
    description: 'Bạn thân của bé ở vòng Cấp Trường.',
    iconKey: 'bunny_math',
    priceCoins: 40,
    accent: 'mint',
  },
  {
    id: 'sticker_bear_honey',
    name: 'Gấu Nhỏ Hũ Mật',
    description: 'Bình tĩnh đọc kỹ từng chữ trong đề bài.',
    iconKey: 'bear_honey',
    priceCoins: 45,
    accent: 'honey',
  },
  {
    id: 'sticker_owl_scholar',
    name: 'Cú Mèo Thông Thái',
    description: 'Tinh mắt phát hiện mọi bẫy Violympic.',
    iconKey: 'owl_scholar',
    priceCoins: 50,
    accent: 'sky',
  },
  {
    id: 'sticker_rocket',
    name: 'Tên Lửa Siêu Tốc',
    description: 'Bứt phá ngoạn mục ở vòng thi thử.',
    iconKey: 'rocket',
    priceCoins: 55,
    accent: 'peach',
  },
  {
    id: 'sticker_magic_wand',
    name: 'Đũa Phép Số Học',
    description: 'Biến phép tính khó thành thật dễ hiểu.',
    iconKey: 'magic_wand',
    priceCoins: 60,
    accent: 'berry',
  },
  {
    id: 'sticker_medal_one',
    name: 'Huy Hiệu Số 1',
    description: 'Dành cho chiến binh Toán lớp 1 bản lĩnh.',
    iconKey: 'medal_one',
    priceCoins: 70,
    accent: 'mint',
  },
  {
    id: 'sticker_diamond_heart',
    name: 'Trái Tim Kiên Trì',
    description: 'Sửa hết lỗi sai, không ngại thử lại.',
    iconKey: 'diamond_heart',
    priceCoins: 75,
    accent: 'berry',
  },
  {
    id: 'sticker_trophy',
    name: 'Cúp Vàng Violympic',
    description: 'Phần thưởng sáng lấp lánh của nhà vô địch.',
    iconKey: 'trophy',
    priceCoins: 90,
    accent: 'honey',
  },
  {
    id: 'sticker_crown_gem',
    name: 'Vương Miện Trạng Nguyên',
    description: 'Báu vật quý nhất trong bộ sưu tập của bé!',
    iconKey: 'crown_gem',
    priceCoins: 120,
    accent: 'peach',
  },
];

export interface MascotDefinition {
  id: MascotId;
  name: string;
  title: string;
  greeting: string;
  accent: AccentToken;
}

export const MASCOTS: MascotDefinition[] = [
  {
    id: 'tho_bong',
    name: 'Thỏ Bông',
    title: 'Nhanh nhẹn & vui vẻ',
    greeting: 'Chào bé! Hôm nay mình cùng nhảy qua thật nhiều bài toán hay nhé!',
    accent: 'peach',
  },
  {
    id: 'cu_meo',
    name: 'Cú Mèo',
    title: 'Tinh mắt & cẩn thận',
    greeting: 'Cú Mèo sẽ giúp bé soi kỹ từng từ khóa để không sập bẫy đâu!',
    accent: 'sky',
  },
  {
    id: 'gau_nho',
    name: 'Gấu Nhỏ',
    title: 'Ấm áp & kiên trì',
    greeting: 'Sai một chút cũng không sao, Gấu Nhỏ học lại cùng bé nhé!',
    accent: 'honey',
  },
];

export interface AccessoryDefinition {
  id: AccessoryId;
  name: string;
  description: string;
  priceCoins: number;
}

export const ACCESSORIES: AccessoryDefinition[] = [
  {
    id: 'none',
    name: 'Mặc định',
    description: 'Vẻ ngoài tự nhiên đáng yêu.',
    priceCoins: 0,
  },
  {
    id: 'bow',
    name: 'Nơ Xinh',
    description: 'Chiếc nơ pastel nổi bật trên tai.',
    priceCoins: 30,
  },
  {
    id: 'glasses',
    name: 'Kính Bác Học',
    description: 'Đọc đề thật kỹ, không sót chi tiết nào.',
    priceCoins: 45,
  },
  {
    id: 'cape',
    name: 'Áo Choàng Siêu Nhân',
    description: 'Sẵn sàng chinh phục mọi vòng thi thử.',
    priceCoins: 65,
  },
  {
    id: 'crown',
    name: 'Vương Miện Vàng',
    description: 'Dành cho nhà vô địch nhí xuất sắc.',
    priceCoins: 90,
  },
];

export interface PaperThemeDefinition {
  id: PaperThemeId;
  name: string;
  description: string;
  priceCoins: number;
  previewToken: string;
}

export const PAPER_THEMES: PaperThemeDefinition[] = [
  {
    id: 'warm_cream',
    name: 'Giấy Kem Ấm',
    description: 'Màu giấy êm mắt, dịu nhẹ khi đọc bài.',
    priceCoins: 0,
    previewToken: 'var(--color-honey-soft)',
  },
  {
    id: 'mint_breeze',
    name: 'Gió Bạc Hà',
    description: 'Mát lành như khu vườn sáng sớm.',
    priceCoins: 40,
    previewToken: 'var(--color-mint-soft)',
  },
  {
    id: 'sky_cloud',
    name: 'Mây Trời Xanh',
    description: 'Nhẹ nhàng, thoáng đãng cho giờ học vui.',
    priceCoins: 40,
    previewToken: 'var(--color-sky-soft)',
  },
];

export const DAILY_MISSION_REWARD = {
  coins: 20,
  stars: 3,
} as const;

const LEVEL_MULTIPLIER: Record<Level, number> = {
  truong: 1,
  huyen: 1.2,
  tinh: 1.4,
  quoc_gia: 1.6,
};

export interface RewardSummary {
  coins: number;
  stars: number;
}

export function calculatePracticeReward(params: {
  correctCount: number;
  totalCount: number;
  level: Level;
  usedHintCount?: number;
}): RewardSummary {
  const { correctCount, totalCount, level, usedHintCount = 0 } = params;
  if (correctCount <= 0 || totalCount <= 0) {
    return { coins: 0, stars: 0 };
  }

  const ratio = correctCount / totalCount;
  const mult = LEVEL_MULTIPLIER[level];
  const baseCoins = Math.round(correctCount * 2 * mult);
  const perfectBonus = correctCount === totalCount && usedHintCount === 0 ? 5 : 0;
  const coins = Math.max(1, baseCoins + perfectBonus);

  let stars = 1;
  if (ratio >= 0.9) stars = 3;
  else if (ratio >= 0.65) stars = 2;

  return { coins, stars };
}

export function calculateExamReward(params: {
  totalScore: number;
  maxScore?: number;
  level: Level;
}): RewardSummary {
  const maxScore = params.maxScore ?? 300;
  const normalized = maxScore > 0 ? Math.max(0, Math.min(1, params.totalScore / maxScore)) : 0;
  const mult = LEVEL_MULTIPLIER[params.level];

  const coins = Math.max(5, Math.round((15 + normalized * 35) * mult));
  let stars = 1;
  if (normalized >= 0.9) stars = 5;
  else if (normalized >= 0.75) stars = 4;
  else if (normalized >= 0.55) stars = 3;
  else if (normalized >= 0.35) stars = 2;

  return { coins, stars };
}

export function calculateMedalTitle(totalScore: number, maxScore = 300): MedalTitle {
  const normalized = maxScore > 0 ? (totalScore / maxScore) * 300 : 0;
  if (normalized >= 270) return 'Huy Chương Vàng';
  if (normalized >= 220) return 'Huy Chương Bạc';
  if (normalized >= 160) return 'Huy Chương Đồng';
  return 'Kiện Tướng Nhí';
}
