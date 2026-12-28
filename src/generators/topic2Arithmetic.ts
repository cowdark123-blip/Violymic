import type { GeneratorOptions } from '../contracts';
import type { NumberLineVisualPayload, Question } from '../types';
import { attachDiversityMetadata } from './diversity';
import {
  buildNumericOptions,
  buildStringOptions,
  canUseCarryOver10,
  isNoBorrowSub,
  isNoCarryAdd,
  kw,
  maxRangeFor,
  pickBorrowSubPair,
  pickCarryAddPair,
  pickNoBorrowSubPair,
  pickNoCarryAddPair,
  resolveContextSession,
  runTemplateEntry,
  type TemplateEntry,
  type TopicGenContext,
} from './helpers';
import { createRng, pick, randInt, uid, type Rng } from './rng';

function makeNumberLine(
  start: number,
  jumps: Array<{ delta: number; label?: string }>,
  end: number,
): NumberLineVisualPayload | undefined {
  let maxVal = Math.max(start, end, 10);
  let pos = start;
  for (const j of jumps) {
    pos += j.delta;
    if (pos < 0 || pos > 20) return undefined;
    if (pos > maxVal) maxVal = pos;
  }
  if (start > 20 || end > 20 || maxVal > 20) return undefined;
  return {
    kind: 'number_line',
    min: 0,
    max: maxVal <= 10 ? 10 : 20,
    start,
    jumps,
    highlightEnd: end,
  };
}

function genForwardCalc(
  rng: Rng,
  options: GeneratorOptions,
  asInput: boolean,
  ctx?: TopicGenContext,
): Question {
  const { semester, level } = options;
  const session = resolveContextSession(rng, ctx);
  const maxN = maxRangeFor(semester, level);
  const twoDigitBias = semester !== 'hk1' && level !== 'truong';
  const isAdd = rng() < 0.5;
  const intro = pick(rng, [
    'Tính:',
    'Em hãy tính nhanh:',
    'Kết quả của phép tính sau là bao nhiêu?',
    session.nextPhrase('askResult').replace('Giá trị của biểu thức sau bằng bao nhiêu?', 'Tính kết quả của phép tính:'),
  ]);

  if (isAdd) {
    const [a, b] = pickNoCarryAddPair(rng, maxN, 1, 1, twoDigitBias);
    const ans = a + b;
    const explainVisual = makeNumberLine(a, [{ delta: b, label: `+${b}` }], ans);
    return attachDiversityMetadata(
      {
        id: uid('t2_add', rng),
        topic: 2,
        semester,
        level,
        promptText: `${intro} ${a} + ${b} = ?`,
        highlightKeywords: kw(options, ['Tính']),
        explainVisualPayload: explainVisual,
        answerType: asInput ? 'number_input' : 'multiple_choice',
        correctAnswer: String(ans),
        options: asInput
          ? undefined
          : buildNumericOptions(rng, ans, [ans + 1, Math.max(0, ans - 1), Math.abs(a - b)], 0, semester === 'hk1' ? 10 : 100),
        kidExplanationSteps:
          a >= 10 || b >= 10
            ? [
                `Cộng hàng đơn vị: ${a % 10} + ${b % 10} = ${(a % 10) + (b % 10)}.`,
                `Cộng hàng chục: ${Math.floor(a / 10)} + ${Math.floor(b / 10)} = ${Math.floor(a / 10) + Math.floor(b / 10)}.`,
                `Vậy ${a} + ${b} = ${ans}.`,
              ]
            : [
                `Bắt đầu từ số ${a}, đếm thêm ${b} đơn vị.`,
                `Ta được ${a} + ${b} = ${ans}.`,
              ],
        hintText: a >= 10 || b >= 10 ? 'Cộng hàng đơn vị với hàng đơn vị, hàng chục với hàng chục.' : `Đếm thêm ${b} bắt đầu từ ${a}.`,
      },
      't2_forward_calc',
      `g1:t2_forward_calc:+:${Math.min(a, b)},${Math.max(a, b)}`,
    );
  }

  const [a, b] = pickNoBorrowSubPair(rng, maxN, 1, 0, twoDigitBias);
  const ans = a - b;
  const explainVisual = makeNumberLine(a, [{ delta: -b, label: `-${b}` }], ans);
  return attachDiversityMetadata(
    {
      id: uid('t2_sub', rng),
      topic: 2,
      semester,
      level,
      promptText: `${intro} ${a} - ${b} = ?`,
      highlightKeywords: kw(options, ['Tính']),
      explainVisualPayload: explainVisual,
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(ans),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, ans, [ans + 1, Math.max(0, ans - 1), ans + 2], 0, semester === 'hk1' ? 10 : 100),
      kidExplanationSteps:
        a > 10
          ? [
              `Trừ hàng đơn vị: ${a % 10} - ${b % 10} = ${(a % 10) - (b % 10)}.`,
              `Trừ hàng chục: ${Math.floor(a / 10)} - ${Math.floor(b / 10)} = ${Math.floor(a / 10) - Math.floor(b / 10)}.`,
              `Vậy ${a} - ${b} = ${ans}.`,
            ]
          : a === 10
            ? [
                `Tách 10 thành ${b} và ${ans} (hoặc bắt đầu từ 10, đếm lùi ${b} bước).`,
                `Vậy 10 - ${b} = ${ans}.`,
              ]
            : [
                `Bắt đầu từ số ${a}, đếm lùi ${b} đơn vị.`,
                `Ta được ${a} - ${b} = ${ans}.`,
              ],
      hintText:
        a > 10
          ? 'Trừ hàng đơn vị trước, sau đó trừ hàng chục.'
          : a === 10
            ? `Bắt đầu từ 10, đếm lùi ${b} bước (hoặc nhớ hai số gộp lại thành 10).`
            : `Đếm lùi ${b} bước từ số ${a}.`,
    },
    't2_forward_calc',
    `g1:t2_forward_calc:-:${a},${b}`,
  );
}

