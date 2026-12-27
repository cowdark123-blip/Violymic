import type { GeneratorOptions, WorksheetConfig } from '../contracts';
import type {
  CountingItemType,
  Level,
  MatchingCard,
  MatchingGameSet,
  MatchingPair,
  Question,
  Semester,
  SortingGameSet,
  SortingItem,
  TopicId,
} from '../types';
import {
  buildStringOptions,
  canUseCarryOver10,
  isNoBorrowSub,
  isNoCarryAdd,
  kw,
  maxRangeFor,
} from './helpers';
import { createRng, pick, pickDistinct, randInt, shuffle, uid, type Rng } from './rng';
import { generateTopic1Question } from './topic1Numbers';
import { generateTopic2Question } from './topic2Arithmetic';
import { generateTopic3Question } from './topic3Comparison';
import { generateTopic4Question } from './topic4Geometry';
import { generateTopic5Question } from './topic5MeasurementTime';
import { generateTopic6Question } from './topic6WordProblems';
import { generateTopic7Question } from './topic7PatternsIQ';
import { generateTopic8Question } from './topic8AntiTrap';
import { validateMatchingSet, validateQuestion, validateSortingSet } from './validators';
import { capitalizeFirst, numberToVietnamese } from './vietnameseNumbers';

const MATCHING_ITEMS: CountingItemType[] = ['apple', 'star', 'candy', 'flower', 'balloon', 'fish'];

export function generateTopicQuestionInternal(
  topic: TopicId,
  options: GeneratorOptions,
  rng: Rng,
  forceAnswerType?: 'multiple_choice' | 'number_input',
): Question {
  const allowCarry = canUseCarryOver10(options);
  for (let attempt = 0; attempt < 25; attempt++) {
    let q: Question;
    switch (topic) {
      case 1:
        q = generateTopic1Question(options, rng, forceAnswerType);
        break;
      case 2:
        q = generateTopic2Question(options, rng, forceAnswerType);
        break;
      case 3:
        q = generateTopic3Question(options, rng, forceAnswerType);
        break;
      case 4:
        q = generateTopic4Question(options, rng, forceAnswerType);
        break;
      case 5:
        q = generateTopic5Question(options, rng, forceAnswerType);
        break;
      case 6:
        q = generateTopic6Question(options, rng, forceAnswerType);
        break;
      case 7:
        q = generateTopic7Question(options, rng, forceAnswerType);
        break;
      case 8:
        q = generateTopic8Question(options, rng, forceAnswerType);
        break;
    }
    const res = validateQuestion(q, { allowCarryOver10: allowCarry });
    if (res.valid) return q;
  }
  // Final deterministic safe fallback (basic Topic 2 addition)
  return generateTopic2Question(options, rng, forceAnswerType);
}

export function generateTopicQuestion(topic: TopicId, options: GeneratorOptions): Question {
  const rng = createRng(options.seed);
  return generateTopicQuestionInternal(topic, options, rng);
}

/**
 * Generates a no-carry/no-borrow expression evaluating to `target` within [0..maxBound].
 */
function buildExpressionForValue(
  rng: Rng,
  target: number,
  maxBound: number,
  exclude?: string,
  unitSuffix = '',
): string {
  const suffix = unitSuffix ? ` ${unitSuffix}` : '';
  const candidates: string[] = [];

  // Addition decompositions: a + b = target
  for (let a = 1; a < target; a++) {
    const b = target - a;
    if (isNoCarryAdd(a, b)) {
      const expr = `${a}${suffix} + ${b}${suffix}`;
      if (expr !== exclude) candidates.push(expr);
    }
  }
  // Subtraction decompositions: (target + b) - b = target
  const maxSub = Math.min(maxBound - target, Math.max(9, Math.floor(maxBound / 2)));
  for (let b = 1; b <= maxSub; b++) {
    const a = target + b;
    if (a <= maxBound && isNoBorrowSub(a, b)) {
      const expr = `${a}${suffix} - ${b}${suffix}`;
      if (expr !== exclude) candidates.push(expr);
    }
  }

  if (candidates.length > 0) {
    return pick(rng, candidates);
  }
  // Guaranteed valid fallback (e.g., target = 0 -> "3 - 3" or target = 1 -> "2 - 1")
  if (target === 0) {
    const k = randInt(rng, 1, Math.min(9, maxBound));
    const expr = `${k}${suffix} - ${k}${suffix}`;
    if (expr !== exclude) return expr;
    return `${k + 1}${suffix} - ${k + 1}${suffix}`;
  }
  const fallback = `${target}${suffix} + 0${suffix}`;
  return fallback !== exclude ? fallback : `${target}${suffix} - 0${suffix}`;
}

