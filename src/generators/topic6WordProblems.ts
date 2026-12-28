import type { GeneratorOptions } from '../contracts';
import type { Question } from '../types';
import {
  buildNumericOptions,
  isNoBorrowSub,
  isNoCarryAdd,
  kw,
  maxRangeFor,
  pickKidName,
  pickNoBorrowSubPair,
  pickNoCarryAddPair,
} from './helpers';
import { createRng, pick, pickDistinct, randInt, uid, type Rng } from './rng';

const STORY_OBJECTS = [
  { noun: 'quả táo', unit: 'quả' },
  { noun: 'viên kẹo', unit: 'viên' },
  { noun: 'viên bi', unit: 'viên' },
  { noun: 'chiếc bút chì', unit: 'chiếc' },
  { noun: 'con gà', unit: 'con' },
  { noun: 'bông hoa', unit: 'bông' },
  { noun: 'chiếc xe đạp', unit: 'chiếc' },
] as const;

function genAddSubStory(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const maxN = maxRangeFor(semester, level);
  const twoDigitBias = semester !== 'hk1' && level !== 'truong';
  const name = pickKidName(rng);
  const obj = pick(rng, STORY_OBJECTS);
  const isAdd = rng() < 0.5;

  if (isAdd) {
    const [a, b] = pickNoCarryAddPair(rng, maxN, 2, 1, twoDigitBias);
    const ans = a + b;
    return {
      id: uid('t6_add', rng),
      topic: 6,
      semester,
      level,
      promptText: `Bạn ${name} có ${a} ${obj.noun}. Mẹ cho ${name} thêm ${b} ${obj.noun} nữa. Hỏi ${name} có tất cả bao nhiêu ${obj.noun}?`,
      highlightKeywords: kw(options, ['thêm', 'tất cả']),
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(ans),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, ans, [Math.abs(a - b), ans + 1, Math.max(0, ans - 1)], 0, semester === 'hk1' ? 10 : 100),
      unit: obj.unit,
      kidExplanationSteps: [
        `Từ khóa "cho thêm" và "tất cả" nghĩa là ta dùng phép CỘNG.`,
        `Số ${obj.noun} bạn ${name} có tất cả là: ${a} + ${b} = ${ans} (${obj.noun}).`,
      ],
      hintText: `"Thêm" và hỏi "tất cả" thì mình làm phép tính cộng nhé!`,
    };
  }

  const [a, b] = pickNoBorrowSubPair(rng, maxN, 1, 1, twoDigitBias);
  const ans = a - b;
  return {
    id: uid('t6_sub', rng),
    topic: 6,
    semester,
    level,
    promptText: `Bạn ${name} có ${a} ${obj.noun}. ${name} tặng bạn ${b} ${obj.noun}. Hỏi ${name} còn lại bao nhiêu ${obj.noun}?`,
    highlightKeywords: kw(options, ['tặng', 'còn lại']),
    answerType: asInput ? 'number_input' : 'multiple_choice',
    correctAnswer: String(ans),
    options: asInput
      ? undefined
      : buildNumericOptions(rng, ans, [ans + 1, Math.max(0, ans - 1), Math.min(100, a + b)], 0, semester === 'hk1' ? 10 : 100),
    unit: obj.unit,
    kidExplanationSteps: [
      `Từ khóa "tặng" và "còn lại" nghĩa là ta dùng phép TRỪ.`,
      `Số ${obj.noun} bạn ${name} còn lại là: ${a} - ${b} = ${ans} (${obj.noun}).`,
    ],
    hintText: `Đem tặng đi tức là bớt đi, ta dùng phép trừ.`,
  };
}

