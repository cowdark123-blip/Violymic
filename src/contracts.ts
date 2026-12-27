import type {
  AccessoryId,
  AppState,
  Level,
  MascotId,
  MascotMood,
  MatchingGameSet,
  MatchingPair,
  MockExamConfig,
  MockExamResult,
  MockExamRoundResult,
  NavTab,
  Question,
  Semester,
  SortingGameSet,
  SortingItem,
  TopicId,
  TrapTag,
  VisualPayload,
} from './types';

export type AccentToken = 'mint' | 'honey' | 'peach' | 'sky' | 'berry';

export interface TopicMeta {
  id: TopicId;
  title: string;
  shortTitle: string;
  description: string;
  semesterSupport: Semester[];
  accent: AccentToken;
  iconName: string;
  sampleTrapTags: TrapTag[];
}

export const TOPIC_META: Record<TopicId, TopicMeta> = {
  1: {
    id: 1,
    title: 'Số học & Cấu tạo số (0–100)',
    shortTitle: 'Số học & Cấu tạo số',
    description: 'Đếm số lượng, cấu tạo chục - đơn vị, đọc viết số, số liền trước/sau và lập số có 2 chữ số.',
    semesterSupport: ['hk1', 'hk2', 'all'],
    accent: 'mint',
    iconName: 'Hash',
    sampleTrapTags: ['so_0_hang_chuc', 'lien_truoc_bieu_thuc', 'o_giua_vs_tu_den'],
  },
  2: {
    id: 2,
    title: 'Tính toán & Tìm số/dấu còn thiếu',
    shortTitle: 'Tính toán & Điền số',
    description: 'Cộng trừ trong phạm vi 10, 20, 100, phép tính hai bước và tìm số hoặc dấu thích hợp.',
    semesterSupport: ['hk1', 'hk2', 'all'],
    accent: 'peach',
    iconName: 'Calculator',
    sampleTrapTags: ['lien_truoc_bieu_thuc', 'nham_them_bot', 'bat_dang_thuc'],
  },
  3: {
    id: 3,
    title: 'So sánh & Sắp xếp biểu thức',
    shortTitle: 'So sánh & Sắp xếp',
    description: 'So sánh hai biểu thức, điền dấu >, <, =, tìm số lớn nhất/bé nhất và sắp xếp tăng/giảm dần.',
    semesterSupport: ['hk1', 'hk2', 'all'],
    accent: 'sky',
    iconName: 'ArrowUpDown',
    sampleTrapTags: ['nham_tang_giam', 'bat_dang_thuc', 'o_giua_vs_tu_den'],
  },
  4: {
    id: 4,
    title: 'Hình học & Không gian trực quan',
    shortTitle: 'Hình học & Khối 3D',
    description: 'Nhận biết hình phẳng, đếm hình ghép, đếm đoạn thẳng, khối lập phương 3D và vị trí không gian.',
    semesterSupport: ['hk1', 'hk2', 'all'],
    accent: 'honey',
    iconName: 'Shapes',
    sampleTrapTags: ['dem_thieu_hinh', 'dem_khoi_3d', 'khong_phai_phu_dinh'],
  },
  5: {
    id: 5,
    title: 'Đo lường, Thước kẻ & Thời gian',
    shortTitle: 'Đo lường & Thời gian',
    description: 'Đo độ dài cm trên thước kẻ (kể cả lệch vạch 0), xem đồng hồ giờ đúng và lịch thứ ngày.',
    semesterSupport: ['hk2', 'all'],
    accent: 'berry',
    iconName: 'Ruler',
    sampleTrapTags: ['sai_thuoc_ke', 'thieu_don_vi_cm'],
  },
  6: {
    id: 6,
    title: 'Toán có lời văn ngắn',
    shortTitle: 'Toán lời văn',
    description: 'Giải toán thêm - bớt, nhiều hơn - ít hơn, cho - nhận, xếp hàng và bài toán tuổi cơ bản.',
    semesterSupport: ['hk1', 'hk2', 'all'],
    accent: 'mint',
    iconName: 'BookOpen',
    sampleTrapTags: ['nham_them_bot', 'quen_tru_1_xep_hang', 'tuoi_khong_doi'],
  },
  7: {
    id: 7,
    title: 'Quy luật dãy số & Hình ảnh (Tư duy IQ)',
    shortTitle: 'Quy luật & Tư duy IQ',
    description: 'Tìm quy luật dãy số tăng/giảm/nhảy cách, hình lặp, kim tự tháp số và cân thăng bằng logic.',
    semesterSupport: ['hk1', 'hk2', 'all'],
    accent: 'sky',
    iconName: 'Sparkles',
    sampleTrapTags: ['quy_luat_nguoc', 'nham_tang_giam'],
  },
  8: {
    id: 8,
    title: 'Chống sai sót (Ôn tập câu dễ nhầm)',
    shortTitle: 'Chống bẫy đề thi',
    description: 'Luyện riêng các dạng bẫy kinh điển Violympic: thước lệch 0, phủ định, xếp hàng, tuổi và bất đẳng thức.',
    semesterSupport: ['hk1', 'hk2', 'all'],
    accent: 'peach',
    iconName: 'ShieldAlert',
    sampleTrapTags: ['khong_phai_phu_dinh', 'sai_thuoc_ke', 'quen_tru_1_xep_hang', 'so_0_hang_chuc'],
  },
};

