import type { GeneratorOptions } from '../contracts';
import type { PatternColor, PatternItem, PatternShape, Question } from '../types';
import {
  buildNumericOptions,
  buildStringOptions,
  isNoBorrowSub,
  isNoCarryAdd,
  kw,
  maxRangeFor,
} from './helpers';
import { createRng, pick, pickDistinct, randInt, uid, type Rng } from './rng';

const SHAPE_VN: Record<PatternShape, string> = {
  circle: 'Hình tròn',
  square: 'Hình vuông',
  triangle: 'Tam giác',
  star: 'Ngôi sao',
  heart: 'Trái tim',
  diamond: 'Hình thoi',
};

const COLOR_VN: Record<PatternColor, string> = {
  mint: 'xanh lá',
  honey: 'vàng',
  peach: 'cam',
  sky: 'xanh dương',
  berry: 'hồng tím',
};

function describePatternItem(item: PatternItem): string {
  return `${SHAPE_VN[item.shape]} ${COLOR_VN[item.color]}`;
}

function genArithmeticSequence(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const maxN = maxRangeFor(semester, level);
  const isBackward = level !== 'truong' && rng() < 0.45;

  const stepPool =
    semester === 'hk1'
      ? [1, 2]
      : level === 'truong'
        ? [1, 2]
        : [1, 2, 10];
  const step = pick(rng, stepPool);
  const len = 5;

  let seq: number[] = [];
  if (!isBackward) {
    // Find valid no-carry sequence of length 5
    for (let attempt = 0; attempt < 200; attempt++) {
      const start =
        step === 10
          ? randInt(rng, 1, Math.max(1, Math.floor((maxN - 40) / 10))) * 10
          : step === 5
            ? randInt(rng, 0, Math.max(0, Math.floor((maxN - 20) / 10))) * 10
            : randInt(rng, 0, Math.max(0, maxN - step * (len - 1)));
      const cand: number[] = [start];
      let ok = true;
      for (let i = 1; i < len; i++) {
        const prev = cand[i - 1];
        if (!isNoCarryAdd(prev, step) || prev + step > maxN) {
          ok = false;
          break;
        }
        cand.push(prev + step);
      }
      if (ok) {
        seq = cand;
        break;
      }
    }
    if (seq.length === 0) {
      seq = [1, 2, 3, 4, 5];
    }
  } else {
    // Backward sequence (no-borrow at every step)
    for (let attempt = 0; attempt < 200; attempt++) {
      const start =
        step === 10
          ? randInt(rng, 5, Math.max(5, Math.floor(maxN / 10))) * 10
          : step === 5
            ? randInt(rng, 4, Math.max(4, Math.floor(maxN / 10))) * 10
            : randInt(rng, step * (len - 1), maxN);
      const cand: number[] = [start];
      let ok = true;
      for (let i = 1; i < len; i++) {
        const prev = cand[i - 1];
        if (prev - step < 0 || !isNoBorrowSub(prev, step)) {
          ok = false;
          break;
        }
        cand.push(prev - step);
      }
      if (ok) {
        seq = cand;
        break;
      }
    }
    if (seq.length === 0) {
      seq = [9, 7, 5, 3, 1];
    }
  }

  const actualStep = Math.abs(seq[1] - seq[0]);
  const missingIdx = level === 'truong' ? 4 : pick(rng, [3, 4] as const);
  const ans = seq[missingIdx];
  const displaySeq = seq.map((v, idx) => (idx === missingIdx ? '?' : String(v))).join(', ');

  return {
    id: uid('t7_seq', rng),
    topic: 7,
    semester,
    level,
    promptText: `Tìm số thích hợp điền vào dấu ? theo quy luật dãy số: ${displaySeq}`,
    highlightKeywords: kw(options, ['quy luật', 'dấu ?']),
    answerType: asInput ? 'number_input' : 'multiple_choice',
    correctAnswer: String(ans),
    options: asInput
      ? undefined
      : buildNumericOptions(
          rng,
          ans,
          [
            isBackward ? seq[missingIdx - 1] + actualStep : Math.max(0, seq[missingIdx - 1] - actualStep),
            ans + 1,
            Math.max(0, ans - 1),
          ],
          0,
          semester === 'hk1' ? 10 : 100,
        ),
    trapTag: isBackward ? 'quy_luat_nguoc' : undefined,
    kidExplanationSteps: [
      isBackward
        ? `Nhận xét: mỗi số đứng sau GIẢM ĐI ${actualStep} đơn vị so với số đứng liền trước.`
        : `Nhận xét: mỗi số đứng sau TĂNG THÊM ${actualStep} đơn vị so với số đứng liền trước.`,
      isBackward
        ? `Ta lấy ${seq[missingIdx - 1]} - ${actualStep} = ${ans}.`
        : `Ta lấy ${seq[missingIdx - 1]} + ${actualStep} = ${ans}.`,
    ],
    hintText: isBackward
      ? `Dãy số đang GIẢM dần! Tìm xem hai số liên tiếp kém nhau mấy đơn vị.`
      : `Tìm xem hai số đứng cạnh nhau hơn nhau mấy đơn vị nhé!`,
  };
}