export function genMoreFewerStory(
  rng: Rng,
  options: GeneratorOptions,
  asInput: boolean,
  reverseTrap = false,
): Question {
  const { semester, level } = options;
  const maxN = maxRangeFor(semester, level);
  const twoDigitBias = semester !== 'hk1' && level !== 'truong';
  const [n1, n2] = pickDistinct(rng, ['An', 'Bình', 'Chi', 'Hà', 'Khoa', 'Lan', 'Minh', 'Na'], 2);
  const obj = pick(rng, STORY_OBJECTS);

  if (reverseTrap || (level !== 'truong' && rng() < 0.45)) {
    // Reverse wording trap: "n1 has A, n1 has B MORE than n2 -> n2 has A - B!"
    const [a, b] = pickNoBorrowSubPair(rng, maxN, 1, 2, twoDigitBias);
    const ans = a - b;
    const trapVal = a + b <= 100 ? a + b : ans + 2;
    return {
      id: uid('t6_rev', rng),
      topic: 6,
      semester,
      level,
      promptText: `${n1} có ${a} ${obj.noun}. ${n1} có NHIỀU HƠN ${n2} ${b} ${obj.noun}. Hỏi ${n2} có bao nhiêu ${obj.noun}?`,
      highlightKeywords: kw(options, ['NHIỀU HƠN', n1, n2]),
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(ans),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, ans, [trapVal, ans + 1, Math.max(0, ans - 1)], 0, semester === 'hk1' ? 10 : 100),
      unit: obj.unit,
      trapTag: 'nham_them_bot',
      kidExplanationSteps: [
        `Đọc thật kĩ ai nhiều hơn! ${n1} có nhiều hơn ${n2}, nghĩa là ${n2} có ÍT HƠN ${n1}.`,
        `Nên ta phải làm phép TRỪ: ${a} - ${b} = ${ans} (${obj.noun}).`,
      ],
      hintText: `Cẩn thận bẫy! ${n1} nhiều hơn ${n2} thì ${n2} phải có ÍT hơn ${n1} nhé.`,
    };
  }

  const askFewer = rng() < 0.55;
  if (askFewer) {
    const [a, b] = pickNoBorrowSubPair(rng, maxN, 1, 1, twoDigitBias);
    const ans = a - b;
    const trapVal = a + b <= 100 ? a + b : ans + 2;
    return {
      id: uid('t6_few', rng),
      topic: 6,
      semester,
      level,
      promptText: `${n1} có ${a} ${obj.noun}. ${n2} có ÍT HƠN ${n1} ${b} ${obj.noun}. Hỏi ${n2} có bao nhiêu ${obj.noun}?`,
      highlightKeywords: kw(options, ['ÍT HƠN']),
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(ans),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, ans, [trapVal, ans + 1, Math.max(0, ans - 1)], 0, semester === 'hk1' ? 10 : 100),
      unit: obj.unit,
      trapTag: 'nham_them_bot',
      kidExplanationSteps: [
        `${n2} có ÍT HƠN ${n1} ${b} ${obj.noun} nên ta làm phép TRỪ.`,
        `Số ${obj.noun} của ${n2} là: ${a} - ${b} = ${ans} (${obj.noun}).`,
      ],
      hintText: `"Ít hơn" nghĩa là số lượng nhỏ hơn, ta làm phép trừ.`,
    };
  }

  const [a, b] = pickNoCarryAddPair(rng, maxN, 2, 1, twoDigitBias);
  const ans = a + b;
  return {
    id: uid('t6_more', rng),
    topic: 6,
    semester,
    level,
    promptText: `${n1} có ${a} ${obj.noun}. ${n2} có NHIỀU HƠN ${n1} ${b} ${obj.noun}. Hỏi ${n2} có bao nhiêu ${obj.noun}?`,
    highlightKeywords: kw(options, ['NHIỀU HƠN']),
    answerType: asInput ? 'number_input' : 'multiple_choice',
    correctAnswer: String(ans),
    options: asInput
      ? undefined
      : buildNumericOptions(rng, ans, [Math.abs(a - b), ans + 1, Math.max(0, ans - 1)], 0, semester === 'hk1' ? 10 : 100),
    unit: obj.unit,
    kidExplanationSteps: [
      `${n2} có NHIỀU HƠN ${n1} ${b} ${obj.noun} nên ta làm phép CỘNG.`,
      `Số ${obj.noun} của ${n2} là: ${a} + ${b} = ${ans} (${obj.noun}).`,
    ],
    hintText: `"Nhiều hơn" nghĩa là cộng thêm vào số của ${n1}.`,
  };
}

