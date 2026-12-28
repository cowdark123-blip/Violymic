import type { GeneratorOptions } from '../../contracts';
import type { Fraction, FractionVisualPayload, Question } from '../../types';
import {
  addFrac,
  compareFrac,
  divFrac,
  formatFrac,
  gcd,
  lcm,
  mulFrac,
  simplify,
  subFrac,
} from '../../utils/fraction';
import { pick, randInt, uid, type Rng } from '../rng';
import { formatViNumber } from '../vietnameseNumbers';
import {
  buildFractionOptions4,
  buildNumericOptions4,
  buildStringOptions4,
  kw4,
  shouldUseInput4,
  type ForceAnswerType4,
} from './helpers4';

const SIMPLE_FRACTIONS: Fraction[] = [
  { num: 1, den: 2 },
  { num: 1, den: 3 },
  { num: 2, den: 3 },
  { num: 1, den: 4 },
  { num: 3, den: 4 },
  { num: 1, den: 5 },
  { num: 2, den: 5 },
  { num: 3, den: 5 },
  { num: 4, den: 5 },
  { num: 1, den: 6 },
  { num: 5, den: 6 },
  { num: 3, den: 8 },
  { num: 5, den: 8 },
  { num: 7, den: 8 },
];

const MODEL_COLORS = ['mint', 'sky', 'peach', 'honey', 'berry'] as const;

/** Variant 1: Fraction recognition from FractionVisualPayload (circle & bar) */
function genVisualRecognition(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const frac = pick(rng, SIMPLE_FRACTIONS);
  const mode: 'circle' | 'bar' = rng() < 0.5 ? 'circle' : 'bar';
  const color = pick(rng, MODEL_COLORS);

  const visualPayload: FractionVisualPayload = {
    kind: 'fraction_model',
    mode,
    items: [{ num: frac.num, den: frac.den, color }],
    showNumericLabels: false,
  };
  const explainVisualPayload: FractionVisualPayload = {
    kind: 'fraction_model',
    mode,
    items: [{ num: frac.num, den: frac.den, color, label: formatFrac(frac) }],
    showNumericLabels: true,
  };

  const correctStr = formatFrac(frac);
  const useFractionInput =
    forceAnswerType === 'fraction' ||
    forceAnswerType === 'any_input' ||
    (forceAnswerType === undefined && rng() < 0.45);

  const steps = [
    `Hình được chia đều thành ${frac.den} phần bằng nhau (mẫu số là ${frac.den}).`,
    `Số phần được tô màu là ${frac.num} phần (tử số là ${frac.num}).`,
    `Vậy phân số biểu diễn phần tô màu là ${correctStr}.`,
  ];

  if (useFractionInput) {
    return {
      id: uid('g4_t3_vis_in', rng),
      grade: 4,
      topic: 3,
      semester: options.semester,
      level: options.level,
      promptText: 'Viết phân số tối giản biểu diễn phần ĐÃ TÔ MÀU trong hình bên dưới:',
      highlightKeywords: kw4(options, ['phân số tối giản', 'ĐÃ TÔ MÀU']),
      visualPayload,
      explainVisualPayload,
      answerType: 'fraction',
      correctAnswer: correctStr,
      kidExplanationSteps: steps,
      hintText: 'Tử số là số phần tô màu, mẫu số là tổng số phần bằng nhau của cả hình.',
    };
  }

  return {
    id: uid('g4_t3_vis_mc', rng),
    grade: 4,
    topic: 3,
    semester: options.semester,
    level: options.level,
    promptText: 'Phân số nào biểu diễn phần ĐÃ TÔ MÀU trong hình sau?',
    highlightKeywords: kw4(options, ['phân số', 'ĐÃ TÔ MÀU']),
    visualPayload,
    explainVisualPayload,
    answerType: 'multiple_choice',
    correctAnswer: correctStr,
    options: buildFractionOptions4(rng, frac, [
      { num: frac.den - frac.num, den: frac.den },
      { num: frac.num, den: frac.den + 1 },
      { num: Math.min(frac.den, frac.num + 1), den: frac.den },
    ]),
    kidExplanationSteps: steps,
    hintText: 'Đếm số phần tô màu làm tử số, tổng số phần bằng nhau làm mẫu số.',
  };
}