function genCarryOver10Within20(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const isAdd = rng() < 0.5;

  if (isAdd) {
    const [a, b] = pickCarryAddPair(rng);
    const ans = a + b;
    const toTen = 10 - a;
    const rem = b - toTen;
    const explainVisual = makeNumberLine(
      a,
      [
        { delta: toTen, label: `+${toTen}` },
        { delta: rem, label: `+${rem}` },
      ],
      ans,
    );
    return attachDiversityMetadata(
      {
        id: uid('t2_carry', rng),
        topic: 2,
        semester,
        level,
        promptText: `Tính nhẩm (nâng cao): ${a} + ${b} = ?`,
        highlightKeywords: kw(options, ['Tính nhẩm']),
        explainVisualPayload: explainVisual,
        answerType: asInput ? 'number_input' : 'multiple_choice',
        correctAnswer: String(ans),
        options: asInput
          ? undefined
          : buildNumericOptions(rng, ans, [ans - 1, ans + 1, ans - 10], 1, 20),
        kidExplanationSteps: [
          `Tách ${b} thành ${toTen} và ${rem} để ghép với ${a} cho tròn 10.`,
          `Ta có: ${a} + ${toTen} = 10.`,
          `Rồi lấy 10 + ${rem} = ${ans}.`,
        ],
        hintText: `Tách ${b} thành ${toTen} + ${rem} để cộng với ${a} thành 10 trước nhé!`,
      },
      't2_carry_borrow',
      `g1:t2_carry_borrow:+:${Math.min(a, b)},${Math.max(a, b)}`,
    );
  }

  const [a, b] = pickBorrowSubPair(rng);
  const ans = a - b;
  const toTen = a - 10;
  const rem = b - toTen;
  const explainVisual = makeNumberLine(
    a,
    [
      { delta: -toTen, label: `-${toTen}` },
      { delta: -rem, label: `-${rem}` },
    ],
    ans,
  );
  return attachDiversityMetadata(
    {
      id: uid('t2_borrow', rng),
      topic: 2,
      semester,
      level,
      promptText: `Tính nhẩm (nâng cao): ${a} - ${b} = ?`,
      highlightKeywords: kw(options, ['Tính nhẩm']),
      explainVisualPayload: explainVisual,
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(ans),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, ans, [ans - 1, ans + 1, ans + 2], 0, 20),
      kidExplanationSteps: [
        `Tách ${b} thành ${toTen} và ${rem} để trừ cho tròn 10.`,
        `Ta có: ${a} - ${toTen} = 10.`,
        `Rồi lấy 10 - ${rem} = ${ans}.`,
      ],
      hintText: `Trừ bớt ${toTen} để về 10 trước, rồi trừ tiếp phần còn lại (${rem}).`,
    },
    't2_carry_borrow',
    `g1:t2_carry_borrow:-:${a},${b}`,
  );
}

