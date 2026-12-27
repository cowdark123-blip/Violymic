import type { GeneratorOptions } from '../../contracts';
import type { Question } from '../../types';
import { gcd } from '../../utils/fraction';
import { pick, randInt, uid, type Rng } from '../rng';
import { formatViNumber } from '../vietnameseNumbers';
import {
  buildNumericOptions4,
  kw4,
  pickTwoStudents,
  shouldUseInput4,
  type ForceAnswerType4,
} from './helpers4';

/** Variant 1: Basic Sum-Difference & Hidden Sum (Half-Perimeter) */
function genSumDiffBasicOrPerim(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const isPerim = options.level !== 'truong' && rng() < 0.5;
  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);

  if (isPerim) {
    const small = randInt(rng, 10, 32);
    const hieu = randInt(rng, 4, 18);
    const big = small + hieu;
    const halfSum = big + small;
    const perim = halfSum * 2;
    const askArea = options.level === 'tinh' || options.level === 'quoc_gia';
    const ans = askArea ? big * small : big;
    const unit = askArea ? 'm²' : 'm';

    const promptText = askArea
      ? `Một mảnh vườn hình chữ nhật có chu vi ${perim} m, chiều dài hơn chiều rộng ${hieu} m. Tính DIỆN TÍCH mảnh vườn đó.`
      : `Một mảnh vườn hình chữ nhật có chu vi ${perim} m, chiều dài hơn chiều rộng ${hieu} m. Tính CHIỀU DÀI mảnh vườn đó.`;

    const steps = askArea
      ? [
          `Bước 1: Tìm NỬA CHU VI (tổng chiều dài và chiều rộng): ${perim} : 2 = ${halfSum} (m).`,
          `Bước 2: Chiều dài = (${halfSum} + ${hieu}) : 2 = ${big} (m); Chiều rộng = ${halfSum} - ${big} = ${small} (m).`,
          `Bước 3: Diện tích mảnh vườn = ${big} × ${small} = ${formatViNumber(ans)} (m²).`,
        ]
      : [
          `Bước 1: Nửa chu vi (tổng dài và rộng) là: ${perim} : 2 = ${halfSum} (m).`,
          `Bước 2: Chiều dài là: (${halfSum} + ${hieu}) : 2 = ${big} (m).`,
          'Cẩn thận bẫy: Phải chia đôi chu vi trước khi áp dụng công thức Tổng - Hiệu!',
        ];

    if (useInput) {
      const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
      return {
        id: uid('g4_t6_sdper_in', rng),
        grade: 4,
        topic: 6,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, ['chu vi', 'hơn', askArea ? 'DIỆN TÍCH' : 'CHIỀU DÀI']),
        answerType,
        correctAnswer: String(ans),
        unit: answerType === 'number_with_unit' ? unit : undefined,
        trapTag: 'quen_chia_2_chu_vi',
        kidExplanationSteps: steps,
        hintText: 'Tìm NỬA CHU VI = Chu vi : 2 để biết Tổng, rồi dùng công thức Tổng - Hiệu.',
      };
    }

    const wrongNoHalf = askArea ? ((perim + hieu) / 2) * ((perim - hieu) / 2) : Math.floor((perim + hieu) / 2);
    const correctStr = `${formatViNumber(ans)} ${unit}`;
    return {
      id: uid('g4_t6_sdper_mc', rng),
      grade: 4,
      topic: 6,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, ['chu vi', 'hơn', askArea ? 'DIỆN TÍCH' : 'CHIỀU DÀI']),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(rng, ans, [wrongNoHalf, small, ans + hieu], 1, 99_999, (v) => `${formatViNumber(v)} ${unit}`),
      trapTag: 'quen_chia_2_chu_vi',
      kidExplanationSteps: steps,
      hintText: 'Đừng quên chia chu vi cho 2 để có tổng chiều dài và chiều rộng!',
    };
  }

  // Basic Sum-Difference
  const [nameA, nameB] = pickTwoStudents(rng);
  const small = randInt(rng, 14, 65);
  const hieu = randInt(rng, 6, 36);
  const big = small + hieu;
  const tong = big + small;
  const askBig = rng() < 0.5;
  const ans = askBig ? big : small;

  const promptText = `Tổng số nhãn vở của ${nameA} và ${nameB} là ${tong} chiếc. Biết ${nameA} có nhiều hơn ${nameB} ${hieu} chiếc. Hỏi ${askBig ? nameA : nameB} có bao nhiêu chiếc nhãn vở?`;
  const steps = askBig
    ? [
        `Đây là bài toán Tìm hai số khi biết Tổng (${tong}) và Hiệu (${hieu}).`,
        `Số lớn (${nameA}) = (Tổng + Hiệu) : 2 = (${tong} + ${hieu}) : 2 = ${big} (chiếc).`,
      ]
    : [
        `Đây là bài toán Tìm hai số khi biết Tổng (${tong}) và Hiệu (${hieu}).`,
        `Số bé (${nameB}) = (Tổng - Hiệu) : 2 = (${tong} - ${hieu}) : 2 = ${small} (chiếc).`,
      ];

  if (useInput) {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return {
      id: uid('g4_t6_sdbas_in', rng),
      grade: 4,
      topic: 6,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, ['Tổng', 'nhiều hơn', askBig ? nameA : nameB]),
      answerType,
      correctAnswer: String(ans),
      unit: answerType === 'number_with_unit' ? 'chiếc' : undefined,
      kidExplanationSteps: steps,
      hintText: 'Số lớn = (Tổng + Hiệu) : 2; Số bé = (Tổng - Hiệu) : 2.',
    };
  }

  const correctStr = `${ans} chiếc`;
  return {
    id: uid('g4_t6_sdbas_mc', rng),
    grade: 4,
    topic: 6,
    semester: options.semester,
    level: options.level,
    promptText,
    highlightKeywords: kw4(options, ['Tổng', 'nhiều hơn', askBig ? nameA : nameB]),
    answerType: 'multiple_choice',
    correctAnswer: correctStr,
    options: buildNumericOptions4(rng, ans, [askBig ? small : big, tong - hieu, Math.floor(tong / 2)], 1, 999, (v) => `${v} chiếc`),
    kidExplanationSteps: steps,
    hintText: 'Áp dụng công thức Tổng - Hiệu và kiểm tra kỹ đề hỏi bạn có nhiều hơn hay ít hơn.',
  };
}