/** Variant 2: Simplify fraction to lowest terms (Trap: phan_so_chua_toi_gian) */
export function genSimplifyTrap4(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const basePool = SIMPLE_FRACTIONS.filter((f) => f.den <= 9);
  const base = pick(rng, basePool);
  const k = options.level === 'truong' ? randInt(rng, 2, 5) : randInt(rng, 3, 9);
  const rawNum = base.num * k;
  const rawDen = base.den * k;
  const correctStr = formatFrac(base);

  const steps = [
    `Tìm số tự nhiên lớn nhất mà cả ${rawNum} và ${rawDen} cùng chia hết: cả hai cùng chia hết cho ${k}.`,
    `Chia cả tử số và mẫu số cho ${k}: tử số ${rawNum} : ${k} = ${base.num}, mẫu số ${rawDen} : ${k} = ${base.den}, ta được ${correctStr}.`,
    `Vì ${base.num} và ${base.den} không cùng chia hết cho số nào lớn hơn 1 nên ${correctStr} đã tối giản.`,
  ];

  const useFracInput =
    forceAnswerType === 'fraction' ||
    forceAnswerType === 'any_input' ||
    (forceAnswerType === undefined && rng() < 0.65);

  if (useFracInput) {
    return {
      id: uid('g4_t3_simp_in', rng),
      grade: 4,
      topic: 3,
      semester: options.semester,
      level: options.level,
      promptText: `Rút gọn phân số ${rawNum}/${rawDen} về phân số TỐI GIẢN:`,
      highlightKeywords: kw4(options, ['Rút gọn', 'TỐI GIẢN']),
      answerType: 'fraction',
      correctAnswer: correctStr,
      trapTag: 'phan_so_chua_toi_gian',
      kidExplanationSteps: steps,
      hintText: `Chia cả tử số ${rawNum} và mẫu số ${rawDen} cho cùng một số tự nhiên lớn nhất mà cả hai cùng chia hết.`,
    };
  }

  return {
    id: uid('g4_t3_simp_mc', rng),
    grade: 4,
    topic: 3,
    semester: options.semester,
    level: options.level,
    promptText: `Phân số TỐI GIẢN bằng phân số ${rawNum}/${rawDen} là:`,
    highlightKeywords: kw4(options, ['TỐI GIẢN']),
    answerType: 'multiple_choice',
    correctAnswer: correctStr,
    options: buildFractionOptions4(rng, base, [
      { num: base.num + 1, den: base.den + 1 },
      { num: base.den - base.num, den: base.den },
      { num: base.num, den: base.den + 2 },
    ]),
    trapTag: 'phan_so_chua_toi_gian',
    kidExplanationSteps: steps,
    hintText: `Chia cả tử và mẫu của ${rawNum}/${rawDen} cho cùng một số tự nhiên lớn hơn 1 cho đến khi tối giản.`,
  };
}

