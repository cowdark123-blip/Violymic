import type { GeneratorOptions } from '../../contracts';
import type { BarChartVisualPayload, Question } from '../../types';
import { pick, randInt, shuffle, uid, type Rng } from '../rng';
import { capitalizeFirst, formatViNumber } from '../vietnameseNumbers';
import {
  buildNumericOptions4,
  buildStringOptions4,
  kw4,
  shouldUseInput4,
  toRomanCentury,
  type ForceAnswerType4,
} from './helpers4';

/** Variant 1: Area unit conversion trap (1 m² = 100 dm² = 10 000 cm²) */
export function genAreaUnitTrap4(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const cases = [
    () => {
      const m2 = randInt(rng, 2, 9);
      const dm2 = randInt(rng, 3, 9); // single digit to highlight 0-placeholder trap! (2 m² 5 dm² = 205 dm²)
      const ans = m2 * 100 + dm2;
      return {
        prompt: `Đổi đơn vị đo diện tích: ${m2} m² ${dm2} dm² = ... dm²`,
        ans,
        unit: 'dm²',
        wrongTrap: m2 * 10 + dm2,
        steps: [
          `Nhớ quy tắc: 1 m² = 100 dm² (hai đơn vị diện tích liền kề gấp kém nhau 100 lần).`,
          `Đổi ${m2} m² = ${m2 * 100} dm².`,
          `Cộng thêm ${dm2} dm²: ${m2 * 100} + ${dm2} = ${formatViNumber(ans)} dm².`,
        ],
      };
    },
    () => {
      const dm2 = randInt(rng, 3, 12);
      const cm2 = randInt(rng, 5, 45);
      const ans = dm2 * 100 + cm2;
      return {
        prompt: `Đổi đơn vị đo diện tích: ${dm2} dm² ${cm2} cm² = ... cm²`,
        ans,
        unit: 'cm²',
        wrongTrap: dm2 * 10 + cm2,
        steps: [
          `Vì 1 dm² = 100 cm² nên ${dm2} dm² = ${formatViNumber(dm2 * 100)} cm².`,
          `Cộng tiếp: ${formatViNumber(dm2 * 100)} + ${cm2} = ${formatViNumber(ans)} cm².`,
        ],
      };
    },
    () => {
      const m2 = randInt(rng, 1, 5);
      const cm2 = randInt(rng, 20, 80);
      const ans = m2 * 10_000 + cm2;
      return {
        prompt: `Điền số thích hợp vào chỗ chấm: ${m2} m² ${cm2} cm² = ... cm²`,
        ans,
        unit: 'cm²',
        wrongTrap: m2 * 100 + cm2,
        steps: [
          `1 m² = 100 dm² = 10 000 cm².`,
          `${m2} m² = ${formatViNumber(m2 * 10_000)} cm².`,
          `Vậy ${m2} m² ${cm2} cm² = ${formatViNumber(ans)} cm².`,
        ],
      };
    },
    () => {
      const cm2 = randInt(rng, 4, 15);
      const mm2 = randInt(rng, 2, 9);
      const ans = cm2 * 100 + mm2;
      return {
        prompt: `Đổi đơn vị: ${cm2} cm² ${mm2} mm² = ... mm²`,
        ans,
        unit: 'mm²',
        wrongTrap: cm2 * 10 + mm2,
        steps: [
          `Vì 1 cm² = 100 mm² nên ${cm2} cm² = ${formatViNumber(cm2 * 100)} mm².`,
          `Tổng là ${formatViNumber(cm2 * 100)} + ${mm2} = ${formatViNumber(ans)} mm².`,
        ],
      };
    },
  ];

  const c = pick(rng, cases)();
  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);

  if (useInput) {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return {
      id: uid('g4_t5_area_in', rng),
      grade: 4,
      topic: 5,
      semester: options.semester,
      level: options.level,
      promptText: c.prompt,
      highlightKeywords: kw4(options, ['m²', 'dm²', 'cm²', 'mm²']),
      answerType,
      correctAnswer: String(c.ans),
      unit: answerType === 'number_with_unit' ? c.unit : undefined,
      trapTag: 'don_vi_dien_tich_100',
      kidExplanationSteps: c.steps,
      hintText: 'Mỗi đơn vị đo diện tích gấp 100 lần đơn vị bé hơn tiếp liền (1 m² = 100 dm², 1 dm² = 100 cm²).',
    };
  }

  const correctStr = `${formatViNumber(c.ans)} ${c.unit}`;
  return {
    id: uid('g4_t5_area_mc', rng),
    grade: 4,
    topic: 5,
    semester: options.semester,
    level: options.level,
    promptText: c.prompt.replace(/=\s*\.\.\.\s*\S+$/, 'bằng:'),
    highlightKeywords: kw4(options, ['m²', 'dm²', 'cm²', 'mm²']),
    answerType: 'multiple_choice',
    correctAnswer: correctStr,
    options: buildNumericOptions4(
      rng,
      c.ans,
      [c.wrongTrap, c.ans + 10, c.ans * 10 <= 999_999 ? c.ans * 10 : c.ans + 100],
      1,
      999_999,
      (v) => `${formatViNumber(v)} ${c.unit}`,
    ),
    trapTag: 'don_vi_dien_tich_100',
    kidExplanationSteps: c.steps,
    hintText: 'Cẩn thận bẫy đổi diện tích: nhân 100 cho mỗi bậc (không phải nhân 10!).',
  };
}

