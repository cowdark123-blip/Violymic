import type { GeneratorOptions } from '../../contracts';
import type { Question } from '../../types';
import { pick, randInt, uid, type Rng } from '../rng';
import { formatViNumber } from '../vietnameseNumbers';
import {
  buildNumericOptions4,
  finalizeQuestion4,
  kw4,
  shouldUseInput4,
  type ForceAnswerType4,
} from './helpers4';

/** Template 1: Order of operations (Trap: thu_tu_phep_tinh) */
export function genOrderOfOpsTrap4(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const mode = pick(rng, ['sub_mul', 'add_mul', 'sub_div', 'add_div', 'paren_sub'] as const);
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
  } else if (mode === 'add_div') {
    const c = randInt(rng, 3, 9);
    const q = randInt(rng, 5, options.level === 'truong' ? 20 : 50);
    const b = c * q;
    const a = randInt(rng, 15, 140);
    ans = a + q;
    trapWrong = Math.floor((a + b) / c);
    expr = `${formatViNumber(a)} + ${formatViNumber(b)} : ${c}`;
    steps = [
      'Thực hiện phép chia trước, phép cộng sau.',
      `Bước 1: ${formatViNumber(b)} : ${c} = ${formatViNumber(q)}.`,
      `Bước 2: ${formatViNumber(a)} + ${formatViNumber(q)} = ${formatViNumber(ans)}.`,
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
    return finalizeQuestion4(
      {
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
      },
      'g4_t2_order_ops',
    );
  }

  const correctStr = formatViNumber(ans);
  return finalizeQuestion4(
    {
      id: uid('g4_t2_ops_mc', rng),
      grade: 4,
      topic: 2,
      semester: options.semester,
      level: options.level,
      promptText: `Giá trị của biểu thức ${expr} là:`,
      highlightKeywords: kw4(options, ['Giá trị của biểu thức']),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(
        rng,
        ans,
        [trapWrong, ans + 10, Math.max(0, ans - 10)],
        0,
        999_999,
        formatViNumber,
      ),
      trapTag: 'thu_tu_phep_tinh',
      kidExplanationSteps: steps,
      hintText: 'Ưu tiên ngoặc đơn, sau đó nhân/chia trước cộng/trừ.',
    },
    'g4_t2_order_ops',
  );
}

/** Template 2: Double-parentheses expressions (strictly 1-digit × / : in HK1!) */
function genDoubleParenExpr(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const isHk1 = options.semester === 'hk1';
  const variant = isHk1
    ? pick(rng, ['add_mul_sub', 'sub_div_add'] as const)
    : pick(rng, ['add_mul_sub', 'sub_div_add', 'mul_two_parens'] as const);

  let expr = '';
  let ans = 0;
  let steps: string[] = [];

  if (variant === 'add_mul_sub') {
    const a = randInt(rng, 12, 48);
    const b = randInt(rng, 8, 35);
    const k = randInt(rng, 2, 7);
    const d = randInt(rng, 40, 120);
    const e = randInt(rng, 10, d - 5);
    const left = (a + b) * k;
    const right = d - e;
    ans = left + right;
    expr = `(${a} + ${b}) × ${k} + (${d} - ${e})`;
    steps = [
      `Tính hai biểu thức trong ngoặc trước: ${a} + ${b} = ${a + b} và ${d} - ${e} = ${right}.`,
      `Thực hiện phép nhân: ${a + b} × ${k} = ${formatViNumber(left)}.`,
      `Cộng hai kết quả: ${formatViNumber(left)} + ${right} = ${formatViNumber(ans)}.`,
    ];
  } else if (variant === 'sub_div_add') {
    const k = randInt(rng, 3, 8);
    const q = randInt(rng, 6, 25);
    const b = randInt(rng, 12, 45);
    const a = b + q * k;
    const c = randInt(rng, 10, 40);
    const d = randInt(rng, 10, 40);
    ans = q + (c + d);
    expr = `(${a} - ${b}) : ${k} + (${c} + ${d})`;
    steps = [
      `Tính trong ngoặc trước: ${a} - ${b} = ${q * k} và ${c} + ${d} = ${c + d}.`,
      `Thực hiện phép chia: ${q * k} : ${k} = ${q}.`,
      `Cộng kết quả: ${q} + ${c + d} = ${ans}.`,
    ];
  } else {
    const a = randInt(rng, 15, 45);
    const b = randInt(rng, 5, a - 6);
    const c = randInt(rng, 6, 18);
    const d = randInt(rng, 4, 15);
    const left = a - b;
    const right = c + d;
    ans = left * right;
    expr = `(${a} - ${b}) × (${c} + ${d})`;
    steps = [
      `Tính từng ngoặc đơn: ${a} - ${b} = ${left} và ${c} + ${d} = ${right}.`,
      `Nhân hai kết quả: ${left} × ${right} = ${formatViNumber(ans)}.`,
    ];
  }

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);
  if (useInput) {
    return finalizeQuestion4(
      {
        id: uid('g4_t2_dp_in', rng),
        grade: 4,
        topic: 2,
        semester: options.semester,
        level: options.level,
        promptText: `Tính giá trị biểu thức: ${expr} = ?`,
        highlightKeywords: kw4(options, ['giá trị biểu thức']),
        answerType: 'number_input',
        correctAnswer: String(ans),
        kidExplanationSteps: steps,
        hintText: 'Tính riêng từng dấu ngoặc đơn trước rồi mới ghép các phép tính bên ngoài.',
      },
      'g4_t2_double_paren',
    );
  }

  const correctStr = formatViNumber(ans);
  return finalizeQuestion4(
    {
      id: uid('g4_t2_dp_mc', rng),
      grade: 4,
      topic: 2,
      semester: options.semester,
      level: options.level,
      promptText: `Giá trị của biểu thức ${expr} là:`,
      highlightKeywords: kw4(options, ['Giá trị của biểu thức']),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(rng, ans, [ans + 10, Math.max(1, ans - 10), ans + 20], 1, 999_999, formatViNumber),
      kidExplanationSteps: steps,
      hintText: 'Tính hết trong ngoặc trước rồi thực hiện nhân/chia, cộng/trừ.',
    },
    'g4_t2_double_paren',
  );
}

