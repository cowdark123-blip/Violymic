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
import type { ContextSession } from '../contextBank';
import { pick, pickDistinct, randInt, shuffle, uid, type Rng } from '../rng';
import { formatViNumber } from '../vietnameseNumbers';
import {
  buildFractionOptions4,
  buildNumericOptions4,
  buildStringOptions4,
  finalizeQuestion4,
  kw4,
  pickStudentName,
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
  { num: 2, den: 7 },
  { num: 3, den: 7 },
  { num: 4, den: 7 },
  { num: 3, den: 8 },
  { num: 5, den: 8 },
  { num: 7, den: 8 },
  { num: 4, den: 9 },
  { num: 5, den: 9 },
];

const MODEL_COLORS = ['mint', 'sky', 'peach', 'honey', 'berry'] as const;

/** Template 1: Read SHADED fraction part from FractionVisualPayload */
function genVisualShaded(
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
    return finalizeQuestion4(
      {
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
      },
      'g4_t3_vis_shaded',
    );
  }

  return finalizeQuestion4(
    {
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
    },
    'g4_t3_vis_shaded',
  );
}

/** Template 2: Read UNSHADED fraction part from FractionVisualPayload */
function genVisualUnshaded(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const pool = SIMPLE_FRACTIONS.filter((f) => f.num !== f.den - f.num);
  const shaded = pick(rng, pool);
  const unshaded = simplify({ num: shaded.den - shaded.num, den: shaded.den });
  const mode: 'circle' | 'bar' = rng() < 0.5 ? 'circle' : 'bar';
  const color = pick(rng, MODEL_COLORS);

  const visualPayload: FractionVisualPayload = {
    kind: 'fraction_model',
    mode,
    items: [{ num: shaded.num, den: shaded.den, color }],
    showNumericLabels: false,
  };
  const explainVisualPayload: FractionVisualPayload = {
    kind: 'fraction_model',
    mode,
    items: [{ num: shaded.num, den: shaded.den, color, label: `${shaded.num}/${shaded.den}` }],
    showNumericLabels: true,
  };

  const correctStr = formatFrac(unshaded);
  const useFractionInput =
    forceAnswerType === 'fraction' ||
    forceAnswerType === 'any_input' ||
    (forceAnswerType === undefined && rng() < 0.45);

  const steps = [
    `Cả hình chia thành ${shaded.den} phần bằng nhau, đã tô màu ${shaded.num} phần.`,
    `Số phần CHƯA TÔ MÀU là: ${shaded.den} - ${shaded.num} = ${shaded.den - shaded.num} phần.`,
    `Vậy phân số biểu diễn phần chưa tô màu là ${correctStr}.`,
  ];

  if (useFractionInput) {
    return finalizeQuestion4(
      {
        id: uid('g4_t3_unsh_in', rng),
        grade: 4,
        topic: 3,
        semester: options.semester,
        level: options.level,
        promptText: 'Viết phân số tối giản biểu diễn phần CHƯA TÔ MÀU trong hình dưới đây:',
        highlightKeywords: kw4(options, ['phân số tối giản', 'CHƯA TÔ MÀU']),
        visualPayload,
        explainVisualPayload,
        answerType: 'fraction',
        correctAnswer: correctStr,
        trapTag: 'phan_so_phan_con_lai',
        kidExplanationSteps: steps,
        hintText: 'Đọc kỹ đề: đếm số phần CHƯA TÔ MÀU (phần trắng) làm tử số!',
      },
      'g4_t3_vis_unshaded',
    );
  }

  return finalizeQuestion4(
    {
      id: uid('g4_t3_unsh_mc', rng),
      grade: 4,
      topic: 3,
      semester: options.semester,
      level: options.level,
      promptText: 'Phân số nào biểu diễn phần CHƯA TÔ MÀU trong hình sau?',
      highlightKeywords: kw4(options, ['phân số', 'CHƯA TÔ MÀU']),
      visualPayload,
      explainVisualPayload,
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildFractionOptions4(rng, unshaded, [
        shaded,
        { num: unshaded.num, den: unshaded.den + 1 },
        { num: Math.max(1, unshaded.num - 1), den: unshaded.den },
      ]),
      trapTag: 'phan_so_phan_con_lai',
      kidExplanationSteps: steps,
      hintText: 'Cẩn thận bẫy! Đề hỏi phần CHƯA TÔ MÀU, không phải phần đã tô màu.',
    },
    'g4_t3_vis_unshaded',
  );
}

