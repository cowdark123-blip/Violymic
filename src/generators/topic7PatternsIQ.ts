import type { GeneratorOptions } from '../contracts';
import type { CountingItemType, PatternColor, PatternItem, PatternShape, Question } from '../types';
import { attachDiversityMetadata } from './diversity';
import {
  buildNumericOptions,
  buildStringOptions,
  isNoBorrowSub,
  isNoCarryAdd,
  kw,
  maxRangeFor,
  resolveContextSession,
  runTemplateEntry,
  type TemplateEntry,
  type TopicGenContext,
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

function buildValidSequence(
  rng: Rng,
  options: GeneratorOptions,
  isBackward: boolean,
): { seq: number[]; step: number } {
  const { semester, level } = options;
  const maxN = maxRangeFor(semester, level);
  const stepPool =
    semester === 'hk1'
      ? [1, 2]
      : level === 'truong'
        ? [1, 2]
        : [1, 2, 10];
  const step = pick(rng, stepPool);
  const len = 5;

  if (!isBackward) {
    for (let attempt = 0; attempt < 200; attempt++) {
      const start =
        step === 10
          ? randInt(rng, 1, Math.max(1, Math.floor((maxN - 40) / 10))) * 10
          : randInt(rng, 0, Math.max(0, maxN - step * (len - 1)));
      const cand: number[] = [start];
      let ok = true;
      for (let i = 1; i < len; i++) {
        const prev = cand[i - 1];
        if (!isNoCarryAdd(prev, step) || prev + step > maxN || !isNoBorrowSub(prev + step, step)) {
          ok = false;
          break;
        }
        cand.push(prev + step);
      }
      if (ok) return { seq: cand, step };
    }
    return { seq: [1, 2, 3, 4, 5], step: 1 };
  }

  for (let attempt = 0; attempt < 200; attempt++) {
    const start =
      step === 10
        ? randInt(rng, 5, Math.max(5, Math.floor(maxN / 10))) * 10
        : randInt(rng, step * (len - 1), maxN);
    const cand: number[] = [start];
    let ok = true;
    for (let i = 1; i < len; i++) {
      const prev = cand[i - 1];
      if (prev - step < 0 || !isNoBorrowSub(prev, step) || !isNoCarryAdd(prev - step, step)) {
        ok = false;
        break;
      }
      cand.push(prev - step);
    }
    if (ok) return { seq: cand, step };
  }
  return { seq: [9, 7, 5, 3, 1], step: 2 };
}

function genArithmeticSequencePos(
  rng: Rng,
  options: GeneratorOptions,
  asInput: boolean,
  posMode: 'start' | 'middle' | 'end',
): Question {
  const { semester, level } = options;
  const isBackward = level !== 'truong' && rng() < 0.45;
  const { seq, step: actualStep } = buildValidSequence(rng, options, isBackward);

  const missingIdx =
    posMode === 'start' ? 0 : posMode === 'end' ? 4 : pick(rng, [1, 2, 3] as const);
  const ans = seq[missingIdx];
  const displaySeq = seq.map((v, idx) => (idx === missingIdx ? '?' : String(v))).join(', ');
  const tplId = `t7_seq_${posMode}`;

  const calcStep =
    missingIdx === 0
      ? isBackward
        ? `Ta lấy số đứng sau cộng thêm ${actualStep}: ${seq[1]} + ${actualStep} = ${ans}.`
        : `Ta lấy số đứng sau trừ đi ${actualStep}: ${seq[1]} - ${actualStep} = ${ans}.`
      : isBackward
        ? `Ta lấy ${seq[missingIdx - 1]} - ${actualStep} = ${ans}.`
        : `Ta lấy ${seq[missingIdx - 1]} + ${actualStep} = ${ans}.`;

  const wrongDirVal =
    missingIdx === 0
      ? isBackward
        ? Math.max(0, seq[1] - actualStep)
        : seq[1] + actualStep
      : isBackward
        ? seq[missingIdx - 1] + actualStep
        : Math.max(0, seq[missingIdx - 1] - actualStep);

  return attachDiversityMetadata(
    {
      id: uid(`t7_sq_${posMode[0]}`, rng),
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
            [wrongDirVal, ans + 1, Math.max(0, ans - 1)],
            0,
            semester === 'hk1' ? 10 : 100,
          ),
      trapTag: isBackward ? 'quy_luat_nguoc' : undefined,
      kidExplanationSteps: [
        isBackward
          ? `Nhận xét: mỗi số đứng sau GIẢM ĐI ${actualStep} đơn vị so với số đứng liền trước.`
          : `Nhận xét: mỗi số đứng sau TĂNG THÊM ${actualStep} đơn vị so với số đứng liền trước.`,
        calcStep,
      ],
      hintText: isBackward
        ? `Dãy số đang GIẢM dần! Tìm xem hai số liên tiếp kém nhau mấy đơn vị.`
        : `Tìm xem hai số đứng cạnh nhau hơn nhau mấy đơn vị nhé!`,
    },
    tplId,
    `g1:${tplId}:${isBackward ? 'b' : 'f'}:${actualStep}:${seq[0]}:${missingIdx}`,
  );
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

  const patternPool =
    level === 'truong'
      ? (['AB', 'AAB', 'ABC'] as const)
      : (['AB', 'AAB', 'ABB', 'ABC', 'AABB'] as const);
  const patternType = pick(rng, patternPool);

  let items: PatternItem[];
  let ruleDesc: string;
  let missingIndex: number;

  if (patternType === 'AB') {
    items = [unitA, unitB, unitA, unitB, unitA, unitB];
    ruleDesc = `lặp lại luân phiên 2 hình: ${describePatternItem(unitA)} → ${describePatternItem(unitB)}`;
    missingIndex = pick(rng, [4, 5] as const);
  } else if (patternType === 'AAB') {
    items = [unitA, unitA, unitB, unitA, unitA, unitB];
    ruleDesc = `lặp lại theo nhóm 3 hình: ${describePatternItem(unitA)} → ${describePatternItem(unitA)} → ${describePatternItem(unitB)}`;
    missingIndex = pick(rng, [4, 5] as const);
  } else if (patternType === 'ABB') {
    items = [unitA, unitB, unitB, unitA, unitB, unitB];
    ruleDesc = `lặp lại theo nhóm 3 hình: ${describePatternItem(unitA)} → ${describePatternItem(unitB)} → ${describePatternItem(unitB)}`;
    missingIndex = pick(rng, [4, 5] as const);
  } else if (patternType === 'AABB') {
    items = [unitA, unitA, unitB, unitB, unitA, unitA, unitB, unitB];
    ruleDesc = `lặp lại theo nhóm 4 hình: 2 ${describePatternItem(unitA)} rồi 2 ${describePatternItem(unitB)}`;
    missingIndex = pick(rng, [5, 6, 7] as const);
  } else {
    items = [unitA, unitB, unitC, unitA, unitB, unitC];
    ruleDesc = `lặp lại theo nhóm 3 hình: ${describePatternItem(unitA)} → ${describePatternItem(unitB)} → ${describePatternItem(unitC)}`;
    missingIndex = pick(rng, [4, 5] as const);
  }

  const answerItem = items[missingIndex];
  const answerLabel = describePatternItem(answerItem);

  const extraWrong: PatternItem = { shape: shapes[0], color: colors[1] };
  const distractorLabels = [
    describePatternItem(unitA),
    describePatternItem(unitB),
    describePatternItem(unitC),
    describePatternItem(extraWrong),
  ].filter((lbl) => lbl !== answerLabel);

  return attachDiversityMetadata(
    {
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
    },
    't7_pat_repeat',
    `g1:t7_pat_repeat:${patternType}:${missingIndex}:${answerItem.shape}`,
  );
}

