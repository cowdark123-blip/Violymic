export type TntvOrigin = 'legacy' | 'tntv1_v8_bank' | 'generated';

export type TntvCategory =
  | 'am_van_cau_tao'
  | 'dien_khuyet_chinh_ta'
  | 'sap_xep_chu_cai_thanh_tu'
  | 'noi_ghep_cap'
  | 'phan_loai_sap_xep_nhom'
  | 'sap_xep_tu_thanh_cau'
  | 'dem_va_o_chu'
  | 'tu_vung_tranh_va_doc_hieu'
  | 'nhan_dien_chu_cai'
  | 'duoi_hinh_bat_chu';

export type TntvTopic =
  | 'gia_dinh'
  | 'dong_vat'
  | 'rau_cu_qua'
  | 'hoa'
  | 'do_dung_hoc_tap'
  | 'do_dung_bep'
  | 'nghe_nghiep'
  | 'tro_choi'
  | 'mon_an'
  | 'thien_nhien'
  | 'truong_hoc'
  | 'con_trung'
  | 'tong_hop';

export type TntvDifficulty = 1 | 2 | 3;

export type TntvFilterMode = 'all' | 'v8_exam' | 'by_category';

export interface TntvMcqPayload {
  kind: 'mcq';
  options: string[];
  iconKey?: string;
  passage?: {
    title?: string;
    lines: string[];
    isPoem?: boolean;
  };
  wordBox?: string[];
  highlightTarget?: string;
  letterShowcase?: {
    variant: 'egg' | 'shape_hint' | 'font_match';
    letter: string;
    hintLabel?: string;
    iconKey?: string;
  };
  maze?: {
    startLabel: string;
    targetRhyme: string;
    pathLabels: string[];
    decoyLabels: string[];
  };
  grid4x4?: {
    cells: string[][];
    targetChar: string;
  };
  wordSearch5x5?: {
    cells: string[][];
    themeLabel: string;
    foundWords: string[];
  };
  coloredTokens?: {
    text: string;
    toneColor: 'mint' | 'sky' | 'amber' | 'coral';
  }[];
  rebus?: {
    leftIcon: string;
    leftLabel?: string;
    rightIcon: string;
    rightLabel?: string;
    operator?: '+';
  };
}

export interface TntvMultiSelectPayload {
  kind: 'multi_select';
  options: {
    id: string;
    label: string;
    iconKey?: string;
  }[];
  targetHint?: string;
}

export interface TntvAnagramPayload {
  kind: 'anagram';
  /** Scrambled single-character NFC tokens (without spaces), guaranteed != answer order */
  letters: string[];
  /** Character length of each syllable in the answer (e.g. [3, 4] for "quả xoài") */
  wordLengths: number[];
  /** Always accompanied by a clear illustration icon */
  iconKey: string;
  topicHint?: string;
}

export interface TntvMatchItem {
  id: string;
  label: string;
  iconKey?: string;
  textStyle?: 'normal' | 'uppercase' | 'cursive';
}

export interface TntvMatchPairsPayload {
  kind: 'match_pairs';
  leftTitle?: string;
  rightTitle?: string;
  leftItems: TntvMatchItem[];
  rightItems: TntvMatchItem[];
}

export interface TntvClassifyBasketsPayload {
  kind: 'classify_baskets';
  baskets: {
    id: string;
    label: string;
  }[];
  items: {
    id: string;
    label: string;
    iconKey?: string;
  }[];
  /** Optional scene strip of iconKeys for "có trong cảnh / không có trong cảnh" */
  sceneIcons?: string[];
}

export interface TntvSortOrderPayload {
  kind: 'sort_order';
  items: {
    id: string;
    label: string;
    iconKey?: string;
  }[];
  directionLabel: string;
}

export interface TntvSentenceOrderPayload {
  kind: 'sentence_order';
  /** Shuffled word/phrase cards, guaranteed != canonical order */
  tokens: string[];
  iconKey?: string;
}

export type TntvPayload =
  | TntvMcqPayload
  | TntvMultiSelectPayload
  | TntvAnagramPayload
  | TntvMatchPairsPayload
  | TntvClassifyBasketsPayload
  | TntvSortOrderPayload
  | TntvSentenceOrderPayload;

export type TntvAnswer =
  | { kind: 'mcq'; value: string }
  | { kind: 'multi_select'; values: string[] }
  | { kind: 'anagram'; value: string }
  | { kind: 'match_pairs'; pairs: Record<string, string> }
  | { kind: 'classify_baskets'; mapping: Record<string, string> }
  | { kind: 'sort_order'; orderedIds: string[] }
  | { kind: 'sentence_order'; sentence: string; orderedTokens: string[] };

export interface TntvQuestion {
  id: string;
  origin: TntvOrigin;
  category: TntvCategory;
  subType: string;
  topic: TntvTopic;
  difficulty: TntvDifficulty;
  templateKey: string;
  targetUnits: string[];
  prompt: string;
  /** Optional custom text for manual TTS speaker button; never auto-read raw spelling answers */
  ttsPrompt?: string;
  /** True for isolated phonics/rhyme or spelling-fill questions where auto-TTS must stay off */
  disableAutoTts?: boolean;
  payload: TntvPayload;
  answer: TntvAnswer;
  explanation: string;
  fingerprint: string;
}

export interface TntvCategoryMeta {
  id: TntvCategory;
  title: string;
  shortTitle: string;
  description: string;
  targetWeight: number;
  baseExamCount: number;
}