/** Template 3: Simplify fraction to lowest terms (Trap: phan_so_chua_toi_gian) */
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
    return finalizeQuestion4(
      {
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
      },
      'g4_t3_simplify',
    );
  }

  return finalizeQuestion4(
    {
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
    },
    'g4_t3_simplify',
  );
}

/** Template 4: Missing num/den in equivalent fraction or chain of equivalent fractions */
function genEquivalentChain(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const base = pick(rng, SIMPLE_FRACTIONS.filter((f) => f.den <= 8));
  const useChain = options.level !== 'truong' && rng() < 0.5;
  const k1 = randInt(rng, 2, 5);
  const k2 = k1 + randInt(rng, 1, 4);
  const missingNum = rng() < 0.55;

  let eqText = '';
  let x = 0;
  let steps: string[] = [];

  if (useChain) {
    if (missingNum) {
      x = base.num * k2;
      eqText = `${base.num}/${base.den} = ${base.num * k1}/${base.den * k1} = x/${base.den * k2}`;
      steps = [
        `So sánh phân số đầu ${base.num}/${base.den} với x/${base.den * k2}: mẫu số nhân với ${k2} (vì ${base.den * k2} : ${base.den} = ${k2}).`,
        `Nhân tử số với ${k2}: x = ${base.num} × ${k2} = ${x}.`,
      ];
    } else {
      x = base.den * k2;
      eqText = `${base.num}/${base.den} = ${base.num * k1}/${base.den * k1} = ${base.num * k2}/x`;
      steps = [
        `So sánh phân số đầu ${base.num}/${base.den} với ${base.num * k2}/x: tử số nhân với ${k2}.`,
        `Nhân mẫu số với ${k2}: x = ${base.den} × ${k2} = ${x}.`,
      ];
    }
  } else {
    const k = options.level === 'truong' ? randInt(rng, 2, 5) : randInt(rng, 3, 9);
    x = missingNum ? base.num * k : base.den * k;
    eqText = missingNum
      ? `${base.num}/${base.den} = x/${base.den * k}`
      : `${base.num}/${base.den} = ${base.num * k}/x`;
    steps = missingNum
      ? [
          `So sánh hai mẫu số: ${base.den * k} : ${base.den} = ${k} (mẫu số nhân với ${k}).`,
          `Nhân tử số với ${k}: x = ${base.num} × ${k} = ${x}.`,
        ]
      : [
          `So sánh hai tử số: ${base.num * k} : ${base.num} = ${k} (tử số nhân với ${k}).`,
          `Nhân mẫu số với ${k}: x = ${base.den} × ${k} = ${x}.`,
        ];
  }

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);
  if (useInput && forceAnswerType !== 'fraction') {
    return finalizeQuestion4(
      {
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
      },
      'g4_t3_equiv_chain',
    );
  }

  return finalizeQuestion4(
    {
      id: uid('g4_t3_eqx_mc', rng),
      grade: 4,
      topic: 3,
      semester: options.semester,
      level: options.level,
      promptText: `Tìm số tự nhiên x biết: ${eqText}`,
      highlightKeywords: kw4(options, ['Tìm số tự nhiên x']),
      answerType: 'multiple_choice',
      correctAnswer: String(x),
      options: buildNumericOptions4(rng, x, [x + 2, Math.max(1, x - 2), x + 1], 1, 200, String),
      kidExplanationSteps: steps,
      hintText: 'Tính tỉ số nhân giữa hai tử số (hoặc hai mẫu số) rồi áp dụng cho phần còn lại.',
    },
    'g4_t3_equiv_chain',
  );
}