/** Variant 2: Mixed-unit mass & time conversions and arithmetic */
export function genMixedUnitArithmetic4(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const cases = [
    () => {
      const tan = randInt(rng, 1, 5);
      const ta = randInt(rng, 1, 8);
      const addKg = randInt(rng, 2, 9) * 100;
      const ans = tan * 1_000 + ta * 100 + addKg;
      return {
        prompt: `Tính và đổi ra kg: ${tan} tấn ${ta} tạ + ${addKg} kg = ... kg`,
        ans,
        unit: 'kg',
        wrongTrap: tan * 100 + ta * 10 + addKg,
        keywords: ['tấn', 'tạ', 'kg'],
        steps: [
          `Đổi về cùng đơn vị kg: ${tan} tấn = ${formatViNumber(tan * 1_000)} kg; ${ta} tạ = ${ta * 100} kg.`,
          `Vậy ${tan} tấn ${ta} tạ = ${formatViNumber(tan * 1_000 + ta * 100)} kg.`,
          `Cộng tiếp: ${formatViNumber(tan * 1_000 + ta * 100)} + ${addKg} = ${formatViNumber(ans)} kg.`,
        ],
        hint: 'Đổi tấn (× 1 000) và tạ (× 100) sang kg trước khi cộng.',
      };
    },
    () => {
      const ta = randInt(rng, 2, 7);
      const yen = randInt(rng, 1, 9);
      const subKg = randInt(rng, 15, 85);
      const ans = ta * 100 + yen * 10 - subKg;
      return {
        prompt: `Tính: ${ta} tạ ${yen} yến - ${subKg} kg = ... kg`,
        ans,
        unit: 'kg',
        wrongTrap: ta * 10 + yen - subKg > 0 ? ta * 10 + yen - subKg : ans + 100,
        keywords: ['tạ', 'yến', 'kg'],
        steps: [
          `Đổi ra kg: 1 tạ = 100 kg, 1 yến = 10 kg.`,
          `${ta} tạ ${yen} yến = ${ta * 100 + yen * 10} kg.`,
          `Trừ đi ${subKg} kg: ${ta * 100 + yen * 10} - ${subKg} = ${ans} kg.`,
        ],
        hint: 'Nhớ bảng đơn vị khối lượng: tấn – tạ – yến – kg (mỗi bậc gấp 10 lần).',
      };
    },
    () => {
      const gio = randInt(rng, 2, 5);
      const phut = randInt(rng, 10, 45);
      const subPhut = randInt(rng, 20, 55);
      const ans = gio * 60 + phut - subPhut;
      return {
        prompt: `Tính theo đơn vị phút: ${gio} giờ ${phut} phút - ${subPhut} phút = ... phút`,
        ans,
        unit: 'phút',
        wrongTrap: gio * 100 + phut - subPhut,
        keywords: ['giờ', 'phút'],
        steps: [
          `Vì 1 giờ = 60 phút nên ${gio} giờ ${phut} phút = ${gio * 60 + phut} phút.`,
          `Thực hiện phép trừ: ${gio * 60 + phut} - ${subPhut} = ${ans} phút.`,
        ],
        hint: '1 giờ = 60 phút (không phải 100 phút!). Đổi tất cả ra phút rồi tính.',
      };
    },
    () => {
      const fracCases: Array<{ label: string; totalUnit: string; targetUnit: string; val: number; explain: string }> = [
        { label: '1/4 giờ', totalUnit: 'giờ', targetUnit: 'phút', val: 15, explain: '60 : 4 = 15 phút' },
        { label: '1/3 giờ', totalUnit: 'giờ', targetUnit: 'phút', val: 20, explain: '60 : 3 = 20 phút' },
        { label: '1/5 giờ', totalUnit: 'giờ', targetUnit: 'phút', val: 12, explain: '60 : 5 = 12 phút' },
        { label: '1/2 ngày', totalUnit: 'ngày', targetUnit: 'giờ', val: 12, explain: '24 : 2 = 12 giờ' },
        { label: '1/4 ngày', totalUnit: 'ngày', targetUnit: 'giờ', val: 6, explain: '24 : 4 = 6 giờ' },
        { label: '1/5 phút', totalUnit: 'phút', targetUnit: 'giây', val: 12, explain: '60 : 5 = 12 giây' },
      ];
      const fc = pick(rng, fracCases);
      const extra = randInt(rng, 5, 25);
      const ans = fc.val + extra;
      return {
        prompt: `Tính: ${fc.label} + ${extra} ${fc.targetUnit} = ... ${fc.targetUnit}`,
        ans,
        unit: fc.targetUnit,
        wrongTrap: fc.val + extra + 10,
        keywords: [fc.label, fc.targetUnit],
        steps: [
          `Đổi ${fc.label}: ${fc.explain}.`,
          `Cộng thêm ${extra} ${fc.targetUnit}: ${fc.val} + ${extra} = ${ans} ${fc.targetUnit}.`,
        ],
        hint: `Đổi ${fc.label} sang ${fc.targetUnit} trước rồi cộng thêm ${extra}.`,
      };
    },
  ];

  const c = pick(rng, cases)();
  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);

  if (useInput) {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return {
      id: uid('g4_t5_mix_in', rng),
      grade: 4,
      topic: 5,
      semester: options.semester,
      level: options.level,
      promptText: c.prompt,
      highlightKeywords: kw4(options, c.keywords),
      answerType,
      correctAnswer: String(c.ans),
      unit: answerType === 'number_with_unit' ? c.unit : undefined,
      kidExplanationSteps: c.steps,
      hintText: c.hint,
    };
  }

  const correctStr = `${formatViNumber(c.ans)} ${c.unit}`;
  return {
    id: uid('g4_t5_mix_mc', rng),
    grade: 4,
    topic: 5,
    semester: options.semester,
    level: options.level,
    promptText: c.prompt.replace(/=\s*\.\.\.\s*\S+$/, 'bằng:'),
    highlightKeywords: kw4(options, c.keywords),
    answerType: 'multiple_choice',
    correctAnswer: correctStr,
    options: buildNumericOptions4(
      rng,
      c.ans,
      [c.wrongTrap, c.ans + 10, Math.max(1, c.ans - 10)],
      1,
      999_999,
      (v) => `${formatViNumber(v)} ${c.unit}`,
    ),
    kidExplanationSteps: c.steps,
    hintText: c.hint,
  };
}

