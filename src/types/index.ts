export type Grade = 1 | 4;

export type Semester = 'hk1' | 'hk2' | 'all';

export type Level = 'truong' | 'huyen' | 'tinh' | 'quoc_gia';

export type TopicId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface Fraction {
  num: number;
  den: number;
}

export type TrapTag =
  // Grade 1 traps
  | 'nham_tang_giam'
  | 'sai_thuoc_ke'
  | 'dem_thieu_hinh'
  | 'so_0_hang_chuc'
  | 'o_giua_vs_tu_den'
  | 'quen_tru_1_xep_hang'
  | 'thieu_don_vi_cm'
  | 'tuoi_khong_doi'
  | 'lien_truoc_bieu_thuc'
  | 'bat_dang_thuc'
  | 'nham_them_bot'
  | 'khong_phai_phu_dinh'
  | 'quy_luat_nguoc'
  | 'dem_khoi_3d'
  // Grade 4 traps
  | 'gia_tri_chu_so_hang_lop'
  | 'thu_tu_phep_tinh'
  | 'chia_co_du_lam_tron_len'
  | 'so_bi_chia_lon_nhat'
  | 'phan_so_cung_tu'
  | 'phan_so_chua_toi_gian'
  | 'phan_so_phan_con_lai'
  | 'quen_chia_2_chu_vi'
  | 'don_vi_dien_tich_100'
  | 'nam_tron_tram_the_ki'
  | 'an_hieu_chuyen_do_vat'
  | 'dau_hieu_chia_het'
  | 'trong_cay_hai_dau';

export type CountingItemType = 'apple' | 'star' | 'candy' | 'flower' | 'balloon' | 'fish';

export interface CountingVisualPayload {
  kind: 'counting';
  groups: Array<{
    item: CountingItemType;
    count: number;
    crossedOut?: number;
    label?: string;
  }>;
  operator?: '+' | '-';
}

export interface NumberLineVisualPayload {
  kind: 'number_line';
  min: number;
  max: number;
  start: number;
  jumps: Array<{
    delta: number;
    label?: string;
  }>;
  highlightEnd?: number;
}

export interface RulerVisualPayload {
  kind: 'ruler';
  maxCm: number;
  startCm: number;
  endCm: number;
  objectType: 'pencil' | 'ribbon' | 'crayon';
  objectColor?: string;
}

export interface ClockVisualPayload {
  kind: 'clock';
  hour: number;
  minute: 0;
  showQuarterMarks?: boolean;
  compareHour?: number;
}

export type ScaleItemType = 'apple' | 'melon' | 'pear' | 'box' | 'ball' | 'book';

export interface BalanceScaleVisualPayload {
  kind: 'balance_scale';
  scales: Array<{
    leftLabel: string;
    leftItem: ScaleItemType;
    leftWeight: number;
    rightLabel: string;
    rightItem: ScaleItemType;
    rightWeight: number;
  }>;
}

export interface Cubes3DVisualPayload {
  kind: 'cubes_3d';
  heights: number[][];
  caption?: string;
}

export type GeometryTargetShape =
  | 'square'
  | 'circle'
  | 'triangle'
  | 'rectangle'
  | 'cube'
  | 'cuboid';

export type PositionGridIcon =
  | 'apple'
  | 'star'
  | 'flower'
  | 'ball'
  | 'book'
  | 'cat'
  | 'bird'
  | 'car';

export interface GeometryCountVisualPayload {
  kind: 'geometry_count';
  variant:
    | 'triangles_rays'
    | 'segments_line'
    | 'grid_squares'
    | 'grid_rectangles'
    | 'shape_identify'
    | 'position_grid';
  countParam?: number;
  rows?: number;
  cols?: number;
  targetShape?: GeometryTargetShape;
  gridItems?: Array<{
    row: number;
    col: number;
    icon: PositionGridIcon;
    label: string;
  }>;
  highlightSubShapes?: Array<{
    label: string;
    indices: number[];
  }>;
}

export type PatternShape = 'circle' | 'square' | 'triangle' | 'star' | 'heart' | 'diamond';
export type PatternColor = 'mint' | 'honey' | 'peach' | 'sky' | 'berry';

export interface PatternItem {
  shape: PatternShape;
  color: PatternColor;
  label?: string;
}

export interface PatternVisualPayload {
  kind: 'pattern';
  items: PatternItem[];
  missingIndex: number;
  answerItem: PatternItem;
}

export interface PyramidVisualPayload {
  kind: 'pyramid';
  rows: Array<Array<number | null>>;
  missingPos: [number, number];
}

// --- Grade 4 SVG Visual Payloads ---

export interface FractionModelItem {
  num: number;
  den: number;
  label?: string;
  color?: 'mint' | 'honey' | 'peach' | 'sky' | 'berry';
}

export interface FractionVisualPayload {
  kind: 'fraction_model';
  mode: 'circle' | 'bar';
  items: FractionModelItem[];
  operation?: '+' | '-' | 'compare';
  showNumericLabels?: boolean;
}