/** Template 5: Compare two fractions with same numerator (Trap: phan_so_cung_tu) */
export function genCompareSameNumTrap4(rng: Rng, options: GeneratorOptions): Question {
  const num = randInt(rng, 2, 6);
  const d1 = randInt(rng, num + 1, 9);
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

  return finalizeQuestion4(
    {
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
      hintText:
        'Cẩn thận bẫy cùng tử số! Chia cùng một chiếc bánh thành ít phần hơn thì mỗi phần sẽ TO hơn.',
    },
    'g4_t3_cmp_same_num',
  );
}

/** Template 6: Compare fractions via same den, via 1, or complement to 1 */
function genCompareStrategies(rng: Rng, options: GeneratorOptions): Question {
  const mode =
    options.semester === 'hk1'
      ? 'same_den'
      : options.level === 'truong'
        ? pick(rng, ['same_den', 'via_one'] as const)
        : pick(rng, ['same_den', 'via_one', 'complement_one'] as const);

  if (mode === 'same_den') {
    const den = randInt(rng, 4, 12);
    const n1 = randInt(rng, 1, den - 1);
    let n2 = randInt(rng, 1, den - 1);
    while (n2 === n1) n2 = randInt(rng, 1, den - 1);
    const sign = n1 > n2 ? '>' : '<';
    return finalizeQuestion4(
      {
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
      },
      'g4_t3_cmp_strategies',
    );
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
    return finalizeQuestion4(
      {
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
      },
      'g4_t3_cmp_strategies',
    );
  }

  const d1 = randInt(rng, 7, 19);
  const d2 = d1 + randInt(rng, 2, 12);
  const swap = rng() < 0.5;
  const f1: Fraction = swap ? { num: d2 - 1, den: d2 } : { num: d1 - 1, den: d1 };
  const f2: Fraction = swap ? { num: d1 - 1, den: d1 } : { num: d2 - 1, den: d2 };
  const sign = compareFrac(f1, f2) > 0 ? '>' : '<';
  return finalizeQuestion4(
    {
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
        'Phân số nào có phần bù ĐẾN 1 bé hơn thì phân số đó LỚN HƠN.',
        `Vì 1/${d2} < 1/${d1} nên ${d2 - 1}/${d2} > ${d1 - 1}/${d1}. Vậy chọn dấu "${sign}".`,
      ],
      hintText: 'Tính 1 trừ đi mỗi phân số (phần bù). Phần bù nhỏ hơn nghĩa là phân số ban đầu lớn hơn!',
    },
    'g4_t3_cmp_strategies',
  );
}