/** Variant 3: Century from year (Trap: nam_tron_tram_the_ki) */
export function genCenturyTrap4(
  rng: Rng,
  options: GeneratorOptions,
): Question {
  // Include round-century years heavily to train the classic Violympic trap
  const roundCenturyYears = [1500, 1600, 1700, 1800, 1900, 2000];
  const boundaryYears = [1501, 1601, 1701, 1801, 1901, 2001, 1945, 1975, 2024, 2026];
  const year = rng() < 0.6 ? pick(rng, roundCenturyYears) : pick(rng, boundaryYears);
  const century = Math.ceil(year / 100);
  const roman = toRomanCentury(century);
  const isRound = year % 100 === 0;
  const startYear = (century - 1) * 100 + 1;
  const endYear = century * 100;

  const correctStr = `Thế kỉ ${roman}`;
  const wrongNext = `Thế kỉ ${toRomanCentury(century + 1)}`;
  const wrongPrev = `Thế kỉ ${toRomanCentury(Math.max(1, century - 1))}`;
  const wrongExtra = `Thế kỉ ${toRomanCentury(century + 2)}`;

  return {
    id: uid('g4_t5_cent', rng),
    grade: 4,
    topic: 5,
    semester: options.semester,
    level: options.level,
    promptText: `Năm ${year} thuộc thế kỉ nào?`,
    highlightKeywords: kw4(options, [`Năm ${year}`, 'thế kỉ']),
    answerType: 'multiple_choice',
    correctAnswer: correctStr,
    options: buildStringOptions4(rng, correctStr, [wrongNext, wrongPrev, wrongExtra]),
    trapTag: 'nam_tron_tram_the_ki',
    kidExplanationSteps: isRound
      ? [
          `Cẩn thận bẫy năm tròn trăm! Thế kỉ ${roman} kéo dài từ năm ${startYear} đến hết năm ${endYear}.`,
          `Vì ${year} chia hết cho 100 nên năm ${year} là năm CUỐI CÙNG của thế kỉ ${roman} (không phải thế kỉ ${toRomanCentury(century + 1)}!).`,
          `Đáp án đúng: ${correctStr}.`,
        ]
      : [
          `Thế kỉ ${roman} kéo dài từ năm ${startYear} đến năm ${endYear}.`,
          `Vì ${startYear} ≤ ${year} ≤ ${endYear} (tính nhanh: lấy số trăm là ${Math.floor(year / 100)} cộng thêm 1 = ${century}), nên năm ${year} thuộc ${correctStr}.`,
        ],
    hintText:
      'Lưu ý: Năm tròn trăm (như 1900, 2000) là năm cuối của thế kỉ đó — KHÔNG cộng thêm 1!',
  };
}