function genGrowingVisualCountPattern(
  rng: Rng,
  options: GeneratorOptions,
  asInput: boolean,
): Question {
  const { semester, level } = options;
  const items: Array<{ type: CountingItemType; label: string }> = [
    { type: 'star', label: 'ngôi sao' },
    { type: 'apple', label: 'quả táo' },
    { type: 'flower', label: 'bông hoa' },
    { type: 'candy', label: 'viên kẹo' },
    { type: 'balloon', label: 'quả bóng bay' },
  ];
  const chosen = pick(rng, items);
  const start = randInt(rng, 1, 4);
  const g1 = start;
  const g2 = start + 1;
  const g3 = start + 2;
  const ans = start + 3; // max 7 <= 10, strictly no-carry!

  return attachDiversityMetadata(
    {
      id: uid('t7_grow', rng),
      topic: 7,
      semester,
      level,
      promptText: `Quan sát quy luật tăng dần của 3 nhóm ${chosen.label} bên dưới. Hỏi nhóm thứ 4 sẽ có mấy ${chosen.label}?`,
      highlightKeywords: kw(options, ['quy luật tăng dần', 'nhóm thứ 4']),
      visualPayload: {
        kind: 'counting',
        groups: [
          { item: chosen.type, count: g1, label: 'Nhóm 1' },
          { item: chosen.type, count: g2, label: 'Nhóm 2' },
          { item: chosen.type, count: g3, label: 'Nhóm 3' },
        ],
      },
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(ans),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, ans, [g3, ans + 1, ans + 2], 1, semester === 'hk1' ? 10 : 15),
      kidExplanationSteps: [
        `Đếm số ${chosen.label} ở từng nhóm: Nhóm 1 có ${g1}, Nhóm 2 có ${g2}, Nhóm 3 có ${g3}.`,
        `Mỗi nhóm sau nhiều hơn nhóm ngay trước nó 1 ${chosen.label}.`,
        `Vậy Nhóm 4 có: ${g3} + 1 = ${ans} ${chosen.label}.`,
      ],
      hintText: `Đếm số ${chosen.label} ở Nhóm 1, Nhóm 2, Nhóm 3 rồi xem mỗi nhóm tăng thêm mấy nhé!`,
    },
    't7_pat_growing',
    `g1:t7_pat_growing:${chosen.type}:${start}`,
  );
}