/** Template 7: Sort 3–4 fractions (MCQ: largest/smallest or ordered list) */
function genSortFractions(rng: Rng, options: GeneratorOptions): Question {
  const distinctPool = pickDistinct(rng, SIMPLE_FRACTIONS, 4);
  const sortedAsc = [...distinctPool].sort(compareFrac);
  const askOrder = rng() < 0.55;

  if (askOrder) {
    const pick3 = sortedAsc.slice(0, 3);
    const ascDir = rng() < 0.5;
    const targetList = ascDir ? pick3 : [...pick3].reverse();
    const fmt = (arr: Fraction[]) => arr.map((f) => formatFrac(f)).join('; ');
    const correctStr = fmt(targetList);

    const perms: Fraction[][] = [
      [pick3[0], pick3[2], pick3[1]],
      [pick3[1], pick3[0], pick3[2]],
      [pick3[1], pick3[2], pick3[0]],
      [pick3[2], pick3[0], pick3[1]],
      ascDir ? [...pick3].reverse() : pick3,
    ];
    const distractors = perms.map(fmt).filter((s) => s !== correctStr);

    return finalizeQuestion4(
      {
        id: uid('g4_t3_sort_ord', rng),
        grade: 4,
        topic: 3,
        semester: options.semester,
        level: options.level,
        promptText: `Dãy phân số nào sau đây được xếp theo thứ tự ${ascDir ? 'TĂNG DẦN (từ bé đến lớn)' : 'GIẢM DẦN (từ lớn đến bé)'}?`,
        highlightKeywords: kw4(options, [ascDir ? 'TĂNG DẦN' : 'GIẢM DẦN']),
        answerType: 'multiple_choice',
        correctAnswer: correctStr,
        options: buildStringOptions4(rng, correctStr, distractors),
        trapTag: 'nham_tang_giam',
        kidExplanationSteps: [
          `So sánh ba phân số ${fmt(pick3)} bằng cách quy đồng hoặc so sánh với 1/2.`,
          `Thứ tự đúng là: ${correctStr}.`,
        ],
        hintText: 'Quy đồng mẫu số chung hoặc so sánh từng cặp phân số với nhau.',
      },
      'g4_t3_sort_fracs',
    );
  }

  const askMax = rng() < 0.5;
  const ansFrac = askMax ? sortedAsc[sortedAsc.length - 1] : sortedAsc[0];
  const correctStr = formatFrac(ansFrac);

  return finalizeQuestion4(
    {
      id: uid('g4_t3_sort_ext', rng),
      grade: 4,
      topic: 3,
      semester: options.semester,
      level: options.level,
      promptText: `Trong các phân số sau, phân số nào ${askMax ? 'LỚN NHẤT' : 'BÉ NHẤT'}?`,
      highlightKeywords: kw4(options, [askMax ? 'LỚN NHẤT' : 'BÉ NHẤT']),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: shuffle(rng, distinctPool.map((f) => formatFrac(f))),
      kidExplanationSteps: [
        `Xếp 4 phân số theo thứ tự tăng dần: ${sortedAsc.map((f) => formatFrac(f)).join(' < ')}.`,
        `Vậy phân số ${askMax ? 'lớn nhất' : 'bé nhất'} là ${correctStr}.`,
      ],
      hintText: 'So sánh các phân số với 1/2 hoặc quy đồng mẫu số để tìm phân số lớn nhất/bé nhất.',
    },
    'g4_t3_sort_fracs',
  );
}

/** Template 8: Fraction Addition & Subtraction */
function genFractionAddSub(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const op = rng() < 0.5 ? '+' : '-';
  let a: Fraction;
  let b: Fraction;
  let res: Fraction;
  let steps: string[] = [];
  let explainVisualPayload: FractionVisualPayload | undefined;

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
    if (op === '-' && compareFrac(a, b) < 0) [a, b] = [b, a];
    if (op === '-' && compareFrac(a, b) === 0) a = { num: a.num + 1, den: a.den };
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

  const correctStr = formatFrac(res);
  const expr = `${a.num}/${a.den} ${op} ${b.num}/${b.den}`;
  const useFracInput =
    forceAnswerType === 'fraction' ||
    forceAnswerType === 'any_input' ||
    (forceAnswerType === undefined && rng() < 0.6);

  if (useFracInput) {
    return finalizeQuestion4(
      {
        id: uid('g4_t3_as_in', rng),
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
        hintText: 'Quy đồng cùng mẫu số, tính tử số rồi rút gọn tối giản.',
      },
      'g4_t3_ops_add_sub',
    );
  }

  return finalizeQuestion4(
    {
      id: uid('g4_t3_as_mc', rng),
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
      hintText: 'Quy đồng mẫu số chung rồi cộng/trừ tử số và rút gọn tối giản.',
    },
    'g4_t3_ops_add_sub',
  );
}