/** Variant 2: Hidden Difference Transfer Trap (chuyển k vật -> hiệu = 2k) */
export function genHiddenDiffTransferTrap4(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const half = randInt(rng, 25, 85);
  const k = randInt(rng, 4, Math.min(20, half - 8));
  const tong = half * 2;
  const hieu = 2 * k;
  const big = half + k;
  const small = half - k;
  const askBig = rng() < 0.6;
  const ans = askBig ? big : small;

  const promptText = `Hai giá sách có tất cả ${tong} quyển sách. Nếu chuyển ${k} quyển từ giá thứ nhất sang giá thứ hai thì hai giá có số sách BẰNG NHAU. Hỏi lúc đầu giá thứ ${askBig ? 'nhất' : 'hai'} có bao nhiêu quyển sách?`;
  const steps = [
    `Khi chuyển ${k} quyển từ giá thứ nhất sang giá thứ hai thì giá thứ nhất giảm ${k}, giá thứ hai tăng ${k} nên hai giá bằng nhau.`,
    `Do đó lúc đầu giá thứ nhất nhiều hơn giá thứ hai là: ${k} × 2 = ${hieu} (quyển).`,
    `Cách nhanh: Sau khi chuyển mỗi giá có ${tong} : 2 = ${half} (quyển).`,
    askBig
      ? `Lúc đầu giá thứ nhất có: ${half} + ${k} = ${big} (quyển).`
      : `Lúc đầu giá thứ hai có: ${half} - ${k} = ${small} (quyển).`,
  ];

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);
  if (useInput) {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return {
      id: uid('g4_t6_xfer_in', rng),
      grade: 4,
      topic: 6,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, [`chuyển ${k} quyển`, 'BẰNG NHAU', 'lúc đầu']),
      answerType,
      correctAnswer: String(ans),
      unit: answerType === 'number_with_unit' ? 'quyển' : undefined,
      trapTag: 'an_hieu_chuyen_do_vat',
      kidExplanationSteps: steps,
      hintText: `Cẩn thận bẫy! Chuyển ${k} quyển thì bằng nhau nghĩa là hiệu ban đầu là 2 × ${k} = ${hieu} quyển!`,
    };
  }

  const wrongHalfDiff = askBig ? Math.floor((tong + k) / 2) : Math.floor((tong - k) / 2);
  const correctStr = `${ans} quyển`;
  return {
    id: uid('g4_t6_xfer_mc', rng),
    grade: 4,
    topic: 6,
    semester: options.semester,
    level: options.level,
    promptText,
    highlightKeywords: kw4(options, [`chuyển ${k} quyển`, 'BẰNG NHAU', 'lúc đầu']),
    answerType: 'multiple_choice',
    correctAnswer: correctStr,
    options: buildNumericOptions4(rng, ans, [askBig ? small : big, wrongHalfDiff, half], 1, 999, (v) => `${v} quyển`),
    trapTag: 'an_hieu_chuyen_do_vat',
    kidExplanationSteps: steps,
    hintText: 'Tìm số sách mỗi giá khi bằng nhau (Tổng : 2), rồi cộng hoặc trừ số sách đã chuyển!',
  };
}