export function generateMatchingSet(options: GeneratorOptions): MatchingGameSet {
  const rng = createRng(options.seed);
  const { semester, level } = options;
  const pairCount = level === 'truong' ? 6 : 10;
  const pairPoints =
    pairCount === 6
      ? [16, 16, 16, 16, 16, 20]
      : [10, 10, 10, 10, 10, 10, 10, 10, 10, 10];

  const maxN = maxRangeFor(semester, level);
  // Build pool of strictly distinct values
  const valuePool: number[] = [];
  const minVal = semester === 'hk1' && pairCount === 10 ? 1 : semester === 'hk1' ? 1 : 2;
  for (let v = minVal; v <= maxN; v++) valuePool.push(v);
  const chosenValues = pickDistinct(rng, valuePool, pairCount);

  const pairs: MatchingPair[] = [];
  let usedClockCount = 0;
  let usedCountingCount = 0;

  for (let i = 0; i < chosenValues.length; i++) {
    const v = chosenValues[i];
    const pairId = uid('mpair', rng);
    let left: MatchingCard;
    let right: MatchingCard;
    let explainText: string;

    // Assign varied pair kinds while ensuring distinct left/right displays
    const canClock = semester !== 'hk1' && v >= 1 && v <= 12 && usedClockCount < 1;
    const canCount = v >= 2 && v <= 10 && usedCountingCount < 2;

    if (canClock && i === 1) {
      usedClockCount++;
      left = {
        id: uid('mcL', rng),
        pairId,
        display: 'Đồng hồ',
        subVisual: { kind: 'clock', hour: v, minute: 0, showQuarterMarks: true },
        numericValue: v,
      };
      right = {
        id: uid('mcR', rng),
        pairId,
        display: `${v} giờ`,
        numericValue: v,
      };
      explainText = `Kim ngắn chỉ số ${v}, kim dài chỉ số 12 là ${v} giờ.`;
    } else if (canCount && (i === 0 || (level === 'truong' && i === 2))) {
      usedCountingCount++;
      const itemType = pick(rng, MATCHING_ITEMS);
      left = {
        id: uid('mcL', rng),
        pairId,
        display: `Đếm hình (${usedCountingCount})`,
        subVisual: { kind: 'counting', groups: [{ item: itemType, count: v }] },
        numericValue: v,
      };
      right = {
        id: uid('mcR', rng),
        pairId,
        display: String(v),
        numericValue: v,
      };
      explainText = `Đếm trong hình có đúng ${v} hình.`;
    } else if (i % 4 === 2) {
      // Vietnamese word <-> number
      const word = capitalizeFirst(numberToVietnamese(v));
      left = {
        id: uid('mcL', rng),
        pairId,
        display: word,
        numericValue: v,
      };
      right = {
        id: uid('mcR', rng),
        pairId,
        display: String(v),
        numericValue: v,
      };
      explainText = `"${word}" viết bằng chữ số là ${v}.`;
    } else if (level !== 'truong' && i % 3 === 0) {
      // Expression <-> Expression
      const expr1 = buildExpressionForValue(rng, v, maxN);
      const expr2 = buildExpressionForValue(rng, v, maxN, expr1);
      left = {
        id: uid('mcL', rng),
        pairId,
        display: expr1,
        numericValue: v,
      };
      right = {
        id: uid('mcR', rng),
        pairId,
        display: expr2,
        numericValue: v,
      };
      explainText = `Cả hai phép tính ${expr1} và ${expr2} đều có kết quả bằng ${v}.`;
    } else {
      // Expression <-> Number
      const expr = buildExpressionForValue(rng, v, maxN);
      left = {
        id: uid('mcL', rng),
        pairId,
        display: expr,
        numericValue: v,
      };
      right = {
        id: uid('mcR', rng),
        pairId,
        display: String(v),
        numericValue: v,
      };
      explainText = `Tính ${expr} = ${v}.`;
    }

    pairs.push({
      pairId,
      numericValue: v,
      left,
      right,
      explainText,
    });
  }

  const cards = shuffle(
    rng,
    pairs.flatMap((p) => [p.left, p.right]),
  );

  const set: MatchingGameSet = {
    pairs,
    cards,
    pairPoints,
    totalPoints: 100,
  };

  const check = validateMatchingSet(set);
  if (!check.valid) {
    throw new Error(`generateMatchingSet failed validation: ${check.errors.join('; ')}`);
  }
  return set;
}