export const LEVEL_LABELS: Record<Level, { name: string; badge: string; description: string }> = {
  truong: {
    name: 'Cấp Trường',
    badge: 'Khởi động',
    description: 'Câu hỏi cơ bản, trực quan, làm quen nhịp thi Violympic.',
  },
  huyen: {
    name: 'Cấp Huyện',
    badge: 'Tăng tốc',
    description: 'Thêm câu hỏi hai bước tính và các bẫy đọc đề nhẹ.',
  },
  tinh: {
    name: 'Cấp Tỉnh',
    badge: 'Bứt phá',
    description: 'Thử thách đếm hình ghép, thước kẻ lệch 0 và logic cân bằng.',
  },
  quoc_gia: {
    name: 'Cấp Quốc Gia',
    badge: 'Đỉnh cao',
    description: 'Tổng hợp bẫy tư duy nâng cao, xếp hàng, tuổi và quy luật ngược.',
  },
};

export const SEMESTER_LABELS: Record<Semester, string> = {
  hk1: 'Học kì 1',
  hk2: 'Học kì 2',
  all: 'Cả năm',
};

export const TRAP_LABELS: Record<TrapTag, string> = {
  nham_tang_giam: 'Nhầm chiều tăng dần / giảm dần',
  sai_thuoc_ke: 'Đọc nhầm đầu thước kẻ (không bắt đầu từ 0 cm)',
  dem_thieu_hinh: 'Đếm thiếu hình ghép (tam giác, đoạn thẳng, ô vuông)',
  so_0_hang_chuc: 'Đặt số 0 ở hàng chục khi lập số có 2 chữ số',
  o_giua_vs_tu_den: 'Nhầm "ở giữa hai số" với "từ số A đến số B"',
  quen_tru_1_xep_hang: 'Quên cộng hoặc trừ bản thân trong bài toán xếp hàng',
  thieu_don_vi_cm: 'Nhầm đơn vị đo độ dài (cm)',
  tuoi_khong_doi: 'Quên hiệu số tuổi không đổi / cả hai cùng tăng tuổi',
  lien_truoc_bieu_thuc: 'Quên tính giá trị biểu thức trước khi tìm số liền trước/sau',
  bat_dang_thuc: 'Nhầm dấu so sánh trong bất đẳng thức (lớn nhất / bé nhất)',
  nham_them_bot: 'Nhầm từ khóa thêm - bớt hoặc cho - nhận',
  khong_phai_phu_dinh: 'Bỏ sót từ phủ định "KHÔNG phải" trong đề bài',
  quy_luat_nguoc: 'Chưa nhận ra quy luật giảm dần hoặc nhảy cách',
  dem_khoi_3d: 'Quên đếm khối lập phương bị che khuất phía sau',
};