export interface ProtractorAngleVisualPayload {
  kind: 'protractor_angle';
  /** Angle measure in degrees (10..180) */
  degrees: number;
  /** Base rotation of the first ray in degrees (e.g. 0, 15, 25, 30) */
  baseRotation: number;
  vertexLabel: string;
  ray1Label: string;
  ray2Label: string;
  /** Always true for reading-angle questions & PrintView A4 */
  showProtractorDefault?: boolean;
  /** Optional supplementary/complementary split display (e.g. 90 or 180) */
  splitTotalDegrees?: 90 | 180;
  /** Hide angle number on prompt; reveal in explainMode */
  hideDegreeLabel?: boolean;
}

export interface BarChartVisualPayload {
  kind: 'bar_chart';
  title: string;
  unit: string;
  bars: Array<{
    label: string;
    value: number;
    color?: 'mint' | 'honey' | 'peach' | 'sky' | 'berry';
  }>;
  highlightMode?: 'max' | 'min' | 'average';
  averageValue?: number;
}

export interface RectCompositeVisualPayload {
  kind: 'rect_composite';
  shape: 'rectangle' | 'square' | 'parallelogram' | 'rhombus' | 'l_shape';
  unit: string;
  /** Rectangle/Square/Parallelogram width (or base) */
  width?: number;
  /** Rectangle height or Parallelogram altitude h */
  height?: number;
  /** Parallelogram slanted side */
  side?: number;
  /** Rhombus diagonals m, n */
  diag1?: number;
  diag2?: number;
  /** L-shape outer dimensions and top-right cut dimensions (guarantees totalW > cutW && totalH > cutH) */
  totalW?: number;
  totalH?: number;
  cutW?: number;
  cutH?: number;
  caption?: string;
}

export interface ParallelPerpVisualPayload {
  kind: 'parallel_perp';
  vertices: Array<{ id: string; x: number; y: number }>;
  edges: Array<[string, string]>;
  parallelPairs?: Array<[[string, string], [string, string]]>;
  perpPairs?: Array<[[string, string], [string, string]]>;
  caption?: string;
}

export type VisualPayload =
  | CountingVisualPayload
  | NumberLineVisualPayload
  | RulerVisualPayload
  | ClockVisualPayload
  | BalanceScaleVisualPayload
  | Cubes3DVisualPayload
  | GeometryCountVisualPayload
  | PatternVisualPayload
  | PyramidVisualPayload
  | FractionVisualPayload
  | ProtractorAngleVisualPayload
  | BarChartVisualPayload
  | RectCompositeVisualPayload
  | ParallelPerpVisualPayload;

export type AnswerType =
  | 'multiple_choice'
  | 'number_input'
  | 'fraction'
  | 'number_with_unit';

export interface Question {
  id: string;
  grade?: Grade;
  topic: TopicId;
  semester: Semester;
  level: Level;
  promptText: string;
  highlightKeywords: string[];
  visualPayload?: VisualPayload;
  explainVisualPayload?: VisualPayload;
  answerType: AnswerType;
  correctAnswer: string;
  options?: string[];
  unit?: string;
  trapTag?: TrapTag;
  kidExplanationSteps: string[];
  hintText: string;
  /** Anti-repetition metadata (optional, backward compatible) */
  templateId?: string;
  exactFingerprint?: string;
  skeletonKey?: string;
}

export interface RecentQuestionHistory {
  exactFingerprints: string[];
  skeletonKeys: string[];
  templateIds: string[];
  lastSortDirection?: 'asc' | 'desc';
}

export interface MatchingCard {
  id: string;
  pairId: string;
  display: string;
  subVisual?: VisualPayload;
  numericValue: number;
  /** Exact rational sort/equality key for Grade 4 (fractions, scaled units) */
  sortKeyNum?: number;
  sortKeyDen?: number;
}

export interface MatchingPair {
  pairId: string;
  numericValue: number;
  sortKeyNum?: number;
  sortKeyDen?: number;
  left: MatchingCard;
  right: MatchingCard;
  explainText: string;
  trapTag?: TrapTag;
}

export interface MatchingGameSet {
  grade?: Grade;
  pairs: MatchingPair[];
  cards: MatchingCard[];
  /**
   * For 6 pairs (Cấp Trường): [16, 16, 16, 16, 16, 20] (sum = 100 integer).
   * For 10 pairs: 10 x 10 = 100.
   */
  pairPoints: number[];
  totalPoints: 100;
}

export interface SortingItem {
  id: string;
  display: string;
  numericValue: number;
  /** Exact rational sort key (num / den) compared via BigInt compareExactKey */
  sortKeyNum?: number;
  sortKeyDen?: number;
  /** Measurement dimension tag to guarantee single-dimension sorting grids */
  dimension?: 'number' | 'fraction' | 'mass' | 'time' | 'area' | 'length';
  explainText: string;
}

export interface SortingGameSet {
  grade?: Grade;
  direction: 'asc' | 'desc';
  items: SortingItem[];
  gridCols: 3 | 4;
  highlightDirection: boolean;
  totalPoints: 100;
}