export function genMissingFirst(
  rng: Rng,
  options: GeneratorOptions,
  asInput: boolean,
  forceSub = false,
  ctx?: TopicGenContext,
): Question {
  const { semester, level } = options;
  const session = resolveContextSession(rng, ctx);
  const maxN = maxRangeFor(semester, level);
  const twoDigitBias = semester !== 'hk1' && level !== 'truong';
  const intro = session.nextPhrase('findMissing');
  const useAdd = !forceSub && rng() < 0.5;

  if (useAdd) {
    const [x, a] = pickNoCarryAddPair(rng, maxN, 1, 1, twoDigitBias);
    const b = x + a;
    if (isNoBorrowSub(b, a)) {
      return attachDiversityMetadata(
        {
          id: uid('t2_m1add', rng),
          topic: 2,
          semester,
          level,
          promptText: `${intro} ? + ${a} = ${b}`,
          highlightKeywords: kw(options, ['dấu ?', '?']),
          explainVisualPayload: makeNumberLine(x, [{ delta: a, label: `+${a}` }], b),
          answerType: asInput ? 'number_input' : 'multiple_choice',
          correctAnswer: String(x),
          options: asInput
            ? undefined
            : buildNumericOptions(rng, x, [x + 1, Math.max(0, x - 1), b], 0, semester === 'hk1' ? 10 : 100),
          kidExplanationSteps: [
            `Gộp dấu ? với ${a} thì được ${b}, nên muốn tìm dấu ? ta lấy ${b} bớt đi ${a}.`,
            `Ta có: ${b} - ${a} = ${x}.`,
            `Kiểm tra lại: ${x} + ${a} = ${b} (đúng).`,
          ],
          hintText: `Số nào cộng thêm ${a} thì bằng ${b}?`,
        },
        't2_missing_first',
        `g1:t2_missing_first:+:${a}:${b}`,
      );
    }
  }

  // ? - a = b -> x = a + b
  const [a, b] = pickNoCarryAddPair(rng, maxN, 1, 1, twoDigitBias);
  const x = a + b;
  return attachDiversityMetadata(
    {
      id: uid('t2_m1sub', rng),
      topic: 2,
      semester,
      level,
      promptText: `${intro} ? - ${a} = ${b}`,
      highlightKeywords: kw(options, ['dấu ?', '?']),
      explainVisualPayload: makeNumberLine(x, [{ delta: -a, label: `-${a}` }], b),
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(x),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, x, [Math.abs(a - b), x + 1, Math.max(0, x - 1)], 0, semester === 'hk1' ? 10 : 100),
      trapTag: 'nham_them_bot',
      kidExplanationSteps: [
        `Cẩn thận! Dấu ? là số ban đầu trước khi bớt đi ${a}, nên phải LỚN HƠN ${b}.`,
        `Ta gộp lại: ${b} + ${a} = ${x}.`,
        `Kiểm tra lại: ${x} - ${a} = ${b} (đúng).`,
      ],
      hintText: `Số nào bớt đi ${a} thì còn ${b}? Hãy cộng ${b} và ${a} lại nhé!`,
    },
    't2_missing_first',
    `g1:t2_missing_first:-:${a}:${b}`,
  );
}