/** Template 3: Algebraic expressions with 1–2 letters */
function genAlgebraicExpr(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const style = pick(rng, ['two_add_mul', 'two_paren', 'one_mul_add', 'two_div_add'] as const);
  let prompt = '';
  let ans = 0;
  let steps: string[] = [];

  if (style === 'two_add_mul') {
    const m = randInt(rng, 12, 80);
    const n = randInt(rng, 5, 30);
    const k = randInt(rng, 2, 7);
    ans = m + n * k;
    prompt = `Với m = ${m} và n = ${n}, giá trị của biểu thức m + n × ${k} là bao nhiêu?`;
    steps = [
      `Thay m = ${m} và n = ${n} vào biểu thức: ${m} + ${n} × ${k}.`,
      `Tính nhân trước: ${n} × ${k} = ${n * k}.`,
      `Cộng tiếp: ${m} + ${n * k} = ${ans}.`,
    ];
  } else if (style === 'two_paren') {
    const a = randInt(rng, 10, 45);
    const b = randInt(rng, 8, 35);
    const k = randInt(rng, 2, 8);
    ans = (a + b) * k;
    prompt = `Với a = ${a} và b = ${b}, tính giá trị biểu thức (a + b) × ${k}.`;
    steps = [
      `Thay a = ${a}, b = ${b}: (${a} + ${b}) × ${k}.`,
      `Trong ngoặc: ${a} + ${b} = ${a + b}, rồi ${a + b} × ${k} = ${formatViNumber(ans)}.`,
    ];
  } else if (style === 'two_div_add') {
    const k = randInt(rng, 3, 8);
    const q = randInt(rng, 6, 25);
    const m = q * k;
    const n = randInt(rng, 15, 75);
    ans = q + n;
    prompt = `Với m = ${m} và n = ${n}, giá trị của biểu thức m : ${k} + n là bao nhiêu?`;
    steps = [
      `Thay m = ${m}, n = ${n}: ${m} : ${k} + ${n}.`,
      `Chia trước: ${m} : ${k} = ${q}; sau đó ${q} + ${n} = ${ans}.`,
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
    return finalizeQuestion4(
      {
        id: uid('g4_t2_alg_in', rng),
        grade: 4,
        topic: 2,
        semester: options.semester,
        level: options.level,
        promptText: prompt,
        highlightKeywords: kw4(options, ['giá trị của biểu thức', 'giá trị biểu thức']),
        answerType: 'number_input',
        correctAnswer: String(ans),
        kidExplanationSteps: steps,
        hintText: 'Thay lần lượt từng giá trị số vào vị trí chữ cái rồi tính đúng thứ tự phép tính.',
      },
      'g4_t2_algebraic',
    );
  }

  const correctStr = formatViNumber(ans);
  return finalizeQuestion4(
    {
      id: uid('g4_t2_alg_mc', rng),
      grade: 4,
      topic: 2,
      semester: options.semester,
      level: options.level,
      promptText: prompt,
      highlightKeywords: kw4(options, ['giá trị của biểu thức', 'giá trị biểu thức']),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(rng, ans, [ans + 10, Math.max(1, ans - 10), ans + 5], 0, 999_999, formatViNumber),
      kidExplanationSteps: steps,
      hintText: 'Thay số vào chữ rồi thực hiện nhân chia trước, cộng trừ sau.',
    },
    'g4_t2_algebraic',
  );
}

/** Template 4: Multi-position Find x (1-step: mul, div, divisor, add, sub) */
function genFindXBasic(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const isHk1 = options.semester === 'hk1';
  const kind = pick(rng, ['mul', 'div', 'divisor', 'sub_unknown'] as const);
  let eq = '';
  let x = 0;
  let steps: string[] = [];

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
  } else if (kind === 'divisor') {
    x = randInt(rng, 3, isHk1 ? 9 : 18);
    const q = randInt(rng, 8, isHk1 ? 9 : 35);
    const a = x * q;
    eq = `${formatViNumber(a)} : x = ${q}`;
    steps = [
      'Muốn tìm số chia, ta lấy số bị chia chia cho thương.',
      `x = ${formatViNumber(a)} : ${q} = ${x}.`,
    ];
  } else {
    const a = randInt(rng, 1_200, 9_500);
    x = randInt(rng, 250, a - 100);
    const b = a - x;
    eq = `${formatViNumber(a)} - x = ${formatViNumber(b)}`;
    steps = [
      'Muốn tìm số trừ, ta lấy số bị trừ trừ đi hiệu.',
      `x = ${formatViNumber(a)} - ${formatViNumber(b)} = ${formatViNumber(x)}.`,
    ];
  }

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.6);
  if (useInput) {
    return finalizeQuestion4(
      {
        id: uid('g4_t2_x1_in', rng),
        grade: 4,
        topic: 2,
        semester: options.semester,
        level: options.level,
        promptText: `Tìm x biết: ${eq}`,
        highlightKeywords: kw4(options, ['Tìm x']),
        answerType: 'number_input',
        correctAnswer: String(x),
        kidExplanationSteps: steps,
        hintText: 'Xác định vai trò của x (thừa số, số bị chia, số chia, số trừ) rồi tính ngược.',
      },
      'g4_t2_find_x_basic',
    );
  }

  const correctStr = formatViNumber(x);
  return finalizeQuestion4(
    {
      id: uid('g4_t2_x1_mc', rng),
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
      hintText: 'Dùng phép tính ngược để tìm x.',
    },
    'g4_t2_find_x_basic',
  );
}

