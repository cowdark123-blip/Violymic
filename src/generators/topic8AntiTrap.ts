import type { GeneratorOptions } from '../contracts';
import type { Question } from '../types';
import {
  buildNumericOptions,
  buildStringOptions,
  isNoBorrowSub,
  isNoCarryAdd,
  kw,
  maxRangeFor,
  pickNoBorrowSubPair,
  pickNoCarryAddPair,
} from './helpers';
import { createRng, pick, pickDistinct, randInt, uid, type Rng } from './rng';
import { genRulerQuestion } from './topic5MeasurementTime';
import {
  genAgeInvarianceProblem,
  genMoreFewerStory,
  genQueueProblem,
} from './topic6WordProblems';

function genNegationTrap(rng: Rng, options: GeneratorOptions): Question {
  const { semester, level } = options;
  const maxN = maxRangeFor(semester, level);
  const target = semester === 'hk1' ? randInt(rng, 5, 9) : randInt(rng, 12, Math.min(28, maxN));

  // Build 3 distinct expressions equal to target + 1 expression NOT equal to target
  const matchingExprs: string[] = [];
  const used = new Set<string>();
  for (let attempt = 0; attempt < 250 && matchingExprs.length < 3; attempt++) {
    if (rng() < 0.55) {
      const a = randInt(rng, 1, target - 1);
      const b = target - a;
      const expr = `${a} + ${b}`;
      if (isNoCarryAdd(a, b) && !used.has(expr)) {
        used.add(expr);
        matchingExprs.push(expr);
      }
    } else {
      const b = randInt(rng, 1, Math.min(9, maxN - target));
      const a = target + b;
      const expr = `${a} - ${b}`;
      if (a <= maxN && isNoBorrowSub(a, b) && !used.has(expr)) {
        used.add(expr);
        matchingExprs.push(expr);
      }
    }
  }

  // Fallback matching expressions if needed
  for (let a = 0; a <= target && matchingExprs.length < 3; a++) {
    const b = target - a;
    const expr = `${a} + ${b}`;
    if (isNoCarryAdd(a, b) && !used.has(expr)) {
      used.add(expr);
      matchingExprs.push(expr);
    }
  }

  let wrongExpr = `${target} + 1`;
  let wrongVal = target + 1;
  for (let attempt = 0; attempt < 100; attempt++) {
    const delta = pick(rng, [-2, -1, 1, 2] as const);
    const val = target + delta;
    if (val < 1 || val > maxN) continue;
    const a = randInt(rng, 1, val - 1);
    const b = val - a;
    if (isNoCarryAdd(a, b)) {
      wrongExpr = `${a} + ${b}`;
      wrongVal = val;
      break;
    }
  }

  return {
    id: uid('t8_neg', rng),
    topic: 8,
    semester,
    level,
    promptText: `Phép tính nào dưới đây KHÔNG có kết quả bằng ${target}?`,
    highlightKeywords: kw(options, ['KHÔNG', String(target)]),
    answerType: 'multiple_choice',
    correctAnswer: wrongExpr,
    options: buildStringOptions(rng, wrongExpr, matchingExprs, 4),
    trapTag: 'khong_phai_phu_dinh',
    kidExplanationSteps: [
      `Chú ý từ khóa "KHÔNG"! Ta phải tìm phép tính cho kết quả KHÁC ${target}.`,
      `3 phép tính ${matchingExprs.join(', ')} đều bằng ${target}.`,
      `Riêng ${wrongExpr} = ${wrongVal} (khác ${target}) nên chọn ${wrongExpr}.`,
    ],
    hintText: `Đọc kĩ chữ "KHÔNG"! Đừng vội chọn phép tính bằng ${target} nhé.`,
  };
}

function genPredecessorOfExpressionTrap(
  rng: Rng,
  options: GeneratorOptions,
  asInput: boolean,
): Question {
  const { semester, level } = options;
  const maxN = maxRangeFor(semester, level);
  const twoDigitBias = semester !== 'hk1' && level !== 'truong';
  const isAfter = rng() < 0.5;

  let exprText = '5 + 3';
  let exprVal = 8;
  for (let attempt = 0; attempt < 200; attempt++) {
    if (rng() < 0.5) {
      const [a, b] = pickNoCarryAddPair(rng, maxN - 1, 1, 1, twoDigitBias);
      const val = a + b;
      const ok = isAfter ? isNoCarryAdd(val, 1) : val >= 2 && isNoBorrowSub(val, 1);
      if (ok) {
        exprText = `${a} + ${b}`;
        exprVal = val;
        break;
      }
    } else {
      const [a, b] = pickNoBorrowSubPair(rng, maxN, 1, 2, twoDigitBias);
      const val = a - b;
      const ok = isAfter ? isNoCarryAdd(val, 1) : val >= 2 && isNoBorrowSub(val, 1);
      if (ok) {
        exprText = `${a} - ${b}`;
        exprVal = val;
        break;
      }
    }
  }

  const ans = isAfter ? exprVal + 1 : exprVal - 1;
  const label = isAfter ? 'LIỀN SAU' : 'LIỀN TRƯỚC';

  return {
    id: uid('t8_pexpr', rng),
    topic: 8,
    semester,
    level,
    promptText: `Tìm số ${label} của kết quả phép tính: ${exprText}`,
    highlightKeywords: kw(options, [label, 'kết quả phép tính']),
    answerType: asInput ? 'number_input' : 'multiple_choice',
    correctAnswer: String(ans),
    options: asInput
      ? undefined
      : buildNumericOptions(rng, ans, [exprVal, isAfter ? exprVal - 1 : exprVal + 1, ans + 2], 0, semester === 'hk1' ? 10 : 100),
    trapTag: 'lien_truoc_bieu_thuc',
    kidExplanationSteps: [
      `Bước 1: Tính kết quả phép tính trước: ${exprText} = ${exprVal}.`,
      `Bước 2: Tìm số ${label.toLowerCase()} của ${exprVal}: ${exprVal} ${isAfter ? '+ 1' : '- 1'} = ${ans}.`,
      `Cẩn thận! Rất nhiều bạn tính ra ${exprVal} rồi quên tìm số ${label.toLowerCase()}.`,
    ],
    hintText: `Đề bài hỏi số ${label} của kết quả, không phải hỏi trực tiếp kết quả của ${exprText}!`,
  };
}