/** Variant 3: Find x in equivalent fractions (3/4 = x/12) */
function genEquivalentFindX(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const base = pick(rng, SIMPLE_FRACTIONS);
  const k = options.level === 'truong' ? randInt(rng, 2, 5) : randInt(rng, 3, 9);
  const missingNum = rng() < 0.6;
  const x = missingNum ? base.num * k : base.den * k;
  const eqText = missingNum
    ? `${base.num}/${base.den} = x/${base.den * k}`
    : `${base.num}/${base.den} = ${base.num * k}/x`;

  const steps = missingNum
    ? [
        `So sánh hai mẫu số: ${base.den * k} : ${base.den} = ${k} (mẫu số nhân với ${k}).`,
        `Để hai phân số bằng nhau, ta cũng nhân tử số với ${k}: x = ${base.num} × ${k} = ${x}.`,
      ]
    : [
        `So sánh hai tử số: ${base.num * k} : ${base.num} = ${k} (tử số nhân với ${k}).`,
        `Nhân mẫu số với ${k}: x = ${base.den} × ${k} = ${x}.`,
      ];

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);
  if (useInput && forceAnswerType !== 'fraction') {
    return {
      id: uid('g4_t3_eqx_in', rng),
      grade: 4,
      topic: 3,
      semester: options.semester,
      level: options.level,
      promptText: `Tìm số tự nhiên x thích hợp: ${eqText}`,
      highlightKeywords: kw4(options, ['Tìm số tự nhiên x']),
      answerType: 'number_input',
      correctAnswer: String(x),
      kidExplanationSteps: steps,
      hintText: 'Nhân (hoặc chia) cả tử số và mẫu số với cùng một số tự nhiên khác 0.',
    };
  }

  return {
    id: uid('g4_t3_eqx_mc', rng),
    grade: 4,
    topic: 3,
    semester: options.semester,
    level: options.level,
    promptText: `Tìm số tự nhiên x biết: ${eqText}`,
    highlightKeywords: kw4(options, ['Tìm số tự nhiên x']),
    answerType: 'multiple_choice',
    correctAnswer: String(x),
    options: buildNumericOptions4(rng, x, [x + k, Math.max(1, x - k), x + 1], 1, 200, String),
    kidExplanationSteps: steps,
    hintText: 'Tính tỉ số nhân giữa hai tử số (hoặc hai mẫu số) rồi áp dụng cho phần còn lại.',
  };
}

/** Variant 4: Compare two fractions (same den, same num trap, via 1, complement to 1) */
export function genCompareSameNumTrap4(
  rng: Rng,
  options: GeneratorOptions,
): Question {
  const num = randInt(rng, 2, 5);
  const d1 = randInt(rng, num + 1, 8);
  const d2 = d1 + randInt(rng, 1, 4);
  const swap = rng() < 0.5;
  const f1: Fraction = swap ? { num, den: d2 } : { num, den: d1 };
  const f2: Fraction = swap ? { num, den: d1 } : { num, den: d2 };
  const cmp = compareFrac(f1, f2);
  const sign = cmp > 0 ? '>' : '<';
  const bigger = cmp > 0 ? f1 : f2;

  const explainVisualPayload: FractionVisualPayload = {
    kind: 'fraction_model',
    mode: 'bar',
    operation: 'compare',
    showNumericLabels: true,
    items: [
      { num: f1.num, den: f1.den, color: 'mint', label: `${f1.num}/${f1.den}` },
      { num: f2.num, den: f2.den, color: 'peach', label: `${f2.num}/${f2.den}` },
    ],
  };

  return {
    id: uid('g4_t3_cmp_sn', rng),
    grade: 4,
    topic: 3,
    semester: options.semester,
    level: options.level,
    promptText: `Điền dấu thích hợp vào chỗ chấm: ${f1.num}/${f1.den} ... ${f2.num}/${f2.den}`,
    highlightKeywords: kw4(options, ['Điền dấu thích hợp']),
    explainVisualPayload,
    answerType: 'multiple_choice',
    correctAnswer: sign,
    options: buildStringOptions4(rng, sign, ['>', '<', '=', 'Không so sánh được']),
    trapTag: 'phan_so_cung_tu',
    kidExplanationSteps: [
      `Hai phân số ${f1.num}/${f1.den} và ${f2.num}/${f2.den} có CÙNG TỬ SỐ là ${num}.`,
      'Quy tắc: Hai phân số cùng tử số, phân số nào có MẪU SỐ BÉ HƠN thì LỚN HƠN.',
      `Vì ${bigger.den} < ${cmp > 0 ? f2.den : f1.den} nên ${f1.num}/${f1.den} ${sign} ${f2.num}/${f2.den}.`,
    ],
    hintText: 'Cẩn thận bẫy cùng tử số! Chia cùng một chiếc bánh thành ít phần hơn thì mỗi phần sẽ TO hơn.',
  };
}

