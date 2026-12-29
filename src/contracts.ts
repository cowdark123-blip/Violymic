import type {
  AccessoryId,
  AnswerType,
  Grade,
  GradeState,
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
  RecentQuestionHistory,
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

export const GRADE_LABELS: Record<
  Grade,
  { name: string; shortName: string; appTitle: string; tagline: string }
> = {
  1: {
    name: 'Lớp 1',
    shortName: 'L1',
    appTitle: 'Violympic Toán 1',
    tagline: 'Ôn luyện Toán lớp 1 GDPT 2018 trực quan, rèn phản xạ tính nhanh.',
  },
  4: {
    name: 'Lớp 4',
    shortName: 'L4',
    appTitle: 'Violympic Toán 4',
    tagline: 'Chinh phục lớp triệu, phân số, hình học, biểu đồ và bẫy Violympic lớp 4.',
  },
};

export const TOPIC_META_GRADE_1: Record<TopicId, TopicMeta> = {
  1: {
    id: 1,
    title: 'Số học & Cấu tạo số (0–100)',
    shortTitle: 'Số học & Cấu tạo số',
    description: 'Đọc viết số, đếm hình, tách chục - đơn vị, số liền trước/sau và ghép thẻ số.',
    semesterSupport: ['hk1', 'hk2', 'all'],
    accent: 'mint',
    iconName: 'Hash',
    sampleTrapTags: ['so_0_hang_chuc', 'lien_truoc_bieu_thuc', 'o_giua_vs_tu_den'],
  },
  2: {
    id: 2,
    title: 'Tính toán & Tìm số/dấu còn thiếu',
    shortTitle: 'Tính toán & Điền số',
    description: 'Cộng trừ không nhớ phạm vi 10, 20, 100; phép tính chuỗi; điền số, điền dấu và bất đẳng thức.',
    semesterSupport: ['hk1', 'hk2', 'all'],
    accent: 'peach',
    iconName: 'Calculator',
    sampleTrapTags: ['bat_dang_thuc', 'lien_truoc_bieu_thuc', 'nham_them_bot'],
  },
  3: {
    id: 3,
    title: 'So sánh & Sắp xếp biểu thức',
    shortTitle: 'So sánh & Sắp xếp',
    description: 'So sánh hai vế biểu thức, tìm kết quả lớn nhất/bé nhất và sắp xếp tăng dần, giảm dần.',
    semesterSupport: ['hk1', 'hk2', 'all'],
    accent: 'sky',
    iconName: 'ArrowUpDown',
    sampleTrapTags: ['nham_tang_giam', 'bat_dang_thuc'],
  },
  4: {
    id: 4,
    title: 'Hình học & Không gian trực quan',
    shortTitle: 'Hình học & Khối 3D',
    description: 'Nhận diện hình phẳng, vị trí trái-phải-trên-dưới, đếm hình ghép và đếm khối lập phương 3D.',
    semesterSupport: ['hk1', 'hk2', 'all'],
    accent: 'honey',
    iconName: 'Boxes',
    sampleTrapTags: ['dem_thieu_hinh', 'dem_khoi_3d', 'khong_phai_phu_dinh'],
  },
  5: {
    id: 5,
    title: 'Đo lường, Thước kẻ & Thời gian',
    shortTitle: 'Đo lường & Thời gian',
    description: 'Cân bập bênh, đọc thước kẻ cm (kể cả lệch vạch 0), xem đồng hồ giờ đúng và thứ ngày trong tuần.',
    semesterSupport: ['hk2', 'all'],
    accent: 'berry',
    iconName: 'Ruler',
    sampleTrapTags: ['sai_thuoc_ke', 'thieu_don_vi_cm'],
  },
  6: {
    id: 6,
    title: 'Toán có lời văn ngắn',
    shortTitle: 'Toán lời văn',
    description: 'Bài toán thêm bớt, tìm tổng/còn lại, nhiều hơn/ít hơn, bài toán xếp hàng và bài toán tuổi.',
    semesterSupport: ['hk1', 'hk2', 'all'],
    accent: 'mint',
    iconName: 'BookOpen',
    sampleTrapTags: ['nham_them_bot', 'quen_tru_1_xep_hang', 'tuoi_khong_doi'],
  },
  7: {
    id: 7,
    title: 'Quy luật dãy số & Hình ảnh (Tư duy IQ)',
    shortTitle: 'Quy luật & Tư duy IQ',
    description: 'Dãy số cách đều tiến/lùi, dãy hình lặp lại, tìm khác loại, tháp số cộng và suy luận 3 bạn.',
    semesterSupport: ['hk1', 'hk2', 'all'],
    accent: 'sky',
    iconName: 'Sparkles',
    sampleTrapTags: ['quy_luat_nguoc', 'nham_tang_giam'],
  },
  8: {
    id: 8,
    title: 'Chống sai sót (Ôn tập câu dễ nhầm)',
    shortTitle: 'Chống bẫy đề thi',
    description: 'Tổng hợp chuyên sâu các câu bẫy ngữ nghĩa: không phải, ít hơn, số 0 hàng chục, thước lệch 0, xếp hàng.',
    semesterSupport: ['hk1', 'hk2', 'all'],
    accent: 'peach',
    iconName: 'ShieldAlert',
    sampleTrapTags: ['khong_phai_phu_dinh', 'sai_thuoc_ke', 'so_0_hang_chuc', 'quen_tru_1_xep_hang'],
  },
};

export const TOPIC_META_GRADE_4: Record<TopicId, TopicMeta> = {
  1: {
    id: 1,
    title: 'Số tự nhiên & Lớp triệu',
    shortTitle: 'Số lớn & Lớp triệu',
    description: 'Đọc viết số đến lớp triệu, giá trị chữ số theo hàng - lớp, làm tròn và ghép số có chữ số 0.',
    semesterSupport: ['hk1', 'hk2', 'all'],
    accent: 'mint',
    iconName: 'Hash',
    sampleTrapTags: ['gia_tri_chu_so_hang_lop', 'so_0_hang_chuc'],
  },
  2: {
    id: 2,
    title: 'Bốn phép tính, Tính nhanh & Biểu thức',
    shortTitle: 'Tính nhanh & Biểu thức',
    description: 'Thứ tự phép tính, biểu thức chứa chữ, tìm x, tính nhanh hợp lý và phép chia có dư.',
    semesterSupport: ['hk1', 'hk2', 'all'],
    accent: 'peach',
    iconName: 'Calculator',
    sampleTrapTags: ['thu_tu_phep_tinh', 'chia_co_du_lam_tron_len', 'so_bi_chia_lon_nhat'],
  },
  3: {
    id: 3,
    title: 'Phân số (Rút gọn, So sánh & Phép tính)',
    shortTitle: 'Phân số',
    description: 'Mô hình phân số, rút gọn tối giản, quy đồng, so sánh, cộng trừ nhân chia và tìm phân số của một số.',
    semesterSupport: ['hk2', 'all'],
    accent: 'sky',
    iconName: 'PieChart',
    sampleTrapTags: ['phan_so_cung_tu', 'phan_so_chua_toi_gian', 'phan_so_phan_con_lai'],
  },
  4: {
    id: 4,
    title: 'Hình học, Góc & Chu vi – Diện tích',
    shortTitle: 'Hình học & Góc',
    description: 'Góc nhọn/vuông/tù/bẹt, thước đo góc, song song - vuông góc, diện tích hình bình hành, hình thoi, hình ghép.',
    semesterSupport: ['hk1', 'hk2', 'all'],
    accent: 'honey',
    iconName: 'Compass',
    sampleTrapTags: ['quen_chia_2_chu_vi', 'don_vi_dien_tich_100', 'dem_thieu_hinh'],
  },
  5: {
    id: 5,
    title: 'Đo lường, Thế kỉ & Thống kê – Xác suất',
    shortTitle: 'Đo lường & Biểu đồ',
    description: 'Đổi đơn vị khối lượng - thời gian - diện tích, thế kỉ La Mã, đọc biểu đồ cột và khả năng xảy ra.',
    semesterSupport: ['hk1', 'hk2', 'all'],
    accent: 'berry',
    iconName: 'BarChart3',
    sampleTrapTags: ['nam_tron_tram_the_ki', 'don_vi_dien_tich_100'],
  },
  6: {
    id: 6,
    title: 'Toán lời văn điển hình lớp 4',
    shortTitle: 'Toán lời văn',
    description: 'Tổng - Hiệu (ẩn tổng, ẩn hiệu), Trung bình cộng, Rút về đơn vị và bài toán phân số thực tế.',
    semesterSupport: ['hk1', 'hk2', 'all'],
    accent: 'mint',
    iconName: 'BookOpen',
    sampleTrapTags: ['an_hieu_chuyen_do_vat', 'quen_chia_2_chu_vi', 'phan_so_phan_con_lai'],
  },
  7: {
    id: 7,
    title: 'Quy luật dãy số, Số học & Tư duy IQ',
    shortTitle: 'Quy luật & Số học IQ',
    description: 'Dãy số cách đều, đánh số trang sách, bài toán trồng cây, dấu hiệu chia hết 2-3-5-9 và suy luận logic.',
    semesterSupport: ['hk1', 'hk2', 'all'],
    accent: 'sky',
    iconName: 'Sparkles',
    sampleTrapTags: ['dau_hieu_chia_het', 'trong_cay_hai_dau', 'quy_luat_nguoc'],
  },
  8: {
    id: 8,
    title: 'Chống sai sót (Tổng hợp Bẫy Lớp 4)',
    shortTitle: 'Chống bẫy đề thi',
    description: 'Tổng hợp 10 bẫy kinh điển lớp 4: năm tròn trăm, nửa chu vi, hiệu 2k, thứ tự phép tính, cùng tử phân số.',
    semesterSupport: ['hk1', 'hk2', 'all'],
    accent: 'peach',
    iconName: 'ShieldAlert',
    sampleTrapTags: [
      'nam_tron_tram_the_ki',
      'an_hieu_chuyen_do_vat',
      'thu_tu_phep_tinh',
      'phan_so_cung_tu',
    ],
  },
};

export const TOPIC_META_BY_GRADE: Record<Grade, Record<TopicId, TopicMeta>> = {
  1: TOPIC_META_GRADE_1,
  4: TOPIC_META_GRADE_4,
};

/** Backward-compatible alias for Grade 1 code & tests */
export const TOPIC_META: Record<TopicId, TopicMeta> = TOPIC_META_GRADE_1;

export function getTopicMeta(grade: Grade, topic: TopicId): TopicMeta {
  return TOPIC_META_BY_GRADE[grade][topic];
}

export function isTopicSupportedInSemester(
  grade: Grade,
  topic: TopicId,
  semester: Semester,
): boolean {
  return getTopicMeta(grade, topic).semesterSupport.includes(semester);
}

export const LEVEL_LABELS: Record<Level, { name: string; badge: string; description: string }> = {
  truong: {
    name: 'Cấp Trường',
    badge: 'Khởi động',
    description: 'Câu hỏi cơ bản, trực quan, làm quen nhịp thi Violympic.',
  },
  huyen: {
    name: 'Cấp Huyện',
    badge: 'Tăng tốc',
    description: 'Thêm phép tính nhiều bước, so sánh biểu thức và bẫy đọc đề nhẹ.',
  },
  tinh: {
    name: 'Cấp Tỉnh',
    badge: 'Bứt phá',
    description: 'Thử thách hình ghép, đổi đơn vị, quy luật và tư duy suy luận.',
  },
  quoc_gia: {
    name: 'Cấp Quốc Gia',
    badge: 'Đỉnh cao',
    description: 'Tổng hợp bẫy tư duy nâng cao, phân tích sâu và phản xạ tốc độ.',
  },
};

export const SEMESTER_LABELS: Record<Semester, string> = {
  hk1: 'Học kì 1',
  hk2: 'Học kì 2',
  all: 'Cả năm',
};

export const TRAP_LABELS: Record<TrapTag, string> = {
  // Grade 1
  nham_tang_giam: 'Nhầm chiều tăng dần / giảm dần',
  sai_thuoc_ke: 'Đọc nhầm đầu thước kẻ (không bắt đầu từ 0 cm)',
  dem_thieu_hinh: 'Đếm thiếu hình ghép (tam giác, đoạn thẳng, ô vuông, hình chữ nhật)',
  so_0_hang_chuc: 'Đặt số 0 ở hàng cao nhất khi ghép số tự nhiên',
  o_giua_vs_tu_den: 'Nhầm "ở giữa hai số" với "từ số A đến số B"',
  quen_tru_1_xep_hang: 'Quên cộng hoặc trừ bản thân trong bài toán xếp hàng',
  thieu_don_vi_cm: 'Nhầm hoặc thiếu đơn vị đo độ dài (cm)',
  tuoi_khong_doi: 'Quên hiệu số tuổi không đổi / cả hai cùng tăng tuổi',
  lien_truoc_bieu_thuc: 'Quên tính giá trị biểu thức trước khi tìm số liền trước/sau',
  bat_dang_thuc: 'Nhầm dấu so sánh trong bất đẳng thức (lớn nhất / bé nhất)',
  nham_them_bot: 'Nhầm từ khóa thêm - bớt hoặc cho - nhận',
  khong_phai_phu_dinh: 'Bỏ sót từ phủ định "KHÔNG phải" trong đề bài',
  quy_luat_nguoc: 'Chưa nhận ra quy luật giảm dần hoặc nhảy cách',
  dem_khoi_3d: 'Quên đếm khối lập phương bị che khuất phía sau',
  // Grade 4
  gia_tri_chu_so_hang_lop: 'Nhầm chữ số với giá trị của chữ số theo hàng/lớp',
  thu_tu_phep_tinh: 'Tính từ trái sang phải thay vì nhân/chia trước, cộng/trừ sau',
  chia_co_du_lam_tron_len: 'Quên làm tròn lên khi bài toán chở khách / đóng hộp có dư',
  so_bi_chia_lon_nhat: 'Quên lấy số dư lớn nhất bằng (số chia - 1)',
  phan_so_cung_tu: 'So sánh nhầm hai phân số cùng tử (mẫu nhỏ hơn thì phân số lớn hơn)',
  phan_so_chua_toi_gian: 'Chưa rút gọn phân số về dạng tối giản',
  phan_so_phan_con_lai: 'Trả lời phần đã dùng/đã bán thay vì phần còn lại',
  quen_chia_2_chu_vi: 'Dùng cả chu vi làm tổng dài + rộng (quên chia 2 tìm nửa chu vi)',
  don_vi_dien_tich_100: 'Nhầm hệ số đổi diện tích (1 m² = 100 dm² = 10 000 cm²)',
  nam_tron_tram_the_ki: 'Nhầm thế kỉ của năm tròn trăm (VD: 1900 thuộc thế kỉ XIX, 2000 thuộc XX)',
  an_hieu_chuyen_do_vat: 'Quên nhân 2 cho hiệu khi bài toán "chuyển k vật thì bằng nhau"',
  dau_hieu_chia_het: 'Nhầm điều kiện dấu hiệu chia hết cho 2, 3, 5, 9',
  trong_cay_hai_dau: 'Quên +1 cây khi trồng hai đầu đường thẳng (hoặc nhầm với đường khép kín)',
};

export interface GeneratorOptions {
  grade?: Grade;
  semester: Semester;
  level: Level;
  topic?: TopicId;
  count?: number;
  seed?: number;
  allowCarryOver10?: boolean;
  allowDivisibilityRules?: boolean;
  requireSimplifiedFraction?: boolean;
  highlightKeywords?: boolean;
  recentHistory?: RecentQuestionHistory;
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
}

export interface WorksheetConfig {
  grade?: Grade;
  title: string;
  studentName: string;
  semester: Semester;
  level: Level;
  topics: TopicId[];
  questionCount: number;
  includeAnswerKey: boolean;
  includeVisuals: boolean;
}

export interface GeneratorModuleContract {
  numberToVietnamese: (n: number) => string;
  numberToVietnameseLarge: (n: number) => string;
  generateTopicQuestion: (topic: TopicId, options: GeneratorOptions) => Question;
  generatePracticeSet: (options: GeneratorOptions & { count: number }) => Question[];
  generateMatchingSet: (options: GeneratorOptions) => MatchingGameSet;
  generateSortingGrid: (options: GeneratorOptions) => SortingGameSet;
  generateAdventureSet: (options: GeneratorOptions) => Question[];
  generateTreasureSet: (options: GeneratorOptions) => Question[];
  generateMixedFinalSet: (options: GeneratorOptions) => Question[];
  generateWorksheet: (
    config: WorksheetConfig,
    opts?: boolean | { allowCarryOver10?: boolean; allowDivisibilityRules?: boolean },
  ) => Question[];
  createMistakeQuestionFromPair: (
    pair: MatchingPair,
    wrongCardDisplay: string,
    semester: Semester,
    level: Level,
    grade?: Grade,
  ) => Question;
  createMistakeQuestionFromSorting: (
    expectedItem: SortingItem,
    clickedItem: SortingItem,
    direction: 'asc' | 'desc',
    semester: Semester,
    level: Level,
    grade?: Grade,
  ) => Question;
  validateQuestion: (
    q: Question,
    opts?: { allowCarryOver10?: boolean; allowDivisibilityRules?: boolean },
  ) => ValidationResult;
  validateMatchingSet: (set: MatchingGameSet) => ValidationResult;
  validateSortingSet: (set: SortingGameSet) => ValidationResult;
}

export interface VisualRendererProps {
  payload: VisualPayload;
  className?: string;
  interactive?: boolean;
  explainMode?: boolean;
  showAnswer?: boolean;
  compact?: boolean;
  printMode?: boolean;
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
  answerType?: AnswerType;
  maxLength?: number;
  unit?: string;
  disabled?: boolean;
  nudgeMessage?: string | null;
  onChange: (nextValue: string) => void;
  onSubmit: () => void;
  submitLabel?: string;
}

export interface ExplanationModalProps {
  open: boolean;
  grade?: Grade;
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
  grade?: Grade;
  mode?: 'practice' | 'exam';
  requireSimplifiedFraction?: boolean;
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

/** Top-level learning track: Toán lớp 1, Toán lớp 4, Trạng Nguyên Tiếng Việt lớp 1 */
export type AppTrack = 'math_1' | 'math_4' | 'tntv_1';
export type AppSubject = 'math' | 'tntv1';

export const TRACK_LABELS: Record<AppTrack, { short: string; name: string }> = {
  math_1: { short: 'L1', name: 'Toán Lớp 1' },
  math_4: { short: 'L4', name: 'Toán Lớp 4' },
  tntv_1: { short: 'TV 1', name: 'Tiếng Việt Lớp 1' },
};

export interface HeaderProps {
  activeSubject?: AppSubject;
  onChangeTrack?: (track: AppTrack) => void;
  gradeState: GradeState;
  activeGrade: Grade;
  activeTab: NavTab;
  inActiveSession?: boolean;
  onChangeGrade: (grade: Grade) => void;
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
  grade?: Grade;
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
  grade?: Grade;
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
  grade?: Grade;
  level: Level;
  semester: Semester;
  mode: 'practice' | 'exam';
  requireSimplifiedFraction?: boolean;
  highlightKeywords?: boolean;
  ttsEnabled?: boolean;
  mascotId?: MascotId;
  onComplete: (outcome: GameRoundOutcome) => void;
  onMistake?: (question: Question, wrongAnswer: string) => void;
}

export interface TreasureFillGameProps {
  questions: Question[];
  grade?: Grade;
  level: Level;
  semester: Semester;
  mode: 'practice' | 'exam';
  requireSimplifiedFraction?: boolean;
  highlightKeywords?: boolean;
  ttsEnabled?: boolean;
  onComplete: (outcome: GameRoundOutcome) => void;
  onMistake?: (question: Question, wrongAnswer: string) => void;
}

export interface MockExamEngineProps {
  config: MockExamConfig;
  gradeState: GradeState;
  onRoundComplete?: (result: MockExamRoundResult) => void;
  onExamComplete: (result: MockExamResult) => void;
  onExit: () => void;
}