function genMissingSecond(
  rng: Rng,
  options: GeneratorOptions,
  asInput: boolean,
  ctx?: TopicGenContext,
): Question {
  const { semester, level } = options;
  const session = resolveContextSession(rng, ctx);
  const maxN = maxRangeFor(semester, level);
  const twoDigitBias = semester !== 'hk1' && level !== 'truong';
  const intro = session.nextPhrase('findMissing');
  const useAdd = rng() < 0.5;

  if (useAdd) {
    const [a, x] = pickNoCarryAddPair(rng, maxN, 1, 1, twoDigitBias);
    const b = a + x;
    if (isNoBorrowSub(b, a)) {
      return attachDiversityMetadata(
        {
          id: uid('t2_m2add', rng),
          topic: 2,
          semester,
          level,
          promptText: `${intro} ${a} + ? = ${b}`,
          highlightKeywords: kw(options, ['dấu ?', '?']),
          explainVisualPayload: makeNumberLine(a, [{ delta: x, label: `+${x}` }], b),
          answerType: asInput ? 'number_input' : 'multiple_choice',
          correctAnswer: String(x),
          options: asInput
            ? undefined
            : buildNumericOptions(rng, x, [x + 1, Math.max(0, x - 1), b], 0, semester === 'hk1' ? 10 : 100),
          kidExplanationSteps: [
            `Từ ${a} thêm dấu ? để được ${b}, nên dấu ? bằng ${b} trừ ${a}.`,
            `Ta có: ${b} - ${a} = ${x}.`,
            `Kiểm tra lại: ${a} + ${x} = ${b} (đúng).`,
          ],
          hintText: `${a} cộng thêm mấy thì bằng ${b}?`,
        },
        't2_missing_second',
        `g1:t2_missing_second:+:${a}:${b}`,
      );
    }
  }

  const [a, x] = pickNoBorrowSubPair(rng, maxN, 1, 1, twoDigitBias);
  const b = a - x;
  return attachDiversityMetadata(
    {
      id: uid('t2_m2sub', rng),
      topic: 2,
      semester,
      level,
      promptText: `${intro} ${a} - ? = ${b}`,
      highlightKeywords: kw(options, ['dấu ?', '?']),
      explainVisualPayload: makeNumberLine(a, [{ delta: -x, label: `-${x}` }], b),
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(x),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, x, [x + 1, Math.max(0, x - 1), b], 0, semester === 'hk1' ? 10 : 100),
      kidExplanationSteps: [
        `Từ ${a} bớt đi dấu ? thì còn ${b}, nên phần bớt đi là ${a} trừ ${b}.`,
        `Ta có: ${a} - ${b} = ${x}.`,
        `Kiểm tra lại: ${a} - ${x} = ${b} (đúng).`,
      ],
      hintText: `${a} bớt đi mấy thì còn ${b}?`,
    },
    't2_missing_second',
    `g1:t2_missing_second:-:${a}:${b}`,
  );
}