/** Variant 4: BarChartVisualPayload reading (max/min/total/diff/exact integer average) */
function genBarChartQuestion(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const topics = [
    {
      title: 'Số sách mượn trong tuần của khối 4',
      unit: 'quyển',
      groupNoun: 'lớp',
      labels: ['4A', '4B', '4C', '4D'],
    },
    {
      title: 'Số cây xanh trồng được của các tổ',
      unit: 'cây',
      groupNoun: 'tổ',
      labels: ['Tổ 1', 'Tổ 2', 'Tổ 3', 'Tổ 4'],
    },
    {
      title: 'Số điểm 10 đạt được trong tháng',
      unit: 'điểm 10',
      groupNoun: 'tuần',
      labels: ['Tuần 1', 'Tuần 2', 'Tuần 3', 'Tuần 4'],
    },
  ];
  const cfg = pick(rng, topics);
  const colors = ['mint', 'sky', 'honey', 'peach'] as const;

  // Generate 4 distinct values whose sum is guaranteed divisible by 4!
  const baseAvg = randInt(rng, 18, 45);
  const deltas = shuffle(rng, [-6, -2, 2, 6]); // sum = 0 -> exact integer average = baseAvg!
  const values = deltas.map((d) => baseAvg + d);
  const bars = cfg.labels.map((label, idx) => ({
    label,
    value: values[idx],
    color: colors[idx],
  }));

  const maxVal = Math.max(...values);
  const minVal = Math.min(...values);
  const sumVal = values.reduce((a, b) => a + b, 0);
  const diffVal = maxVal - minVal;

  const qKind =
    forceAnswerType === 'number_input' ||
    forceAnswerType === 'number_with_unit' ||
    forceAnswerType === 'any_input'
      ? pick(rng, ['average', 'total', 'diff'] as const)
      : pick(rng, ['average', 'total', 'diff', 'max_label'] as const);

  const visualPayload: BarChartVisualPayload = {
    kind: 'bar_chart',
    title: cfg.title,
    unit: cfg.unit,
    bars,
  };

  if (qKind === 'max_label') {
    const maxIdx = values.indexOf(maxVal);
    const correctLabel = cfg.labels[maxIdx];
    return {
      id: uid('g4_t5_bar_max', rng),
      grade: 4,
      topic: 5,
      semester: options.semester,
      level: options.level,
      promptText: `Quan sát biểu đồ cột "${cfg.title}". ${capitalizeFirst(cfg.groupNoun)} nào có số lượng NHIỀU NHẤT?`,
      highlightKeywords: kw4(options, ['biểu đồ cột', 'NHIỀU NHẤT']),
      visualPayload,
      explainVisualPayload: { ...visualPayload, highlightMode: 'max' },
      answerType: 'multiple_choice',
      correctAnswer: correctLabel,
      options: buildStringOptions4(rng, correctLabel, cfg.labels),
      kidExplanationSteps: [
        `Đọc số liệu từng cột: ${bars.map((b) => `${b.label}: ${b.value}`).join(', ')}.`,
        `Cột cao nhất là ${correctLabel} với ${maxVal} ${cfg.unit}.`,
      ],
      hintText: 'Tìm cột cao nhất trên biểu đồ và đọc tên tương ứng ở trục ngang.',
    };
  }

  let promptText = '';
  let ans = 0;
  let steps: string[] = [];
  let explainVisualPayload: BarChartVisualPayload = visualPayload;

  if (qKind === 'average') {
    ans = baseAvg;
    promptText = `Quan sát biểu đồ cột "${cfg.title}". Trung bình mỗi ${cfg.groupNoun} đạt bao nhiêu ${cfg.unit}?`;
    steps = [
      `Tổng số ${cfg.unit} của cả 4 ${cfg.groupNoun} là: ${values.join(' + ')} = ${sumVal} (${cfg.unit}).`,
      `Trung bình mỗi ${cfg.groupNoun} đạt: ${sumVal} : 4 = ${baseAvg} (${cfg.unit}).`,
    ];
    explainVisualPayload = {
      ...visualPayload,
      highlightMode: 'average',
      averageValue: baseAvg,
    };
  } else if (qKind === 'total') {
    ans = sumVal;
    promptText = `Quan sát biểu đồ cột "${cfg.title}". Tính TỔNG số ${cfg.unit} của cả 4 ${cfg.groupNoun}.`;
    steps = [`Cộng số liệu của cả 4 cột: ${values.join(' + ')} = ${sumVal} (${cfg.unit}).`];
  } else {
    ans = diffVal;
    promptText = `Quan sát biểu đồ cột "${cfg.title}". ${capitalizeFirst(cfg.groupNoun)} nhiều nhất hơn ${cfg.groupNoun} ít nhất bao nhiêu ${cfg.unit}?`;
    steps = [
      `Số liệu cao nhất là ${maxVal}, thấp nhất là ${minVal}.`,
      `Hiệu số là: ${maxVal} - ${minVal} = ${diffVal} (${cfg.unit}).`,
    ];
  }

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);
  if (useInput) {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return {
      id: uid('g4_t5_bar_in', rng),
      grade: 4,
      topic: 5,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, ['biểu đồ cột', qKind === 'average' ? 'Trung bình' : qKind === 'total' ? 'TỔNG' : 'hơn']),
      visualPayload,
      explainVisualPayload,
      answerType,
      correctAnswer: String(ans),
      unit: answerType === 'number_with_unit' ? cfg.unit : undefined,
      kidExplanationSteps: steps,
      hintText: 'Đọc kỹ số ghi trên đỉnh từng cột rồi thực hiện phép tính theo yêu cầu.',
    };
  }

  const correctStr = `${formatViNumber(ans)} ${cfg.unit}`;
  return {
    id: uid('g4_t5_bar_mc', rng),
    grade: 4,
    topic: 5,
    semester: options.semester,
    level: options.level,
    promptText,
    highlightKeywords: kw4(options, ['biểu đồ cột', qKind === 'average' ? 'Trung bình' : qKind === 'total' ? 'TỔNG' : 'hơn']),
    visualPayload,
    explainVisualPayload,
    answerType: 'multiple_choice',
    correctAnswer: correctStr,
    options: buildNumericOptions4(rng, ans, [ans + 2, Math.max(1, ans - 2), ans + 4], 1, 9_999, (v) => `${formatViNumber(v)} ${cfg.unit}`),
    kidExplanationSteps: steps,
    hintText: 'Đọc chính xác giá trị từng cột trước khi cộng/trừ hoặc chia trung bình.',
  };
}