/** Template 5: Two-step Find x */
function genFindXTwoStep(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const kind = pick(rng, ['sub_mul', 'paren_mul', 'mul_add', 'paren_div'] as const);
  let eq = '';
  let x = 0;
  let steps: string[] = [];

  if (kind === 'sub_mul') {
    const b = randInt(rng, 3, 9);
    x = randInt(rng, 5, 35);
    const c = randInt(rng, 15, 120);
    const a = c + x * b;
    eq = `${formatViNumber(a)} - x × ${b} = ${formatViNumber(c)}`;
    steps = [
      `Xem cả cụm (x × ${b}) là số trừ: x × ${b} = ${formatViNumber(a)} - ${formatViNumber(c)} = ${formatViNumber(x * b)}.`,
      `Suy ra x = ${formatViNumber(x * b)} : ${b} = ${x}.`,
    ];
  } else if (kind === 'paren_mul') {
    const a = randInt(rng, 5, 30);
    x = randInt(rng, 6, 40);
    const b = randInt(rng, 3, 8);
    const c = (x + a) * b;
    eq = `(x + ${a}) × ${b} = ${formatViNumber(c)}`;
    steps = [
      `Tìm tổng (x + ${a}) = ${formatViNumber(c)} : ${b} = ${x + a}.`,
      `Suy ra x = ${x + a} - ${a} = ${x}.`,
    ];
  } else if (kind === 'mul_add') {
    const b = randInt(rng, 3, 9);
    x = randInt(rng, 6, 35);
    const a = randInt(rng, 12, 95);
    const c = x * b + a;
    eq = `x × ${b} + ${a} = ${formatViNumber(c)}`;
    steps = [
      `Xem cụm (x × ${b}) là số hạng: x × ${b} = ${formatViNumber(c)} - ${a} = ${formatViNumber(x * b)}.`,
      `Suy ra x = ${formatViNumber(x * b)} : ${b} = ${x}.`,
    ];
  } else {
    const a = randInt(rng, 10, 45);
    const b = randInt(rng, 3, 8);
    const c = randInt(rng, 5, 25);
    x = b * c + a;
    eq = `(x - ${a}) : ${b} = ${c}`;
    steps = [
      `Tìm số bị chia (x - ${a}) = ${c} × ${b} = ${b * c}.`,
      `Suy ra x = ${b * c} + ${a} = ${x}.`,
    ];
  }

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.6);
  if (useInput) {
    return finalizeQuestion4(
      {
        id: uid('g4_t2_x2_in', rng),
        grade: 4,
        topic: 2,
        semester: options.semester,
        level: options.level,
        promptText: `Tìm x biết: ${eq}`,
        highlightKeywords: kw4(options, ['Tìm x']),
        answerType: 'number_input',
        correctAnswer: String(x),
        kidExplanationSteps: steps,
        hintText: 'Gom cụm chứa x thành một thành phần chưa biết rồi giải ngược từng bước.',
      },
      'g4_t2_find_x_twostep',
    );
  }

  const correctStr = formatViNumber(x);
  return finalizeQuestion4(
    {
      id: uid('g4_t2_x2_mc', rng),
      grade: 4,
      topic: 2,
      semester: options.semester,
      level: options.level,
      promptText: `Tìm số tự nhiên x biết ${eq}:`,
      highlightKeywords: kw4(options, ['x']),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(rng, x, [x + 2, Math.max(1, x - 2), x + 5], 1, 999_999, formatViNumber),
      kidExplanationSteps: steps,
      hintText: 'Giải ngược từng bước từ ngoài vào trong để tìm x.',
    },
    'g4_t2_find_x_twostep',
  );
}