function genCompareFractions(rng: Rng, options: GeneratorOptions): Question {
  const modes =
    options.semester === 'hk1'
      ? (['same_num', 'same_den'] as const)
      : options.level === 'truong'
        ? (['same_num', 'same_den', 'via_one'] as const)
        : (['same_num', 'via_one', 'complement_one'] as const);
  const mode = pick(rng, modes);

  if (mode === 'same_num') {
    return genCompareSameNumTrap4(rng, options);
  }

  if (mode === 'same_den') {
    const den = randInt(rng, 4, 10);
    const n1 = randInt(rng, 1, den - 1);
    let n2 = randInt(rng, 1, den - 1);
    while (n2 === n1) n2 = randInt(rng, 1, den - 1);
    const sign = n1 > n2 ? '>' : '<';
    return {
      id: uid('g4_t3_cmp_sd', rng),
      grade: 4,
      topic: 3,
      semester: options.semester,
      level: options.level,
      promptText: `Chọn dấu so sánh đúng: ${n1}/${den} ... ${n2}/${den}`,
      highlightKeywords: kw4(options, ['dấu so sánh đúng']),
      explainVisualPayload: {
        kind: 'fraction_model',
        mode: 'bar',
        operation: 'compare',
        showNumericLabels: true,
        items: [
          { num: n1, den, color: 'sky', label: `${n1}/${den}` },
          { num: n2, den, color: 'honey', label: `${n2}/${den}` },
        ],
      },
      answerType: 'multiple_choice',
      correctAnswer: sign,
      options: buildStringOptions4(rng, sign, ['>', '<', '=', 'Không so sánh được']),
      kidExplanationSteps: [
        `Hai phân số có cùng mẫu số là ${den}.`,
        `So sánh hai tử số: ${n1} ${sign} ${n2}, nên ${n1}/${den} ${sign} ${n2}/${den}.`,
      ],
      hintText: 'Cùng mẫu số thì phân số nào có tử số lớn hơn sẽ lớn hơn.',
    };
  }

  if (mode === 'via_one') {
    const d1 = randInt(rng, 5, 13);
    const n1 = randInt(rng, 2, d1 - 1);
    const d2 = randInt(rng, 5, 13);
    const n2 = randInt(rng, d2 + 1, d2 + 5);
    const swap = rng() < 0.5;
    const f1: Fraction = swap ? { num: n2, den: d2 } : { num: n1, den: d1 };
    const f2: Fraction = swap ? { num: n1, den: d1 } : { num: n2, den: d2 };
    const sign = compareFrac(f1, f2) > 0 ? '>' : '<';
    return {
      id: uid('g4_t3_cmp_one', rng),
      grade: 4,
      topic: 3,
      semester: options.semester,
      level: options.level,
      promptText: `So sánh hai phân số bằng cách so sánh với 1: ${f1.num}/${f1.den} ... ${f2.num}/${f2.den}`,
      highlightKeywords: kw4(options, ['so sánh với 1']),
      answerType: 'multiple_choice',
      correctAnswer: sign,
      options: buildStringOptions4(rng, sign, ['>', '<', '=', 'Không so sánh được']),
      kidExplanationSteps: [
        `Phân số ${n1}/${d1} có tử số bé hơn mẫu số nên ${n1}/${d1} < 1.`,
        `Phân số ${n2}/${d2} có tử số lớn hơn mẫu số nên ${n2}/${d2} > 1.`,
        `Suy ra ${f1.num}/${f1.den} ${sign} ${f2.num}/${f2.den}.`,
      ],
      hintText: 'So sánh từng phân số với 1 (tử < mẫu thì nhỏ hơn 1; tử > mẫu thì lớn hơn 1).',
    };
  }

  // Complement to 1: (d1 - 1)/d1 vs (d2 - 1)/d2
  const d1 = randInt(rng, 7, 19);
  const d2 = d1 + randInt(rng, 2, 12);
  const swap = rng() < 0.5;
  const f1: Fraction = swap ? { num: d2 - 1, den: d2 } : { num: d1 - 1, den: d1 };
  const f2: Fraction = swap ? { num: d1 - 1, den: d1 } : { num: d2 - 1, den: d2 };
  const sign = compareFrac(f1, f2) > 0 ? '>' : '<';
  return {
    id: uid('g4_t3_cmp_comp', rng),
    grade: 4,
    topic: 3,
    semester: options.semester,
    level: options.level,
    promptText: `Chọn dấu thích hợp (gợi ý: dùng phần bù tới 1): ${f1.num}/${f1.den} ... ${f2.num}/${f2.den}`,
    highlightKeywords: kw4(options, ['phần bù tới 1']),
    answerType: 'multiple_choice',
    correctAnswer: sign,
    options: buildStringOptions4(rng, sign, ['>', '<', '=', 'Không so sánh được']),
    kidExplanationSteps: [
      `Tìm phần bù đến 1: 1 - ${f1.num}/${f1.den} = 1/${f1.den} và 1 - ${f2.num}/${f2.den} = 1/${f2.den}.`,
      `Phân số nào có phần bù ĐẾN 1 bé hơn thì phân số đó LỚN HƠN.`,
      `Vì 1/${d2} < 1/${d1} nên ${d2 - 1}/${d2} > ${d1 - 1}/${d1}. Vậy chọn dấu "${sign}".`,
    ],
    hintText: 'Tính 1 trừ đi mỗi phân số (phần bù). Phần bù nhỏ hơn nghĩa là phân số ban đầu lớn hơn!',
  };
}

