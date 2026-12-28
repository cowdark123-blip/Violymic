import type { GeneratorOptions } from '../contracts';
import type { Question } from '../types';
import {
  buildNumericOptions,
  buildStringOptions,
  kw,
  maxRangeFor,
  pickNoBorrowSubPair,
  pickNoCarryAddPair,
} from './helpers';
import { createRng, pick, pickDistinct, randInt, shuffle, uid, type Rng } from './rng';

interface ExprItem {
  text: string;
  value: number;
}

function makeSimpleExpr(rng: Rng, maxN: number, twoDigitBias: boolean): ExprItem {
  if (rng() < 0.5) {
    const [a, b] = pickNoCarryAddPair(rng, maxN, 1, 1, twoDigitBias);
    return { text: `${a} + ${b}`, value: a + b };
  }
  const [a, b] = pickNoBorrowSubPair(rng, maxN, 1, 0, twoDigitBias);
  return { text: `${a} - ${b}`, value: a - b };
}

function genCompareTwoExpressions(rng: Rng, options: GeneratorOptions): Question {
  const { semester, level } = options;
  const maxN = maxRangeFor(semester, level);
  const twoDigitBias = semester !== 'hk1' && level !== 'truong';

  if (level === 'truong' && rng() < 0.45) {
    const a = randInt(rng, 1, maxN);
    const b = rng() < 0.25 ? a : randInt(rng, 1, maxN);
    const sign = a > b ? '>' : a < b ? '<' : '=';
    return {
      id: uid('t3_cmpn', rng),
      topic: 3,
      semester,
      level,
      promptText: `Điền dấu thích hợp (>, <, =) vào chỗ chấm: ${a} ... ${b}`,
      highlightKeywords: kw(options, ['>', '<', '=']),
      answerType: 'multiple_choice',
      correctAnswer: sign,
      options: ['>', '<', '='],
      kidExplanationSteps: [
        `So sánh hai số ${a} và ${b}.`,
        a === b
          ? `Hai số bằng nhau nên điền dấu =.`
          : a > b
            ? `Số ${a} lớn hơn số ${b} nên điền dấu >.`
            : `Số ${a} bé hơn số ${b} nên điền dấu <.`,
      ],
      hintText: `Miệng dấu lớn luôn mở về phía số lớn hơn nhé!`,
    };
  }

  const left = makeSimpleExpr(rng, maxN, twoDigitBias);
  // 25% chance make equal expression
  let right = makeSimpleExpr(rng, maxN, twoDigitBias);
  if (rng() < 0.25) {
    for (let i = 0; i < 60; i++) {
      const cand = makeSimpleExpr(rng, maxN, twoDigitBias);
      if (cand.value === left.value && cand.text !== left.text) {
        right = cand;
        break;
      }
    }
  }

  const sign = left.value > right.value ? '>' : left.value < right.value ? '<' : '=';
  return {
    id: uid('t3_cmpe', rng),
    topic: 3,
    semester,
    level,
    promptText: `Điền dấu thích hợp (>, <, =) vào chỗ chấm: ${left.text} ... ${right.text}`,
    highlightKeywords: kw(options, ['>', '<', '=']),
    answerType: 'multiple_choice',
    correctAnswer: sign,
    options: ['>', '<', '='],
    kidExplanationSteps: [
      `Tính bên trái: ${left.text} = ${left.value}.`,
      `Tính bên phải: ${right.text} = ${right.value}.`,
      `So sánh ${left.value} ${sign} ${right.value} nên điền dấu ${sign}.`,
    ],
    hintText: `Hãy tính kết quả của từng phép tính hai bên trước rồi mới so sánh.`,
  };
}

function genExtremumOfFourExpressions(rng: Rng, options: GeneratorOptions): Question {
  const { semester, level } = options;
  const maxN = maxRangeFor(semester, level);
  const twoDigitBias = semester !== 'hk1' && level !== 'truong';
  const findLargest = rng() < 0.5;

  const items: ExprItem[] = [];
  const usedVals = new Set<number>();
  for (let i = 0; i < 200 && items.length < 4; i++) {
    const e = makeSimpleExpr(rng, maxN, twoDigitBias);
    if (!usedVals.has(e.value)) {
      usedVals.add(e.value);
      items.push(e);
    }
  }
  while (items.length < 4) {
    const v = items.length + 1;
    if (!usedVals.has(v)) {
      usedVals.add(v);
      items.push({ text: `${v} + 0`, value: v });
    }
  }

  const sorted = [...items].sort((a, b) => a.value - b.value);
  const winner = findLargest ? sorted[sorted.length - 1] : sorted[0];
  const label = findLargest ? 'LỚN NHẤT' : 'BÉ NHẤT';

  return {
    id: uid('t3_ext', rng),
    topic: 3,
    semester,
    level,
    promptText: `Phép tính nào dưới đây có kết quả ${label}?`,
    highlightKeywords: kw(options, [label]),
    answerType: 'multiple_choice',
    correctAnswer: winner.text,
    options: shuffle(rng, items.map((x) => x.text)),
    kidExplanationSteps: [
      ...items.map((x) => `• ${x.text} = ${x.value}`),
      `So sánh các kết quả, giá trị ${label.toLowerCase()} là ${winner.value} (ứng với ${winner.text}).`,
    ],
    hintText: `Tính kết quả từng phép tính ra nháp rồi chọn kết quả ${label.toLowerCase()}.`,
  };
}