function genMissingOperator(rng: Rng, options: GeneratorOptions): Question {
  const { semester, level } = options;
  const maxN = maxRangeFor(semester, level);
  const isAdd = rng() < 0.5;

  if (isAdd) {
    const [a, b] = pickNoCarryAddPair(rng, maxN, 1, 1, semester !== 'hk1');
    const c = a + b;
    return attachDiversityMetadata(
      {
        id: uid('t2_sign', rng),
        topic: 2,
        semester,
        level,
        promptText: `Điền dấu thích hợp (+ hoặc -) vào ô trống: ${a} □ ${b} = ${c}`,
        highlightKeywords: kw(options, ['dấu thích hợp', '□']),
        answerType: 'multiple_choice',
        correctAnswer: '+',
        options: buildStringOptions(rng, '+', ['-', '>', '<'], 4),
        kidExplanationSteps: [
          `Kết quả ${c} lớn hơn ${a} nên ta phải dùng phép cộng.`,
          `Kiểm tra: ${a} + ${b} = ${c}.`,
        ],
        hintText: `So sánh kết quả ${c} với số đầu tiên ${a}: lớn hơn thì chọn +, bé hơn thì chọn -.`,
      },
      't2_missing_op',
      `g1:t2_missing_op:+:${a}:${b}`,
    );
  }

  const [a, b] = pickNoBorrowSubPair(rng, maxN, 1, 1, semester !== 'hk1');
  const c = a - b;
  return attachDiversityMetadata(
    {
      id: uid('t2_sign', rng),
      topic: 2,
      semester,
      level,
      promptText: `Điền dấu thích hợp (+ hoặc -) vào ô trống: ${a} □ ${b} = ${c}`,
      highlightKeywords: kw(options, ['dấu thích hợp', '□']),
      answerType: 'multiple_choice',
      correctAnswer: '-',
      options: buildStringOptions(rng, '-', ['+', '>', '<'], 4),
      kidExplanationSteps: [
        `Kết quả ${c} bé hơn ${a} nên ta phải dùng phép trừ.`,
        `Kiểm tra: ${a} - ${b} = ${c}.`,
      ],
      hintText: `So sánh kết quả ${c} với số đầu tiên ${a}: bé hơn thì chọn -.`,
    },
    't2_missing_op',
    `g1:t2_missing_op:-:${a}:${b}`,
  );
}

function genTwoSidedBalance(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const maxN = maxRangeFor(semester, level);
  const twoDigitBias = semester !== 'hk1' && level !== 'truong';
  const useAddLeft = rng() < 0.55;

  if (useAddLeft) {
    // a + b = c + ?
    for (let attempt = 0; attempt < 200; attempt++) {
      const [a, b] = pickNoCarryAddPair(rng, maxN, 1, 1, twoDigitBias);
      const sum = a + b;
      if (sum < 3) continue;
      const c = randInt(rng, 1, sum - 1);
      const x = sum - c;
      if (c !== a && c !== b && x >= 1 && isNoCarryAdd(c, x) && isNoBorrowSub(sum, c)) {
        return attachDiversityMetadata(
          {
            id: uid('t2_bal1', rng),
            topic: 2,
            semester,
            level,
            promptText: `Tìm số thích hợp điền vào dấu ?: ${a} + ${b} = ${c} + ?`,
            highlightKeywords: kw(options, ['dấu ?']),
            explainVisualPayload: makeNumberLine(c, [{ delta: x, label: `+${x}` }], sum),
            answerType: asInput ? 'number_input' : 'multiple_choice',
            correctAnswer: String(x),
            options: asInput
              ? undefined
              : buildNumericOptions(rng, x, [sum, x + 1, Math.max(0, x - 1)], 0, semester === 'hk1' ? 10 : 100),
            kidExplanationSteps: [
              `Tính bên trái trước: ${a} + ${b} = ${sum}.`,
              `Khi đó ta có: ${c} + ? = ${sum}.`,
              `Suy ra ? = ${sum} - ${c} = ${x}.`,
            ],
            hintText: `Tính kết quả của ${a} + ${b} trước, rồi tìm số cộng với ${c} để được cùng kết quả đó.`,
          },
          't2_two_sided_balance',
          `g1:t2_two_sided_balance:add:${sum}:${c}`,
        );
      }
    }
  }

  // a + ? = b - c
  for (let attempt = 0; attempt < 200; attempt++) {
    const [b, c] = pickNoBorrowSubPair(rng, maxN, 1, 2, twoDigitBias);
    const rhs = b - c;
    const a = randInt(rng, 1, rhs - 1);
    const x = rhs - a;
    if (x >= 1 && isNoCarryAdd(a, x) && isNoBorrowSub(rhs, a)) {
      return attachDiversityMetadata(
        {
          id: uid('t2_eq2', rng),
          topic: 2,
          semester,
          level,
          promptText: `Tìm số thích hợp điền vào dấu ?: ${a} + ? = ${b} - ${c}`,
          highlightKeywords: kw(options, ['dấu ?']),
          explainVisualPayload: makeNumberLine(a, [{ delta: x, label: `+${x}` }], rhs),
          answerType: asInput ? 'number_input' : 'multiple_choice',
          correctAnswer: String(x),
          options: asInput
            ? undefined
            : buildNumericOptions(rng, x, [rhs, x + 1, Math.max(0, x - 1)], 0, semester === 'hk1' ? 10 : 100),
          kidExplanationSteps: [
            `Tính bên phải trước: ${b} - ${c} = ${rhs}.`,
            `Khi đó ta có: ${a} + ? = ${rhs}.`,
            `Ta tìm được ? = ${rhs} - ${a} = ${x}.`,
          ],
          hintText: `Tính kết quả của ${b} - ${c} trước, rồi tìm số cộng với ${a} để bằng kết quả đó.`,
        },
        't2_two_sided_balance',
        `g1:t2_two_sided_balance:sub:${rhs}:${a}`,
      );
    }
  }

  return genForwardCalc(rng, options, asInput);
}