/** Variant 3: Average (Basic, Missing value, and "3rd exceeds average of 3 by k") */
function genAverageProblem(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const modes =
    options.level === 'truong'
      ? (['basic', 'missing'] as const)
      : options.level === 'huyen'
        ? (['basic', 'missing', 'exceed_avg'] as const)
        : (['missing', 'exceed_avg'] as const);
  const mode = pick(rng, modes);
  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);

  if (mode === 'basic') {
    const avg = randInt(rng, 18, 65);
    const d1 = randInt(rng, 3, 12);
    const d2 = randInt(rng, 2, 10);
    const nums = [avg - d1, avg + d2, avg + d1 - d2];
    const sum = nums.reduce((a, b) => a + b, 0);
    const promptText = `Tìm trung bình cộng của ba số: ${nums.join(', ')}.`;
    const steps = [
      `Tính tổng của 3 số: ${nums.join(' + ')} = ${sum}.`,
      `Trung bình cộng là: ${sum} : 3 = ${avg}.`,
    ];

    if (useInput) {
      return {
        id: uid('g4_t6_avg1_in', rng),
        grade: 4,
        topic: 6,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, ['trung bình cộng']),
        answerType: 'number_input',
        correctAnswer: String(avg),
        kidExplanationSteps: steps,
        hintText: 'Cộng cả 3 số lại rồi chia cho 3.',
      };
    }

    return {
      id: uid('g4_t6_avg1_mc', rng),
      grade: 4,
      topic: 6,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, ['trung bình cộng']),
      answerType: 'multiple_choice',
      correctAnswer: String(avg),
      options: buildNumericOptions4(rng, avg, [avg + 2, avg - 2, sum], 1, 999, String),
      kidExplanationSteps: steps,
      hintText: 'Trung bình cộng = Tổng các số : Số các số hạng.',
    };
  }

  if (mode === 'missing') {
    const avg = randInt(rng, 24, 58);
    const a = randInt(rng, 14, avg + 8);
    const b = randInt(rng, 14, avg + 8);
    const c = avg * 3 - a - b;
    if (c <= 2) {
      // Fallback safe numbers
      const safeAvg = 30;
      const sa = 24;
      const sb = 28;
      const sc = 38;
      return {
        id: uid('g4_t6_avg2_fb', rng),
        grade: 4,
        topic: 6,
        semester: options.semester,
        level: options.level,
        promptText: `Trung bình cộng của ba số là ${safeAvg}. Biết hai số đầu là ${sa} và ${sb}. Tìm số thứ ba.`,
        highlightKeywords: kw4(options, ['Trung bình cộng', 'số thứ ba']),
        answerType: useInput ? 'number_input' : 'multiple_choice',
        correctAnswer: String(sc),
        options: useInput ? undefined : buildNumericOptions4(rng, sc, [safeAvg, sc + 4, sc - 4], 1, 999, String),
        kidExplanationSteps: [
          `Tổng của cả ba số là: ${safeAvg} × 3 = 90.`,
          `Số thứ ba là: 90 - (${sa} + ${sb}) = ${sc}.`,
        ],
        hintText: 'Tìm tổng của cả 3 số trước: Tổng = Trung bình cộng × 3.',
      };
    }

    const total = avg * 3;
    const promptText = `Trung bình cộng của ba số là ${avg}. Biết số thứ nhất là ${a} và số thứ hai là ${b}. Tìm số thứ ba.`;
    const steps = [
      `Bước 1: Tổng của cả ba số là: ${avg} × 3 = ${total}.`,
      `Bước 2: Tổng hai số đã biết là: ${a} + ${b} = ${a + b}.`,
      `Bước 3: Số thứ ba là: ${total} - ${a + b} = ${c}.`,
    ];

    if (useInput) {
      return {
        id: uid('g4_t6_avg2_in', rng),
        grade: 4,
        topic: 6,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, ['Trung bình cộng', 'số thứ ba']),
        answerType: 'number_input',
        correctAnswer: String(c),
        kidExplanationSteps: steps,
        hintText: 'Tính Tổng của 3 số = Trung bình cộng × 3, sau đó trừ đi hai số đã biết.',
      };
    }

    return {
      id: uid('g4_t6_avg2_mc', rng),
      grade: 4,
      topic: 6,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, ['Trung bình cộng', 'số thứ ba']),
      answerType: 'multiple_choice',
      correctAnswer: String(c),
      options: buildNumericOptions4(rng, c, [avg, c + 3, Math.max(1, c - 3)], 1, 999, String),
      kidExplanationSteps: steps,
      hintText: 'Tổng của 3 số gấp 3 lần trung bình cộng.',
    };
  }

  // Advanced: 3rd number exceeds average of all 3 numbers by k
  // Guarantee (a + b + k) is even => M = (a + b + k) / 2 is exact integer, c = M + k!
  const a = randInt(rng, 16, 48);
  const b = randInt(rng, 18, 52);
  let k = randInt(rng, 4, 16);
  if ((a + b + k) % 2 !== 0) k += 1;
  const avg = (a + b + k) / 2;
  const c = avg + k;

  const promptText = `Số thứ nhất là ${a}, số thứ hai là ${b}. Số thứ ba LỚN HƠN trung bình cộng của cả ba số là ${k}. Tìm số thứ ba.`;
  const steps = [
    `Vẽ sơ đồ trung bình cộng: Hai lần trung bình cộng của cả 3 số bằng: ${a} + ${b} + ${k} = ${a + b + k}.`,
    `Trung bình cộng của cả 3 số là: ${a + b + k} : 2 = ${avg}.`,
    `Số thứ ba là: ${avg} + ${k} = ${c}.`,
    `Kiểm tra lại: (${a} + ${b} + ${c}) : 3 = ${a + b + c} : 3 = ${avg}, và ${c} - ${avg} = ${k} (đúng!).`,
  ];

  if (useInput) {
    return {
      id: uid('g4_t6_avg3_in', rng),
      grade: 4,
      topic: 6,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, ['LỚN HƠN', 'trung bình cộng', 'số thứ ba']),
      answerType: 'number_input',
      correctAnswer: String(c),
      kidExplanationSteps: steps,
      hintText: 'Trung bình cộng của 3 số = (số thứ nhất + số thứ hai + phần hơn k) : 2.',
    };
  }

  return {
    id: uid('g4_t6_avg3_mc', rng),
    grade: 4,
    topic: 6,
    semester: options.semester,
    level: options.level,
    promptText,
    highlightKeywords: kw4(options, ['LỚN HƠN', 'trung bình cộng', 'số thứ ba']),
    answerType: 'multiple_choice',
    correctAnswer: String(c),
    options: buildNumericOptions4(rng, c, [avg, Math.floor((a + b) / 2) + k, c + k], 1, 999, String),
    kidExplanationSteps: steps,
    hintText: 'Tính trung bình cộng của 3 số trước: (${a} + ${b} + ${k}) : 2, rồi cộng thêm ${k}.'
      .replace('${a}', String(a))
      .replace('${b}', String(b))
      .replace('${k}', String(k)),
  };
}