export function generateSortingGrid(options: GeneratorOptions): SortingGameSet {
  const rng = createRng(options.seed);
  const { semester, level } = options;

  const itemCount = level === 'truong' ? 9 : level === 'quoc_gia' ? 16 : 12;
  const gridCols: 3 | 4 = itemCount === 9 ? 3 : 4;
  const direction: 'asc' | 'desc' =
    level === 'truong' ? (rng() < 0.65 ? 'asc' : 'desc') : rng() < 0.5 ? 'asc' : 'desc';

  // Ensure value range always has enough strictly distinct integers (e.g., 16 items in hk1 needs 0..19)
  const baseMax = maxRangeFor(semester, level);
  const effectiveMax = Math.max(baseMax, itemCount + 3);
  const valuePool: number[] = [];
  const minVal = semester === 'hk1' && itemCount >= 12 ? 0 : 1;
  for (let v = minVal; v <= effectiveMax; v++) valuePool.push(v);
  const chosenValues = pickDistinct(rng, valuePool, itemCount);

  // Unit consistency: either ALL items are cm lengths OR ALL items are unitless!
  const allCm = semester !== 'hk1' && rng() < 0.2;
  const usedDisplays = new Set<string>();

  const items: SortingItem[] = chosenValues.map((v, idx) => {
    let display: string;
    let explainText: string;

    if (allCm) {
      if (idx % 2 === 0 || level === 'truong') {
        display = `${v} cm`;
        explainText = `Độ dài là ${v} cm.`;
      } else {
        const expr = buildExpressionForValue(rng, v, effectiveMax, undefined, 'cm');
        display = expr;
        explainText = `Tính ${expr} = ${v} cm.`;
      }
    } else {
      const styleRoll = idx % 4;
      if (styleRoll === 0) {
        display = String(v);
        explainText = `Giá trị là số ${v}.`;
      } else if (styleRoll === 3 && v <= 100 && level !== 'truong') {
        const word = capitalizeFirst(numberToVietnamese(v));
        display = word;
        explainText = `"${word}" là số ${v}.`;
      } else {
        const expr = buildExpressionForValue(rng, v, effectiveMax);
        display = expr;
        explainText = `Tính ${expr} = ${v}.`;
      }
    }

    if (usedDisplays.has(display)) {
      display = allCm ? `${v} cm` : String(v);
    }
    usedDisplays.add(display);

    return {
      id: uid('sort', rng),
      display,
      numericValue: v,
      explainText,
    };
  });

  const set: SortingGameSet = {
    direction,
    items: shuffle(rng, items),
    gridCols,
    highlightDirection: options.highlightKeywords !== false,
    totalPoints: 100,
  };

  const check = validateSortingSet(set);
  if (!check.valid) {
    throw new Error(`generateSortingGrid failed validation: ${check.errors.join('; ')}`);
  }
  return set;
}

export function generateAdventureSet(options: GeneratorOptions): Question[] {
  const rng = createRng(options.seed);
  const topics: TopicId[] =
    options.semester === 'hk1'
      ? [1, 2, 3, 4, 6, 7, 1, 2, 6, 8]
      : [1, 2, 3, 4, 5, 6, 7, 2, 5, 8];

  return topics.map((topic) =>
    generateTopicQuestionInternal(topic, options, rng, 'multiple_choice'),
  );
}

