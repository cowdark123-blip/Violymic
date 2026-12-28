import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpDown,
  BarChart3,
  BookOpen,
  Boxes,
  Calculator,
  CheckCircle2,
  Coins,
  Compass,
  Hash,
  Lightbulb,
  PieChart,
  Play,
  RotateCcw,
  Ruler,
  Shapes,
  ShieldAlert,
  Sparkles,
  Star,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  getTopicMeta,
  GRADE_LABELS,
  isTopicSupportedInSemester,
  LEVEL_LABELS,
  SEMESTER_LABELS,
  TRAP_LABELS,
  type AccentToken,
} from '../contracts';
import { ExplanationModal } from '../components/ExplanationModal';
import { Mascot } from '../components/Mascot';
import { QuestionCard } from '../components/QuestionCard';
import { generatePracticeSet, generateTopicQuestion } from '../generators';
import type { Grade, GradeState, MascotMood, Question, TopicId, TrapTag } from '../types';
import { evaluateAnswer } from '../utils/answerCheck';
import { calculatePracticeReward } from '../utils/gamification';
import { playClick, playCorrect, playRoundComplete, playWrong } from '../utils/sound';
import { speakVietnamese, stopSpeech } from '../utils/tts';
import { fireGentleConfetti, formatAnswerWithUnit, formatElapsedTime } from './extraPrefs';

export interface TargetedPracticeRequest {
  id: number;
  title: string;
  trapTags: TrapTag[];
  topics: TopicId[];
  count: number;
}

export interface PracticePageProps {
  gradeState: GradeState;
  activeGrade: Grade;
  targetedRequest: TargetedPracticeRequest | null;
  onConsumeTargetedRequest: () => void;
  onPracticeActiveChange: (active: boolean) => void;
  onRecordAttempt: (
    question: Question,
    isCorrect: boolean,
    wrongAnswer: string,
    elapsedSeconds: number,
    comboStreak: number,
  ) => void;
  onSessionComplete: (summary: {
    correctCount: number;
    totalCount: number;
    coins: number;
    stars: number;
  }) => void;
  onRecordRecentQuestions?: (questions: readonly Question[]) => void;
  onToggleTts: () => void;
  onSwitchToHk2?: () => void;
}

const TOPIC_IDS: TopicId[] = [1, 2, 3, 4, 5, 6, 7, 8];
const QUESTION_COUNTS = [5, 10, 15] as const;

const PRAISE_LINES_G1 = [
  'Tuyệt vời quá!',
  'Bé tính nhanh như chớp!',
  'Chính xác rồi, giỏi lắm!',
  'Hoan hô, không bị mắc bẫy luôn!',
  'Xuất sắc, tiếp tục phát huy nhé!',
];

const PRAISE_LINES_G4 = [
  'Chuẩn xác!',
  'Tư duy rất sắc!',
  'Xuất sắc!',
  'Nhận diện bẫy rất nhanh!',
  'Rất chắc chắn, tiếp tục phát huy!',
];

function getTopicIcon(iconName: string) {
  switch (iconName) {
    case 'Hash':
      return Hash;
    case 'Calculator':
      return Calculator;
    case 'ArrowUpDown':
      return ArrowUpDown;
    case 'Boxes':
      return Boxes;
    case 'PieChart':
      return PieChart;
    case 'Compass':
      return Compass;
    case 'BarChart3':
      return BarChart3;
    case 'Shapes':
      return Shapes;
    case 'Ruler':
      return Ruler;
    case 'BookOpen':
      return BookOpen;
    case 'Sparkles':
      return Sparkles;
    case 'ShieldAlert':
      return ShieldAlert;
    default:
      return BookOpen;
  }
}