function genTrueFalseEquation(rng: Rng, options: GeneratorOptions): Question {
  const { semester, level } = options;
  const maxN = maxRangeFor(semester, level);
  const twoDigitBias = semester !== 'hk1' && level !== 'truong';
  const askTrue = rng() < 0.5;

  const makeValidEq = (makeWrong: boolean): { text: string; lhs: string; actual: number; shown: number } => {
    const isAdd = rng() < 0.5;
    if (isAdd) {
      const [a, b] = pickNoCarryAddPair(rng, maxN, 1, 1, twoDigitBias);
      const actual = a + b;
      let shown = actual;
      if (makeWrong) {
        const delta = pick(rng, [-2, -1, 1, 2] as const);
        shown = actual + delta;
        if (shown < 0 || shown > (semester === 'hk1' ? 10 : 100) || shown === actual) {
          shown = actual > 0 ? actual - 1 : actual + 1;
        }
      }
      return { text: `${a} + ${b} = ${shown}`, lhs: `${a} + ${b}`, actual, shown };
    }
    const [a, b] = pickNoBorrowSubPair(rng, maxN, 1, 1, twoDigitBias);
    const actual = a - b;
    let shown = actual;
    if (makeWrong) {
      const delta = pick(rng, [-2, -1, 1, 2] as const);
      shown = actual + delta;
      if (shown < 0 || shown > (semester === 'hk1' ? 10 : 100) || shown === actual) {
        shown = actual + 1 <= (semester === 'hk1' ? 10 : 100) ? actual + 1 : actual - 1;
      }
    }
    return { text: `${a} - ${b} = ${shown}`, lhs: `${a} - ${b}`, actual, shown };
  };

  const target = makeValidEq(!askTrue);
  const distractors: Array<{ text: string; lhs: string; actual: number; shown: number }> = [];
  const used = new Set<string>([target.text]);
  for (let i = 0; i < 120 && distractors.length < 3; i++) {
    const cand = makeValidEq(askTrue);
    if (!used.has(cand.text)) {
      used.add(cand.text);
      distractors.push(cand);
    }
  }

  return attachDiversityMetadata(
    {
      id: uid('t2_tf', rng),
      topic: 2,
      semester,
      level,
      promptText: askTrue
        ? 'Phép tính nào dưới đây viết ĐÚNG?'
        : 'Phép tính nào dưới đây viết SAI?',
      highlightKeywords: kw(options, [askTrue ? 'ĐÚNG' : 'SAI']),
      answerType: 'multiple_choice',
      correctAnswer: target.text,
      options: buildStringOptions(rng, target.text, distractors.map((d) => d.text), 4),
      trapTag: askTrue ? undefined : 'khong_phai_phu_dinh',
      kidExplanationSteps: askTrue
        ? [
            `Kiểm tra từng phép tính: ${target.lhs} = ${target.actual} (đúng!).`,
            `Các phép tính còn lại đều tính sai kết quả.`,
          ]
        : [
            `Kiểm tra từng phép tính: ${target.lhs} phải bằng ${target.actual}, không phải ${target.shown}.`,
            `Vậy phép tính viết SAI là "${target.text}".`,
          ],
      hintText: askTrue
        ? 'Tính nhẩm từng phép tính rồi chọn phép tính có kết quả chính xác.'
        : 'Đọc kĩ chữ SAI! Tính từng phép tính để tìm ra phép tính có kết quả chưa đúng.',
    },
    't2_true_false_eq',
    `g1:t2_true_false_eq:${askTrue ? 'T' : 'F'}:${target.lhs}=${target.shown}`,
  );
}