export interface GeneratorOptions {
  semester: Semester;
  level: Level;
  topic?: TopicId;
  count?: number;
  seed?: number;
  allowCarryOver10?: boolean;
  highlightKeywords?: boolean;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export interface GeneratorModuleContract {
  numberToVietnamese: (n: number) => string;
  generateTopicQuestion: (topic: TopicId, options: GeneratorOptions) => Question;
  generatePracticeSet: (options: GeneratorOptions & { count: number }) => Question[];
  generateMatchingSet: (options: GeneratorOptions) => MatchingGameSet;
  generateSortingGrid: (options: GeneratorOptions) => SortingGameSet;
  generateAdventureSet: (options: GeneratorOptions) => Question[];
  generateTreasureSet: (options: GeneratorOptions) => Question[];
  generateMixedFinalSet: (options: GeneratorOptions) => Question[];
  generateWorksheet: (config: WorksheetConfig, allowCarryOver10?: boolean) => Question[];
  createMistakeQuestionFromPair: (
    pair: MatchingPair,
    wrongCardDisplay: string,
    semester: Semester,
    level: Level,
  ) => Question;
  createMistakeQuestionFromSorting: (
    expectedItem: SortingItem,
    clickedItem: SortingItem,
    direction: 'asc' | 'desc',
    semester: Semester,
    level: Level,
  ) => Question;
  validateQuestion: (q: Question, opts?: { allowCarryOver10?: boolean }) => ValidationResult;
  validateMatchingSet: (set: MatchingGameSet) => ValidationResult;
  validateSortingSet: (set: SortingGameSet) => ValidationResult;
}

export interface WorksheetConfig {
  title: string;
  studentName: string;
  semester: Semester;
  level: Level;
  topics: TopicId[];
  questionCount: number;
  includeAnswerKey: boolean;
  includeVisuals: boolean;
}

export interface VisualRendererProps {
  payload: VisualPayload;
  className?: string;
  interactive?: boolean;
  showAnswer?: boolean;
  compact?: boolean;
  explainMode?: boolean;
}

export interface MascotProps {
  mascotId: MascotId;
  mood?: MascotMood;
  accessory?: AccessoryId;
  message?: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export interface NumberPadProps {
  value: string;
  maxLength?: number;
  unit?: string;
  disabled?: boolean;
  onChange: (nextValue: string) => void;
  onSubmit: () => void;
  submitLabel?: string;
}

export interface ExplanationModalProps {
  open: boolean;
  question: Question;
  userAnswer: string;
  isCorrect: boolean;
  onClose: () => void;
  onNext?: () => void;
  nextLabel?: string;
  ttsEnabled?: boolean;
}

export interface QuestionCardProps {
  question: Question;
  questionIndex?: number;
  totalQuestions?: number;
  selectedAnswer: string;
  submitted?: boolean;
  isCorrect?: boolean | null;
  showHint?: boolean;
  allowHints?: boolean;
  highlightKeywords?: boolean;
  ttsEnabled?: boolean;
  onAnswerChange: (answer: string) => void;
  onSubmit: (answer: string) => void;
  onToggleHint?: () => void;
  onSpeakPrompt?: (text: string) => void;
}

export interface HeaderProps {
  appState: AppState;
  activeTab: NavTab;
  onNavigate: (tab: NavTab) => void;
  onToggleSound: () => void;
  onToggleTts: () => void;
}

export interface BottomNavProps {
  activeTab: NavTab;
  dueMistakesCount: number;
  onNavigate: (tab: NavTab) => void;
}

export interface PrintViewProps {
  config: WorksheetConfig;
  questions: Question[];
  onClose: () => void;
}

export interface GameRoundOutcome {
  score: number;
  maxScore: 100;
  correctCount: number;
  totalCount: number;
  elapsedSeconds: number;
  mistakes: Array<{
    question: Question;
    wrongAnswer: string;
  }>;
}

export interface MatchingPairsGameProps {
  gameSet: MatchingGameSet;
  level: Level;
  semester: Semester;
  mode: 'practice' | 'exam';
  maxMistakes?: number;
  ttsEnabled?: boolean;
  onComplete: (outcome: GameRoundOutcome) => void;
  onMistake?: (question: Question, wrongAnswer: string) => void;
}

export interface SortingGridGameProps {
  gameSet: SortingGameSet;
  level: Level;
  semester: Semester;
  mode: 'practice' | 'exam';
  maxMistakes?: number;
  ttsEnabled?: boolean;
  onComplete: (outcome: GameRoundOutcome) => void;
  onMistake?: (question: Question, wrongAnswer: string) => void;
}

export interface AdventureClimbGameProps {
  questions: Question[];
  level: Level;
  semester: Semester;
  mode: 'practice' | 'exam';
  ttsEnabled?: boolean;
  mascotId?: MascotId;
  onComplete: (outcome: GameRoundOutcome) => void;
  onMistake?: (question: Question, wrongAnswer: string) => void;
}

export interface TreasureFillGameProps {
  questions: Question[];
  level: Level;
  semester: Semester;
  mode: 'practice' | 'exam';
  ttsEnabled?: boolean;
  onComplete: (outcome: GameRoundOutcome) => void;
  onMistake?: (question: Question, wrongAnswer: string) => void;
}

export interface MockExamEngineProps {
  config: MockExamConfig;
  appState: AppState;
  onRoundComplete?: (result: MockExamRoundResult) => void;
  onExamComplete: (result: MockExamResult) => void;
  onExit: () => void;
}
