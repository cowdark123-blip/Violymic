import type { GeneratorOptions } from '../../contracts';
import type { Question } from '../../types';
import { pick, randInt, uid, type Rng } from '../rng';
import { formatViNumber } from '../vietnameseNumbers';
import {
  buildNumericOptions4,
  kw4,
  shouldUseInput4,
  type ForceAnswerType4,
} from './helpers4';

/** Variant 1: Order of operations (Trap: thu_tu_phep_tinh) */
export function genOrderOfOpsTrap4(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const mode = pick(rng, ['sub_mul', 'add_mul', 'sub_div', 'paren_sub']);
  let expr = '';
  let ans = 0;
  let trapWrong = 0;
  let steps: string[] = [];

  if (mode === 'sub_mul') {
    const b = options.level === 'truong' ? randInt(rng, 3, 12) : randInt(rng, 6, 25);
    const c = randInt(rng, 2, 9);
    const prod = b * c;
    const a = prod + randInt(rng, 5, options.level === 'truong' ? 40 : 180);
    ans = a - prod;
    trapWrong = Math.max(0, (a - b) * c);
    expr = `${formatViNumber(a)} - ${formatViNumber(b)} × ${c}`;
    steps = [
      'Quy tắc thứ tự phép tính: Thực hiện Nhân / Chia trước, Cộng / Trừ sau.',
      `Bước 1: Tính phép nhân trước: ${formatViNumber(b)} × ${c} = ${formatViNumber(prod)}.`,
      `Bước 2: Lấy ${formatViNumber(a)} - ${formatViNumber(prod)} = ${formatViNumber(ans)}.`,
      `Cẩn thận bẫy: Không được trừ ${formatViNumber(a)} - ${formatViNumber(b)} trước rồi mới nhân ${c}!`,
    ];
  } else if (mode === 'add_mul') {
    const a = randInt(rng, 10, options.level === 'truong' ? 50 : 250);
    const b = randInt(rng, 4, options.level === 'truong' ? 15 : 35);
    const c = randInt(rng, 2, 9);
    const prod = b * c;
    ans = a + prod;
    trapWrong = (a + b) * c;
    expr = `${formatViNumber(a)} + ${formatViNumber(b)} × ${c}`;
    steps = [
      'Thực hiện phép nhân trước, phép cộng sau.',
      `Bước 1: ${formatViNumber(b)} × ${c} = ${formatViNumber(prod)}.`,
      `Bước 2: ${formatViNumber(a)} + ${formatViNumber(prod)} = ${formatViNumber(ans)}.`,
    ];
  } else if (mode === 'sub_div') {
    const c = randInt(rng, 3, 9);
    const q = randInt(rng, 4, options.level === 'truong' ? 15 : 45);
    const b = c * q;
    const a = q + randInt(rng, 10, 120);
    ans = a - q;
    trapWrong = Math.max(1, Math.floor(Math.abs(a - b) / c));
    expr = `${formatViNumber(a)} - ${formatViNumber(b)} : ${c}`;
    steps = [
      'Thực hiện phép chia trước, phép trừ sau.',
      `Bước 1: ${formatViNumber(b)} : ${c} = ${formatViNumber(q)}.`,
      `Bước 2: ${formatViNumber(a)} - ${formatViNumber(q)} = ${formatViNumber(ans)}.`,
    ];
  } else {
    const a = randInt(rng, 12, 45);
    const b = randInt(rng, 8, 35);
    const c = randInt(rng, 2, 7);
    const prod = (a + b) * c;
    const d = randInt(rng, 5, Math.max(6, prod - 5));
    ans = prod - d;
    trapWrong = a + b * c;
    expr = `(${a} + ${b}) × ${c} - ${d}`;
    steps = [
      'Thực hiện phép tính trong ngoặc trước, rồi đến nhân, cuối cùng là trừ.',
      `Bước 1: ${a} + ${b} = ${a + b}.`,
      `Bước 2: ${a + b} × ${c} = ${formatViNumber(prod)}.`,
      `Bước 3: ${formatViNumber(prod)} - ${d} = ${formatViNumber(ans)}.`,
    ];
  }

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.5);
  if (useInput) {
    return {
      id: uid('g4_t2_ops_in', rng),
      grade: 4,
      topic: 2,
      semester: options.semester,
      level: options.level,
      promptText: `Tính giá trị biểu thức: ${expr} = ?`,
      highlightKeywords: kw4(options, ['giá trị biểu thức']),
      answerType: 'number_input',
      correctAnswer: String(ans),
      trapTag: 'thu_tu_phep_tinh',
      kidExplanationSteps: steps,
      hintText: 'Nhớ quy tắc: Trong ngoặc trước → Nhân, chia trước → Cộng, trừ sau.',
    };
  }

  const correctStr = formatViNumber(ans);
  return {
    id: uid('g4_t2_ops_mc', rng),
    grade: 4,
    topic: 2,
    semester: options.semester,
    level: options.level,
    promptText: `Giá trị của biểu thức ${expr} là:`,
    highlightKeywords: kw4(options, ['Giá trị của biểu thức']),
    answerType: 'multiple_choice',
    correctAnswer: correctStr,
    options: buildNumericOptions4(rng, ans, [trapWrong, ans + 10, Math.max(0, ans - 10)], 0, 999_999, formatViNumber),
    trapTag: 'thu_tu_phep_tinh',
    kidExplanationSteps: steps,
    hintText: 'Ưu tiên ngoặc đơn, sau đó nhân/chia trước cộng/trừ.',
  };
}