/** Template 6: Fast calculation via pairing (25×4, 125×8, 50×2, round-hundred/thousand sums) */
function genFastCalcPair(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const isHk1 = options.semester === 'hk1';
  const style = pick(rng, ['mul25_4', 'mul125_8', 'mul50_2', 'add_round_100', 'add_round_1000'] as const);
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
  } else if (style === 'mul50_2') {
    const k = randInt(rng, 3, isHk1 ? 9 : 65);
    ans = k * 100;
    expr = `50 × ${k} × 2`;
    steps = [
      'Nhóm cặp tròn trăm 50 × 2 = 100:',
      `50 × ${k} × 2 = (50 × 2) × ${k} = 100 × ${k} = ${formatViNumber(ans)}.`,
    ];
  } else if (style === 'add_round_100') {
    const a = randInt(rng, 112, 488);
    const comp = 500 - a;
    const mid = randInt(rng, 125, 385);
    ans = 500 + mid;
    expr = `${a} + ${mid} + ${comp}`;
    steps = [
      `Nhóm hai số cộng lại tròn trăm: (${a} + ${comp}) + ${mid}.`,
      `500 + ${mid} = ${formatViNumber(ans)}.`,
    ];
  } else {
    const a = randInt(rng, 1_120, 1_880);
    const comp = 2_000 - a;
    const mid = randInt(rng, 215, 785);
    ans = 2_000 + mid;
    expr = `${formatViNumber(a)} + ${mid} + ${comp}`;
    steps = [
      `Nhóm hai số cộng lại tròn nghìn: (${formatViNumber(a)} + ${comp}) + ${mid}.`,
      `2 000 + ${mid} = ${formatViNumber(ans)}.`,
    ];
  }

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.5);
  if (useInput) {
    return finalizeQuestion4(
      {
        id: uid('g4_t2_fp_in', rng),
        grade: 4,
        topic: 2,
        semester: options.semester,
        level: options.level,
        promptText: `Tính nhanh giá trị biểu thức: ${expr} = ?`,
        highlightKeywords: kw4(options, ['Tính nhanh']),
        answerType: 'number_input',
        correctAnswer: String(ans),
        kidExplanationSteps: steps,
        hintText: 'Ghép cặp các số nhân hoặc cộng lại thành số tròn trăm, tròn nghìn trước.',
      },
      'g4_t2_fast_pair',
    );
  }

  const correctStr = formatViNumber(ans);
  return finalizeQuestion4(
    {
      id: uid('g4_t2_fp_mc', rng),
      grade: 4,
      topic: 2,
      semester: options.semester,
      level: options.level,
      promptText: `Kết quả của phép tính nhanh ${expr} là:`,
      highlightKeywords: kw4(options, ['tính nhanh']),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(
        rng,
        ans,
        [Math.max(10, Math.floor(ans / 10)), ans + 100, Math.max(10, ans - 100)],
        1,
        999_999,
        formatViNumber,
      ),
      kidExplanationSteps: steps,
      hintText: 'Tìm cặp số tạo ra 100, 500, 1 000 hoặc 2 000 trước khi tính tiếp.',
    },
    'g4_t2_fast_pair',
  );
}