/** Variant 5: Fraction arithmetic (+, -, ×, ÷) with exact BigInt canonical simplified result */
function genFractionOps(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const ops =
    options.semester === 'hk1'
      ? (['+', '-'] as const)
      : options.level === 'truong'
        ? (['+', '-', '×'] as const)
        : (['+', '-', '×', ':'] as const);
  const op = pick(rng, ops);

  let a: Fraction;
  let b: Fraction;
  let res: Fraction;
  let steps: string[] = [];
  let explainVisualPayload: FractionVisualPayload | undefined;

  if (op === '+' || op === '-') {
    const sameDen = options.semester === 'hk1' || options.level === 'truong' || rng() < 0.4;
    if (sameDen) {
      const den = pick(rng, [4, 5, 6, 8, 9, 10, 12]);
      let n1 = randInt(rng, 1, den - 1);
      let n2 = randInt(rng, 1, den - 1);
      if (op === '-' && n1 < n2) [n1, n2] = [n2, n1];
      if (op === '-' && n1 === n2) n1 = Math.min(den, n1 + 1);
      a = { num: n1, den };
      b = { num: n2, den };
      res = op === '+' ? addFrac(a, b) : subFrac(a, b);
      const rawNum = op === '+' ? n1 + n2 : n1 - n2;
      steps = [
        `Hai phân số cùng mẫu số ${den}: giữ nguyên mẫu số và ${op === '+' ? 'cộng' : 'trừ'} hai tử số.`,
        `${n1}/${den} ${op} ${n2}/${den} = ${rawNum}/${den}.`,
        rawNum / gcd(rawNum, den) !== rawNum || den / gcd(rawNum, den) !== den
          ? `Rút gọn về phân số tối giản ta được: ${formatFrac(res)}.`
          : `Phân số ${formatFrac(res)} đã tối giản.`,
      ];
      if (rawNum <= den && rawNum >= 0) {
        explainVisualPayload = {
          kind: 'fraction_model',
          mode: 'bar',
          operation: op,
          showNumericLabels: true,
          items: [
            { num: n1, den, color: 'mint', label: `${n1}/${den}` },
            { num: n2, den, color: 'peach', label: `${n2}/${den}` },
          ],
        };
      }
    } else {
      const denPairs: Array<[number, number]> = [
        [2, 4],
        [2, 6],
        [3, 6],
        [3, 9],
        [4, 8],
        [2, 3],
        [3, 4],
        [2, 5],
        [3, 5],
        [4, 5],
      ];
      const [d1, d2] = pick(rng, denPairs);
      a = { num: randInt(rng, 1, d1 - 1), den: d1 };
      b = { num: randInt(rng, 1, d2 - 1), den: d2 };
      if (op === '-' && compareFrac(a, b) < 0) {
        [a, b] = [b, a];
      }
      if (op === '-' && compareFrac(a, b) === 0) {
        a = { num: a.num + 1, den: a.den };
      }
      res = op === '+' ? addFrac(a, b) : subFrac(a, b);
      const msc = lcm(a.den, b.den);
      const na = a.num * (msc / a.den);
      const nb = b.num * (msc / b.den);
      const rawNum = op === '+' ? na + nb : na - nb;
      const finalStr = formatFrac(res);
      const quyDongStep =
        a.den === msc
          ? `Chọn mẫu số chung là ${msc}. Giữ nguyên ${a.num}/${a.den} và quy đồng ${b.num}/${b.den} = ${nb}/${msc}.`
          : b.den === msc
            ? `Chọn mẫu số chung là ${msc}. Quy đồng ${a.num}/${a.den} = ${na}/${msc} và giữ nguyên ${b.num}/${b.den}.`
            : `Chọn mẫu số chung là ${msc}. Quy đồng: ${a.num}/${a.den} = ${na}/${msc} và ${b.num}/${b.den} = ${nb}/${msc}.`;
      steps = [
        quyDongStep,
        `Thực hiện phép tính: ${na}/${msc} ${op} ${nb}/${msc} = ${rawNum}/${msc}.`,
        finalStr !== `${rawNum}/${msc}`
          ? `Rút gọn tối giản ta được: ${finalStr}.`
          : `Phân số ${finalStr} đã tối giản.`,
      ];
    }
  } else if (op === '×') {
    const d1 = pick(rng, [2, 3, 4, 5, 6, 8]);
    const d2 = pick(rng, [2, 3, 4, 5, 6, 8]);
    a = simplify({ num: randInt(rng, 1, d1 - 1), den: d1 });
    b = simplify({ num: randInt(rng, 1, d2 - 1), den: d2 });
    res = mulFrac(a, b);
    const rawNum = a.num * b.num;
    const rawDen = a.den * b.den;
    const finalStr = formatFrac(res);
    steps = [
      'Muốn nhân hai phân số, ta lấy tử nhân tử, mẫu nhân mẫu.',
      `Tử số mới: ${a.num} × ${b.num} = ${rawNum}; mẫu số mới: ${a.den} × ${b.den} = ${rawDen}. Ta được ${rawNum}/${rawDen}.`,
      finalStr !== `${rawNum}/${rawDen}`
        ? `Rút gọn tối giản ta được: ${finalStr}.`
        : `Phân số ${finalStr} đã tối giản.`,
    ];
  } else {
    const d1 = pick(rng, [2, 3, 4, 5, 6, 8]);
    const d2 = pick(rng, [2, 3, 4, 5, 6]);
    a = simplify({ num: randInt(rng, 1, d1 - 1), den: d1 });
    b = simplify({ num: randInt(rng, 1, d2 - 1), den: d2 });
    res = divFrac(a, b);
    const rawNum = a.num * b.den;
    const rawDen = a.den * b.num;
    const finalStr = formatFrac(res);
    steps = [
      'Muốn chia phân số thứ nhất cho phân số thứ hai, ta lấy phân số thứ nhất nhân với phân số thứ hai ĐẢO NGƯỢC.',
      `${a.num}/${a.den} : ${b.num}/${b.den} = ${a.num}/${a.den} × ${b.den}/${b.num} = ${rawNum}/${rawDen}.`,
      finalStr !== `${rawNum}/${rawDen}`
        ? `Rút gọn tối giản ta được: ${finalStr}.`
        : `Phân số ${finalStr} đã tối giản.`,
    ];
  }

  const correctStr = formatFrac(res);
  const expr = `${a.num}/${a.den} ${op} ${b.num}/${b.den}`;
  const useFracInput =
    forceAnswerType === 'fraction' ||
    forceAnswerType === 'any_input' ||
    (forceAnswerType === undefined && rng() < 0.6);

  if (useFracInput) {
    return {
      id: uid('g4_t3_op_in', rng),
      grade: 4,
      topic: 3,
      semester: options.semester,
      level: options.level,
      promptText: `Tính và rút gọn kết quả về dạng tối giản: ${expr} = ?`,
      highlightKeywords: kw4(options, ['tối giản']),
      explainVisualPayload,
      answerType: 'fraction',
      correctAnswer: correctStr,
      kidExplanationSteps: steps,
      hintText:
        op === ':'
          ? 'Nhân với phân số đảo ngược rồi rút gọn kết quả về dạng tối giản.'
          : op === '×'
            ? 'Lấy tử nhân tử, mẫu nhân mẫu rồi rút gọn tối giản.'
            : 'Quy đồng cùng mẫu số, tính tử số rồi rút gọn tối giản.',
    };
  }

  return {
    id: uid('g4_t3_op_mc', rng),
    grade: 4,
    topic: 3,
    semester: options.semester,
    level: options.level,
    promptText: `Kết quả tối giản của phép tính ${expr} là:`,
    highlightKeywords: kw4(options, ['Kết quả tối giản']),
    explainVisualPayload,
    answerType: 'multiple_choice',
    correctAnswer: correctStr,
    options: buildFractionOptions4(rng, res, [
      { num: a.num + b.num, den: a.den + b.den },
      { num: res.num + 1, den: res.den },
      { num: Math.max(1, res.num), den: res.den + 1 },
    ]),
    kidExplanationSteps: steps,
    hintText: 'Tính đúng quy tắc phân số và luôn kiểm tra xem kết quả đã rút gọn tối giản chưa.',
  };
}