function getAccentClasses(accent: AccentToken, selected: boolean) {
  switch (accent) {
    case 'mint':
      return selected
        ? 'border-mint-strong bg-mint-soft text-mint-strong'
        : 'border-line bg-surface-elevated hover:border-mint';
    case 'peach':
      return selected
        ? 'border-peach-strong bg-peach-soft text-peach-strong'
        : 'border-line bg-surface-elevated hover:border-peach';
    case 'sky':
      return selected
        ? 'border-sky-strong bg-sky-soft text-sky-strong'
        : 'border-line bg-surface-elevated hover:border-sky';
    case 'honey':
      return selected
        ? 'border-honey-strong bg-honey-soft text-honey-strong'
        : 'border-line bg-surface-elevated hover:border-honey';
    case 'berry':
      return selected
        ? 'border-berry-strong bg-berry-soft text-berry-strong'
        : 'border-line bg-surface-elevated hover:border-berry';
  }
}

function getAccentIconBg(accent: AccentToken): string {
  switch (accent) {
    case 'mint':
      return 'bg-mint-soft text-mint-strong';
    case 'peach':
      return 'bg-peach-soft text-peach-strong';
    case 'sky':
      return 'bg-sky-soft text-sky-strong';
    case 'honey':
      return 'bg-honey-soft text-honey-strong';
    case 'berry':
      return 'bg-berry-soft text-berry-strong';
  }
}

function buildTargetedQuestions(
  req: TargetedPracticeRequest,
  gradeState: GradeState,
  activeGrade: Grade,
): Question[] {
  const {
    defaultSemester,
    defaultLevel,
    allowCarryOver10,
    allowDivisibilityRules,
    requireSimplifiedFraction,
    highlightKeywords,
  } = gradeState.settings;
  const result: Question[] = [];
  const usedPrompts = new Set<string>();
  const targetTraps = new Set<TrapTag>(req.trapTags);
  const rawTopics: TopicId[] =
    req.topics.length > 0 ? req.topics : [8, 4, 5, 6, 1, 2, 3, 7];
  const supportedRawTopics = rawTopics.filter((t) =>
    isTopicSupportedInSemester(activeGrade, t, defaultSemester),
  );
  const candidateTopics: TopicId[] =
    supportedRawTopics.length > 0
      ? supportedRawTopics
      : TOPIC_IDS.filter((t) => isTopicSupportedInSemester(activeGrade, t, defaultSemester));

  let attempts = 0;
  while (result.length < req.count && attempts < req.count * 12) {
    attempts += 1;
    const topic = candidateTopics[attempts % candidateTopics.length];
    const q = generateTopicQuestion(topic, {
      grade: activeGrade,
      semester: defaultSemester,
      level: defaultLevel,
      allowCarryOver10,
      allowDivisibilityRules,
      requireSimplifiedFraction,
      highlightKeywords,
      recentHistory: gradeState.recentHistory,
    });
    const matchesTrap =
      targetTraps.size === 0 || (q.trapTag !== undefined && targetTraps.has(q.trapTag));
    if (matchesTrap && !usedPrompts.has(q.promptText)) {
      usedPrompts.add(q.promptText);
      result.push(q);
    }
  }

  while (result.length < req.count) {
    const topic = candidateTopics[result.length % candidateTopics.length];
    const q = generateTopicQuestion(topic, {
      grade: activeGrade,
      semester: defaultSemester,
      level: defaultLevel,
      allowCarryOver10,
      allowDivisibilityRules,
      requireSimplifiedFraction,
      highlightKeywords,
      recentHistory: gradeState.recentHistory,
    });
    result.push(q);
  }

  return result;
}