export const TNTV_CATEGORY_ORDER: readonly TntvCategory[] = [
  'am_van_cau_tao',
  'dien_khuyet_chinh_ta',
  'sap_xep_chu_cai_thanh_tu',
  'noi_ghep_cap',
  'phan_loai_sap_xep_nhom',
  'sap_xep_tu_thanh_cau',
  'dem_va_o_chu',
  'tu_vung_tranh_va_doc_hieu',
  'nhan_dien_chu_cai',
  'duoi_hinh_bat_chu',
] as const;

export const TNTV_CATEGORIES: Record<TntvCategory, TntvCategoryMeta> = {
  am_van_cau_tao: {
    id: 'am_van_cau_tao',
    title: 'Âm, vần & cấu tạo tiếng',
    shortTitle: 'Âm & Vần',
    description: 'Tìm âm đầu, vần chung, vần không xuất hiện, ghép tiếng và mê cung vần',
    targetWeight: 0.27,
    baseExamCount: 8,
  },
  dien_khuyet_chinh_ta: {
    id: 'dien_khuyet_chinh_ta',
    title: 'Điền khuyết & Chính tả',
    shortTitle: 'Chính tả',
    description: 'Điền c/k, g/gh, ng/ngh, tr/ch, l/n, s/x, r/d/gi, vần có dấu và sửa lỗi sai',
    targetWeight: 0.24,
    baseExamCount: 7,
  },
  sap_xep_chu_cai_thanh_tu: {
    id: 'sap_xep_chu_cai_thanh_tu',
    title: 'Sắp xếp chữ cái thành từ',
    shortTitle: 'Ghép chữ',
    description: 'Chạm xếp các chữ cái xáo trộn thành tên hoa, quả, con vật, đồ vật',
    targetWeight: 0.11,
    baseExamCount: 3,
  },
  noi_ghep_cap: {
    id: 'noi_ghep_cap',
    title: 'Nối ghép cặp tương ứng',
    shortTitle: 'Nối cặp',
    description: 'Chạm nối tiếng thành từ, nối hình với tên/vần hoặc nối hai vế câu',
    targetWeight: 0.09,
    baseExamCount: 3,
  },
  phan_loai_sap_xep_nhom: {
    id: 'phan_loai_sap_xep_nhom',
    title: 'Phân loại & Xếp bảng chữ cái',
    shortTitle: 'Phân loại',
    description: 'Xếp từ vào 2–3 giỏ theo vần/chủ đề và sắp xếp chuẩn 29 chữ cái Tiếng Việt',
    targetWeight: 0.085,
    baseExamCount: 2,
  },
  sap_xep_tu_thanh_cau: {
    id: 'sap_xep_tu_thanh_cau',
    title: 'Sắp xếp từ thành câu',
    shortTitle: 'Xếp câu',
    description: 'Chạm sắp xếp các thẻ từ thành câu hoàn chỉnh, đúng chính tả',
    targetWeight: 0.06,
    baseExamCount: 2,
  },
  dem_va_o_chu: {
    id: 'dem_va_o_chu',
    title: 'Đếm từ & Ô chữ',
    shortTitle: 'Đếm & Ô chữ',
    description: 'Đếm từ theo chủ đề, ma trận chữ 4×4, khung vần và ô chữ lưới 5×5',
    targetWeight: 0.05,
    baseExamCount: 1,
  },
  tu_vung_tranh_va_doc_hieu: {
    id: 'tu_vung_tranh_va_doc_hieu',
    title: 'Từ vựng tranh & Đọc hiểu',
    shortTitle: 'Đọc hiểu',
    description: 'Chọn từ đúng theo tranh và đọc hiểu thơ, đoạn văn ngắn lớp 1',
    targetWeight: 0.04,
    baseExamCount: 1,
  },
  nhan_dien_chu_cai: {
    id: 'nhan_dien_chu_cai',
    title: 'Nhận diện chữ cái',
    shortTitle: 'Chữ cái',
    description: 'Trứng nở chữ, hình gợi dáng chữ và nối chữ in thường – in hoa – chữ viết',
    targetWeight: 0.03,
    baseExamCount: 1,
  },
  duoi_hinh_bat_chu: {
    id: 'duoi_hinh_bat_chu',
    title: 'Đuổi hình bắt chữ',
    shortTitle: 'Đuổi hình',
    description: 'Nhìn hai hình ảnh ghép lại đoán từ quen thuộc lớp 1',
    targetWeight: 0.025,
    baseExamCount: 1,
  },
};

export interface TntvRecentHistory {
  ids: string[];
  templateKeys: string[];
  targetUnits: string[];
}

export interface TntvCategoryStat {
  category: TntvCategory;
  attempted: number;
  correct: number;
  lastPracticedAt: number | null;
}

export interface TntvMistakeRecord {
  id: string;
  question: TntvQuestion;
  wrongCount: number;
  lastWrongAt: number;
  resolved: boolean;
}

export interface TntvExamResult {
  id: string;
  completedAt: number;
  mode: TntvFilterMode;
  score: number;
  maxScore: number;
  correctCount: number;
  totalCount: number;
  durationSeconds: number;
  categoryBreakdown: Partial<Record<TntvCategory, { correct: number; total: number }>>;
}

export interface TntvState {
  schemaVersion: 1;
  recentHistory: TntvRecentHistory;
  statsByCategory: Record<TntvCategory, TntvCategoryStat>;
  examHistory: TntvExamResult[];
  mistakes: TntvMistakeRecord[];
  totalAnswered: number;
  totalCorrect: number;
  examMinutes: 20 | 30;
  /** Rotating index (0, 1, 2) for the 30th flexible slot among categories 5 / 7 / 8 */
  flexSlotCursor: number;
  updatedAt: number;
}