/** Variant 2: Algebraic expressions with 1–2 letters */
function genAlgebraicExpr(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const twoVars = options.level !== 'truong' || rng() < 0.5;
  let prompt = '';
  let ans = 0;
  let steps: string[] = [];

  if (twoVars) {
    const m = randInt(rng, 12, 80);
    const n = randInt(rng, 5, 30);
    const k = randInt(rng, 2, 6);
    ans = m + n * k;
    prompt = `Với m = ${m} và n = ${n}, giá trị của biểu thức m + n × ${k} là bao nhiêu?`;
    steps = [
      `Thay m = ${m} và n = ${n} vào biểu thức: ${m} + ${n} × ${k}.`,
      `Tính nhân trước: ${n} × ${k} = ${n * k}.`,
      `Cộng tiếp: ${m} + ${n * k} = ${ans}.`,
    ];
  } else {
    const a = randInt(rng, 8, 35);
    const k = randInt(rng, 3, 9);
    const add = randInt(rng, 10, 60);
    ans = a * k + add;
    prompt = `Tính giá trị của biểu thức a × ${k} + ${add} khi a = ${a}.`;
    steps = [
      `Thay a = ${a} vào biểu thức: ${a} × ${k} + ${add}.`,
      `Tính ${a} × ${k} = ${a * k}, rồi cộng ${add} được ${ans}.`,
    ];
  }

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.5);
  if (useInput) {
    return {
      id: uid('g4_t2_alg_in', rng),
      grade: 4,
      topic: 2,
      semester: options.semester,
      level: options.level,
      promptText: prompt,
      highlightKeywords: kw4(options, ['giá trị của biểu thức']),
      answerType: 'number_input',
      correctAnswer: String(ans),
      kidExplanationSteps: steps,
      hintText: 'Thay lần lượt từng giá trị số vào vị trí chữ cái rồi tính đúng thứ tự phép tính.',
    };
  }

  const correctStr = formatViNumber(ans);
  return {
    id: uid('g4_t2_alg_mc', rng),
    grade: 4,
    topic: 2,
    semester: options.semester,
    level: options.level,
    promptText: prompt,
    highlightKeywords: kw4(options, ['giá trị của biểu thức']),
    answerType: 'multiple_choice',
    correctAnswer: correctStr,
    options: buildNumericOptions4(rng, ans, [ans + 10, Math.max(1, ans - 10), ans + 5], 0, 999_999, formatViNumber),
    kidExplanationSteps: steps,
    hintText: 'Thay số vào chữ rồi thực hiện nhân chia trước, cộng trừ sau.',
  };
}