/** Variant 4: Unitary method (Rút về đơn vị, b % a === 0) */
function genUnitaryMethod(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const a = randInt(rng, 3, 9);
  const unitVal = randInt(rng, 6, options.level === 'truong' ? 18 : 35);
  const b = a * unitVal;
  let c = randInt(rng, 4, 12);
  while (c === a) c = randInt(rng, 4, 12);
  const ans = c * unitVal;

  const promptText = `Có ${a} thùng đựng đều nhau tất cả ${formatViNumber(b)} quyển vở. Hỏi ${c} thùng như thế đựng được bao nhiêu quyển vở?`;
  const steps = [
    `Bước 1 (Rút về đơn vị): Số quyển vở trong 1 thùng là: ${formatViNumber(b)} : ${a} = ${unitVal} (quyển).`,
    `Bước 2: Số quyển vở trong ${c} thùng là: ${unitVal} × ${c} = ${formatViNumber(ans)} (quyển).`,
  ];

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);
  if (useInput) {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return {
      id: uid('g4_t6_unit_in', rng),
      grade: 4,
      topic: 6,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, [`${a} thùng`, `${c} thùng`]),
      answerType,
      correctAnswer: String(ans),
      unit: answerType === 'number_with_unit' ? 'quyển' : undefined,
      kidExplanationSteps: steps,
      hintText: 'Tính số quyển vở trong 1 thùng trước rồi nhân với số thùng cần tìm.',
    };
  }

  const correctStr = `${formatViNumber(ans)} quyển`;
  return {
    id: uid('g4_t6_unit_mc', rng),
    grade: 4,
    topic: 6,
    semester: options.semester,
    level: options.level,
    promptText,
    highlightKeywords: kw4(options, [`${a} thùng`, `${c} thùng`]),
    answerType: 'multiple_choice',
    correctAnswer: correctStr,
    options: buildNumericOptions4(rng, ans, [ans + unitVal, Math.max(1, ans - unitVal), unitVal], 1, 99_999, (v) => `${formatViNumber(v)} quyển`),
    kidExplanationSteps: steps,
    hintText: `Chia ${formatViNumber(b)} cho ${a} để tìm giá trị 1 thùng, sau đó nhân với ${c}.`,
  };
}