export function generateTreasureSet(options: GeneratorOptions): Question[] {
  const rng = createRng(options.seed);
  const topics: TopicId[] =
    options.semester === 'hk1'
      ? [1, 2, 4, 6, 7, 2, 4, 6, 7, 8]
      : [1, 2, 4, 5, 6, 7, 5, 4, 6, 8];

  return topics.map((topic) =>
    generateTopicQuestionInternal(topic, options, rng, 'number_input'),
  );
}

export function generateMixedFinalSet(options: GeneratorOptions): Question[] {
  const rng = createRng(options.seed);
  const mcTopics: TopicId[] =
    options.semester === 'hk1' ? [1, 3, 4, 7, 8] : [1, 3, 5, 7, 8];
  const inputTopics: TopicId[] =
    options.semester === 'hk1' ? [2, 4, 6, 2, 7] : [2, 4, 5, 6, 8];

  const mcQuestions = mcTopics.map((t) =>
    generateTopicQuestionInternal(t, options, rng, 'multiple_choice'),
  );
  const inputQuestions = inputTopics.map((t) =>
    generateTopicQuestionInternal(t, options, rng, 'number_input'),
  );

  // Interleave 5 MC + 5 number_input smoothly
  const result: Question[] = [];
  for (let i = 0; i < 5; i++) {
    result.push(mcQuestions[i]);
    result.push(inputQuestions[i]);
  }
  return result;
}

export function generatePracticeSet(options: GeneratorOptions & { count: number }): Question[] {
  const rng = createRng(options.seed);
  const count = Math.max(1, options.count || 10);
  const defaultTopics: TopicId[] =
    options.semester === 'hk1' ? [1, 2, 3, 4, 6, 7, 8] : [1, 2, 3, 4, 5, 6, 7, 8];

  const questions: Question[] = [];
  for (let i = 0; i < count; i++) {
    const topic = options.topic ?? defaultTopics[i % defaultTopics.length];
    const forceType = i % 4 === 3 && topic !== 3 ? 'number_input' : undefined;
    questions.push(generateTopicQuestionInternal(topic, options, rng, forceType));
  }
  return questions;
}

export function generateWorksheet(
  config: WorksheetConfig,
  allowCarryOver10 = false,
): Question[] {
  const rng = createRng();
  const count = Math.max(1, config.questionCount);
  const topics: TopicId[] =
    config.topics.length > 0
      ? config.topics
      : config.semester === 'hk1'
        ? [1, 2, 3, 4, 6, 7, 8]
        : [1, 2, 3, 4, 5, 6, 7, 8];

  const genOpts: GeneratorOptions = {
    semester: config.semester,
    level: config.level,
    allowCarryOver10,
    highlightKeywords: true,
  };

  const questions: Question[] = [];
  for (let i = 0; i < count; i++) {
    const topic = topics[i % topics.length];
    let q = generateTopicQuestionInternal(topic, genOpts, rng);
    if (!config.includeVisuals && q.visualPayload) {
      // Try a few times to get a text-only question for compact printouts
      for (let retry = 0; retry < 6; retry++) {
        const cand = generateTopicQuestionInternal(topic, genOpts, rng);
        if (!cand.visualPayload) {
          q = cand;
          break;
        }
      }
    }
    questions.push(q);
  }
  return questions;
}