/** Variant 5: Elementary probability (Chắc chắn / Có thể / Không thể) */
function genProbability(rng: Rng, options: GeneratorOptions): Question {
  const scenarios = [
    {
      prompt: 'Trong hộp có 6 quả bóng đều màu đỏ. Không nhìn vào hộp, lấy ngẫu nhiên 1 quả bóng. Sự kiện "lấy được quả bóng màu đỏ" là:',
      ans: 'Chắc chắn xảy ra',
      steps: [
        'Tất cả 6 quả bóng trong hộp đều là màu đỏ, không có màu nào khác.',
        'Do đó việc lấy được quả bóng màu đỏ là CHẮC CHẮN xảy ra.',
      ],
    },
    {
      prompt: 'Trong hộp có 5 quả bóng màu xanh và 3 quả bóng màu vàng. Lấy ngẫu nhiên 1 quả bóng. Sự kiện "lấy được quả bóng màu đỏ" là:',
      ans: 'Không thể xảy ra',
      steps: [
        'Trong hộp chỉ có bóng xanh và bóng vàng, KHÔNG có quả bóng màu đỏ nào.',
        'Do đó sự kiện lấy được bóng đỏ là KHÔNG THỂ xảy ra.',
      ],
    },
    {
      prompt: 'Trong hộp có 4 viên bi xanh và 4 viên bi đỏ. Lấy ngẫu nhiên 1 viên bi. Sự kiện "lấy được viên bi màu xanh" là:',
      ans: 'Có thể xảy ra',
      steps: [
        'Trong hộp có cả bi xanh và bi đỏ, nên khi lấy ngẫu nhiên có thể ra bi xanh hoặc bi đỏ.',
        'Do đó sự kiện lấy được bi xanh là CÓ THỂ xảy ra.',
      ],
    },
    {
      prompt: 'Gieo một con xúc xắc 6 mặt (đánh số từ 1 đến 6). Sự kiện "mặt xuất hiện có số chấm bằng 7" là:',
      ans: 'Không thể xảy ra',
      steps: [
        'Xúc xắc 6 mặt chỉ có các số chấm từ 1 đến 6, không có mặt 7 chấm.',
        'Vậy sự kiện này KHÔNG THỂ xảy ra.',
      ],
    },
    {
      prompt: 'Gieo một con xúc xắc 6 mặt (từ 1 đến 6). Sự kiện "số chấm xuất hiện bé hơn 7" là:',
      ans: 'Chắc chắn xảy ra',
      steps: [
        'Mọi mặt của xúc xắc (1, 2, 3, 4, 5, 6) đều bé hơn 7.',
        'Vì vậy sự kiện này CHẮC CHẮN xảy ra.',
      ],
    },
  ];

  const sc = pick(rng, scenarios);
  return {
    id: uid('g4_t5_prob', rng),
    grade: 4,
    topic: 5,
    semester: options.semester,
    level: options.level,
    promptText: sc.prompt,
    highlightKeywords: kw4(options, ['ngẫu nhiên', 'Sự kiện']),
    answerType: 'multiple_choice',
    correctAnswer: sc.ans,
    options: buildStringOptions4(rng, sc.ans, [
      'Chắc chắn xảy ra',
      'Có thể xảy ra',
      'Không thể xảy ra',
      'Không xác định được',
    ]),
    kidExplanationSteps: sc.steps,
    hintText: 'Xét xem sự kiện luôn đúng (Chắc chắn), lúc đúng lúc sai (Có thể), hay không bao giờ đúng (Không thể).',
  };
}