/** Template 7: Fast calculation via distributive property (HK1 strictly 1-digit multipliers!) */
function genFastCalcDist(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const isHk1 = options.semester === 'hk1';
  const styles = isHk1
    ? (['dist_add_10', 'mul9_plus'] as const)
    : options.level === 'truong'
      ? (['dist_add_10', 'dist_add_100', 'mul9_plus'] as const)
      : (['dist_add_100', 'dist_sub_100', 'mul99_plus', 'mul101_minus', 'mul999_plus'] as const);
  const style = pick(rng, styles);

  let expr = '';
  let ans = 0;
  let steps: string[] = [];

  if (style === 'dist_add_10') {
    const a = randInt(rng, 14, 95);
    const b = randInt(rng, 2, 8);
    const c = 10 - b;
    ans = a * 10;
    expr = `${a} × ${b} + ${a} × ${c}`;
    steps = [
      `Đặt thừa số chung ${a} ra ngoài ngoặc:`,
      `${a} × (${b} + ${c}) = ${a} × 10 = ${formatViNumber(ans)}.`,
    ];
  } else if (style === 'mul9_plus') {
    const a = randInt(rng, 15, 185);
    ans = a * 10;
    expr = `${a} × 9 + ${a}`;
    steps = [
      `Viết ${a} = ${a} × 1 rồi đặt thừa số chung ${a}:`,
      `${a} × (9 + 1) = ${a} × 10 = ${formatViNumber(ans)}.`,
    ];
  } else if (style === 'dist_add_100') {
    const a = randInt(rng, 12, 85);
    const b = randInt(rng, 18, 82);
    const c = 100 - b;
    ans = a * 100;
    expr = `${a} × ${b} + ${a} × ${c}`;
    steps = [
      `Đặt thừa số chung ${a} ra ngoài ngoặc:`,
      `${a} × (${b} + ${c}) = ${a} × 100 = ${formatViNumber(ans)}.`,
    ];
  } else if (style === 'dist_sub_100') {
    const a = randInt(rng, 12, 75);
    const c = randInt(rng, 14, 48);
    const b = c + 100;
    ans = a * 100;
    expr = `${a} × ${b} - ${a} × ${c}`;
    steps = [
      `Đặt thừa số chung ${a} ra ngoài ngoặc:`,
      `${a} × (${b} - ${c}) = ${a} × 100 = ${formatViNumber(ans)}.`,
    ];
  } else if (style === 'mul99_plus') {
    const a = randInt(rng, 14, 185);
    ans = a * 100;
    expr = `${a} × 99 + ${a}`;
    steps = [
      `Viết ${a} = ${a} × 1 rồi đặt thừa số chung ${a}:`,
      `${a} × (99 + 1) = ${a} × 100 = ${formatViNumber(ans)}.`,
    ];
  } else if (style === 'mul101_minus') {
    const a = randInt(rng, 15, 175);
    ans = a * 100;
    expr = `${a} × 101 - ${a}`;
    steps = [
      `Viết ${a} = ${a} × 1 rồi đặt thừa số chung ${a}:`,
      `${a} × (101 - 1) = ${a} × 100 = ${formatViNumber(ans)}.`,
    ];
  } else {
    const a = randInt(rng, 12, 95);
    ans = a * 1_000;
    expr = `${a} × 999 + ${a}`;
    steps = [
      `Viết ${a} = ${a} × 1 rồi đặt thừa số chung ${a}:`,
      `${a} × (999 + 1) = ${a} × 1 000 = ${formatViNumber(ans)}.`,
    ];
  }

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.5);
  if (useInput) {
    return finalizeQuestion4(
      {
        id: uid('g4_t2_fd_in', rng),
        grade: 4,
        topic: 2,
        semester: options.semester,
        level: options.level,
        promptText: `Tính bằng cách thuận tiện nhất: ${expr} = ?`,
        highlightKeywords: kw4(options, ['thuận tiện nhất']),
        answerType: 'number_input',
        correctAnswer: String(ans),
        kidExplanationSteps: steps,
        hintText: 'Tìm thừa số chung rồi đưa ra ngoài ngoặc để tạo thành số tròn chục, tròn trăm, tròn nghìn.',
      },
      'g4_t2_fast_dist',
    );
  }

  const correctStr = formatViNumber(ans);
  return finalizeQuestion4(
    {
      id: uid('g4_t2_fd_mc', rng),
      grade: 4,
      topic: 2,
      semester: options.semester,
      level: options.level,
      promptText: `Tính nhanh: ${expr} có kết quả là:`,
      highlightKeywords: kw4(options, ['Tính nhanh']),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(rng, ans, [Math.max(10, Math.floor(ans / 10)), ans + 100, Math.max(10, ans - 100)], 1, 999_999, formatViNumber),
      kidExplanationSteps: steps,
      hintText: 'Áp dụng tính chất nhân một số với một tổng hoặc một hiệu.',
    },
    'g4_t2_fast_dist',
  );
}