/** Variant 3: Find x */
function genFindX(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const kinds =
    options.level === 'truong'
      ? (['mul', 'div'] as const)
      : (['mul', 'div', 'sub_mul', 'paren_mul'] as const);
  const kind = pick(rng, kinds);
  let eq = '';
  let x = 0;
  let steps: string[] = [];

  const isHk1 = options.semester === 'hk1';
  if (kind === 'mul') {
    const a = randInt(rng, 4, isHk1 ? 9 : options.level === 'truong' ? 12 : 35);
    x = randInt(rng, 6, options.level === 'truong' ? 40 : 120);
    const b = a * x;
    eq = `${a} × x = ${formatViNumber(b)}`;
    steps = [
      'Muốn tìm thừa số chưa biết, ta lấy tích chia cho thừa số đã biết.',
      `x = ${formatViNumber(b)} : ${a} = ${formatViNumber(x)}.`,
    ];
  } else if (kind === 'div') {
    const a = randInt(rng, 3, isHk1 || options.level === 'truong' ? 9 : 25);
    const b = randInt(rng, 12, options.level === 'truong' ? 60 : 150);
    x = a * b;
    eq = `x : ${a} = ${formatViNumber(b)}`;
    steps = [
      'Muốn tìm số bị chia, ta lấy thương nhân với số chia.',
      `x = ${formatViNumber(b)} × ${a} = ${formatViNumber(x)}.`,
    ];
  } else if (kind === 'sub_mul') {
    const b = randInt(rng, 3, 9);
    x = randInt(rng, 5, 35);
    const c = randInt(rng, 15, 120);
    const a = c + x * b;
    eq = `${formatViNumber(a)} - x × ${b} = ${formatViNumber(c)}`;
    steps = [
      `Xem cả cụm (x × ${b}) là số trừ: x × ${b} = ${formatViNumber(a)} - ${formatViNumber(c)} = ${formatViNumber(x * b)}.`,
      `Suy ra x = ${formatViNumber(x * b)} : ${b} = ${x}.`,
    ];
  } else {
    const a = randInt(rng, 5, 30);
    x = randInt(rng, 6, 40);
    const b = randInt(rng, 3, 8);
    const c = (x + a) * b;
    eq = `(x + ${a}) × ${b} = ${formatViNumber(c)}`;
    steps = [
      `Tìm tổng (x + ${a}) = ${formatViNumber(c)} : ${b} = ${x + a}.`,
      `Suy ra x = ${x + a} - ${a} = ${x}.`,
    ];
  }

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.6);
  if (useInput) {
    return {
      id: uid('g4_t2_x_in', rng),
      grade: 4,
      topic: 2,
      semester: options.semester,
      level: options.level,
      promptText: `Tìm x biết: ${eq}`,
      highlightKeywords: kw4(options, ['Tìm x']),
      answerType: 'number_input',
      correctAnswer: String(x),
      kidExplanationSteps: steps,
      hintText: 'Xác định thành phần chưa biết (số hạng, số bị chia, thừa số) rồi giải ngược từng bước.',
    };
  }

  const correctStr = formatViNumber(x);
  return {
    id: uid('g4_t2_x_mc', rng),
    grade: 4,
    topic: 2,
    semester: options.semester,
    level: options.level,
    promptText: `Giá trị của x thỏa mãn ${eq} là:`,
    highlightKeywords: kw4(options, ['Giá trị của x']),
    answerType: 'multiple_choice',
    correctAnswer: correctStr,
    options: buildNumericOptions4(rng, x, [x + 1, Math.max(1, x - 1), x + 10], 1, 999_999, formatViNumber),
    kidExplanationSteps: steps,
    hintText: 'Xác định phép tính ngược để cô lập x.',
  };
}