export function generateTopic5Grade4(
  options: GeneratorOptions,
  rng: Rng,
  forceAnswerType?: ForceAnswerType4,
): Question {
  if (
    forceAnswerType === 'number_input' ||
    forceAnswerType === 'number_with_unit' ||
    forceAnswerType === 'any_input'
  ) {
    const builders =
      options.semester === 'hk1'
        ? [
            () => genMixedUnitArithmetic4(rng, options, forceAnswerType),
            () => genBarChartQuestion(rng, options, forceAnswerType),
          ]
        : [
            () => genAreaUnitTrap4(rng, options, forceAnswerType),
            () => genMixedUnitArithmetic4(rng, options, forceAnswerType),
            () => genBarChartQuestion(rng, options, forceAnswerType),
          ];
    return pick(rng, builders)();
  }

  if (options.semester === 'hk1') {
    return pick(rng, [
      () => genMixedUnitArithmetic4(rng, options, forceAnswerType),
      () => genCenturyTrap4(rng, options),
      () => genBarChartQuestion(rng, options, forceAnswerType),
    ])();
  }

  return pick(rng, [
    () => genAreaUnitTrap4(rng, options, forceAnswerType),
    () => genMixedUnitArithmetic4(rng, options, forceAnswerType),
    () => genCenturyTrap4(rng, options),
    () => genBarChartQuestion(rng, options, forceAnswerType),
    () => genProbability(rng, options),
  ])();
}