/** Variant 6: Fraction of a quantity & Remaining-part trap (phan_so_phan_con_lai) */
export function genFractionRemainingTrap4(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const den = pick(rng, [3, 4, 5, 6, 8, 10]);
  const numCandidates: number[] = [];
  for (let n = 1; n < den; n++) {
    if (gcd(n, den) === 1) numCandidates.push(n);
  }
  const num = pick(rng, numCandidates);
  const mult = randInt(rng, 4, options.level === 'truong' ? 12 : 30);
  const total = den * mult;
  const used = num * mult;
  const remaining = (den - num) * mult;

  const askRemaining = rng() < 0.7;
  const unit = pick(rng, ['kg', 'm', 'lít', 'quyển']);
  const itemText =
    unit === 'kg'
      ? 'gạo'
      : unit === 'm'
        ? 'vải'
        : unit === 'lít'
          ? 'nước mắm'
          : 'vở';

  const ans = askRemaining ? remaining : used;
  const promptText = askRemaining
    ? `Một cửa hàng có ${formatViNumber(total)} ${unit} ${itemText}. Buổi sáng cửa hàng đã bán ${num}/${den} số ${itemText} đó. Hỏi cửa hàng CÒN LẠI bao nhiêu ${unit} ${itemText}?`
    : `Tìm ${num}/${den} của ${formatViNumber(total)} ${unit}.`;

  const steps = askRemaining
    ? [
        `Bước 1: Tính số ${itemText} đã bán: ${formatViNumber(total)} × ${num}/${den} = ${formatViNumber(used)} (${unit}).`,
        `Bước 2: Tính số ${itemText} CÒN LẠI: ${formatViNumber(total)} - ${formatViNumber(used)} = ${formatViNumber(remaining)} (${unit}).`,
        `Cẩn thận bẫy: Đề hỏi phần CÒN LẠI (${formatViNumber(remaining)} ${unit}), không phải phần đã bán (${formatViNumber(used)} ${unit})!`,
      ]
    : [
        `Muốn tìm ${num}/${den} của ${formatViNumber(total)}, ta lấy ${formatViNumber(total)} × ${num} : ${den}.`,
        `${formatViNumber(total)} : ${den} = ${mult}, rồi ${mult} × ${num} = ${formatViNumber(used)} (${unit}).`,
      ];

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);
  if (useInput && forceAnswerType !== 'fraction') {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return {
      id: uid('g4_t3_rem_in', rng),
      grade: 4,
      topic: 3,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, askRemaining ? ['đã bán', 'CÒN LẠI'] : [`${num}/${den}`]),
      answerType,
      correctAnswer: String(ans),
      unit: answerType === 'number_with_unit' ? unit : undefined,
      trapTag: askRemaining ? 'phan_so_phan_con_lai' : undefined,
      kidExplanationSteps: steps,
      hintText: askRemaining
        ? `Tính phần đã bán trước, rồi lấy tổng ${formatViNumber(total)} trừ đi phần đã bán.`
        : `Lấy ${formatViNumber(total)} chia cho ${den} rồi nhân với ${num}.`,
    };
  }

  const correctStr = `${formatViNumber(ans)} ${unit}`;
  return {
    id: uid('g4_t3_rem_mc', rng),
    grade: 4,
    topic: 3,
    semester: options.semester,
    level: options.level,
    promptText,
    highlightKeywords: kw4(options, askRemaining ? ['đã bán', 'CÒN LẠI'] : [`${num}/${den}`]),
    answerType: 'multiple_choice',
    correctAnswer: correctStr,
    options: buildNumericOptions4(
      rng,
      ans,
      [askRemaining ? used : remaining, total - mult, ans + mult],
      1,
      99_999,
      (v) => `${formatViNumber(v)} ${unit}`,
    ),
    trapTag: askRemaining ? 'phan_so_phan_con_lai' : undefined,
    kidExplanationSteps: steps,
    hintText: askRemaining
      ? 'Đọc kỹ câu hỏi: đề hỏi phần CÒN LẠI sau khi đã bán!'
      : `Chia cho mẫu số (${den}) rồi nhân với tử số (${num}).`,
  };
}