/** Template 9: Fraction Multiplication & Division */
function genFractionMulDiv(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const op = options.level === 'truong' ? '×' : rng() < 0.5 ? '×' : ':';
  const d1 = pick(rng, [2, 3, 4, 5, 6, 8]);
  const d2 = pick(rng, [2, 3, 4, 5, 6]);
  const a = simplify({ num: randInt(rng, 1, d1 - 1), den: d1 });
  const b = simplify({ num: randInt(rng, 1, d2 - 1), den: d2 });
  const res = op === '×' ? mulFrac(a, b) : divFrac(a, b);
  const rawNum = op === '×' ? a.num * b.num : a.num * b.den;
  const rawDen = op === '×' ? a.den * b.den : a.den * b.num;
  const correctStr = formatFrac(res);
  const expr = `${a.num}/${a.den} ${op} ${b.num}/${b.den}`;

  const steps =
    op === '×'
      ? [
          'Muốn nhân hai phân số, ta lấy tử nhân tử, mẫu nhân mẫu.',
          `Tử số mới: ${a.num} × ${b.num} = ${rawNum}; mẫu số mới: ${a.den} × ${b.den} = ${rawDen}. Ta được ${rawNum}/${rawDen}.`,
          correctStr !== `${rawNum}/${rawDen}`
            ? `Rút gọn tối giản ta được: ${correctStr}.`
            : `Phân số ${correctStr} đã tối giản.`,
        ]
      : [
          'Muốn chia phân số thứ nhất cho phân số thứ hai, ta lấy phân số thứ nhất nhân với phân số thứ hai ĐẢO NGƯỢC.',
          `${a.num}/${a.den} : ${b.num}/${b.den} = ${a.num}/${a.den} × ${b.den}/${b.num} = ${rawNum}/${rawDen}.`,
          correctStr !== `${rawNum}/${rawDen}`
            ? `Rút gọn tối giản ta được: ${correctStr}.`
            : `Phân số ${correctStr} đã tối giản.`,
        ];

  const useFracInput =
    forceAnswerType === 'fraction' ||
    forceAnswerType === 'any_input' ||
    (forceAnswerType === undefined && rng() < 0.6);

  if (useFracInput) {
    return finalizeQuestion4(
      {
        id: uid('g4_t3_md_in', rng),
        grade: 4,
        topic: 3,
        semester: options.semester,
        level: options.level,
        promptText: `Tính và rút gọn kết quả về dạng tối giản: ${expr} = ?`,
        highlightKeywords: kw4(options, ['tối giản']),
        answerType: 'fraction',
        correctAnswer: correctStr,
        kidExplanationSteps: steps,
        hintText:
          op === ':'
            ? 'Nhân với phân số đảo ngược rồi rút gọn kết quả về dạng tối giản.'
            : 'Lấy tử nhân tử, mẫu nhân mẫu rồi rút gọn tối giản.',
      },
      'g4_t3_ops_mul_div',
    );
  }

  return finalizeQuestion4(
    {
      id: uid('g4_t3_md_mc', rng),
      grade: 4,
      topic: 3,
      semester: options.semester,
      level: options.level,
      promptText: `Kết quả tối giản của phép tính ${expr} là:`,
      highlightKeywords: kw4(options, ['Kết quả tối giản']),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildFractionOptions4(rng, res, [
        { num: res.num + 1, den: res.den },
        { num: Math.max(1, res.num), den: res.den + 1 },
        { num: a.num * b.num, den: a.den + b.den },
      ]),
      kidExplanationSteps: steps,
      hintText: op === ':' ? 'Đảo ngược phân số thứ hai rồi nhân.' : 'Nhân tử với tử, mẫu với mẫu.',
    },
    'g4_t3_ops_mul_div',
  );
}