function genChainExpression(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const maxN = maxRangeFor(semester, level);
  const pattern = pick(rng, ['add_sub', 'sub_add', 'sub_sub'] as const);

  let a = 5;
  let b = 2;
  let c = 1;
  let op1: '+' | '-' = '+';
  let op2: '+' | '-' = '-';
  let mid = 7;
  let ans = 6;

  for (let attempt = 0; attempt < 250; attempt++) {
    if (pattern === 'add_sub') {
      const [x, y] = pickNoCarryAddPair(rng, maxN, 1, 1, semester !== 'hk1' && level !== 'truong');
      const m = x + y;
      const z = randInt(rng, 1, Math.max(1, m));
      if (isNoBorrowSub(m, z) && m - z >= 0) {
        a = x;
        b = y;
        c = z;
        op1 = '+';
        op2 = '-';
        mid = m;
        ans = m - z;
        break;
      }
    } else if (pattern === 'sub_add') {
      const [x, y] = pickNoBorrowSubPair(rng, maxN, 1, 1, semester !== 'hk1' && level !== 'truong');
      const m = x - y;
      const maxC = maxN - m;
      if (maxC >= 1) {
        const z = randInt(rng, 1, maxC);
        if (isNoCarryAdd(m, z)) {
          a = x;
          b = y;
          c = z;
          op1 = '-';
          op2 = '+';
          mid = m;
          ans = m + z;
          break;
        }
      }
    } else {
      const [x, y] = pickNoBorrowSubPair(rng, maxN, 1, 2, semester !== 'hk1' && level !== 'truong');
      const m = x - y;
      const z = randInt(rng, 1, Math.max(1, m));
      if (isNoBorrowSub(m, z) && m - z >= 0) {
        a = x;
        b = y;
        c = z;
        op1 = '-';
        op2 = '-';
        mid = m;
        ans = m - z;
        break;
      }
    }
  }

  const explainVisual = makeNumberLine(
    a,
    [
      { delta: op1 === '+' ? b : -b, label: `${op1}${b}` },
      { delta: op2 === '+' ? c : -c, label: `${op2}${c}` },
    ],
    ans,
  );

  return attachDiversityMetadata(
    {
      id: uid('t2_chain', rng),
      topic: 2,
      semester,
      level,
      promptText: `Tính: ${a} ${op1} ${b} ${op2} ${c} = ?`,
      highlightKeywords: kw(options, ['Tính']),
      explainVisualPayload: explainVisual,
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(ans),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, ans, [ans + 1, Math.max(0, ans - 1), mid], 0, semester === 'hk1' ? 10 : 100),
      kidExplanationSteps: [
        `Thực hiện phép tính từ trái sang phải.`,
        `Bước 1: ${a} ${op1} ${b} = ${mid}.`,
        `Bước 2: ${mid} ${op2} ${c} = ${ans}.`,
      ],
      hintText: `Tính từ trái sang phải từng bước một: tính ${a} ${op1} ${b} trước nhé!`,
    },
    't2_chain',
    `g1:t2_chain:${pattern}:${a}:${b}:${c}`,
  );
}