function genOrderingTrap(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const maxN = maxRangeFor(semester, level);
  const pool: number[] = [];
  for (let i = 1; i <= maxN; i++) pool.push(i);
  const nums = pickDistinct(rng, pool, 4);
  const asc = [...nums].sort((a, b) => a - b);
  const desc = [...asc].reverse();
  const isDesc = rng() < 0.55;
  const dirLabel = isDesc ? 'GIẢM DẦN' : 'TĂNG DẦN';
  const targetArr = isDesc ? desc : asc;

  if (asInput || rng() < 0.45) {
    const posIdx = pick(rng, [1, 2] as const); // 2nd or 3rd position
    const posWord = posIdx === 1 ? 'thứ hai' : 'thứ ba';
    const ans = targetArr[posIdx];
    const oppositeAns = (isDesc ? asc : desc)[posIdx];

    return {
      id: uid('t3_ordpos', rng),
      topic: 3,
      semester,
      level,
      promptText: `Khi sắp xếp các số ${nums.join(', ')} theo thứ tự ${dirLabel}, số đứng ở vị trí ${posWord} là số nào?`,
      highlightKeywords: kw(options, [dirLabel, posWord]),
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(ans),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, ans, [oppositeAns, targetArr[0], targetArr[3]], 0, semester === 'hk1' ? 10 : 100),
      trapTag: 'nham_tang_giam',
      kidExplanationSteps: [
        isDesc
          ? `Sắp xếp GIẢM DẦN là từ số LỚN nhất đến số BÉ nhất.`
          : `Sắp xếp TĂNG DẦN là từ số BÉ nhất đến số LỚN nhất.`,
        `Thứ tự đúng là: ${targetArr.join(' ; ')}.`,
        `Số đứng ở vị trí ${posWord} là ${ans}.`,
      ],
      hintText: isDesc
        ? 'Cẩn thận chiều GIẢM DẦN: viết số lớn nhất trước!'
        : 'Cẩn thận chiều TĂNG DẦN: viết số bé nhất trước!',
    };
  }

  const correctStr = targetArr.join(', ');
  const oppositeStr = (isDesc ? asc : desc).join(', ');
  const swap1 = [targetArr[0], targetArr[2], targetArr[1], targetArr[3]].join(', ');
  const swap2 = [targetArr[1], targetArr[0], targetArr[2], targetArr[3]].join(', ');

  return {
    id: uid('t3_ord', rng),
    topic: 3,
    semester,
    level,
    promptText: `Dãy nào sau đây sắp xếp các số ${nums.join(', ')} theo thứ tự ${dirLabel}?`,
    highlightKeywords: kw(options, [dirLabel]),
    answerType: 'multiple_choice',
    correctAnswer: correctStr,
    options: buildStringOptions(rng, correctStr, [oppositeStr, swap1, swap2], 4),
    trapTag: 'nham_tang_giam',
    kidExplanationSteps: [
      isDesc
        ? `GIẢM DẦN nghĩa là số đứng trước lớn hơn số đứng sau.`
        : `TĂNG DẦN nghĩa là số đứng trước bé hơn số đứng sau.`,
      `Thứ tự đúng là: ${correctStr}.`,
    ],
    hintText: isDesc ? 'Chú ý từ khóa GIẢM DẦN: lớn trước, bé sau.' : 'Chú ý từ khóa TĂNG DẦN: bé trước, lớn sau.',
  };
}

export function generateTopic3Question(
  options: GeneratorOptions,
  rng?: Rng,
  forceAnswerType?: 'multiple_choice' | 'number_input',
): Question {
  const r = rng ?? createRng(options.seed);
  if (forceAnswerType === 'number_input') {
    return genOrderingTrap(r, options, true);
  }
  const builders = [
    () => genCompareTwoExpressions(r, options),
    () => genExtremumOfFourExpressions(r, options),
    () => genOrderingTrap(r, options, false),
  ];
  return pick(r, builders)();
}