/** Variant 4: Fast calculation (Tính nhanh hợp lý) */
function genFastCalc(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const isHk1 = options.semester === 'hk1';
  const styles =
    options.level === 'truong'
      ? (['mul25_4', 'dist_add'] as const)
      : isHk1
        ? (['mul25_4', 'mul125_8', 'dist_add'] as const)
        : (['mul25_4', 'mul125_8', 'dist_add', 'mul99', 'mul101'] as const);
  const style = pick(rng, styles);

  let expr = '';
  let ans = 0;
  let steps: string[] = [];

  if (style === 'mul25_4') {
    const k = randInt(rng, 3, isHk1 ? 9 : 49);
    ans = k * 100;
    expr = `25 × ${k} × 4`;
    steps = [
      'Áp dụng tính chất giao hoán và kết hợp của phép nhân:',
      `25 × ${k} × 4 = (25 × 4) × ${k} = 100 × ${k} = ${formatViNumber(ans)}.`,
    ];
  } else if (style === 'mul125_8') {
    const k = randInt(rng, 3, isHk1 ? 9 : 29);
    ans = k * 1_000;
    expr = `125 × ${k} × 8`;
    steps = [
      'Nhóm cặp tròn nghìn 125 × 8 = 1 000:',
      `125 × ${k} × 8 = (125 × 8) × ${k} = 1 000 × ${k} = ${formatViNumber(ans)}.`,
    ];
  } else if (style === 'dist_add') {
    const a = randInt(rng, 12, 95);
    const target = isHk1 || options.level === 'truong' ? 10 : 100;
    const b = randInt(rng, 2, target - 2);
    const c = target - b;
    ans = a * target;
    expr = `${a} × ${b} + ${a} × ${c}`;
    steps = [
      `Đặt thừa số chung ${a} ra ngoài ngoặc:`,
      `${a} × (${b} + ${c}) = ${a} × ${target} = ${formatViNumber(ans)}.`,
    ];
  } else if (style === 'mul99') {
    const a = randInt(rng, 14, 185);
    ans = a * 100;
    expr = `${a} × 99 + ${a}`;
    steps = [
      `Viết ${a} = ${a} × 1 rồi đặt thừa số chung ${a}:`,
      `${a} × (99 + 1) = ${a} × 100 = ${formatViNumber(ans)}.`,
    ];
  } else {
    const a = randInt(rng, 15, 175);
    ans = a * 100;
    expr = `${a} × 101 - ${a}`;
    steps = [
      `Viết ${a} = ${a} × 1 rồi đặt thừa số chung ${a}:`,
      `${a} × (101 - 1) = ${a} × 100 = ${formatViNumber(ans)}.`,
    ];
  }

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.5);
  if (useInput) {
    return {
      id: uid('g4_t2_fast_in', rng),
      grade: 4,
      topic: 2,
      semester: options.semester,
      level: options.level,
      promptText: `Tính nhanh giá trị biểu thức: ${expr} = ?`,
      highlightKeywords: kw4(options, ['Tính nhanh']),
      answerType: 'number_input',
      correctAnswer: String(ans),
      kidExplanationSteps: steps,
      hintText: 'Tìm cặp số nhân ra 100, 1 000 hoặc đặt thừa số chung ra ngoài ngoặc.',
    };
  }

  const correctStr = formatViNumber(ans);
  return {
    id: uid('g4_t2_fast_mc', rng),
    grade: 4,
    topic: 2,
    semester: options.semester,
    level: options.level,
    promptText: `Kết quả của phép tính nhanh ${expr} là:`,
    highlightKeywords: kw4(options, ['tính nhanh']),
    answerType: 'multiple_choice',
    correctAnswer: correctStr,
    options: buildNumericOptions4(rng, ans, [ans / 10, ans + 100, Math.max(10, ans - 100)], 1, 999_999, formatViNumber),
    kidExplanationSteps: steps,
    hintText: 'Ghép thành số tròn trăm hoặc tròn nghìn trước khi nhân.',
  };
}

