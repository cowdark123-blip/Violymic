export type Semester = 'hk1' | 'hk2' | 'all';

export type Level = 'truong' | 'huyen' | 'tinh' | 'quoc_gia';

export type TopicId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type TrapTag =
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
  | 'dem_khoi_3d';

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

export type VisualPayload =
  | CountingVisualPayload
  | NumberLineVisualPayload
  | RulerVisualPayload
  | ClockVisualPayload
  | BalanceScaleVisualPayload
  | Cubes3DVisualPayload
  | GeometryCountVisualPayload
  | PatternVisualPayload
  | PyramidVisualPayload;

export type AnswerType = 'multiple_choice' | 'number_input';

export interface Question {
  id: string;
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
}

export interface MatchingCard {
  id: string;
  pairId: string;
  display: string;
  subVisual?: VisualPayload;
  numericValue: number;
}

export interface MatchingPair {
  pairId: string;
  numericValue: number;
  left: MatchingCard;
  right: MatchingCard;
  explainText: string;
  trapTag?: TrapTag;
}

export interface MatchingGameSet {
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
  explainText: string;
}

export interface SortingGameSet {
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

export interface AppState {
  schemaVersion: 1;
  settings: ParentSettings;
  progress: ProfileProgress;
  dailyMission: DailyMission;
  topicStats: Record<TopicId, TopicStat>;
  mistakes: MistakeRecord[];
  examHistory: MockExamResult[];
  updatedAt: number;
}