function genVisualPattern(rng: Rng, options: GeneratorOptions): Question {
  const { semester, level } = options;
  const shapes = pickDistinct(
    rng,
    ['circle', 'square', 'triangle', 'star', 'heart', 'diamond'] as PatternShape[],
    3,
  );
  const colors = pickDistinct(
    rng,
    ['mint', 'honey', 'peach', 'sky', 'berry'] as PatternColor[],
    3,
  );

  const unitA: PatternItem = { shape: shapes[0], color: colors[0] };
  const unitB: PatternItem = { shape: shapes[1], color: colors[1] };
  const unitC: PatternItem = { shape: shapes[2], color: colors[2] };

  const patternType =
    level === 'truong' ? pick(rng, ['ABAB', 'ABC'] as const) : pick(rng, ['ABAB', 'ABB', 'ABC'] as const);

  let items: PatternItem[];
  let ruleDesc: string;
  if (patternType === 'ABAB') {
    items = [unitA, unitB, unitA, unitB, unitA, unitB];
    ruleDesc = `lặp lại luân phiên 2 hình: ${describePatternItem(unitA)} → ${describePatternItem(unitB)}`;
  } else if (patternType === 'ABB') {
    items = [unitA, unitB, unitB, unitA, unitB, unitB];
    ruleDesc = `lặp lại theo nhóm 3 hình: ${describePatternItem(unitA)} → ${describePatternItem(unitB)} → ${describePatternItem(unitB)}`;
  } else {
    items = [unitA, unitB, unitC, unitA, unitB, unitC];
    ruleDesc = `lặp lại theo nhóm 3 hình: ${describePatternItem(unitA)} → ${describePatternItem(unitB)} → ${describePatternItem(unitC)}`;
  }

  const missingIndex = pick(rng, [4, 5] as const);
  const answerItem = items[missingIndex];
  const answerLabel = describePatternItem(answerItem);

  const extraWrong: PatternItem = { shape: shapes[0], color: colors[1] };
  const distractorLabels = [
    describePatternItem(unitA),
    describePatternItem(unitB),
    describePatternItem(unitC),
    describePatternItem(extraWrong),
  ].filter((lbl) => lbl !== answerLabel);

  return {
    id: uid('t7_pat', rng),
    topic: 7,
    semester,
    level,
    promptText: 'Quan sát quy luật dãy hình bên dưới. Hình thích hợp điền vào dấu ? là hình nào?',
    highlightKeywords: kw(options, ['quy luật', 'dấu ?']),
    visualPayload: {
      kind: 'pattern',
      items,
      missingIndex,
      answerItem,
    },
    answerType: 'multiple_choice',
    correctAnswer: answerLabel,
    options: buildStringOptions(rng, answerLabel, distractorLabels, 4),
    kidExplanationSteps: [
      `Tìm nhóm hình lặp đi lặp lại: ${ruleDesc}.`,
      `Theo đúng thứ tự đó, vị trí dấu ? cần điền là: ${answerLabel}.`,
    ],
    hintText: `Hãy đọc to tên từng hình từ trái sang phải để nghe ra nhịp lặp lại nhé!`,
  };
}