export type MistakeSource =
  | 'practice'
  | 'matching'
  | 'sorting'
  | 'adventure'
  | 'treasure'
  | 'mock_exam'
  | 'review';

export interface MistakeRecord {
  id: string;
  grade?: Grade;
  questionSnapshot: Question;
  source: MistakeSource;
  wrongAnswer: string;
  trapTag?: TrapTag;
  wrongCount: number;
  consecutiveCorrect: number;
  graduated: boolean;
  createdAt: number;
  lastWrongAt: number;
  nextReviewAt: number;
}

export type GameType = 'matching' | 'sorting' | 'adventure' | 'treasure';

export type MedalTitle =
  | 'Huy Chương Vàng'
  | 'Huy Chương Bạc'
  | 'Huy Chương Đồng'
  | 'Kiện Tướng Nhí';

export interface MockExamRoundSpec {
  roundIndex: 1 | 2 | 3;
  gameType: GameType;
  title: string;
  description: string;
  maxScore: 100;
  itemCount: number;
}

export interface MockExamConfig {
  grade: Grade;
  level: Level;
  semester: Semester;
  durationSeconds: number;
  maxTotalScore: 300;
  rounds: [MockExamRoundSpec, MockExamRoundSpec, MockExamRoundSpec];
}

export interface MockExamRoundResult {
  roundIndex: 1 | 2 | 3;
  gameType: GameType;
  title: string;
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

export interface MockExamResult {
  id: string;
  grade?: Grade;
  level: Level;
  semester: Semester;
  totalScore: number;
  maxScore: 300;
  elapsedSeconds: number;
  completedAt: number;
  medalTitle: MedalTitle;
  rounds: MockExamRoundResult[];
}

export interface TopicStat {
  topic: TopicId;
  attempted: number;
  correct: number;
  bestStreak: number;
  lastPracticedAt: number | null;
}

export interface TopicTimingEntry {
  totalSeconds: number;
  count: number;
}

export type MascotId = 'tho_bong' | 'cu_meo' | 'gau_nho';
export type MascotMood = 'idle' | 'happy' | 'thinking' | 'encouraging' | 'celebrate';
export type AccessoryId = 'none' | 'crown' | 'glasses' | 'bow' | 'cape';
export type PaperThemeId = 'warm_cream' | 'mint_breeze' | 'sky_cloud';
export type NavTab = 'home' | 'practice' | 'exam' | 'mistakes' | 'rewards' | 'parent';

export interface ParentSettings {
  childName: string;
  soundEnabled: boolean;
  ttsEnabled: boolean;
  defaultSemester: Semester;
  defaultLevel: Level;
  dailyGoalQuestions: number;
  showTimerInPractice: boolean;
  reducedMotionOverride: boolean;
  // Unified per-grade learning & exam settings (migrated from extraPrefs in v2)
  highlightKeywords: boolean;
  allowCarryOver10: boolean;
  allowDivisibilityRules: boolean;
  requireSimplifiedFraction: boolean;
  maxMistakesExam: 3 | 5;
  examMinutes: 15 | 20 | 30 | 40;
  enableTimer: boolean;
}

export interface DailyMission {
  dateKey: string;
  questionsCompleted: number;
  goalQuestions: number;
  rewardClaimed: boolean;
}

export interface ProfileProgress {
  coins: number;
  stars: number;
  totalAnswered: number;
  totalCorrect: number;
  currentStreakDays: number;
  bestStreakDays: number;
  lastActiveDate: string | null;
  selectedMascot: MascotId;
  selectedAccessory: AccessoryId;
  selectedPaper: PaperThemeId;
  unlockedStickers: string[];
  unlockedAccessories: AccessoryId[];
  unlockedPapers: PaperThemeId[];
}

export interface GradeState {
  grade: Grade;
  settings: ParentSettings;
  progress: ProfileProgress;
  dailyMission: DailyMission;
  topicStats: Record<TopicId, TopicStat>;
  topicTiming: Record<TopicId, TopicTimingEntry>;
  mistakes: MistakeRecord[];
  examHistory: MockExamResult[];
  recentHistory?: RecentQuestionHistory;
  updatedAt: number;
}

export interface AppState {
  schemaVersion: 2;
  activeGrade: Grade;
  byGrade: Record<Grade, GradeState>;
  updatedAt: number;
}

/** Legacy v1 shape preserved strictly for lossless v1 -> v2 migration & JSON import */
export interface AppStateV1 {
  schemaVersion: 1;
  settings: {
    childName: string;
    soundEnabled: boolean;
    ttsEnabled: boolean;
    defaultSemester: Semester;
    defaultLevel: Level;
    dailyGoalQuestions: number;
    showTimerInPractice: boolean;
    reducedMotionOverride: boolean;
  };
  progress: ProfileProgress;
  dailyMission: DailyMission;
  topicStats: Record<TopicId, TopicStat>;
  mistakes: MistakeRecord[];
  examHistory: MockExamResult[];
  updatedAt: number;
}