export function genNumberPyramid(
  rng: Rng,
  options: GeneratorOptions,
  asInput: boolean,
  missingMode: 'top' | 'mid_bot' = 'top',
): Question {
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

  const missingPos: [number, number] =
    missingMode === 'top'
      ? [0, 0]
      : pick(rng, [
          [1, 0],
          [1, 1],
          [2, 0],
          [2, 2],
        ] as Array<[number, number]>);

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

  const tplId = missingMode === 'top' ? 't7_pyr_top' : 't7_pyr_mid_bot';
  return attachDiversityMetadata(
    {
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
    },
    tplId,
    `g1:${tplId}:${b0},${b1},${b2}:${missingPos.join(',')}`,
  );
}

function genOddOneOut(rng: Rng, options: GeneratorOptions): Question {
  const { semester, level } = options;

  const hk1Puzzles = [
    // Criterion 1: straight vs curved
    {
      id: 'straight_curve',
      prompt: 'Hình nào KHÁC LOẠI với các hình còn lại?',
      correct: 'Hình tròn',
      opts: ['Hình vuông', 'Hình chữ nhật', 'Hình tam giác', 'Hình tròn'],
      steps: [
        'Hình vuông, hình chữ nhật và hình tam giác đều có các cạnh thẳng.',
        'Riêng hình tròn có đường viền cong tròn, không có cạnh thẳng nên khác loại.',
      ],
    },
    // Criterion 2: flat vs 3D
    {
      id: 'flat_3d',
      prompt: 'Hình nào KHÁC LOẠI với các hình còn lại?',
      correct: 'Khối lập phương',
      opts: ['Hình vuông', 'Hình tròn', 'Hình tam giác', 'Khối lập phương'],
      steps: ['Hình vuông, hình tròn, hình tam giác đều là hình phẳng.', 'Riêng khối lập phương là hình khối nên khác loại.'],
    },
    // Criterion 3: color / category
    {
      id: 'cat_fruit',
      prompt: 'Đồ vật nào KHÁC LOẠI với các vật còn lại?',
      correct: 'Quyển vở',
      opts: ['Quả táo', 'Quả cam', 'Quả lê', 'Quyển vở'],
      steps: ['Quả táo, quả cam, quả lê đều là các loại trái cây.', 'Riêng quyển vở là đồ dùng học tập nên khác loại.'],
    },
    // Criterion 4: count / sides
    {
      id: 'count_sides',
      prompt: 'Hình nào KHÁC LOẠI về số cạnh so với các hình còn lại?',
      correct: 'Hình tam giác',
      opts: ['Hình vuông', 'Hình chữ nhật', 'Mặt đồng hồ hình vuông', 'Hình tam giác'],
      steps: ['Hình vuông, hình chữ nhật và mặt đồng hồ hình vuông đều có 4 cạnh.', 'Riêng hình tam giác chỉ có 3 cạnh nên khác loại.'],
    },
  ];

  const hk2Puzzles = [
    ...hk1Puzzles,
    {
      id: 'round_ten',
      prompt: 'Số nào KHÁC LOẠI với các số còn lại?',
      correct: '25',
      opts: ['10', '20', '30', '25'],
      steps: ['Các số 10, 20, 30 đều là số tròn chục (tận cùng là 0).', 'Riêng 25 không phải số tròn chục nên khác loại.'],
    },
    {
      id: 'digit_count',
      prompt: 'Số nào KHÁC LOẠI với các số còn lại?',
      correct: '8',
      opts: ['12', '24', '35', '8'],
      steps: ['Các số 12, 24, 35 đều là số có 2 chữ số.', 'Riêng số 8 chỉ có 1 chữ số nên khác loại.'],
    },
    {
      id: 'same_digits',
      prompt: 'Số nào KHÁC LOẠI với các số còn lại?',
      correct: '15',
      opts: ['11', '22', '33', '15'],
      steps: ['Các số 11, 22, 33 đều có hai chữ số giống nhau.', 'Riêng số 15 có hai chữ số khác nhau.'],
    },
  ];

  const p = pick(rng, semester === 'hk1' ? hk1Puzzles : hk2Puzzles);
  return attachDiversityMetadata(
    {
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
    },
    't7_odd_one_out',
    `g1:t7_odd_one_out:${p.id}`,
  );
}