export function genInequalityTrap(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const maxN = semester === 'hk1' ? 10 : Math.min(20, maxRangeFor(semester, level));

  for (let attempt = 0; attempt < 200; attempt++) {
    const a = randInt(rng, 2, maxN - 3);
    const diff = randInt(rng, 2, Math.min(6, maxN - a));
    const b = a + diff;
    const ans = diff - 1;
    if (
      b <= maxN &&
      ans >= 1 &&
      isNoCarryAdd(a, ans) &&
      isNoBorrowSub(b, a) &&
      isNoBorrowSub(diff, 1)
    ) {
      return attachDiversityMetadata(
        {
          id: uid('t2_ineq', rng),
          topic: 2,
          semester,
          level,
          promptText: `Tìm số lớn nhất điền vào dấu ? sao cho: ${a} + ? < ${b}`,
          highlightKeywords: kw(options, ['lớn nhất', '<']),
          explainVisualPayload: makeNumberLine(a, [{ delta: ans, label: `+${ans}` }], a + ans),
          answerType: asInput ? 'number_input' : 'multiple_choice',
          correctAnswer: String(ans),
          options: asInput
            ? undefined
            : buildNumericOptions(rng, ans, [diff, diff + 1, Math.max(0, ans - 1)], 0, semester === 'hk1' ? 10 : 20),
          trapTag: 'bat_dang_thuc',
          kidExplanationSteps: [
            `Vì ${a} + ? phải BÉ HƠN hẳn ${b}, nên kết quả lớn nhất có thể là ${b - 1}.`,
            `Ta tìm số sao cho ${a} + ? = ${b - 1}.`,
            `Vậy số lớn nhất cần tìm là ${ans} (vì ${a} + ${ans} = ${a + ans} < ${b}).`,
          ],
          hintText: `Cẩn thận bẫy dấu <: ${a} + ${diff} = ${b} không bé hơn ${b}, nên phải lùi xuống 1 đơn vị!`,
        },
        't2_ineq',
        `g1:t2_ineq:${a}:${b}`,
      );
    }
  }

  return genForwardCalc(rng, options, asInput);
}

function buildTopic2Entries(
  options: GeneratorOptions,
  rng: Rng,
  forceAnswerType?: 'multiple_choice' | 'number_input',
  ctx?: TopicGenContext,
): TemplateEntry[] {
  const { level } = options;
  const asInput = forceAnswerType === 'number_input';

  const entries: TemplateEntry[] = [
    { id: 't2_forward_calc', build: () => genForwardCalc(rng, options, asInput, ctx) },
    { id: 't2_missing_first', build: () => genMissingFirst(rng, options, asInput, false, ctx) },
    { id: 't2_missing_second', build: () => genMissingSecond(rng, options, asInput, ctx) },
    { id: 't2_two_sided_balance', build: () => genTwoSidedBalance(rng, options, asInput) },
  ];

  if (!asInput) {
    entries.push({ id: 't2_missing_op', build: () => genMissingOperator(rng, options) });
    entries.push({ id: 't2_true_false_eq', build: () => genTrueFalseEquation(rng, options) });
  }
  if (level !== 'truong') {
    entries.push({ id: 't2_chain', build: () => genChainExpression(rng, options, asInput) });
  }
  if (level === 'tinh' || level === 'quoc_gia') {
    entries.push({ id: 't2_ineq', build: () => genInequalityTrap(rng, options, asInput) });
  }
  if (canUseCarryOver10(options)) {
    entries.push({ id: 't2_carry_borrow', build: () => genCarryOver10Within20(rng, options, asInput) });
  }
  return entries;
}

export function getTopic2TemplateIds(
  options: GeneratorOptions,
  forceAnswerType?: 'multiple_choice' | 'number_input',
): string[] {
  return buildTopic2Entries(options, createRng(1), forceAnswerType).map((e) => e.id);
}

export function generateTopic2Question(
  options: GeneratorOptions,
  rng?: Rng,
  forceAnswerType?: 'multiple_choice' | 'number_input',
  ctx?: TopicGenContext,
): Question {
  const r = rng ?? createRng(options.seed);
  const asInput = forceAnswerType === 'number_input';

  if (!ctx?.preferredTemplateId && canUseCarryOver10(options) && r() < 0.38) {
    return genCarryOver10Within20(r, options, asInput);
  }

  const entries = buildTopic2Entries(options, r, forceAnswerType, ctx);
  return runTemplateEntry(entries, r, ctx);
}