export function genNumberPyramid(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const maxTop = semester === 'hk1' ? 10 : level === 'truong' ? 20 : 50;

  let b0 = 1;
  let b1 = 2;
  let b2 = 1;
  let m0 = 3;
  let m1 = 3;
  let top = 6;

  for (let attempt = 0; attempt < 250; attempt++) {
    const capBottom = semester === 'hk1' ? 4 : level === 'truong' ? 6 : 15;
    const x0 = randInt(rng, 1, capBottom);
    const x1 = randInt(rng, 1, capBottom);
    const x2 = randInt(rng, 1, capBottom);
    if (!isNoCarryAdd(x0, x1) || !isNoCarryAdd(x1, x2)) continue;
    const y0 = x0 + x1;
    const y1 = x1 + x2;
    if (!isNoCarryAdd(y0, y1)) continue;
    const z = y0 + y1;
    if (z <= maxTop && isNoBorrowSub(z, y0) && isNoBorrowSub(z, y1) && isNoBorrowSub(y0, x0) && isNoBorrowSub(y1, x1)) {
      b0 = x0;
      b1 = x1;
      b2 = x2;
      m0 = y0;
      m1 = y1;
      top = z;
      break;
    }
  }

  const missingChoices: Array<[number, number]> =
    level === 'truong'
      ? [[0, 0]]
      : [
          [0, 0],
          [1, 0],
          [1, 1],
          [2, 0],
          [2, 2],
        ];
  const missingPos = pick(rng, missingChoices);
  const fullRows = [[top], [m0, m1], [b0, b1, b2]];
  const ans = fullRows[missingPos[0]][missingPos[1]];
  const displayRows: Array<Array<number | null>> = fullRows.map((row, rIdx) =>
    row.map((val, cIdx) => (rIdx === missingPos[0] && cIdx === missingPos[1] ? null : val)),
  );

  let steps: string[];
  if (missingPos[0] === 0) {
    steps = [
      `Quy luật kim tự tháp số: mỗi ô phía trên bằng TỔNG của 2 ô liền kề ngay bên dưới nó.`,
      `Kiểm tra tầng giữa: ${b0} + ${b1} = ${m0} và ${b1} + ${b2} = ${m1}.`,
      `Vậy ô đỉnh trên cùng là: ${m0} + ${m1} = ${top}.`,
    ];
  } else if (missingPos[0] === 1 && missingPos[1] === 0) {
    steps = [
      `Mỗi ô phía trên bằng tổng của 2 ô ngay bên dưới nó.`,
      `Ô dấu ? nằm trên ${b0} và ${b1}, nên ? = ${b0} + ${b1} = ${m0}.`,
      `Kiểm tra đỉnh: ${m0} + ${m1} = ${top} (đúng).`,
    ];
  } else if (missingPos[0] === 1 && missingPos[1] === 1) {
    steps = [
      `Mỗi ô phía trên bằng tổng của 2 ô ngay bên dưới nó.`,
      `Ô dấu ? nằm trên ${b1} và ${b2}, nên ? = ${b1} + ${b2} = ${m1}.`,
      `Kiểm tra đỉnh: ${m0} + ${m1} = ${top} (đúng).`,
    ];
  } else if (missingPos[0] === 2 && missingPos[1] === 0) {
    steps = [
      `Ô ${m0} ở hàng giữa bằng tổng của dấu ? và ${b1}.`,
      `Vậy ? = ${m0} - ${b1} = ${b0}.`,
    ];
  } else {
    steps = [
      `Ô ${m1} ở hàng giữa bằng tổng của ${b1} và dấu ?.`,
      `Vậy ? = ${m1} - ${b1} = ${b2}.`,
    ];
  }

  return {
    id: uid('t7_pyr', rng),
    topic: 7,
    semester,
    level,
    promptText: 'Mỗi ô ở hàng trên bằng tổng của hai ô liền dưới nó. Hãy tìm số thích hợp điền vào dấu ? trong kim tự tháp số:',
    highlightKeywords: kw(options, ['tổng', 'hai ô liền dưới', 'dấu ?']),
    visualPayload: {
      kind: 'pyramid',
      rows: displayRows,
      missingPos,
    },
    answerType: asInput ? 'number_input' : 'multiple_choice',
    correctAnswer: String(ans),
    options: asInput
      ? undefined
      : buildNumericOptions(rng, ans, [ans + 1, Math.max(0, ans - 1), ans + 2], 0, semester === 'hk1' ? 10 : 60),
    kidExplanationSteps: steps,
    hintText: `Cộng hai số đứng cạnh nhau ở hàng dưới sẽ ra số ở ngay phía trên chúng.`,
  };
}