/** Template 10: Fraction of a quantity & Remaining-part trap (phan_so_phan_con_lai) */
export function genFractionRemainingTrap4(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
  ctxSession?: ContextSession,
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

  const askRemaining = rng() < 0.72;
  const student = pickStudentName(rng, ctxSession);
  const scenarios = [
    { unit: 'kg', item: 'gạo', verb: 'đã bán', owner: 'Một cửa hàng' },
    { unit: 'm', item: 'vải', verb: 'đã cắt dùng', owner: 'Một xưởng may' },
    { unit: 'lít', item: 'nước ép', verb: 'đã rót bán', owner: 'Quầy giải khát' },
    { unit: 'quyển', item: 'sách', verb: 'đã cho mượn', owner: `Thư viện lớp bạn ${student}` },
    { unit: 'quả', item: 'cam', verb: 'đã biếu bạn', owner: `Nhà bạn ${student}` },
  ];
  const sc = pick(rng, scenarios);

  const ans = askRemaining ? remaining : used;
  const promptText = askRemaining
    ? `${sc.owner} có ${formatViNumber(total)} ${sc.unit} ${sc.item}. Buổi sáng ${sc.verb} ${num}/${den} số ${sc.item} đó. Hỏi CÒN LẠI bao nhiêu ${sc.unit} ${sc.item}?`
    : `Tìm ${num}/${den} của ${formatViNumber(total)} ${sc.unit}.`;

  const steps = askRemaining
    ? [
        `Bước 1: Tính phần ${sc.verb}: ${formatViNumber(total)} × ${num}/${den} = ${formatViNumber(used)} (${sc.unit}).`,
        `Bước 2: Tính phần CÒN LẠI: ${formatViNumber(total)} - ${formatViNumber(used)} = ${formatViNumber(remaining)} (${sc.unit}).`,
        `Cẩn thận bẫy: Đề hỏi phần CÒN LẠI (${formatViNumber(remaining)} ${sc.unit}), không phải phần ${sc.verb} (${formatViNumber(used)} ${sc.unit})!`,
      ]
    : [
        `Muốn tìm ${num}/${den} của ${formatViNumber(total)}, ta lấy ${formatViNumber(total)} × ${num} : ${den}.`,
        `${formatViNumber(total)} : ${den} = ${mult}, rồi ${mult} × ${num} = ${formatViNumber(used)} (${sc.unit}).`,
      ];

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);
  if (useInput && forceAnswerType !== 'fraction') {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return finalizeQuestion4(
      {
        id: uid('g4_t3_rem_in', rng),
        grade: 4,
        topic: 3,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, askRemaining ? [sc.verb, 'CÒN LẠI'] : [`${num}/${den}`]),
        answerType,
        correctAnswer: String(ans),
        unit: answerType === 'number_with_unit' ? sc.unit : undefined,
        trapTag: askRemaining ? 'phan_so_phan_con_lai' : undefined,
        kidExplanationSteps: steps,
        hintText: askRemaining
          ? `Tính phần ${sc.verb} trước, rồi lấy tổng ${formatViNumber(total)} trừ đi.`
          : `Lấy ${formatViNumber(total)} chia cho ${den} rồi nhân với ${num}.`,
      },
      'g4_t3_word_remaining',
    );
  }

  const correctStr = `${formatViNumber(ans)} ${sc.unit}`;
  return finalizeQuestion4(
    {
      id: uid('g4_t3_rem_mc', rng),
      grade: 4,
      topic: 3,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, askRemaining ? [sc.verb, 'CÒN LẠI'] : [`${num}/${den}`]),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(
        rng,
        ans,
        [askRemaining ? used : remaining, total - mult, ans + mult],
        1,
        99_999,
        (v) => `${formatViNumber(v)} ${sc.unit}`,
      ),
      trapTag: askRemaining ? 'phan_so_phan_con_lai' : undefined,
      kidExplanationSteps: steps,
      hintText: askRemaining
        ? 'Đọc kỹ câu hỏi: đề hỏi phần CÒN LẠI!'
        : `Chia cho mẫu số (${den}) rồi nhân với tử số (${num}).`,
    },
    'g4_t3_word_remaining',
  );
}