function genTransitiveFriendsLogic(
  rng: Rng,
  options: GeneratorOptions,
  ctx?: TopicGenContext,
): Question {
  const { semester, level } = options;
  const session = resolveContextSession(rng, ctx);
  const [n1, n2, n3] = session.nextDistinctNames(3);
  const scenarios = [
    { key: 'tall', comp: 'cao hơn', maxWord: 'CAO NHẤT', minWord: 'THẤP NHẤT' },
    { key: 'fast', comp: 'chạy nhanh hơn', maxWord: 'NHANH NHẤT', minWord: 'CHẬM NHẤT' },
    { key: 'candy', comp: 'có nhiều kẹo hơn', maxWord: 'NHIỀU KẸO NHẤT', minWord: 'ÍT KẸO NHẤT' },
    { key: 'book', comp: 'đọc được nhiều sách hơn', maxWord: 'ĐỌC NHIỀU SÁCH NHẤT', minWord: 'ĐỌC ÍT SÁCH NHẤT' },
  ];
  const sc = pick(rng, scenarios);
  const askMax = rng() < 0.5;
  const ans = askMax ? n1 : n3;
  const targetLabel = askMax ? sc.maxWord : sc.minWord;

  return attachDiversityMetadata(
    {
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
    },
    't7_friends_logic',
    `g1:t7_friends_logic:${sc.key}:${askMax ? 'max' : 'min'}`,
  );
}

function buildTopic7Entries(
  options: GeneratorOptions,
  rng: Rng,
  forceAnswerType?: 'multiple_choice' | 'number_input',
  ctx?: TopicGenContext,
): TemplateEntry[] {
  const { level } = options;
  const asInput = forceAnswerType === 'number_input';

  if (asInput) {
    const entries: TemplateEntry[] = [
      { id: 't7_seq_end', build: () => genArithmeticSequencePos(rng, options, true, 'end') },
      { id: 't7_seq_middle', build: () => genArithmeticSequencePos(rng, options, true, 'middle') },
      { id: 't7_seq_start', build: () => genArithmeticSequencePos(rng, options, true, 'start') },
      { id: 't7_pat_growing', build: () => genGrowingVisualCountPattern(rng, options, true) },
      { id: 't7_pyr_top', build: () => genNumberPyramid(rng, options, true, 'top') },
    ];
    if (level !== 'truong') {
      entries.push({ id: 't7_pyr_mid_bot', build: () => genNumberPyramid(rng, options, true, 'mid_bot') });
    }
    return entries;
  }

  const entries: TemplateEntry[] = [
    { id: 't7_seq_end', build: () => genArithmeticSequencePos(rng, options, false, 'end') },
    { id: 't7_seq_middle', build: () => genArithmeticSequencePos(rng, options, false, 'middle') },
    { id: 't7_seq_start', build: () => genArithmeticSequencePos(rng, options, false, 'start') },
    { id: 't7_pat_repeat', build: () => genVisualPattern(rng, options) },
    { id: 't7_pat_growing', build: () => genGrowingVisualCountPattern(rng, options, false) },
    { id: 't7_pyr_top', build: () => genNumberPyramid(rng, options, false, 'top') },
    { id: 't7_odd_one_out', build: () => genOddOneOut(rng, options) },
  ];
  if (level !== 'truong') {
    entries.push({ id: 't7_pyr_mid_bot', build: () => genNumberPyramid(rng, options, false, 'mid_bot') });
    entries.push({ id: 't7_friends_logic', build: () => genTransitiveFriendsLogic(rng, options, ctx) });
  }
  return entries;
}

export function getTopic7TemplateIds(
  options: GeneratorOptions,
  forceAnswerType?: 'multiple_choice' | 'number_input',
): string[] {
  return buildTopic7Entries(options, createRng(1), forceAnswerType).map((e) => e.id);
}

export function generateTopic7Question(
  options: GeneratorOptions,
  rng?: Rng,
  forceAnswerType?: 'multiple_choice' | 'number_input',
  ctx?: TopicGenContext,
): Question {
  const r = rng ?? createRng(options.seed);
  const entries = buildTopic7Entries(options, r, forceAnswerType, ctx);
  return runTemplateEntry(entries, r, ctx);
}