/** Template 8: Division with remainder + Largest/Smallest dividend trap (so_bi_chia_lon_nhat) */
export function genDivisionRemainderTrap4(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const isHk1 = options.semester === 'hk1';
  const mode = pick(rng, ['max_div', 'max_div', 'min_div', 'find_rem'] as const);
  const useInput = shouldUseInput4(rng, forceAnswerType, 0.5);

  if (mode === 'max_div') {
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
      return finalizeQuestion4(
        {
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
        },
        'g4_t2_div_rem',
      );
    }

    const correctStr = formatViNumber(ans);
    return finalizeQuestion4(
      {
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
        hintText: 'Áp dụng: Số bị chia = Thương × Số chia + Số dư (số dư lớn nhất = số chia - 1).',
      },
      'g4_t2_div_rem',
    );
  }

  if (mode === 'min_div') {
    const b = randInt(rng, 4, isHk1 || options.level === 'truong' ? 9 : 16);
    const q = randInt(rng, 11, 55);
    const ans = b * q + 1;
    const steps = [
      'Trong phép chia CÓ DƯ, số dư BÉ NHẤT khác 0 là 1.',
      `Số bị chia bé nhất là: ${q} × ${b} + 1 = ${formatViNumber(b * q)} + 1 = ${formatViNumber(ans)}.`,
    ];

    if (useInput) {
      return finalizeQuestion4(
        {
          id: uid('g4_t2_mindiv_in', rng),
          grade: 4,
          topic: 2,
          semester: options.semester,
          level: options.level,
          promptText: `Trong một phép chia CÓ DƯ cho ${b}, thương là ${q}. Tìm số bị chia BÉ NHẤT có thể.`,
          highlightKeywords: kw4(options, ['CÓ DƯ', 'BÉ NHẤT']),
          answerType: 'number_input',
          correctAnswer: String(ans),
          trapTag: 'so_bi_chia_lon_nhat',
          kidExplanationSteps: steps,
          hintText: 'Phép chia có dư thì số dư bé nhất là 1 (không phải 0!).',
        },
        'g4_t2_div_rem',
      );
    }

    const correctStr = formatViNumber(ans);
    return finalizeQuestion4(
      {
        id: uid('g4_t2_mindiv_mc', rng),
        grade: 4,
        topic: 2,
        semester: options.semester,
        level: options.level,
        promptText: `Một phép chia CÓ DƯ cho ${b} có thương là ${q}. Số bị chia BÉ NHẤT có thể là:`,
        highlightKeywords: kw4(options, ['CÓ DƯ', 'BÉ NHẤT']),
        answerType: 'multiple_choice',
        correctAnswer: correctStr,
        options: buildNumericOptions4(rng, ans, [b * q, b * q + b - 1, b * q + 2], 1, 999_999, formatViNumber),
        trapTag: 'so_bi_chia_lon_nhat',
        kidExplanationSteps: steps,
        hintText: 'Số dư nhỏ nhất trong phép chia có dư bằng 1.',
      },
      'g4_t2_div_rem',
    );
  }

  // Standard find remainder of a : b
  const b = randInt(rng, 4, isHk1 || options.level === 'truong' ? 9 : 25);
  const q = randInt(rng, 11, 65);
  const r = randInt(rng, 1, b - 1);
  const a = b * q + r;

  if (useInput) {
    return finalizeQuestion4(
      {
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
      },
      'g4_t2_div_rem',
    );
  }

  return finalizeQuestion4(
    {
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
    },
    'g4_t2_div_rem',
  );
}