export function PracticePage({
  gradeState,
  activeGrade,
  targetedRequest,
  onConsumeTargetedRequest,
  onPracticeActiveChange,
  onRecordAttempt,
  onSessionComplete,
  onRecordRecentQuestions,
  onToggleTts,
  onSwitchToHk2,
}: PracticePageProps) {
  const { settings, progress, topicStats } = gradeState;
  const isGrade4 = activeGrade === 4;

  const [selectedTopic, setSelectedTopic] = useState<TopicId>(1);
  const [questionCount, setQuestionCount] = useState<number>(10);
  const [hintsEnabled, setHintsEnabled] = useState<boolean>(true);

  const [phase, setPhase] = useState<'setup' | 'playing' | 'summary'>('setup');
  const [sessionTitle, setSessionTitle] = useState<string>('');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [currentIndex, setCurrentIndex] = useState<number>(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string>('');
  const [submitted, setSubmitted] = useState<boolean>(false);
  const [isCorrect, setIsCorrect] = useState<boolean | null>(null);
  const [showHint, setShowHint] = useState<boolean>(false);
  const [showExplanation, setShowExplanation] = useState<boolean>(false);

  const [correctCount, setCorrectCount] = useState<number>(0);
  const [mistakeCount, setMistakeCount] = useState<number>(0);
  const [usedHintCount, setUsedHintCount] = useState<number>(0);
  const [combo, setCombo] = useState<number>(0);
  const [praiseMessage, setPraiseMessage] = useState<string>('');
  const [earnedReward, setEarnedReward] = useState<{ coins: number; stars: number }>({
    coins: 0,
    stars: 0,
  });

  const [elapsedSeconds, setElapsedSeconds] = useState<number>(0);
  const questionStartRef = useRef<number>(Date.now());
  const consumedReqIdRef = useRef<number | null>(null);

  const currentQuestion = questions[currentIndex] ?? null;

  // Sync active session state to App for grade-switch guard
  useEffect(() => {
    onPracticeActiveChange(phase === 'playing');
    return () => {
      onPracticeActiveChange(false);
    };
  }, [phase, onPracticeActiveChange]);

  // Reset to setup when switching grade
  useEffect(() => {
    setPhase('setup');
    setQuestions([]);
    setCurrentIndex(0);
    setSelectedAnswer('');
    setSubmitted(false);
    setIsCorrect(null);
    setShowExplanation(false);
  }, [activeGrade]);

  // Handle direct targeted remediation session from Parent Dashboard
  useEffect(() => {
    if (!targetedRequest || consumedReqIdRef.current === targetedRequest.id) return;
    consumedReqIdRef.current = targetedRequest.id;

    const generated = buildTargetedQuestions(targetedRequest, gradeState, activeGrade);
    onRecordRecentQuestions?.(generated);
    setQuestions(generated);
    setSessionTitle(targetedRequest.title);
    setCurrentIndex(0);
    setSelectedAnswer('');
    setSubmitted(false);
    setIsCorrect(null);
    setShowHint(false);
    setShowExplanation(false);
    setCorrectCount(0);
    setMistakeCount(0);
    setUsedHintCount(0);
    setCombo(0);
    setPraiseMessage(
      isGrade4
        ? 'Bộ bài tập chuyên sâu khắc phục các dạng bẫy hay nhầm!'
        : 'Bài luyện tập riêng giúp bé vượt qua các câu hay nhầm!',
    );
    setElapsedSeconds(0);
    questionStartRef.current = Date.now();
    setPhase('playing');
    onConsumeTargetedRequest();
  }, [
    targetedRequest,
    gradeState,
    activeGrade,
    isGrade4,
    onConsumeTargetedRequest,
    onRecordRecentQuestions,
  ]);

  // Live session timer
  useEffect(() => {
    if (phase !== 'playing') return;
    const id = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(id);
  }, [phase]);

  // Auto-read question via TTS if enabled
  useEffect(() => {
    if (phase !== 'playing' || !currentQuestion) return;
    if (settings.ttsEnabled) {
      speakVietnamese(currentQuestion.promptText);
    }
    return () => {
      stopSpeech();
    };
  }, [phase, currentIndex, currentQuestion, settings.ttsEnabled]);

  const startTopicSession = (topic: TopicId = selectedTopic, count: number = questionCount) => {
    if (!isTopicSupportedInSemester(activeGrade, topic, settings.defaultSemester)) {
      return;
    }
    playClick();
    const generated = generatePracticeSet({
      grade: activeGrade,
      semester: settings.defaultSemester,
      level: settings.defaultLevel,
      topic,
      count,
      allowCarryOver10: settings.allowCarryOver10,
      allowDivisibilityRules: settings.allowDivisibilityRules,
      requireSimplifiedFraction: settings.requireSimplifiedFraction,
      highlightKeywords: settings.highlightKeywords,
      recentHistory: gradeState.recentHistory,
    });
    onRecordRecentQuestions?.(generated);
    setQuestions(generated);
    setSessionTitle(getTopicMeta(activeGrade, topic).title);
    setCurrentIndex(0);
    setSelectedAnswer('');
    setSubmitted(false);
    setIsCorrect(null);
    setShowHint(false);
    setShowExplanation(false);
    setCorrectCount(0);
    setMistakeCount(0);
    setUsedHintCount(0);
    setCombo(0);
    setPraiseMessage('');
    setElapsedSeconds(0);
    questionStartRef.current = Date.now();
    setPhase('playing');
  };

  const handleSubmitAnswer = (rawAnswer: string) => {
    if (!currentQuestion || submitted) return;
    const trimmed = rawAnswer.trim();
    if (!trimmed) return;

    const verdict = evaluateAnswer(
      currentQuestion,
      trimmed,
      settings.requireSimplifiedFraction,
    );
    const right = verdict === 'correct';

    const spentSec = Math.max(1, Math.round((Date.now() - questionStartRef.current) / 1000));
    const nextCombo = right ? combo + 1 : 0;

    setSelectedAnswer(trimmed);
    setSubmitted(true);
    setIsCorrect(right);
    setCombo(nextCombo);

    onRecordAttempt(currentQuestion, right, trimmed, spentSec, nextCombo);

    if (right) {
      playCorrect();
      setCorrectCount((prev) => prev + 1);
      const pool = isGrade4 ? PRAISE_LINES_G4 : PRAISE_LINES_G1;
      const line = pool[(currentIndex + nextCombo) % pool.length];
      setPraiseMessage(
        nextCombo >= 3 ? `Chuỗi ${nextCombo} câu đúng liên tiếp! ${line}` : line,
      );
    } else {
      playWrong();
      setMistakeCount((prev) => prev + 1);
      setPraiseMessage(
        isGrade4
          ? 'Xem kỹ phân tích từng bước để tránh lặp lỗi tương tự.'
          : 'Không sao đâu, cùng xem hướng dẫn từng bước nhé!',
      );
      setShowExplanation(true);
    }
  };

  const handleAdvance = () => {
    playClick();
    stopSpeech();
    setShowExplanation(false);

    if (currentIndex + 1 >= questions.length) {
      const reward = calculatePracticeReward({
        correctCount,
        totalCount: questions.length,
        level: settings.defaultLevel,
        usedHintCount,
      });
      setEarnedReward(reward);
      setPhase('summary');
      playRoundComplete();
      if (correctCount / Math.max(1, questions.length) >= 0.7) {
        fireGentleConfetti(settings.reducedMotionOverride);
      }
      onSessionComplete({
        correctCount,
        totalCount: questions.length,
        coins: reward.coins,
        stars: reward.stars,
      });
      return;
    }

    setCurrentIndex((prev) => prev + 1);
    setSelectedAnswer('');
    setSubmitted(false);
    setIsCorrect(null);
    setShowHint(false);
    setPraiseMessage('');
    questionStartRef.current = Date.now();
  };

  const handleToggleHint = () => {
    if (!hintsEnabled) return;
    playClick();
    if (!showHint) {
      setUsedHintCount((prev) => prev + 1);
    }
    setShowHint((prev) => !prev);
  };

  const mascotMood: MascotMood = useMemo(() => {
    if (phase === 'summary') {
      return correctCount / Math.max(1, questions.length) >= 0.7 ? 'celebrate' : 'encouraging';
    }
    if (submitted) {
      return isCorrect ? (combo >= 3 ? 'celebrate' : 'happy') : 'encouraging';
    }
    return showHint ? 'thinking' : 'idle';
  }, [phase, correctCount, questions.length, submitted, isCorrect, combo, showHint]);

  if (phase === 'playing' && currentQuestion) {
    return (
      <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 px-4 pb-28 pt-5 md:pb-12">
        {/* Session Top Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border-2 border-line bg-surface-elevated px-4 py-3 shadow-card">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                playClick();
                stopSpeech();
                setPhase('setup');
              }}
              className="transition-tactile inline-flex min-h-[44px] items-center gap-1.5 rounded-pill border-2 border-line bg-surface px-3.5 py-2 text-sm font-bold text-ink hover:border-line-strong"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>Chọn chủ đề khác</span>
            </button>
            <div className="hidden sm:block">
              <p className="text-sm font-bold text-ink">{sessionTitle}</p>
              <p className="text-xs text-ink-muted">
                {SEMESTER_LABELS[settings.defaultSemester]} /{' '}
                {LEVEL_LABELS[settings.defaultLevel].name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {combo >= 2 && (
              <span className="inline-flex items-center gap-1 rounded-pill bg-honey-soft px-3 py-1 text-xs font-bold text-honey-strong">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="font-num">{combo}</span> câu liền
              </span>
            )}
            {settings.showTimerInPractice && (
              <span className="rounded-pill bg-surface px-3 py-1 font-num text-sm font-bold text-ink">
                {formatElapsedTime(elapsedSeconds)}
              </span>
            )}
            <span className="rounded-pill bg-mint-soft px-3 py-1 font-num text-sm font-bold text-mint-strong">
              Câu {currentIndex + 1}/{questions.length}
            </span>
          </div>
        </div>

        {/* Mascot Feedback Strip */}
        <div className="flex items-center gap-3 rounded-card bg-surface px-4 py-2.5">
          <Mascot
            mascotId={progress.selectedMascot}
            accessory={progress.selectedAccessory}
            mood={mascotMood}
            size="sm"
            className="shrink-0"
          />
          <p className="text-sm font-semibold text-ink sm:text-base">
            {praiseMessage ||
              'Bé đọc kỹ đề bài nhé, có thể bấm nút loa để nghe đọc lại bất cứ lúc nào!'}
          </p>
        </div>

        {/* Interactive Question Card */}
        <QuestionCard
          question={currentQuestion}
          grade={activeGrade}
          mode="practice"
          requireSimplifiedFraction={settings.requireSimplifiedFraction}
          questionIndex={currentIndex}
          totalQuestions={questions.length}
          selectedAnswer={selectedAnswer}
          submitted={submitted}
          isCorrect={isCorrect}
          showHint={showHint}
          allowHints={hintsEnabled}
          highlightKeywords={settings.highlightKeywords}
          ttsEnabled={settings.ttsEnabled}
          onAnswerChange={setSelectedAnswer}
          onSubmit={handleSubmitAnswer}
          onToggleHint={handleToggleHint}
          onSpeakPrompt={(text) => speakVietnamese(text, { force: true })}
        />

        {/* Post-submit Action Strip */}
        {submitted && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border-2 border-line bg-surface-elevated p-4 shadow-card">
            <div className="flex items-center gap-2.5">
              <CheckCircle2
                className={`h-6 w-6 ${
                  isCorrect ? 'text-success-strong' : 'text-peach-strong'
                }`}
                aria-hidden="true"
              />
              <span className="text-base font-bold text-ink">
                {isCorrect
                  ? 'Chính xác rồi!'
                  : `Đáp án đúng là ${formatAnswerWithUnit(currentQuestion.correctAnswer, currentQuestion.unit)}`}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  playClick();
                  setShowExplanation(true);
                }}
                className="transition-tactile min-h-[48px] rounded-card border-2 border-sky-strong bg-sky-soft px-4 py-2 text-sm font-bold text-sky-strong hover:-translate-y-0.5"
              >
                Xem giải thích chi tiết
              </button>
              <button
                type="button"
                onClick={handleAdvance}
                className="transition-tactile min-h-[48px] rounded-card border-2 border-mint-strong bg-mint px-6 py-2 text-base font-bold text-on-accent shadow-btn hover:-translate-y-0.5"
              >
                {currentIndex + 1 >= questions.length ? 'Xem kết quả' : 'Câu tiếp theo'}
              </button>
            </div>
          </div>
        )}

        <ExplanationModal
          open={showExplanation}
          grade={activeGrade}
          question={currentQuestion}
          userAnswer={selectedAnswer}
          isCorrect={Boolean(isCorrect)}
          onClose={() => setShowExplanation(false)}
          onNext={handleAdvance}
          nextLabel={
            currentIndex + 1 >= questions.length ? 'Xem kết quả' : 'Sang câu tiếp theo'
          }
          ttsEnabled={settings.ttsEnabled}
        />
      </div>
    );
  }

  if (phase === 'summary') {
    const accuracy =
      questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;

    return (
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-6 px-4 pb-28 pt-8 md:pb-12">
        <section className="rounded-card border-2 border-mint-strong bg-surface-elevated p-6 text-center shadow-card sm:p-8">
          <div className="flex justify-center">
            <Mascot
              mascotId={progress.selectedMascot}
              accessory={progress.selectedAccessory}
              mood={accuracy >= 70 ? 'celebrate' : 'encouraging'}
              size="lg"
            />
          </div>

          <h1 className="mt-4 font-display text-3xl font-bold text-ink">
            {accuracy >= 90
              ? 'Xuất sắc quá bé ơi!'
              : accuracy >= 70
                ? 'Bé làm bài rất tốt!'
                : 'Cố gắng rất đáng khen!'}
          </h1>
          <p className="mt-1 text-base text-ink-muted">{sessionTitle}</p>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-card bg-mint-soft p-4">
              <p className="text-xs font-semibold text-mint-strong">Độ chính xác</p>
              <p className="mt-1 font-num text-2xl font-bold text-ink">{accuracy}%</p>
            </div>
            <div className="rounded-card bg-sky-soft p-4">
              <p className="text-xs font-semibold text-sky-strong">Số câu đúng</p>
              <p className="mt-1 font-num text-2xl font-bold text-ink">
                {correctCount}/{questions.length}
              </p>
            </div>
            <div className="rounded-card bg-honey-soft p-4">
              <p className="text-xs font-semibold text-honey-strong">Phần thưởng</p>
              <p className="mt-1 flex items-center justify-center gap-2 font-num text-xl font-bold text-ink">
                <span className="inline-flex items-center gap-1 text-honey-strong">
                  <Coins className="h-5 w-5" aria-hidden="true" />+{earnedReward.coins}
                </span>
                <span className="inline-flex items-center gap-1 text-peach-strong">
                  <Star className="h-5 w-5 fill-current" aria-hidden="true" />+
                  {earnedReward.stars}
                </span>
              </p>
            </div>
            <div className="rounded-card bg-peach-soft p-4">
              <p className="text-xs font-semibold text-peach-strong">Câu cần ôn lại</p>
              <p className="mt-1 font-num text-2xl font-bold text-ink">{mistakeCount}</p>
            </div>
          </div>

          {mistakeCount > 0 && (
            <p className="mt-4 rounded-card bg-surface px-4 py-2.5 text-sm text-ink-muted">
              Toàn bộ{' '}
              <span className="font-num font-bold text-ink">{mistakeCount}</span> câu làm
              nhầm đã được lưu tự động vào Sổ ôn lỗi sai để bé luyện lại cho thật thuộc.
            </p>
          )}

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => startTopicSession(selectedTopic, questionCount)}
              className="transition-tactile inline-flex min-h-[52px] items-center gap-2 rounded-card border-2 border-mint-strong bg-mint px-6 py-3 text-base font-bold text-on-accent shadow-btn hover:-translate-y-0.5"
            >
              <RotateCcw className="h-5 w-5" aria-hidden="true" />
              <span>Luyện thêm lượt mới</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playClick();
                setPhase('setup');
              }}
              className="transition-tactile inline-flex min-h-[52px] items-center gap-2 rounded-card border-2 border-line-strong bg-surface-elevated px-6 py-3 text-base font-bold text-ink hover:border-mint-strong"
            >
              <span>Chọn chuyên đề khác</span>
            </button>
          </div>
        </section>
      </div>
    );
  }

  // Setup screen: pick 1 of 8 topics + count + quick toggles
  const selectedMeta = getTopicMeta(activeGrade, selectedTopic);
  const selectedTopicSupported = isTopicSupportedInSemester(
    activeGrade,
    selectedTopic,
    settings.defaultSemester,
  );

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 pb-28 pt-6 md:pb-12">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold text-ink sm:text-3xl">
            Luyện Tập 8 Chuyên Đề ({GRADE_LABELS[activeGrade].name})
          </h1>
          <p className="mt-1 text-sm text-ink-muted">
            Phạm vi hiện tại: {SEMESTER_LABELS[settings.defaultSemester]} và{' '}
            {LEVEL_LABELS[settings.defaultLevel].name}.
          </p>
        </div>

        {/* Quick toggles */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              playClick();
              onToggleTts();
            }}
            aria-pressed={settings.ttsEnabled}
            className={`transition-tactile inline-flex min-h-[44px] items-center gap-2 rounded-pill border-2 px-4 py-2 text-sm font-bold ${
              settings.ttsEnabled
                ? 'border-sky-strong bg-sky-soft text-sky-strong'
                : 'border-line bg-surface-elevated text-ink-muted'
            }`}
          >
            {settings.ttsEnabled ? (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <VolumeX className="h-4 w-4" aria-hidden="true" />
            )}
            <span>Tự đọc đề: {settings.ttsEnabled ? 'Bật' : 'Tắt'}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              playClick();
              setHintsEnabled((prev) => !prev);
            }}
            aria-pressed={hintsEnabled}
            className={`transition-tactile inline-flex min-h-[44px] items-center gap-2 rounded-pill border-2 px-4 py-2 text-sm font-bold ${
              hintsEnabled
                ? 'border-honey-strong bg-honey-soft text-honey-strong'
                : 'border-line bg-surface-elevated text-ink-muted'
            }`}
          >
            <Lightbulb className="h-4 w-4" aria-hidden="true" />
            <span>Gợi ý: {hintsEnabled ? 'Bật' : 'Tắt'}</span>
          </button>
        </div>
      </div>

      {/* 8 Topic Cards Grid */}
      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        {TOPIC_IDS.map((id) => {
          const meta = getTopicMeta(activeGrade, id);
          const stat = topicStats[id];
          const acc =
            stat.attempted > 0 ? Math.round((stat.correct / stat.attempted) * 100) : null;
          const selected = selectedTopic === id;
          const supported = isTopicSupportedInSemester(
            activeGrade,
            id,
            settings.defaultSemester,
          );
          const IconComp = getTopicIcon(meta.iconName);

          return (
            <button
              key={id}
              type="button"
              onClick={() => {
                playClick();
                setSelectedTopic(id);
              }}
              aria-pressed={selected}
              className={`transition-tactile flex flex-col justify-between rounded-card border-2 p-4 text-left shadow-card hover:-translate-y-0.5 ${getAccentClasses(
                meta.accent,
                selected,
              )} ${!supported ? 'opacity-75' : ''}`}
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-card ${getAccentIconBg(
                      meta.accent,
                    )}`}
                  >
                    <IconComp className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="flex flex-wrap items-center justify-end gap-1.5">
                    {!supported && (
                      <span className="rounded-pill border border-honey-strong bg-honey-soft px-2 py-0.5 text-[11px] font-bold text-honey-strong whitespace-nowrap">
                        Chỉ có ở HK2
                      </span>
                    )}
                    <span className="font-num text-xs font-bold text-ink-muted">
                      Chuyên đề {id}
                    </span>
                  </div>
                </div>
                <h2 className="font-display text-base font-bold text-ink">
                  {meta.shortTitle}
                </h2>
                <p className="text-xs leading-relaxed text-ink-muted">
                  {meta.description}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-line pt-2.5 text-xs">
                <span className="text-ink-muted">
                  {stat.attempted > 0 ? (
                    <>
                      Đã làm <strong className="font-num text-ink">{stat.attempted}</strong>{' '}
                      câu
                    </>
                  ) : (
                    'Chưa luyện'
                  )}
                </span>
                {acc !== null && (
                  <span className="font-num font-bold text-mint-strong">{acc}% đúng</span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Topic Start Bar */}
      <section className="rounded-card border-2 border-mint-strong bg-surface-elevated p-5 shadow-card sm:p-6">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2">
            <h2 className="font-display text-xl font-bold text-ink">
              {selectedMeta.title}
            </h2>
            <p className="max-w-2xl text-sm text-ink-muted">{selectedMeta.description}</p>
            {selectedMeta.sampleTrapTags.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {selectedMeta.sampleTrapTags.slice(0, 2).map((tag) => (
                  <span
                    key={tag}
                    className="rounded-pill bg-peach-soft px-2.5 py-1 text-xs font-semibold text-peach-strong"
                  >
                    Lưu ý: {TRAP_LABELS[tag]}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center lg:shrink-0">
            <div className="flex items-center gap-1.5 rounded-card bg-surface p-1.5">
              {QUESTION_COUNTS.map((cnt) => {
                const active = questionCount === cnt;
                return (
                  <button
                    key={cnt}
                    type="button"
                    onClick={() => {
                      playClick();
                      setQuestionCount(cnt);
                    }}
                    className={`transition-tactile min-h-[44px] rounded-card px-3.5 py-2 font-num text-sm font-bold ${
                      active
                        ? 'bg-surface-elevated text-mint-strong shadow-card'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    {cnt} câu
                  </button>
                );
              })}
            </div>

            {selectedTopicSupported ? (
              <button
                type="button"
                onClick={() => startTopicSession(selectedTopic, questionCount)}
                className="transition-tactile inline-flex min-h-[54px] items-center justify-center gap-2 rounded-card border-2 border-mint-strong bg-mint px-6 py-3 text-base font-bold text-on-accent shadow-btn hover:-translate-y-0.5"
              >
                <Play className="h-5 w-5 fill-current" aria-hidden="true" />
                <span>Bắt đầu luyện tập</span>
              </button>
            ) : (
              <div className="flex flex-col items-stretch gap-2 sm:items-end">
                <span className="text-xs font-bold text-honey-strong">
                  Chuyên đề này chỉ học từ Học kì 2.
                </span>
                {onSwitchToHk2 ? (
                  <button
                    type="button"
                    onClick={() => {
                      playClick();
                      onSwitchToHk2();
                    }}
                    className="transition-tactile inline-flex min-h-[54px] items-center justify-center gap-2 rounded-card border-2 border-sky-strong bg-sky px-5 py-3 text-sm sm:text-base font-bold text-on-accent shadow-btn hover:-translate-y-0.5"
                  >
                    <span>Chuyển sang Học kì 2 để luyện</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled
                    className="inline-flex min-h-[54px] items-center justify-center gap-2 rounded-card border-2 border-line bg-surface px-6 py-3 text-base font-bold text-ink-muted cursor-not-allowed"
                  >
                    <span>Chỉ có ở HK2</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