/** Variant 5: Multi-step Fraction Word Problem (HK2 / all) */
function genFractionWordProblem(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const den = pick(rng, [4, 5, 6, 8, 9, 10]);
  const p = randInt(rng, 1, Math.max(1, Math.floor(den / 2)));
  const q = randInt(rng, 1, den - p - 1);
  const mult = randInt(rng, 5, 24);
  const total = den * mult;
  const soldMorning = p * mult;
  const soldAfternoon = q * mult;
  const remaining = total - soldMorning - soldAfternoon;

  // Pick simplified display for fractions when possible
  const g1 = gcd(p, den);
  const g2 = gcd(q, den);
  const f1Str = `${p / g1}/${den / g1}`;
  const f2Str = `${q / g2}/${den / g2}`;

  const promptText = `Một kho gạo có ${formatViNumber(total)} kg gạo. Buổi sáng xuất đi ${f1Str} số gạo, buổi chiều xuất thêm ${f2Str} số gạo ban đầu. Hỏi trong kho CÒN LẠI bao nhiêu kg gạo?`;
  const steps = [
    `Buổi sáng xuất đi: ${formatViNumber(total)} × ${f1Str} = ${formatViNumber(soldMorning)} (kg).`,
    `Buổi chiều xuất thêm: ${formatViNumber(total)} × ${f2Str} = ${formatViNumber(soldAfternoon)} (kg).`,
    `Số gạo CÒN LẠI trong kho là: ${formatViNumber(total)} - ${formatViNumber(soldMorning)} - ${formatViNumber(soldAfternoon)} = ${formatViNumber(remaining)} (kg).`,
  ];

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);
  if (useInput) {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return {
      id: uid('g4_t6_frac_in', rng),
      grade: 4,
      topic: 6,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, [f1Str, f2Str, 'CÒN LẠI']),
      answerType,
      correctAnswer: String(remaining),
      unit: answerType === 'number_with_unit' ? 'kg' : undefined,
      trapTag: 'phan_so_phan_con_lai',
      kidExplanationSteps: steps,
      hintText: 'Tính số kg gạo xuất đi cả hai buổi rồi lấy tổng ban đầu trừ đi.',
    };
  }

  const correctStr = `${formatViNumber(remaining)} kg`;
  return {
    id: uid('g4_t6_frac_mc', rng),
    grade: 4,
    topic: 6,
    semester: options.semester,
    level: options.level,
    promptText,
    highlightKeywords: kw4(options, [f1Str, f2Str, 'CÒN LẠI']),
    answerType: 'multiple_choice',
    correctAnswer: correctStr,
    options: buildNumericOptions4(
      rng,
      remaining,
      [soldMorning + soldAfternoon, total - soldMorning, remaining + mult],
      1,
      99_999,
      (v) => `${formatViNumber(v)} kg`,
    ),
    trapTag: 'phan_so_phan_con_lai',
    kidExplanationSteps: steps,
    hintText: 'Cẩn thận bẫy: Đề hỏi số gạo CÒN LẠI, không phải số gạo đã xuất đi!',
  };
}