/** Template 9: Rounding-up transport / packing word problem (Trap: chia_co_du_lam_tron_len) */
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
    {
      capRange: (isHk1 ? [5, 9] : [8, 15]) as [number, number],
      qRange: [6, 18] as [number, number],
      unit: 'thùng',
      makePrompt: (n: number, cap: number) =>
        `Nhà vườn thu hoạch được ${n} quả cam và đóng vào thùng. Mỗi thùng chứa tối đa ${cap} quả. Cần ÍT NHẤT bao nhiêu thùng để xếp hết số cam đó?`,
      explainItem: 'quả cam',
    },
    {
      capRange: [4, 8] as [number, number],
      qRange: [6, 20] as [number, number],
      unit: 'khay',
      makePrompt: (n: number, cap: number) =>
        `Cô bán hàng có ${n} quả trứng gà, mỗi khay xếp được tối đa ${cap} quả. Hỏi cô cần ÍT NHẤT bao nhiêu khay để xếp hết số trứng đó?`,
      explainItem: 'quả trứng',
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
    return finalizeQuestion4(
      {
        id: uid('g4_t2_rup_in', rng),
        grade: 4,
        topic: 2,
        semester: options.semester,
        level: options.level,
        promptText: sc.makePrompt(n, cap),
        highlightKeywords: kw4(options, ['ÍT NHẤT', 'tối đa', 'hết']),
        answerType,
        correctAnswer: String(ans),
        unit: answerType === 'number_with_unit' ? sc.unit : undefined,
        trapTag: 'chia_co_du_lam_tron_len',
        kidExplanationSteps: steps,
        hintText: `Chia ${n} cho ${cap}. Nếu phép chia có dư thì phải cộng thêm 1 ${sc.unit}!`,
      },
      'g4_t2_rem_roundup',
    );
  }

  const correctStr = `${ans} ${sc.unit}`;
  return finalizeQuestion4(
    {
      id: uid('g4_t2_rup_mc', rng),
      grade: 4,
      topic: 2,
      semester: options.semester,
      level: options.level,
      promptText: sc.makePrompt(n, cap),
      highlightKeywords: kw4(options, ['ÍT NHẤT', 'tối đa', 'hết']),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(
        rng,
        ans,
        [q, q + 2, Math.max(1, q - 1)],
        1,
        500,
        (v) => `${v} ${sc.unit}`,
      ),
      trapTag: 'chia_co_du_lam_tron_len',
      kidExplanationSteps: steps,
      hintText: `Nếu chia có dư thì phần dư vẫn cần thêm 1 ${sc.unit} nữa.`,
    },
    'g4_t2_rem_roundup',
  );
}