/** Template 11: Reverse fraction problem ("Biết 3/5 số gạo là 24 kg, tìm tổng") */
function genFractionReverseWord(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
  ctxSession?: ContextSession,
): Question {
  const den = pick(rng, [3, 4, 5, 6, 7, 8]);
  const numCands: number[] = [];
  for (let n = 2; n < den; n++) {
    if (gcd(n, den) === 1) numCands.push(n);
  }
  const num = numCands.length > 0 ? pick(rng, numCands) : 1;
  const onePart = randInt(rng, 4, options.level === 'truong' ? 12 : 25);
  const partVal = num * onePart;
  const totalVal = den * onePart;

  const student = pickStudentName(rng, ctxSession);
  const contexts = [
    {
      unit: 'kg',
      prompt: `Biết ${num}/${den} số gạo trong bao cân nặng ${partVal} kg. Hỏi cả bao gạo đó cân nặng bao nhiêu kg?`,
      item: 'gạo',
    },
    {
      unit: 'm',
      prompt: `Đoạn đường đã lát gạch dài ${partVal} m và bằng ${num}/${den} chiều dài cả con đường. Hỏi cả con đường dài bao nhiêu mét?`,
      item: 'con đường',
    },
    {
      unit: 'trang',
      prompt: `Bạn ${student} đã đọc được ${partVal} trang sách, bằng ${num}/${den} số trang của quyển truyện. Hỏi quyển truyện dày bao nhiêu trang?`,
      item: 'quyển truyện',
    },
    {
      unit: 'lít',
      prompt: `Trong bể đang có ${partVal} lít nước, chiếm ${num}/${den} sức chứa của bể. Hỏi bể đó chứa được tối đa bao nhiêu lít nước?`,
      item: 'nước',
    },
  ];
  const ctx = pick(rng, contexts);

  const steps = [
    `Xem tổng số là ${den} phần bằng nhau, thì ${num} phần ứng với ${partVal} ${ctx.unit}.`,
    `Giá trị của 1 phần là: ${partVal} : ${num} = ${onePart} (${ctx.unit}).`,
    `Tổng số (${den} phần) là: ${onePart} × ${den} = ${formatViNumber(totalVal)} (${ctx.unit}).`,
  ];

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);
  if (useInput && forceAnswerType !== 'fraction') {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return finalizeQuestion4(
      {
        id: uid('g4_t3_rev_in', rng),
        grade: 4,
        topic: 3,
        semester: options.semester,
        level: options.level,
        promptText: ctx.prompt,
        highlightKeywords: kw4(options, [`${num}/${den}`, `${partVal} ${ctx.unit}`]),
        answerType,
        correctAnswer: String(totalVal),
        unit: answerType === 'number_with_unit' ? ctx.unit : undefined,
        kidExplanationSteps: steps,
        hintText: `Tìm giá trị 1 phần bằng cách chia ${partVal} cho tử số (${num}), sau đó nhân với mẫu số (${den}).`,
      },
      'g4_t3_word_reverse',
    );
  }

  const correctStr = `${formatViNumber(totalVal)} ${ctx.unit}`;
  return finalizeQuestion4(
    {
      id: uid('g4_t3_rev_mc', rng),
      grade: 4,
      topic: 3,
      semester: options.semester,
      level: options.level,
      promptText: ctx.prompt,
      highlightKeywords: kw4(options, [`${num}/${den}`, `${partVal} ${ctx.unit}`]),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(
        rng,
        totalVal,
        [totalVal - partVal, totalVal + onePart, Math.max(1, totalVal - onePart)],
        1,
        99_999,
        (v) => `${formatViNumber(v)} ${ctx.unit}`,
      ),
      kidExplanationSteps: steps,
      hintText: `Chia cho tử số (${num}) để tìm 1 phần rồi nhân với mẫu số (${den}).`,
    },
    'g4_t3_word_reverse',
  );
}