/**
 * Topic 3 (Grade 4): Phân số (HK2-only per CTGDPT 2018; excluded from all HK1 game/practice/worksheet sets).
 */
export function generateTopic3Grade4(
  options: GeneratorOptions,
  rng: Rng,
  forceAnswerType?: ForceAnswerType4,
): Question {
  if (forceAnswerType === 'fraction') {
    const builders =
      options.semester === 'hk1'
        ? [
            () => genVisualRecognition(rng, options, 'fraction'),
            () => genFractionOps(rng, options, 'fraction'),
          ]
        : [
            () => genVisualRecognition(rng, options, 'fraction'),
            () => genSimplifyTrap4(rng, options, 'fraction'),
            () => genFractionOps(rng, options, 'fraction'),
          ];
    return pick(rng, builders)();
  }

  if (forceAnswerType === 'number_with_unit') {
    return genFractionRemainingTrap4(rng, options, 'number_with_unit');
  }

  if (forceAnswerType === 'number_input') {
    const builders = [
      () => genEquivalentFindX(rng, options, 'number_input'),
      () => genFractionRemainingTrap4(rng, options, 'number_input'),
    ];
    return pick(rng, builders)();
  }

  if (options.semester === 'hk1') {
    const builders = [
      () => genVisualRecognition(rng, options, forceAnswerType),
      () => genCompareFractions(rng, options),
      () => genFractionOps(rng, options, forceAnswerType),
      () => genFractionRemainingTrap4(rng, options, forceAnswerType),
    ];
    if (forceAnswerType === 'any_input') {
      return pick(rng, [
        () => genVisualRecognition(rng, options, 'fraction'),
        () => genFractionOps(rng, options, 'fraction'),
        () => genFractionRemainingTrap4(rng, options, 'number_with_unit'),
      ])();
    }
    return pick(rng, builders)();
  }

  if (forceAnswerType === 'any_input') {
    return pick(rng, [
      () => genVisualRecognition(rng, options, 'fraction'),
      () => genSimplifyTrap4(rng, options, 'fraction'),
      () => genEquivalentFindX(rng, options, 'number_input'),
      () => genFractionOps(rng, options, 'fraction'),
      () => genFractionRemainingTrap4(rng, options, 'number_with_unit'),
    ])();
  }

  const builders = [
    () => genVisualRecognition(rng, options, forceAnswerType),
    () => genSimplifyTrap4(rng, options, forceAnswerType),
    () => genEquivalentFindX(rng, options, forceAnswerType),
    () => genCompareFractions(rng, options),
    () => genFractionOps(rng, options, forceAnswerType),
    () => genFractionRemainingTrap4(rng, options, forceAnswerType),
  ];
  return pick(rng, builders)();
}
