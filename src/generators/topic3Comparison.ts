import type { GeneratorOptions } from '../contracts';
import type { Question } from '../types';
import { attachDiversityMetadata } from './diversity';
import {
  buildNumericOptions,
  buildStringOptions,
  kw,
  maxRangeFor,
  pickNoBorrowSubPair,
  pickNoCarryAddPair,
  resolveContextSession,
  runTemplateEntry,
  type TemplateEntry,
  type TopicGenContext,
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

function genCompareNumAndExpr(
  rng: Rng,
  options: GeneratorOptions,
  ctx?: TopicGenContext,
): Question {
  const { semester, level } = options;
  const session = resolveContextSession(rng, ctx);
  const maxN = maxRangeFor(semester, level);
  const twoDigitBias = semester !== 'hk1' && level !== 'truong';
  const expr = makeSimpleExpr(rng, maxN, twoDigitBias);

  // Pick number close to expr.value (25% equal)
  let num = expr.value;
  if (rng() >= 0.25) {
    const delta = pick(rng, [-3, -2, -1, 1, 2, 3] as const);
    num = Math.max(0, Math.min(maxN, expr.value + delta));
  }

  const exprOnLeft = rng() < 0.5;
  const leftText = exprOnLeft ? expr.text : String(num);
  const rightText = exprOnLeft ? String(num) : expr.text;
  const leftVal = exprOnLeft ? expr.value : num;
  const rightVal = exprOnLeft ? num : expr.value;
  const sign = leftVal > rightVal ? '>' : leftVal < rightVal ? '<' : '=';
  const intro = session.nextPhrase('compareTwo');

  return attachDiversityMetadata(
    {
      id: uid('t3_cmpne', rng),
      topic: 3,
      semester,
      level,
      promptText: `${intro} ${leftText} ... ${rightText}`,
      highlightKeywords: kw(options, ['>', '<', '=']),
      answerType: 'multiple_choice',
      correctAnswer: sign,
      options: ['>', '<', '='],
      kidExplanationSteps: [
        `Tính phép tính: ${expr.text} = ${expr.value}.`,
        `So sánh ${leftVal} và ${rightVal}: vì ${leftVal} ${sign} ${rightVal} nên điền dấu ${sign}.`,
      ],
      hintText: `Tính kết quả của ${expr.text} trước rồi so sánh với số ${num} nhé!`,
    },
    't3_cmp_num_expr',
    `g1:t3_cmp_num_expr:${exprOnLeft ? 'L' : 'R'}:${leftVal}:${rightVal}`,
  );
}

function genCompareTwoExpressions(
  rng: Rng,
  options: GeneratorOptions,
  ctx?: TopicGenContext,
): Question {
  const { semester, level } = options;
  const session = resolveContextSession(rng, ctx);
  const maxN = maxRangeFor(semester, level);
  const twoDigitBias = semester !== 'hk1' && level !== 'truong';
  const intro = session.nextPhrase('compareTwo');

  const left = makeSimpleExpr(rng, maxN, twoDigitBias);
  let right = makeSimpleExpr(rng, maxN, twoDigitBias);
  if (rng() < 0.28) {
    for (let i = 0; i < 60; i++) {
      const cand = makeSimpleExpr(rng, maxN, twoDigitBias);
      if (cand.value === left.value && cand.text !== left.text) {
        right = cand;
        break;
      }
    }
  }

  const sign = left.value > right.value ? '>' : left.value < right.value ? '<' : '=';
  return attachDiversityMetadata(
    {
      id: uid('t3_cmpe', rng),
      topic: 3,
      semester,
      level,
      promptText: `${intro} ${left.text} ... ${right.text}`,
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
    },
    't3_cmp_expr_expr',
    `g1:t3_cmp_expr_expr:${left.value}:${right.value}:${sign}`,
  );
}

export function genExtremumOfFourExpressions(rng: Rng, options: GeneratorOptions): Question {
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

  return attachDiversityMetadata(
    {
      id: uid('t3_ext', rng),
      topic: 3,
      semester,
      level,
      promptText: `Phép tính nào dưới đây có kết quả ${label}?`,
      highlightKeywords: kw(options, [label]),
      answerType: 'multiple_choice',
      correctAnswer: winner.text,
      options: shuffle(rng, items.map((x) => x.text)),
      trapTag: 'nham_tang_giam',
      kidExplanationSteps: [
        ...items.map((x) => `• ${x.text} = ${x.value}`),
        `So sánh các kết quả, giá trị ${label.toLowerCase()} là ${winner.value} (ứng với ${winner.text}).`,
      ],
      hintText: `Tính kết quả từng phép tính ra nháp rồi chọn kết quả ${label.toLowerCase()}.`,
    },
    't3_extremum_expr',
    `g1:t3_extremum_expr:${findLargest ? 'max' : 'min'}:${winner.value}`,
  );
}

function genFilterExprByThreshold(rng: Rng, options: GeneratorOptions): Question {
  const { semester, level } = options;
  const maxN = maxRangeFor(semester, level);
  const twoDigitBias = semester !== 'hk1' && level !== 'truong';
  const askLess = rng() < 0.5;

  const threshold =
    semester === 'hk1'
      ? randInt(rng, 4, 7)
      : randInt(rng, 8, Math.max(10, Math.min(maxN - 4, 40)));

  let winner: ExprItem | null = null;
  const losers: ExprItem[] = [];
  const usedTexts = new Set<string>();

  for (let i = 0; i < 250 && (!winner || losers.length < 3); i++) {
    const e = makeSimpleExpr(rng, maxN, twoDigitBias);
    if (usedTexts.has(e.text)) continue;
    const satisfies = askLess ? e.value < threshold : e.value > threshold;
    if (satisfies && !winner) {
      usedTexts.add(e.text);
      winner = e;
    } else if (!satisfies && losers.length < 3) {
      usedTexts.add(e.text);
      losers.push(e);
    }
  }

  if (!winner || losers.length < 3) {
    return genExtremumOfFourExpressions(rng, options);
  }

  const label = askLess ? 'BÉ HƠN' : 'LỚN HƠN';
  const all = [winner, ...losers];

  return attachDiversityMetadata(
    {
      id: uid('t3_filt', rng),
      topic: 3,
      semester,
      level,
      promptText: `Phép tính nào dưới đây có kết quả ${label} ${threshold}?`,
      highlightKeywords: kw(options, [label, String(threshold)]),
      answerType: 'multiple_choice',
      correctAnswer: winner.text,
      options: shuffle(rng, all.map((x) => x.text)),
      trapTag: 'bat_dang_thuc',
      kidExplanationSteps: [
        ...all.map((x) => `• ${x.text} = ${x.value}`),
        `Chỉ có ${winner.text} = ${winner.value} là ${label.toLowerCase()} ${threshold}.`,
      ],
      hintText: `Tính kết quả của cả 4 phép tính rồi so sánh với số ${threshold} nhé!`,
    },
    't3_filter_expr',
    `g1:t3_filter_expr:${askLess ? 'lt' : 'gt'}:${threshold}:${winner.value}`,
  );
}

function genNotLessNotMore(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const maxN = maxRangeFor(semester, level);

  if (asInput) {
    // "Số bé nhất nhưng KHÔNG bé hơn X" -> X (or "số lớn nhất bé hơn X" -> X - 1)
    const x = semester === 'hk1' ? randInt(rng, 3, 9) : randInt(rng, 12, Math.min(88, maxN - 1));
    const safeX = semester !== 'hk1' && x % 10 === 0 ? x + 2 : x;
    return attachDiversityMetadata(
      {
        id: uid('t3_nlm_in', rng),
        topic: 3,
        semester,
        level,
        promptText: `Số bé nhất KHÔNG BÉ HƠN ${safeX} là số nào?`,
        highlightKeywords: kw(options, ['bé nhất', 'KHÔNG BÉ HƠN']),
        answerType: 'number_input',
        correctAnswer: String(safeX),
        trapTag: 'bat_dang_thuc',
        kidExplanationSteps: [
          `"Không bé hơn ${safeX}" nghĩa là số đó có thể BẰNG ${safeX} hoặc LỚN HƠN ${safeX}.`,
          `Số bé nhất thỏa mãn chính là số ${safeX}.`,
        ],
        hintText: `"Không bé hơn" nghĩa là lớn hơn HOẶC BẰNG số đó nhé!`,
      },
      't3_not_less_more',
      `g1:t3_not_less_more:in:${safeX}`,
    );
  }

  const askNotLess = rng() < 0.5;
  const x = semester === 'hk1' ? randInt(rng, 4, 8) : randInt(rng, 12, Math.min(85, maxN - 5));
  // 1 option satisfies ("không bé hơn x" -> >= x), 3 options strictly < x
  const maxOpt = semester === 'hk1' ? 10 : maxN;
  const winner = askNotLess
    ? randInt(rng, x, Math.min(maxOpt, x + 2))
    : randInt(rng, Math.max(0, x - 2), x);

  const wrongPool: number[] = [];
  if (askNotLess) {
    for (let v = Math.max(0, x - 5); v < x; v++) wrongPool.push(v);
  } else {
    for (let v = x + 1; v <= Math.min(maxOpt, x + 6); v++) wrongPool.push(v);
  }

  if (wrongPool.length < 3) {
    return genExtremumOfFourExpressions(rng, options);
  }
  const wrongs = pickDistinct(rng, wrongPool, 3);
  const phrase = askNotLess ? 'KHÔNG BÉ HƠN' : 'KHÔNG LỚN HƠN';

  return attachDiversityMetadata(
    {
      id: uid('t3_nlm', rng),
      topic: 3,
      semester,
      level,
      promptText: `Trong các số dưới đây, số nào ${phrase} ${x}?`,
      highlightKeywords: kw(options, [phrase, String(x)]),
      answerType: 'multiple_choice',
      correctAnswer: String(winner),
      options: shuffle(rng, [winner, ...wrongs].map(String)),
      trapTag: 'khong_phai_phu_dinh',
      kidExplanationSteps: [
        askNotLess
          ? `"Không bé hơn ${x}" nghĩa là lớn hơn hoặc bằng ${x}.`
          : `"Không lớn hơn ${x}" nghĩa là bé hơn hoặc bằng ${x}.`,
        `Trong 4 số đã cho, chỉ có số ${winner} thỏa mãn điều kiện.`,
      ],
      hintText: askNotLess
        ? `Hãy loại bỏ các số bé hơn ${x} nhé!`
        : `Hãy loại bỏ các số lớn hơn ${x} nhé!`,
    },
    't3_not_less_more',
    `g1:t3_not_less_more:${askNotLess ? 'ge' : 'le'}:${x}:${winner}`,
  );
}

function genOrderingTrap(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const maxN = maxRangeFor(semester, level);
  const pool: number[] = [];
  for (let i = 1; i <= maxN; i++) pool.push(i);
  const count = level === 'truong' && rng() < 0.4 ? 3 : 4;
  const nums = pickDistinct(rng, pool, count);
  const asc = [...nums].sort((a, b) => a - b);
  const desc = [...asc].reverse();
  const isDesc = rng() < 0.5;
  const dirLabel = isDesc ? 'GIẢM DẦN' : 'TĂNG DẦN';
  const targetArr = isDesc ? desc : asc;

  if (asInput || rng() < 0.45) {
    const posIdx = count === 3 ? 1 : pick(rng, [1, 2] as const);
    const posWord = posIdx === 1 ? 'thứ hai' : 'thứ ba';
    const ans = targetArr[posIdx];
    const oppositeAns = (isDesc ? asc : desc)[posIdx];

    return attachDiversityMetadata(
      {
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
          : buildNumericOptions(rng, ans, [oppositeAns, targetArr[0], targetArr[count - 1]], 0, semester === 'hk1' ? 10 : 100),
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
      },
      't3_sort_order',
      `g1:t3_sort_order:pos:${isDesc ? 'd' : 'a'}:${targetArr.join(',')}`,
    );
  }

  const correctStr = targetArr.join(', ');
  const oppositeStr = (isDesc ? asc : desc).join(', ');
  const swap1 =
    count === 3
      ? [targetArr[0], targetArr[2], targetArr[1]].join(', ')
      : [targetArr[0], targetArr[2], targetArr[1], targetArr[3]].join(', ');
  const swap2 =
    count === 3
      ? [targetArr[1], targetArr[0], targetArr[2]].join(', ')
      : [targetArr[1], targetArr[0], targetArr[2], targetArr[3]].join(', ');

  return attachDiversityMetadata(
    {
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
    },
    't3_sort_order',
    `g1:t3_sort_order:seq:${isDesc ? 'd' : 'a'}:${targetArr.join(',')}`,
  );
}

function buildTopic3Entries(
  options: GeneratorOptions,
  rng: Rng,
  forceAnswerType?: 'multiple_choice' | 'number_input',
  ctx?: TopicGenContext,
): TemplateEntry[] {
  if (forceAnswerType === 'number_input') {
    return [
      { id: 't3_sort_order', build: () => genOrderingTrap(rng, options, true) },
      { id: 't3_not_less_more', build: () => genNotLessNotMore(rng, options, true) },
    ];
  }
  return [
    { id: 't3_cmp_num_expr', build: () => genCompareNumAndExpr(rng, options, ctx) },
    { id: 't3_cmp_expr_expr', build: () => genCompareTwoExpressions(rng, options, ctx) },
    { id: 't3_extremum_expr', build: () => genExtremumOfFourExpressions(rng, options) },
    { id: 't3_filter_expr', build: () => genFilterExprByThreshold(rng, options) },
    { id: 't3_not_less_more', build: () => genNotLessNotMore(rng, options, false) },
    { id: 't3_sort_order', build: () => genOrderingTrap(rng, options, false) },
  ];
}

export function getTopic3TemplateIds(
  options: GeneratorOptions,
  forceAnswerType?: 'multiple_choice' | 'number_input',
): string[] {
  return buildTopic3Entries(options, createRng(1), forceAnswerType).map((e) => e.id);
}

export function generateTopic3Question(
  options: GeneratorOptions,
  rng?: Rng,
  forceAnswerType?: 'multiple_choice' | 'number_input',
  ctx?: TopicGenContext,
): Question {
  const r = rng ?? createRng(options.seed);
  const entries = buildTopic3Entries(options, r, forceAnswerType, ctx);
  return runTemplateEntry(entries, r, ctx);
}