function genZeroTensTrap(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const [d1, d2] = pickDistinct(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9], 2).sort((x, y) => x - y);
  const ans = d1 * 10;
  return {
    id: uid('t8_zero', rng),
    topic: 8,
    semester,
    level,
    promptText: `Từ các thẻ số 0, ${d1}, ${d2}, số BÉ NHẤT có 2 chữ số ghép được là số nào?`,
    highlightKeywords: kw(options, ['BÉ NHẤT', '2 chữ số']),
    answerType: asInput ? 'number_input' : 'multiple_choice',
    correctAnswer: String(ans),
    options: asInput
      ? undefined
      : buildNumericOptions(rng, ans, [d1, d1 * 10 + d2, d2 * 10], 1, 99),
    trapTag: 'so_0_hang_chuc',
    kidExplanationSteps: [
      `Bẫy thường gặp: đặt số 0 lên trước thành 0${d1}, nhưng 0${d1} = ${d1} chỉ có 1 chữ số!`,
      `Chữ số hàng chục bé nhất khác 0 là ${d1}, hàng đơn vị là 0.`,
      `Vậy số cần tìm là ${ans}.`,
    ],
    hintText: `Số có 2 chữ số không bao giờ bắt đầu bằng chữ số 0!`,
  };
}

function genStrictInequalityTrap(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const maxN = semester === 'hk1' ? 10 : 18;
  let a = 3;
  let b = 8;
  let diff = 5;
  for (let attempt = 0; attempt < 150; attempt++) {
    const x = randInt(rng, 2, maxN - 3);
    const d = randInt(rng, 2, Math.min(6, maxN - x));
    const y = x + d;
    if (y <= maxN && isNoCarryAdd(x, d - 1) && isNoBorrowSub(y, x) && isNoBorrowSub(d, 1)) {
      a = x;
      b = y;
      diff = d;
      break;
    }
  }
  const ans = diff - 1;

  return {
    id: uid('t8_ineq', rng),
    topic: 8,
    semester,
    level,
    promptText: `Số LỚN NHẤT có thể điền vào dấu ? để ${a} + ? < ${b} là số nào?`,
    highlightKeywords: kw(options, ['LỚN NHẤT', '<']),
    answerType: asInput ? 'number_input' : 'multiple_choice',
    correctAnswer: String(ans),
    options: asInput
      ? undefined
      : buildNumericOptions(rng, ans, [diff, diff + 1, Math.max(0, ans - 1)], 0, semester === 'hk1' ? 10 : 20),
    trapTag: 'bat_dang_thuc',
    kidExplanationSteps: [
      `Nếu điền ${diff} thì ${a} + ${diff} = ${b} (bằng ${b}, không bé hơn ${b}).`,
      `Để bé hơn hẳn ${b}, ta lùi đi 1 đơn vị: ${diff} - 1 = ${ans}.`,
      `Kiểm tra: ${a} + ${ans} = ${a + ans} < ${b} (đúng!).`,
    ],
    hintText: `Cẩn thận dấu < (bé hơn hẳn)! Số làm hai bên bằng nhau chưa phải đáp án đúng.`,
  };
}

export function generateTopic8Question(
  options: GeneratorOptions,
  rng?: Rng,
  forceAnswerType?: 'multiple_choice' | 'number_input',
): Question {
  const r = rng ?? createRng(options.seed);
  const { semester, level } = options;
  const asInput = forceAnswerType === 'number_input';

  const retag = (q: Question): Question => ({ ...q, topic: 8 });

  const builders: Array<() => Question> = [
    () => genPredecessorOfExpressionTrap(r, options, asInput),
    () => retag(genQueueProblem(r, options, asInput)),
    () => retag(genAgeInvarianceProblem(r, options, asInput)),
    () => retag(genMoreFewerStory(r, options, asInput, true)),
    () => genStrictInequalityTrap(r, options, asInput),
  ];

  if (!asInput) {
    builders.push(() => genNegationTrap(r, options));
  }
  if (semester !== 'hk1') {
    builders.push(() => retag(genRulerQuestion(r, options, asInput, true)));
    if (level !== 'truong') {
      builders.push(() => genZeroTensTrap(r, options, asInput));
    }
  }

  return pick(r, builders)();
}