/** Variant 5: Division with remainder + Largest dividend trap (so_bi_chia_lon_nhat) */
export function genDivisionRemainderTrap4(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const isHk1 = options.semester === 'hk1';
  const askLargestDividend = rng() < 0.6;
  const useInput = shouldUseInput4(rng, forceAnswerType, 0.5);

  if (askLargestDividend) {
    const b = randInt(rng, 5, isHk1 || options.level === 'truong' ? 9 : 18);
    const q = randInt(rng, 12, options.level === 'truong' ? 35 : 85);
    const maxR = b - 1;
    const ans = b * q + maxR;

    const steps = [
      `Trong phép chia có dư với số chia là ${b}, số dư LỚN NHẤT có thể là: ${b} - 1 = ${maxR}.`,
      `Số bị chia lớn nhất là: ${q} × ${b} + ${maxR} = ${formatViNumber(q * b)} + ${maxR} = ${formatViNumber(ans)}.`,
      `Cẩn thận bẫy: Số dư luôn phải BÉ hơn số chia (${maxR} < ${b}).`,
    ];

    if (useInput) {
      return {
        id: uid('g4_t2_maxdiv_in', rng),
        grade: 4,
        topic: 2,
        semester: options.semester,
        level: options.level,
        promptText: `Trong một phép chia cho ${b}, thương là ${q} và số dư là số dư LỚN NHẤT có thể. Tìm số bị chia.`,
        highlightKeywords: kw4(options, ['số dư LỚN NHẤT', 'số bị chia']),
        answerType: 'number_input',
        correctAnswer: String(ans),
        trapTag: 'so_bi_chia_lon_nhat',
        kidExplanationSteps: steps,
        hintText: `Số dư lớn nhất luôn nhỏ hơn số chia 1 đơn vị (bằng ${b} - 1).`,
      };
    }

    const correctStr = formatViNumber(ans);
    return {
      id: uid('g4_t2_maxdiv_mc', rng),
      grade: 4,
      topic: 2,
      semester: options.semester,
      level: options.level,
      promptText: `Một phép chia cho ${b} có thương bằng ${q} và số dư LỚN NHẤT có thể. Số bị chia là:`,
      highlightKeywords: kw4(options, ['số dư LỚN NHẤT', 'Số bị chia']),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(rng, ans, [b * q, b * q + b, b * q + 1], 1, 999_999, formatViNumber),
      trapTag: 'so_bi_chia_lon_nhat',
      kidExplanationSteps: steps,
      hintText: `Áp dụng: Số bị chia = Thương × Số chia + Số dư (số dư lớn nhất = số chia - 1).`,
    };
  }

  // Standard find remainder of a : b
  const b = randInt(rng, 4, isHk1 || options.level === 'truong' ? 9 : 25);
  const q = randInt(rng, 11, 65);
  const r = randInt(rng, 1, b - 1);
  const a = b * q + r;

  if (useInput) {
    return {
      id: uid('g4_t2_rem_in', rng),
      grade: 4,
      topic: 2,
      semester: options.semester,
      level: options.level,
      promptText: `Tìm số dư của phép chia ${formatViNumber(a)} : ${b}.`,
      highlightKeywords: kw4(options, ['số dư']),
      answerType: 'number_input',
      correctAnswer: String(r),
      kidExplanationSteps: [
        `Thực hiện phép chia: ${formatViNumber(a)} : ${b} = ${q} (dư ${r}).`,
        `Kiểm tra lại: ${q} × ${b} + ${r} = ${formatViNumber(a)} và ${r} < ${b}.`,
      ],
      hintText: `Chia ${formatViNumber(a)} cho ${b} để tìm thương nguyên rồi lấy phần còn thừa.`,
    };
  }

  return {
    id: uid('g4_t2_rem_mc', rng),
    grade: 4,
    topic: 2,
    semester: options.semester,
    level: options.level,
    promptText: `Số dư của phép chia ${formatViNumber(a)} : ${b} là:`,
    highlightKeywords: kw4(options, ['Số dư']),
    answerType: 'multiple_choice',
    correctAnswer: String(r),
    options: buildNumericOptions4(rng, r, [r + 1, Math.max(0, r - 1), b - r], 0, b + 5, String),
    kidExplanationSteps: [
      `Ta có ${formatViNumber(a)} = ${b} × ${q} + ${r}.`,
      `Vậy số dư là ${r}.`,
    ],
    hintText: 'Số dư luôn bé hơn số chia.',
  };
}