export function genQueueProblem(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const name = pickKidName(rng);
  const maxTotal = semester === 'hk1' ? 10 : 18;
  const variantA = rng() < 0.65;

  if (variantA) {
    // "đứng thứ L từ trái sang và thứ R từ phải sang" -> L + R - 1
    let leftPos = 3;
    let rightPos = 4;
    for (let attempt = 0; attempt < 150; attempt++) {
      const l = randInt(rng, 2, Math.min(7, maxTotal - 2));
      const r = randInt(rng, 2, Math.min(7, maxTotal - l));
      const sum = l + r;
      if (sum <= maxTotal && isNoCarryAdd(l, r) && isNoBorrowSub(sum, 1)) {
        leftPos = l;
        rightPos = r;
        break;
      }
    }
    const sum = leftPos + rightPos;
    const ans = sum - 1;
    return {
      id: uid('t6_queue', rng),
      topic: 6,
      semester,
      level,
      promptText: `Các bạn xếp thành một hàng ngang. ${name} đứng thứ ${leftPos} từ trái sang và đứng thứ ${rightPos} từ phải sang. Hỏi hàng đó có tất cả bao nhiêu bạn?`,
      highlightKeywords: kw(options, [`thứ ${leftPos}`, `thứ ${rightPos}`, 'tất cả']),
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(ans),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, ans, [sum, ans - 1, sum + 1], 2, semester === 'hk1' ? 10 : 20),
      unit: 'bạn',
      trapTag: 'quen_tru_1_xep_hang',
      kidExplanationSteps: [
        `Nếu cộng ${leftPos} + ${rightPos} = ${sum} thì bạn ${name} đã bị đếm HAI LẦN!`,
        `Vì vậy ta phải trừ đi 1 lần đếm trùng của bạn ${name}.`,
        `Số bạn trong hàng là: ${leftPos} + ${rightPos} - 1 = ${ans} bạn.`,
      ],
      hintText: `Cẩn thận bẫy! Đếm từ trái và từ phải đều tính bạn ${name}, nên phải TRỪ ĐI 1 nhé!`,
    };
  }

  // Variant B: "trước có A bạn và sau có B bạn" -> A + B + 1
  let before = 2;
  let after = 3;
  for (let attempt = 0; attempt < 150; attempt++) {
    const a = randInt(rng, 2, Math.min(6, maxTotal - 3));
    const b = randInt(rng, 2, Math.min(6, maxTotal - a - 1));
    const sum = a + b;
    if (sum + 1 <= maxTotal && isNoCarryAdd(a, b) && isNoCarryAdd(sum, 1)) {
      before = a;
      after = b;
      break;
    }
  }
  const sum = before + after;
  const ans = sum + 1;
  return {
    id: uid('t6_queue2', rng),
    topic: 6,
    semester,
    level,
    promptText: `Trong một hàng dọc, phía trước ${name} có ${before} bạn và phía sau ${name} có ${after} bạn. Hỏi hàng đó có tất cả bao nhiêu bạn?`,
    highlightKeywords: kw(options, ['phía trước', 'phía sau', 'tất cả']),
    answerType: asInput ? 'number_input' : 'multiple_choice',
    correctAnswer: String(ans),
    options: asInput
      ? undefined
      : buildNumericOptions(rng, ans, [sum, ans + 1, sum - 1], 2, semester === 'hk1' ? 10 : 20),
    unit: 'bạn',
    trapTag: 'quen_tru_1_xep_hang',
    kidExplanationSteps: [
      `Ngoài ${before} bạn phía trước và ${after} bạn phía sau, còn có CẢ bạn ${name} nữa!`,
      `Ta cộng thêm 1 cho bạn ${name}: ${before} + ${after} + 1 = ${ans} bạn.`,
    ],
    hintText: `Đừng quên cộng thêm chính bạn ${name} đang đứng ở giữa nhé!`,
  };
}

export function genAgeInvarianceProblem(
  rng: Rng,
  options: GeneratorOptions,
  asInput: boolean,
): Question {
  const { semester, level } = options;
  const maxAge = semester === 'hk1' ? 10 : 18;
  let older = 9;
  let younger = 5;
  for (let attempt = 0; attempt < 150; attempt++) {
    const o = randInt(rng, 6, maxAge);
    const y = randInt(rng, 2, o - 2);
    if (isNoBorrowSub(o, y)) {
      older = o;
      younger = y;
      break;
    }
  }
  const years = randInt(rng, 2, 5);
  const diff = older - younger;
  const trapPlusYears = diff + years;

  return {
    id: uid('t6_age', rng),
    topic: 6,
    semester,
    level,
    promptText: `Hiện nay anh Minh ${older} tuổi, em Na ${younger} tuổi. Hỏi ${years} năm nữa anh Minh hơn em Na bao nhiêu tuổi?`,
    highlightKeywords: kw(options, [`${years} năm nữa`, 'hơn', 'bao nhiêu tuổi']),
    answerType: asInput ? 'number_input' : 'multiple_choice',
    correctAnswer: String(diff),
    options: asInput
      ? undefined
      : buildNumericOptions(rng, diff, [trapPlusYears, diff + 1, Math.max(1, diff - 1)], 1, semester === 'hk1' ? 10 : 25),
    unit: 'tuổi',
    trapTag: 'tuoi_khong_doi',
    kidExplanationSteps: [
      `Mỗi năm cả anh Minh và em Na đều tăng thêm 1 tuổi, nên hiệu số tuổi của hai anh em KHÔNG BAO GIỜ THAY ĐỔI.`,
      `Hiện nay anh Minh hơn em Na: ${older} - ${younger} = ${diff} tuổi.`,
      `Vậy ${years} năm nữa anh Minh vẫn hơn em Na ${diff} tuổi.`,
    ],
    hintText: `Mẹo hay: Cả hai anh em cùng lớn lên mỗi năm, nên khoảng cách tuổi giữa hai người không đổi!`,
  };
}

export function generateTopic6Question(
  options: GeneratorOptions,
  rng?: Rng,
  forceAnswerType?: 'multiple_choice' | 'number_input',
): Question {
  const r = rng ?? createRng(options.seed);
  const { level } = options;
  const asInput = forceAnswerType === 'number_input';

  const builders: Array<() => Question> = [
    () => genAddSubStory(r, options, asInput),
    () => genMoreFewerStory(r, options, asInput),
  ];

  if (level !== 'truong') {
    builders.push(() => genQueueProblem(r, options, asInput));
  }
  if (level === 'tinh' || level === 'quoc_gia') {
    builders.push(() => genAgeInvarianceProblem(r, options, asInput));
  }

  return pick(r, builders)();
}