/** Template 10: Word-to-expression ("tích của hiệu... và...", "thương của tổng... với...") */
function genWordToExpr(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const mode = pick(rng, ['prod_of_diff', 'quot_of_sum', 'sum_of_prod'] as const);
  let promptText = '';
  let ans = 0;
  let steps: string[] = [];

  if (mode === 'prod_of_diff') {
    const a = randInt(rng, 45, 140);
    const b = randInt(rng, 12, a - 10);
    const c = randInt(rng, 3, 9);
    const diff = a - b;
    ans = diff * c;
    promptText = `Tính tích của hiệu hai số ${a} và ${b} với ${c}.`;
    steps = [
      `Viết thành biểu thức: (${a} - ${b}) × ${c}.`,
      `Hiệu của ${a} và ${b} là: ${a} - ${b} = ${diff}.`,
      `Tích cần tìm là: ${diff} × ${c} = ${formatViNumber(ans)}.`,
    ];
  } else if (mode === 'quot_of_sum') {
    const c = randInt(rng, 3, 9);
    const q = randInt(rng, 8, 35);
    const total = c * q;
    const a = randInt(rng, 10, total - 10);
    const b = total - a;
    ans = q;
    promptText = `Tính thương của tổng hai số ${a} và ${b} với ${c}.`;
    steps = [
      `Viết thành biểu thức: (${a} + ${b}) : ${c}.`,
      `Tổng của ${a} và ${b} là: ${a} + ${b} = ${total}.`,
      `Thương cần tìm là: ${total} : ${c} = ${ans}.`,
    ];
  } else {
    const a = randInt(rng, 12, 45);
    const b = randInt(rng, 3, 9);
    const c = randInt(rng, 25, 150);
    ans = a * b + c;
    promptText = `Tính tổng của tích hai số ${a} và ${b} với ${c}.`;
    steps = [
      `Viết thành biểu thức: ${a} × ${b} + ${c}.`,
      `Tích của ${a} và ${b} là: ${a} × ${b} = ${a * b}.`,
      `Tổng cần tìm là: ${a * b} + ${c} = ${formatViNumber(ans)}.`,
    ];
  }

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);
  if (useInput) {
    return finalizeQuestion4(
      {
        id: uid('g4_t2_w2e_in', rng),
        grade: 4,
        topic: 2,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, ['tích', 'hiệu', 'thương', 'tổng']),
        answerType: 'number_input',
        correctAnswer: String(ans),
        kidExplanationSteps: steps,
        hintText: 'Chuyển câu lời văn thành biểu thức có ngoặc đơn (nếu cần) rồi tính lần lượt.',
      },
      'g4_t2_word_to_expr',
    );
  }

  const correctStr = formatViNumber(ans);
  return finalizeQuestion4(
    {
      id: uid('g4_t2_w2e_mc', rng),
      grade: 4,
      topic: 2,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, ['tích', 'hiệu', 'thương', 'tổng']),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(rng, ans, [ans + 10, Math.max(1, ans - 10), ans + 5], 1, 999_999, formatViNumber),
      kidExplanationSteps: steps,
      hintText: 'Xác định phép tính nào làm trước (tổng/hiệu/tích) rồi viết biểu thức tương ứng.',
    },
    'g4_t2_word_to_expr',
  );
}

export function getTopic2TemplateIds4(
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): string[] {
  if (forceAnswerType === 'number_with_unit') {
    return ['g4_t2_rem_roundup'];
  }
  const base = [
    'g4_t2_order_ops',
    'g4_t2_double_paren',
    'g4_t2_algebraic',
    'g4_t2_find_x_basic',
    'g4_t2_fast_pair',
    'g4_t2_fast_dist',
    'g4_t2_div_rem',
    'g4_t2_rem_roundup',
    'g4_t2_word_to_expr',
  ];
  if (options.level !== 'truong') {
    base.push('g4_t2_find_x_twostep');
  }
  return base;
}

export function generateTopic2Grade4(
  options: GeneratorOptions,
  rng: Rng,
  forceAnswerType?: ForceAnswerType4,
  templateId?: string,
): Question {
  const validIds = getTopic2TemplateIds4(options, forceAnswerType);
  const chosen = templateId && validIds.includes(templateId) ? templateId : pick(rng, validIds);

  switch (chosen) {
    case 'g4_t2_order_ops':
      return genOrderOfOpsTrap4(rng, options, forceAnswerType);
    case 'g4_t2_double_paren':
      return genDoubleParenExpr(rng, options, forceAnswerType);
    case 'g4_t2_algebraic':
      return genAlgebraicExpr(rng, options, forceAnswerType);
    case 'g4_t2_find_x_basic':
      return genFindXBasic(rng, options, forceAnswerType);
    case 'g4_t2_find_x_twostep':
      return genFindXTwoStep(rng, options, forceAnswerType);
    case 'g4_t2_fast_pair':
      return genFastCalcPair(rng, options, forceAnswerType);
    case 'g4_t2_fast_dist':
      return genFastCalcDist(rng, options, forceAnswerType);
    case 'g4_t2_div_rem':
      return genDivisionRemainderTrap4(rng, options, forceAnswerType);
    case 'g4_t2_rem_roundup':
      return genRemainderRoundUpTrap4(rng, options, forceAnswerType);
    case 'g4_t2_word_to_expr':
    default:
      return genWordToExpr(rng, options, forceAnswerType);
  }
}