/** Variant 6: Rounding-up transport / packing word problem (Trap: chia_co_du_lam_tron_len) */
export function genRemainderRoundUpTrap4(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const isHk1 = options.semester === 'hk1';
  const scenarios = [
    {
      capRange: (isHk1 ? [6, 9] : [16, 45]) as [number, number],
      qRange: (isHk1 ? [7, 25] : [3, 9]) as [number, number],
      unit: 'xe',
      makePrompt: (n: number, cap: number) =>
        `Trường tổ chức cho ${n} học sinh đi tham quan. Mỗi xe ô tô chở được tối đa ${cap} học sinh. Hỏi cần ÍT NHẤT bao nhiêu xe để chở hết tất cả học sinh?`,
      explainItem: 'học sinh',
    },
    {
      capRange: (isHk1 ? [4, 9] : [6, 12]) as [number, number],
      qRange: [8, 25] as [number, number],
      unit: 'hộp',
      makePrompt: (n: number, cap: number) =>
        `Một tiệm bánh có ${n} chiếc bánh cần đóng hộp. Mỗi hộp xếp được nhiều nhất ${cap} chiếc bánh. Hỏi cần ÍT NHẤT bao nhiêu hộp để đựng hết số bánh đó?`,
      explainItem: 'chiếc bánh',
    },
    {
      capRange: [4, 8] as [number, number],
      qRange: [7, 22] as [number, number],
      unit: 'thuyền',
      makePrompt: (n: number, cap: number) =>
        `Có ${n} du khách cần qua sông, mỗi chiếc thuyền chở tối đa ${cap} người (không kể người lái). Hỏi cần ÍT NHẤT bao nhiêu chuyến thuyền để chở hết số du khách?`,
      explainItem: 'du khách',
    },
  ];

  const sc = pick(rng, scenarios);
  const cap = randInt(rng, sc.capRange[0], sc.capRange[1]);
  const q = randInt(rng, sc.qRange[0], sc.qRange[1]);
  const r = randInt(rng, 1, cap - 1);
  const n = cap * q + r;
  const ans = q + 1;

  const steps = [
    `Thực hiện phép chia: ${n} : ${cap} = ${q} (dư ${r}).`,
    `Còn dư ${r} ${sc.explainItem}, nên cần thêm 1 ${sc.unit} nữa để chở/đựng hết.`,
    `Vậy số ${sc.unit} ít nhất cần dùng là: ${q} + 1 = ${ans} (${sc.unit}).`,
  ];

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);
  if (useInput) {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return {
      id: uid('g4_t2_rup_in', rng),
      grade: 4,
      topic: 2,
      semester: options.semester,
      level: options.level,
      promptText: sc.makePrompt(n, cap),
      highlightKeywords: kw4(options, ['ÍT NHẤT', 'tối đa', 'chở hết']),
      answerType,
      correctAnswer: String(ans),
      unit: answerType === 'number_with_unit' ? sc.unit : undefined,
      trapTag: 'chia_co_du_lam_tron_len',
      kidExplanationSteps: steps,
      hintText: `Chia ${n} cho ${cap}. Nếu phép chia có dư thì phải cộng thêm 1 ${sc.unit}!`,
    };
  }

  const correctStr = `${ans} ${sc.unit}`;
  return {
    id: uid('g4_t2_rup_mc', rng),
    grade: 4,
    topic: 2,
    semester: options.semester,
    level: options.level,
    promptText: sc.makePrompt(n, cap),
    highlightKeywords: kw4(options, ['ÍT NHẤT', 'tối đa', 'hết']),
    answerType: 'multiple_choice',
    correctAnswer: correctStr,
    options: buildNumericOptions4(rng, ans, [q, q + 2, Math.max(1, q - 1)], 1, 500, (v) => `${v} ${sc.unit}`),
    trapTag: 'chia_co_du_lam_tron_len',
    kidExplanationSteps: steps,
    hintText: `Nếu chia có dư thì phần dư vẫn cần thêm 1 ${sc.unit} nữa.`,
  };
}

export function generateTopic2Grade4(
  options: GeneratorOptions,
  rng: Rng,
  forceAnswerType?: ForceAnswerType4,
): Question {
  if (forceAnswerType === 'number_with_unit') {
    return genRemainderRoundUpTrap4(rng, options, 'number_with_unit');
  }
  const builders = [
    () => genOrderOfOpsTrap4(rng, options, forceAnswerType),
    () => genAlgebraicExpr(rng, options, forceAnswerType),
    () => genFindX(rng, options, forceAnswerType),
    () => genFastCalc(rng, options, forceAnswerType),
    () => genDivisionRemainderTrap4(rng, options, forceAnswerType),
    () => genRemainderRoundUpTrap4(rng, options, forceAnswerType),
  ];
  return pick(rng, builders)();
}