export function generateTopic6Grade4(
  options: GeneratorOptions,
  rng: Rng,
  forceAnswerType?: ForceAnswerType4,
): Question {
  if (forceAnswerType === 'number_with_unit') {
    const builders =
      options.semester === 'hk1'
        ? [
            () => genSumDiffBasicOrPerim(rng, options, 'number_with_unit'),
            () => genHiddenDiffTransferTrap4(rng, options, 'number_with_unit'),
            () => genUnitaryMethod(rng, options, 'number_with_unit'),
          ]
        : [
            () => genSumDiffBasicOrPerim(rng, options, 'number_with_unit'),
            () => genHiddenDiffTransferTrap4(rng, options, 'number_with_unit'),
            () => genUnitaryMethod(rng, options, 'number_with_unit'),
            () => genFractionWordProblem(rng, options, 'number_with_unit'),
          ];
    return pick(rng, builders)();
  }

  const builders =
    options.semester === 'hk1'
      ? [
          () => genSumDiffBasicOrPerim(rng, options, forceAnswerType),
          () => genHiddenDiffTransferTrap4(rng, options, forceAnswerType),
          () => genAverageProblem(rng, options, forceAnswerType),
          () => genUnitaryMethod(rng, options, forceAnswerType),
        ]
      : [
          () => genSumDiffBasicOrPerim(rng, options, forceAnswerType),
          () => genHiddenDiffTransferTrap4(rng, options, forceAnswerType),
          () => genAverageProblem(rng, options, forceAnswerType),
          () => genUnitaryMethod(rng, options, forceAnswerType),
          () => genFractionWordProblem(rng, options, forceAnswerType),
        ];

  return pick(rng, builders)();
}