export function createMistakeQuestionFromPair(
  pair: MatchingPair,
  wrongCardDisplay: string,
  semester: Semester,
  level: Level,
): Question {
  const rng = createRng();
  const visualPayload = pair.left.subVisual ?? pair.right.subVisual;
  const promptCard = pair.left.subVisual ? pair.left : pair.left;
  const targetCard = pair.right;
  const isHour = targetCard.display.endsWith('giờ');
  const isCm = targetCard.display.endsWith('cm');

  const formatLike = (n: number): string => {
    if (isHour) return `${Math.max(1, Math.min(12, n))} giờ`;
    if (isCm) return `${Math.max(1, n)} cm`;
    return String(Math.max(0, n));
  };

  const distractorPool: string[] = [];
  if (
    wrongCardDisplay &&
    wrongCardDisplay.trim() !== targetCard.display.trim() &&
    wrongCardDisplay.trim() !== promptCard.display.trim()
  ) {
    distractorPool.push(wrongCardDisplay);
  }
  for (const delta of [1, -1, 2, -2, 3, 4]) {
    const candidate = formatLike(pair.numericValue + delta);
    if (candidate !== targetCard.display && candidate !== promptCard.display) {
      distractorPool.push(candidate);
    }
  }

  const promptText = promptCard.subVisual
    ? 'Quan sát hình bên dưới và chọn đáp án có giá trị BẰNG với hình đó:'
    : `Chọn đáp án có giá trị BẰNG với "${promptCard.display}":`;

  return {
    id: uid('msq_pair', rng),
    topic: 2,
    semester,
    level,
    promptText,
    highlightKeywords: ['BẰNG'],
    visualPayload,
    answerType: 'multiple_choice',
    correctAnswer: targetCard.display,
    options: buildStringOptions(rng, targetCard.display, distractorPool, 4),
    trapTag: pair.trapTag,
    kidExplanationSteps: [
      pair.explainText,
      `Giá trị đúng là ${pair.numericValue}, khớp với đáp án "${targetCard.display}".`,
      wrongCardDisplay && wrongCardDisplay !== targetCard.display
        ? `Lưu ý: "${wrongCardDisplay}" không có cùng giá trị với "${promptCard.display}".`
        : 'Hãy tính thật cẩn thận từng thẻ trước khi ghép đôi nhé!',
    ],
    hintText: `Tính giá trị của "${promptCard.display}" rồi tìm đáp án có kết quả giống hệt.`,
  };
}

export function createMistakeQuestionFromSorting(
  expectedItem: SortingItem,
  clickedItem: SortingItem,
  direction: 'asc' | 'desc',
  semester: Semester,
  level: Level,
): Question {
  const rng = createRng();
  const dirLabel = direction === 'asc' ? 'TĂNG DẦN (từ bé đến lớn)' : 'GIẢM DẦN (từ lớn đến bé)';
  const correctDisplay = expectedItem.display;
  const wrongDisplay =
    clickedItem.display !== expectedItem.display
      ? clickedItem.display
      : String(expectedItem.numericValue + (direction === 'asc' ? 1 : -1));

  const compText =
    direction === 'asc'
      ? `Vì ${expectedItem.numericValue} < ${clickedItem.numericValue} nên khi xếp TĂNG DẦN phải chọn "${expectedItem.display}" trước.`
      : `Vì ${expectedItem.numericValue} > ${clickedItem.numericValue} nên khi xếp GIẢM DẦN phải chọn "${expectedItem.display}" trước.`;

  return {
    id: uid('msq_sort', rng),
    topic: 3,
    semester,
    level,
    promptText: `Khi sắp xếp theo thứ tự ${dirLabel}, giữa "${expectedItem.display}" và "${wrongDisplay}", giá trị nào cần chọn TRƯỚC?`,
    highlightKeywords: kw({ semester, level, highlightKeywords: true }, [
      direction === 'asc' ? 'TĂNG DẦN' : 'GIẢM DẦN',
      'TRƯỚC',
    ]),
    answerType: 'multiple_choice',
    correctAnswer: correctDisplay,
    options: shuffle(rng, [correctDisplay, wrongDisplay]),
    trapTag: 'nham_tang_giam',
    kidExplanationSteps: [
      `Tính giá trị từng ô: "${expectedItem.display}" = ${expectedItem.numericValue} (${expectedItem.explainText})`,
      `Ô còn lại: "${wrongDisplay}" = ${clickedItem.numericValue} (${clickedItem.explainText})`,
      compText,
    ],
    hintText:
      direction === 'asc'
        ? 'Sắp xếp TĂNG DẦN nghĩa là chọn giá trị BÉ hơn trước!'
        : 'Sắp xếp GIẢM DẦN nghĩa là chọn giá trị LỚN hơn trước!',
  };
}