export function getTopic3TemplateIds4(
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): string[] {
  const isHk1 = options.semester === 'hk1';
  if (forceAnswerType === 'fraction') {
    return isHk1
      ? ['g4_t3_vis_shaded', 'g4_t3_vis_unshaded', 'g4_t3_ops_add_sub']
      : [
          'g4_t3_vis_shaded',
          'g4_t3_vis_unshaded',
          'g4_t3_simplify',
          'g4_t3_ops_add_sub',
          'g4_t3_ops_mul_div',
        ];
  }
  if (forceAnswerType === 'number_with_unit') {
    return isHk1
      ? ['g4_t3_word_remaining']
      : ['g4_t3_word_remaining', 'g4_t3_word_reverse'];
  }
  if (forceAnswerType === 'number_input') {
    return isHk1
      ? ['g4_t3_word_remaining']
      : ['g4_t3_equiv_chain', 'g4_t3_word_remaining', 'g4_t3_word_reverse'];
  }
  if (forceAnswerType === 'any_input') {
    return isHk1
      ? ['g4_t3_vis_shaded', 'g4_t3_vis_unshaded', 'g4_t3_ops_add_sub', 'g4_t3_word_remaining']
      : [
          'g4_t3_vis_shaded',
          'g4_t3_vis_unshaded',
          'g4_t3_simplify',
          'g4_t3_equiv_chain',
          'g4_t3_ops_add_sub',
          'g4_t3_ops_mul_div',
          'g4_t3_word_remaining',
          'g4_t3_word_reverse',
        ];
  }
  if (isHk1) {
    return [
      'g4_t3_vis_shaded',
      'g4_t3_vis_unshaded',
      'g4_t3_cmp_same_num',
      'g4_t3_cmp_strategies',
      'g4_t3_ops_add_sub',
      'g4_t3_word_remaining',
    ];
  }
  return [
    'g4_t3_vis_shaded',
    'g4_t3_vis_unshaded',
    'g4_t3_simplify',
    'g4_t3_equiv_chain',
    'g4_t3_cmp_same_num',
    'g4_t3_cmp_strategies',
    'g4_t3_sort_fracs',
    'g4_t3_ops_add_sub',
    'g4_t3_ops_mul_div',
    'g4_t3_word_remaining',
    'g4_t3_word_reverse',
  ];
}

/**
 * Topic 3 (Grade 4): Phân số (HK2-only per CTGDPT 2018; excluded from all HK1 game/practice/worksheet sets).
 */
export function generateTopic3Grade4(
  options: GeneratorOptions,
  rng: Rng,
  forceAnswerType?: ForceAnswerType4,
  templateId?: string,
  ctxSession?: ContextSession,
): Question {
  const validIds = getTopic3TemplateIds4(options, forceAnswerType);
  const chosen = templateId && validIds.includes(templateId) ? templateId : pick(rng, validIds);

  switch (chosen) {
    case 'g4_t3_vis_shaded':
      return genVisualShaded(rng, options, forceAnswerType);
    case 'g4_t3_vis_unshaded':
      return genVisualUnshaded(rng, options, forceAnswerType);
    case 'g4_t3_simplify':
      return genSimplifyTrap4(rng, options, forceAnswerType);
    case 'g4_t3_equiv_chain':
      return genEquivalentChain(rng, options, forceAnswerType);
    case 'g4_t3_cmp_same_num':
      return genCompareSameNumTrap4(rng, options);
    case 'g4_t3_cmp_strategies':
      return genCompareStrategies(rng, options);
    case 'g4_t3_sort_fracs':
      return genSortFractions(rng, options);
    case 'g4_t3_ops_add_sub':
      return genFractionAddSub(rng, options, forceAnswerType);
    case 'g4_t3_ops_mul_div':
      return genFractionMulDiv(rng, options, forceAnswerType);
    case 'g4_t3_word_reverse':
      return genFractionReverseWord(rng, options, forceAnswerType, ctxSession);
    case 'g4_t3_word_remaining':
    default:
      return genFractionRemainingTrap4(rng, options, forceAnswerType, ctxSession);
  }
}