function genOddOneOut(rng: Rng, options: GeneratorOptions): Question {
  const { semester, level } = options;

  const puzzles =
    semester === 'hk1'
      ? [
          {
            prompt: 'Hình nào KHÁC LOẠI với các hình còn lại?',
            correct: 'Hình tròn',
            opts: ['Hình vuông', 'Hình chữ nhật', 'Hình tam giác', 'Hình tròn'],
            steps: [
              'Hình vuông, hình chữ nhật và hình tam giác đều có các cạnh thẳng.',
              'Riêng hình tròn có đường viền cong tròn, không có cạnh thẳng nên khác loại.',
            ],
          },
          {
            prompt: 'Hình nào KHÁC LOẠI với các hình còn lại?',
            correct: 'Khối lập phương',
            opts: ['Hình vuông', 'Hình tròn', 'Hình tam giác', 'Khối lập phương'],
            steps: ['Hình vuông, hình tròn, hình tam giác đều là hình phẳng.', 'Riêng khối lập phương là hình khối nên khác loại.'],
          },
        ]
      : [
          {
            prompt: 'Số nào KHÁC LOẠI với các số còn lại?',
            correct: '25',
            opts: ['10', '20', '30', '25'],
            steps: ['Các số 10, 20, 30 đều là số tròn chục (tận cùng là 0).', 'Riêng 25 không phải số tròn chục nên khác loại.'],
          },
          {
            prompt: 'Số nào KHÁC LOẠI với các số còn lại?',
            correct: '8',
            opts: ['12', '24', '35', '8'],
            steps: ['Các số 12, 24, 35 đều là số có 2 chữ số.', 'Riêng số 8 chỉ có 1 chữ số nên khác loại.'],
          },
          {
            prompt: 'Số nào KHÁC LOẠI với các số còn lại?',
            correct: '15',
            opts: ['11', '22', '33', '15'],
            steps: ['Các số 11, 22, 33 đều có hai chữ số giống nhau.', 'Riêng số 15 có hai chữ số khác nhau.'],
          },
        ];

  const p = pick(rng, puzzles);
  return {
    id: uid('t7_odd', rng),
    topic: 7,
    semester,
    level,
    promptText: p.prompt,
    highlightKeywords: kw(options, ['KHÁC LOẠI']),
    answerType: 'multiple_choice',
    correctAnswer: p.correct,
    options: buildStringOptions(rng, p.correct, p.opts, 4),
    kidExplanationSteps: p.steps,
    hintText: `Tìm điểm giống nhau của 3 đáp án, đáp án còn lại chính là đáp án khác loại.`,
  };
}

function genTransitiveFriendsLogic(rng: Rng, options: GeneratorOptions): Question {
  const { semester, level } = options;
  const [n1, n2, n3] = pickDistinct(rng, ['An', 'Bình', 'Chi', 'Dũng', 'Hà', 'Khoa', 'Lan', 'Minh'], 3);
  const scenarios = [
    {
      comp: 'cao hơn',
      maxWord: 'CAO NHẤT',
      minWord: 'THẤP NHẤT',
    },
    {
      comp: 'chạy nhanh hơn',
      maxWord: 'NHANH NHẤT',
      minWord: 'CHẬM NHẤT',
    },
    {
      comp: 'có nhiều kẹo hơn',
      maxWord: 'NHIỀU KẸO NHẤT',
      minWord: 'ÍT KẸO NHẤT',
    },
  ];
  const sc = pick(rng, scenarios);
  const askMax = rng() < 0.5;
  const ans = askMax ? n1 : n3;
  const targetLabel = askMax ? sc.maxWord : sc.minWord;

  return {
    id: uid('t7_logic', rng),
    topic: 7,
    semester,
    level,
    promptText: `Biết ${n1} ${sc.comp} ${n2}, còn ${n2} ${sc.comp} ${n3}. Hỏi trong ba bạn, ai là người ${targetLabel}?`,
    highlightKeywords: kw(options, [targetLabel]),
    answerType: 'multiple_choice',
    correctAnswer: ans,
    options: buildStringOptions(rng, ans, [n1, n2, n3, 'Cả ba bằng nhau'], 4),
    kidExplanationSteps: [
      `Xếp theo thứ tự từ lớn đến bé: ${n1} → ${n2} → ${n3}.`,
      `Vậy người ${targetLabel.toLowerCase()} là bạn ${ans}.`,
    ],
    hintText: `Viết tên 3 bạn theo hàng từ cao/nhiều đến thấp/ít nhé!`,
  };
}

export function generateTopic7Question(
  options: GeneratorOptions,
  rng?: Rng,
  forceAnswerType?: 'multiple_choice' | 'number_input',
): Question {
  const r = rng ?? createRng(options.seed);
  const { level } = options;
  const asInput = forceAnswerType === 'number_input';

  if (asInput) {
    const inputBuilders = [
      () => genArithmeticSequence(r, options, true),
      () => genNumberPyramid(r, options, true),
    ];
    return pick(r, inputBuilders)();
  }

  const builders: Array<() => Question> = [
    () => genArithmeticSequence(r, options, false),
    () => genVisualPattern(r, options),
    () => genNumberPyramid(r, options, false),
    () => genOddOneOut(r, options),
  ];
  if (level !== 'truong') {
    builders.push(() => genTransitiveFriendsLogic(r, options));
  }
  return pick(r, builders)();
}
