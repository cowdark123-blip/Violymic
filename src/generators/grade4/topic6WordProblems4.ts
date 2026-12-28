import type { GeneratorOptions } from '../../contracts';
import type { Question } from '../../types';
import { gcd } from '../../utils/fraction';
import type { ContextSession } from '../contextBank';
import { pick, randInt, uid, type Rng } from '../rng';
import { formatViNumber } from '../vietnameseNumbers';
import {
  buildNumericOptions4,
  finalizeQuestion4,
  kw4,
  pickContextObject4,
  pickFamilyRole4,
  pickStudentName,
  pickTwoStudents,
  shouldUseInput4,
  type ForceAnswerType4,
} from './helpers4';

/** Template 1: Basic Sum-Difference with contextBank names, objects & 4 phrasings */
function genSumDiffBasic(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
  ctxSession?: ContextSession,
): Question {
  const [nameA, nameB] = pickTwoStudents(rng, ctxSession);
  const obj = pickContextObject4(rng, ctxSession);
  const unit = obj.classifier;
  const itemLabel = `${obj.classifier} ${obj.noun}`;

  const small = randInt(rng, 14, 65);
  const hieu = randInt(rng, 6, 36);
  const big = small + hieu;
  const tong = big + small;
  const askBig = rng() < 0.5;
  const ans = askBig ? big : small;
  const targetName = askBig ? nameA : nameB;

  const phrasings = [
    `Tổng số ${obj.noun} của ${nameA} và ${nameB} là ${tong} ${unit}. Biết ${nameA} có nhiều hơn ${nameB} ${hieu} ${unit}. Hỏi ${targetName} có bao nhiêu ${itemLabel}?`,
    `Hai bạn ${nameA} và ${nameB} sưu tầm được tất cả ${tong} ${itemLabel}. Số ${obj.noun} của ${nameA} hơn số ${obj.noun} của ${nameB} là ${hieu} ${unit}. Tính số ${obj.noun} của ${targetName}.`,
    `${nameA} và ${nameB} có tổng cộng ${tong} ${itemLabel}. Biết ${nameB} có ít hơn ${nameA} ${hieu} ${unit}. Hỏi ${targetName} có bao nhiêu ${itemLabel}?`,
    `Cả hai bạn ${nameA} và ${nameB} có ${tong} ${itemLabel}, trong đó ${nameA} nhiều hơn ${nameB} ${hieu} ${unit}. Tìm số ${obj.noun} của ${targetName}.`,
  ];
  const promptText = pick(rng, phrasings);

  const steps = askBig
    ? [
        `Đây là bài toán Tìm hai số khi biết Tổng (${tong}) và Hiệu (${hieu}).`,
        `Số lớn (${nameA}) = (Tổng + Hiệu) : 2 = (${tong} + ${hieu}) : 2 = ${big} (${unit}).`,
      ]
    : [
        `Đây là bài toán Tìm hai số khi biết Tổng (${tong}) và Hiệu (${hieu}).`,
        `Số bé (${nameB}) = (Tổng - Hiệu) : 2 = (${tong} - ${hieu}) : 2 = ${small} (${unit}).`,
      ];

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);
  if (useInput) {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return finalizeQuestion4(
      {
        id: uid('g4_t6_sdbas_in', rng),
        grade: 4,
        topic: 6,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, ['Tổng', 'nhiều hơn', 'ít hơn', targetName]),
        answerType,
        correctAnswer: String(ans),
        unit: answerType === 'number_with_unit' ? unit : undefined,
        kidExplanationSteps: steps,
        hintText: 'Số lớn = (Tổng + Hiệu) : 2; Số bé = (Tổng - Hiệu) : 2.',
      },
      'g4_t6_sumdiff_basic',
    );
  }

  const correctStr = `${ans} ${unit}`;
  return finalizeQuestion4(
    {
      id: uid('g4_t6_sdbas_mc', rng),
      grade: 4,
      topic: 6,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, ['Tổng', 'nhiều hơn', 'ít hơn', targetName]),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(rng, ans, [askBig ? small : big, tong - hieu, Math.floor(tong / 2)], 1, 999, (v) => `${v} ${unit}`),
      kidExplanationSteps: steps,
      hintText: 'Áp dụng công thức Tổng - Hiệu và kiểm tra kỹ đề hỏi bạn có nhiều hơn hay ít hơn.',
    },
    'g4_t6_sumdiff_basic',
  );
}

/** Template 2: Hidden Sum (Half-Perimeter) Sum-Difference */
function genSumDiffPerimeter(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const small = randInt(rng, 10, 32);
  const hieu = randInt(rng, 4, 18);
  const big = small + hieu;
  const halfSum = big + small;
  const perim = halfSum * 2;
  const askArea =
    options.semester !== 'hk1' && (options.level === 'tinh' || options.level === 'quoc_gia');
  const ans = askArea ? big * small : big;
  const unit = askArea ? 'm²' : 'm';

  const place = pick(rng, [
    'Một mảnh vườn hình chữ nhật',
    'Một sân chơi hình chữ nhật',
    'Một thửa ruộng hình chữ nhật',
    'Một hồ bơi hình chữ nhật',
  ]);
  const promptText = askArea
    ? `${place} có chu vi ${perim} m, chiều dài hơn chiều rộng ${hieu} m. Tính DIỆN TÍCH của hình chữ nhật đó.`
    : `${place} có chu vi ${perim} m, chiều dài hơn chiều rộng ${hieu} m. Tính CHIỀU DÀI của hình chữ nhật đó.`;

  const steps = askArea
    ? [
        `Bước 1: Tìm NỬA CHU VI (tổng chiều dài và chiều rộng): ${perim} : 2 = ${halfSum} (m).`,
        `Bước 2: Chiều dài = (${halfSum} + ${hieu}) : 2 = ${big} (m); Chiều rộng = ${halfSum} - ${big} = ${small} (m).`,
        `Bước 3: Diện tích = ${big} × ${small} = ${formatViNumber(ans)} (m²).`,
      ]
    : [
        `Bước 1: Nửa chu vi (tổng dài và rộng) là: ${perim} : 2 = ${halfSum} (m).`,
        `Bước 2: Chiều dài là: (${halfSum} + ${hieu}) : 2 = ${big} (m).`,
        'Cẩn thận bẫy: Phải chia đôi chu vi trước khi áp dụng công thức Tổng - Hiệu!',
      ];

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);
  if (useInput) {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return finalizeQuestion4(
      {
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
      },
      'g4_t6_sumdiff_perim',
    );
  }

  const wrongNoHalf = askArea
    ? ((perim + hieu) / 2) * ((perim - hieu) / 2)
    : Math.floor((perim + hieu) / 2);
  const correctStr = `${formatViNumber(ans)} ${unit}`;
  return finalizeQuestion4(
    {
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
    },
    'g4_t6_sumdiff_perim',
  );
}

/** Template 3: Hidden Difference Transfer Trap (chuyển k vật -> hiệu = 2k) */
export function genHiddenDiffTransferTrap4(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
  ctxSession?: ContextSession,
): Question {
  const half = randInt(rng, 25, 85);
  const k = randInt(rng, 4, Math.min(20, half - 8));
  const tong = half * 2;
  const hieu = 2 * k;
  const big = half + k;
  const small = half - k;
  const askBig = rng() < 0.6;
  const ans = askBig ? big : small;

  const obj = pickContextObject4(rng, ctxSession);
  const container = pick(rng, ['giá', 'thùng', 'giỏ', 'hộp', 'ngăn']);
  const unit = obj.classifier;
  const itemLabel = `${obj.classifier} ${obj.noun}`;

  const phrasings = [
    `Hai ${container} có tất cả ${tong} ${itemLabel}. Nếu chuyển ${k} ${unit} từ ${container} thứ nhất sang ${container} thứ hai thì hai ${container} có số ${obj.noun} BẰNG NHAU. Hỏi lúc đầu ${container} thứ ${askBig ? 'nhất' : 'hai'} có bao nhiêu ${itemLabel}?`,
    `Tổng số ${obj.noun} ở hai ${container} là ${tong} ${unit}. Khi chuyển ${k} ${unit} từ ${container} thứ nhất sang ${container} thứ hai, số ${obj.noun} ở hai ${container} trở nên BẰNG NHAU. Tính số ${obj.noun} lúc đầu của ${container} thứ ${askBig ? 'nhất' : 'hai'}.`,
    `Có ${tong} ${itemLabel} xếp trong hai ${container}. Nếu bớt ${k} ${unit} ở ${container} thứ nhất chuyển sang ${container} thứ hai thì hai ${container} bằng nhau. Hỏi ban đầu ${container} thứ ${askBig ? 'nhất' : 'hai'} có bao nhiêu ${itemLabel}?`,
  ];
  const promptText = pick(rng, phrasings);

  const steps = [
    `Khi chuyển ${k} ${unit} từ ${container} thứ nhất sang ${container} thứ hai thì ${container} thứ nhất giảm ${k}, ${container} thứ hai tăng ${k} nên hai ${container} bằng nhau.`,
    `Do đó lúc đầu ${container} thứ nhất nhiều hơn ${container} thứ hai là: ${k} × 2 = ${hieu} (${unit}).`,
    `Cách nhanh: Sau khi chuyển mỗi ${container} có ${tong} : 2 = ${half} (${unit}).`,
    askBig
      ? `Lúc đầu ${container} thứ nhất có: ${half} + ${k} = ${big} (${unit}).`
      : `Lúc đầu ${container} thứ hai có: ${half} - ${k} = ${small} (${unit}).`,
  ];

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);
  if (useInput) {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return finalizeQuestion4(
      {
        id: uid('g4_t6_xfer_in', rng),
        grade: 4,
        topic: 6,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, [`chuyển ${k}`, 'BẰNG NHAU', 'lúc đầu', 'ban đầu']),
        answerType,
        correctAnswer: String(ans),
        unit: answerType === 'number_with_unit' ? unit : undefined,
        trapTag: 'an_hieu_chuyen_do_vat',
        kidExplanationSteps: steps,
        hintText: `Cẩn thận bẫy! Chuyển ${k} ${unit} thì bằng nhau nghĩa là hiệu ban đầu là 2 × ${k} = ${hieu} ${unit}!`,
      },
      'g4_t6_sumdiff_transfer',
    );
  }

  const wrongHalfDiff = askBig ? Math.floor((tong + k) / 2) : Math.floor((tong - k) / 2);
  const correctStr = `${ans} ${unit}`;
  return finalizeQuestion4(
    {
      id: uid('g4_t6_xfer_mc', rng),
      grade: 4,
      topic: 6,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, [`chuyển ${k}`, 'BẰNG NHAU', 'lúc đầu', 'ban đầu']),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(rng, ans, [askBig ? small : big, wrongHalfDiff, half], 1, 999, (v) => `${v} ${unit}`),
      trapTag: 'an_hieu_chuyen_do_vat',
      kidExplanationSteps: steps,
      hintText: `Tìm số ${obj.noun} mỗi ${container} khi bằng nhau (Tổng : 2), rồi cộng hoặc trừ ${k}!`,
    },
    'g4_t6_sumdiff_transfer',
  );
}

/** Template 4: Age after k years (with FAMILY_ROLES) OR 2 consecutive even/odd numbers given sum */
function genSumDiffAgeOrParity(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
  ctxSession?: ContextSession,
): Question {
  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);
  const isAge = forceAnswerType === 'number_with_unit' || rng() < 0.55;

  if (isAge) {
    const child = pickStudentName(rng, ctxSession);
    const elder = pick(rng, ['bố', 'mẹ', 'chú', 'cô']);
    const childNow = randInt(rng, 8, 12);
    const diff = randInt(rng, 24, 34);
    const elderNow = childNow + diff;
    const kYears = randInt(rng, 2, 6);
    const sumAfter = elderNow + childNow + 2 * kYears;
    const askChild = rng() < 0.65;
    const ans = askChild ? childNow : elderNow;

    const promptText = `Hiện nay ${elder} hơn ${child} ${diff} tuổi. Biết ${kYears} năm nữa tổng số tuổi của ${elder} và ${child} là ${sumAfter} tuổi. Hỏi HIỆN NAY ${askChild ? child : elder} bao nhiêu tuổi?`;
    const steps = [
      `Sau ${kYears} năm, mỗi người tăng thêm ${kYears} tuổi nên tổng tuổi tăng thêm ${kYears} × 2 = ${2 * kYears} tuổi.`,
      `Tổng số tuổi hiện nay là: ${sumAfter} - ${2 * kYears} = ${elderNow + childNow} (tuổi).`,
      askChild
        ? `Tuổi ${child} hiện nay là: (${elderNow + childNow} - ${diff}) : 2 = ${childNow} (tuổi).`
        : `Tuổi ${elder} hiện nay là: (${elderNow + childNow} + ${diff}) : 2 = ${elderNow} (tuổi).`,
    ];

    if (useInput) {
      const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
      return finalizeQuestion4(
        {
          id: uid('g4_t6_age_in', rng),
          grade: 4,
          topic: 6,
          semester: options.semester,
          level: options.level,
          promptText,
          highlightKeywords: kw4(options, [`${kYears} năm nữa`, 'HIỆN NAY']),
          answerType,
          correctAnswer: String(ans),
          unit: answerType === 'number_with_unit' ? 'tuổi' : undefined,
          trapTag: 'tuoi_khong_doi',
          kidExplanationSteps: steps,
          hintText: `Trừ đi ${kYears} × 2 để tìm tổng số tuổi hiện nay, rồi giải bài toán Tổng - Hiệu.`,
        },
        'g4_t6_sumdiff_age_parity',
      );
    }

    const correctStr = `${ans} tuổi`;
    return finalizeQuestion4(
      {
        id: uid('g4_t6_age_mc', rng),
        grade: 4,
        topic: 6,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, [`${kYears} năm nữa`, 'HIỆN NAY']),
        answerType: 'multiple_choice',
        correctAnswer: correctStr,
        options: buildNumericOptions4(rng, ans, [ans + kYears, ans + 2, Math.max(1, ans - 2)], 1, 90, (v) => `${v} tuổi`),
        trapTag: 'tuoi_khong_doi',
        kidExplanationSteps: steps,
        hintText: 'Hiệu số tuổi không đổi, còn mỗi năm tổng tuổi hai người tăng thêm 2 tuổi.',
      },
      'g4_t6_sumdiff_age_parity',
    );
  }

  // 2 consecutive even or odd numbers given sum (hidden diff = 2!)
  const isEven = rng() < 0.5;
  const base = randInt(rng, 12, 85) * 2 + (isEven ? 0 : 1);
  const next = base + 2;
  const sum = base + next;
  const askBig = rng() < 0.5;
  const ans = askBig ? next : base;
  const kindWord = isEven ? 'chẵn' : 'lẻ';

  const promptText = `Tổng của hai số ${kindWord} liên tiếp bằng ${sum}. Tìm số ${askBig ? 'LỚN' : 'BÉ'} hơn trong hai số đó.`;
  const steps = [
    `Hai số ${kindWord} liên tiếp luôn hơn kém nhau 2 đơn vị (Hiệu = 2).`,
    askBig
      ? `Số lớn là: (${sum} + 2) : 2 = ${next}.`
      : `Số bé là: (${sum} - 2) : 2 = ${base}.`,
  ];

  if (useInput) {
    return finalizeQuestion4(
      {
        id: uid('g4_t6_par_in', rng),
        grade: 4,
        topic: 6,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, [`hai số ${kindWord} liên tiếp`, askBig ? 'LỚN' : 'BÉ']),
        answerType: 'number_input',
        correctAnswer: String(ans),
        kidExplanationSteps: steps,
        hintText: `Hai số ${kindWord} liên tiếp có hiệu bằng 2!`,
      },
      'g4_t6_sumdiff_age_parity',
    );
  }

  return finalizeQuestion4(
    {
      id: uid('g4_t6_par_mc', rng),
      grade: 4,
      topic: 6,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, [`hai số ${kindWord} liên tiếp`, askBig ? 'LỚN' : 'BÉ']),
      answerType: 'multiple_choice',
      correctAnswer: String(ans),
      options: buildNumericOptions4(rng, ans, [askBig ? base : next, ans + 2, Math.max(1, ans - 2)], 1, 500, String),
      kidExplanationSteps: steps,
      hintText: `Hiệu của hai số ${kindWord} liên tiếp là 2.`,
    },
    'g4_t6_sumdiff_age_parity',
  );
}

/** Template 5: Average (Basic & Missing Value with diverse everyday contexts) */
function genAverageBasicMissing(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
  ctxSession?: ContextSession,
): Question {
  const isMissing = rng() < 0.55;
  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);

  if (!isMissing) {
    const avg = randInt(rng, 18, 65);
    const d1 = randInt(rng, 3, 12);
    const d2 = randInt(rng, 2, 10);
    const nums = [avg - d1, avg + d2, avg + d1 - d2];
    const sum = nums.reduce((a, b) => a + b, 0);
    const obj = pickContextObject4(rng, ctxSession);
    const promptText =
      rng() < 0.5
        ? `Tìm trung bình cộng của ba số: ${nums.join(', ')}.`
        : `Ba bạn góp được lần lượt ${nums[0]}, ${nums[1]} và ${nums[2]} ${obj.classifier} ${obj.noun}. Hỏi trung bình mỗi bạn góp được bao nhiêu ${obj.classifier} ${obj.noun}?`;
    const hasUnit = promptText.includes('Ba bạn');
    const steps = [
      `Tính tổng của 3 số: ${nums.join(' + ')} = ${sum}.`,
      `Trung bình cộng là: ${sum} : 3 = ${avg}.`,
    ];

    if (useInput) {
      const answerType =
        hasUnit && forceAnswerType !== 'number_input' ? 'number_with_unit' : 'number_input';
      return finalizeQuestion4(
        {
          id: uid('g4_t6_avg1_in', rng),
          grade: 4,
          topic: 6,
          semester: options.semester,
          level: options.level,
          promptText,
          highlightKeywords: kw4(options, ['trung bình']),
          answerType,
          correctAnswer: String(avg),
          unit: answerType === 'number_with_unit' ? obj.classifier : undefined,
          kidExplanationSteps: steps,
          hintText: 'Cộng cả 3 số lại rồi chia cho 3.',
        },
        'g4_t6_avg_basic_missing',
      );
    }

    const fmt = hasUnit ? (v: number) => `${v} ${obj.classifier}` : String;
    return finalizeQuestion4(
      {
        id: uid('g4_t6_avg1_mc', rng),
        grade: 4,
        topic: 6,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, ['trung bình']),
        answerType: 'multiple_choice',
        correctAnswer: fmt(avg),
        options: buildNumericOptions4(rng, avg, [avg + 2, avg - 2, sum], 1, 999, fmt),
        kidExplanationSteps: steps,
        hintText: 'Trung bình cộng = Tổng các số : Số các số hạng.',
      },
      'g4_t6_avg_basic_missing',
    );
  }

  const avg = randInt(rng, 26, 58);
  const a = randInt(rng, 14, avg + 6);
  const b = randInt(rng, 14, avg + 6);
  const c = avg * 3 - a - b;
  const safeAvg = c > 2 ? avg : 30;
  const sa = c > 2 ? a : 24;
  const sb = c > 2 ? b : 28;
  const sc = c > 2 ? c : 38;
  const total = safeAvg * 3;

  const promptText = `Trung bình cộng của ba số là ${safeAvg}. Biết số thứ nhất là ${sa} và số thứ hai là ${sb}. Tìm số thứ ba.`;
  const steps = [
    `Bước 1: Tổng của cả ba số là: ${safeAvg} × 3 = ${total}.`,
    `Bước 2: Tổng hai số đã biết là: ${sa} + ${sb} = ${sa + sb}.`,
    `Bước 3: Số thứ ba là: ${total} - ${sa + sb} = ${sc}.`,
  ];

  if (useInput) {
    return finalizeQuestion4(
      {
        id: uid('g4_t6_avg2_in', rng),
        grade: 4,
        topic: 6,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, ['Trung bình cộng', 'số thứ ba']),
        answerType: 'number_input',
        correctAnswer: String(sc),
        kidExplanationSteps: steps,
        hintText: 'Tính Tổng của 3 số = Trung bình cộng × 3, sau đó trừ đi hai số đã biết.',
      },
      'g4_t6_avg_basic_missing',
    );
  }

  return finalizeQuestion4(
    {
      id: uid('g4_t6_avg2_mc', rng),
      grade: 4,
      topic: 6,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, ['Trung bình cộng', 'số thứ ba']),
      answerType: 'multiple_choice',
      correctAnswer: String(sc),
      options: buildNumericOptions4(rng, sc, [safeAvg, sc + 3, Math.max(1, sc - 3)], 1, 999, String),
      kidExplanationSteps: steps,
      hintText: 'Tổng của 3 số gấp 3 lần trung bình cộng.',
    },
    'g4_t6_avg_basic_missing',
  );
}

/** Template 6: Average — 3rd exceeds/below average by k, OR average of arithmetic sequence */
function genAverageExceedOrSeq(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);
  const mode =
    options.level === 'truong'
      ? 'seq_avg'
      : pick(rng, ['exceed', 'below', 'seq_avg'] as const);

  if (mode === 'seq_avg') {
    const first = randInt(rng, 10, 35);
    const d = pick(rng, [2, 3, 4, 5]);
    const count = pick(rng, [5, 7, 9]);
    const last = first + (count - 1) * d;
    const avg = (first + last) / 2;
    const seqTerms = [first, first + d, first + 2 * d];

    const promptText = `Tìm trung bình cộng của dãy số cách đều sau: ${seqTerms.join('; ')}; ...; ${last}.`;
    const steps = [
      'Với dãy số cách đều, trung bình cộng luôn bằng trung bình cộng của số đầu và số cuối.',
      `Trung bình cộng = (${first} + ${last}) : 2 = ${first + last} : 2 = ${avg}.`,
    ];

    if (useInput) {
      return finalizeQuestion4(
        {
          id: uid('g4_t6_avgsq_in', rng),
          grade: 4,
          topic: 6,
          semester: options.semester,
          level: options.level,
          promptText,
          highlightKeywords: kw4(options, ['trung bình cộng', 'dãy số cách đều']),
          answerType: 'number_input',
          correctAnswer: String(avg),
          kidExplanationSteps: steps,
          hintText: 'Mẹo nhanh: Trung bình cộng của dãy số cách đều = (Số đầu + Số cuối) : 2.',
        },
        'g4_t6_avg_exceed_seq',
      );
    }

    return finalizeQuestion4(
      {
        id: uid('g4_t6_avgsq_mc', rng),
        grade: 4,
        topic: 6,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, ['trung bình cộng', 'dãy số cách đều']),
        answerType: 'multiple_choice',
        correctAnswer: String(avg),
        options: buildNumericOptions4(rng, avg, [avg + d, Math.max(1, avg - d), first + last], 1, 999, String),
        kidExplanationSteps: steps,
        hintText: 'Lấy (Số đầu + Số cuối) chia cho 2.',
      },
      'g4_t6_avg_exceed_seq',
    );
  }

  if (mode === 'exceed') {
    const a = randInt(rng, 16, 48);
    const b = randInt(rng, 18, 52);
    let k = randInt(rng, 4, 16);
    if ((a + b + k) % 2 !== 0) k += 1;
    const avg = (a + b + k) / 2;
    const c = avg + k;

    const promptText = `Số thứ nhất là ${a}, số thứ hai là ${b}. Số thứ ba LỚN HƠN trung bình cộng của cả ba số là ${k}. Tìm số thứ ba.`;
    const steps = [
      `Hai lần trung bình cộng của cả 3 số bằng: ${a} + ${b} + ${k} = ${a + b + k}.`,
      `Trung bình cộng của cả 3 số là: ${a + b + k} : 2 = ${avg}.`,
      `Số thứ ba là: ${avg} + ${k} = ${c}.`,
    ];

    if (useInput) {
      return finalizeQuestion4(
        {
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
        },
        'g4_t6_avg_exceed_seq',
      );
    }

    return finalizeQuestion4(
      {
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
        hintText: `Tính trung bình cộng của 3 số trước: (${a} + ${b} + ${k}) : 2, rồi cộng thêm ${k}.`,
      },
      'g4_t6_avg_exceed_seq',
    );
  }

  // Below average by k: avg = (a + b - k) / 2, c = avg - k > 0
  const a = randInt(rng, 24, 56);
  const b = randInt(rng, 26, 58);
  let k = randInt(rng, 4, 14);
  if ((a + b - k) % 2 !== 0) k += 1;
  const avg = (a + b - k) / 2;
  const c = avg - k;

  const promptText = `Số thứ nhất là ${a}, số thứ hai là ${b}. Số thứ ba BÉ HƠN trung bình cộng của cả ba số là ${k}. Tìm số thứ ba.`;
  const steps = [
    `Hai lần trung bình cộng của cả 3 số bằng: ${a} + ${b} - ${k} = ${a + b - k}.`,
    `Trung bình cộng của cả 3 số là: ${a + b - k} : 2 = ${avg}.`,
    `Số thứ ba là: ${avg} - ${k} = ${c}.`,
  ];

  if (useInput) {
    return finalizeQuestion4(
      {
        id: uid('g4_t6_avg4_in', rng),
        grade: 4,
        topic: 6,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, ['BÉ HƠN', 'trung bình cộng', 'số thứ ba']),
        answerType: 'number_input',
        correctAnswer: String(c),
        kidExplanationSteps: steps,
        hintText: 'Trung bình cộng của 3 số = (số thứ nhất + số thứ hai - phần kém k) : 2.',
      },
      'g4_t6_avg_exceed_seq',
    );
  }

  return finalizeQuestion4(
    {
      id: uid('g4_t6_avg4_mc', rng),
      grade: 4,
      topic: 6,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, ['BÉ HƠN', 'trung bình cộng', 'số thứ ba']),
      answerType: 'multiple_choice',
      correctAnswer: String(c),
      options: buildNumericOptions4(rng, c, [avg, Math.max(1, c - k), c + 2], 1, 999, String),
      kidExplanationSteps: steps,
      hintText: `Tính trung bình cộng = (${a} + ${b} - ${k}) : 2, rồi trừ đi ${k}.`,
    },
    'g4_t6_avg_exceed_seq',
  );
}

/** Template 7: Unitary Method across 4 domains (money, mass, distance, yield) — HK1 strictly 1-digit ×/: */
function genUnitaryDiverse(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
  ctxSession?: ContextSession,
): Question {
  const isHk1 = options.semester === 'hk1';
  const a = randInt(rng, 3, 8);
  const maxC = isHk1 ? 9 : 12;
  let c = randInt(rng, 4, maxC);
  while (c === a) c = randInt(rng, 4, maxC);

  const student = pickStudentName(rng, ctxSession);
  const domain = pick(rng, ['money', 'mass', 'distance', 'yield'] as const);
  let unitVal = 0;
  let b = 0;
  let ans = 0;
  let unit = '';
  let promptText = '';
  let steps: string[] = [];

  if (domain === 'money') {
    unitVal = randInt(rng, 5, 18) * 1_000;
    b = a * unitVal;
    ans = c * unitVal;
    unit = 'đồng';
    const item = pick(rng, ['quyển vở', 'chiếc bút máy', 'quyển truyện tranh']);
    promptText = `Bạn ${student} mua ${a} ${item} cùng loại hết ${formatViNumber(b)} đồng. Hỏi mua ${c} ${item} như thế hết bao nhiêu tiền?`;
    steps = [
      `Bước 1: Giá tiền 1 ${item} là: ${formatViNumber(b)} : ${a} = ${formatViNumber(unitVal)} (đồng).`,
      `Bước 2: Giá tiền ${c} ${item} là: ${formatViNumber(unitVal)} × ${c} = ${formatViNumber(ans)} (đồng).`,
    ];
  } else if (domain === 'mass') {
    unitVal = randInt(rng, 8, 35);
    b = a * unitVal;
    ans = c * unitVal;
    unit = 'kg';
    const item = pick(rng, ['bao gạo', 'thùng cam', 'bao khoai tây']);
    promptText = `Có ${a} ${item} cân nặng đều nhau tất cả ${formatViNumber(b)} kg. Hỏi ${c} ${item} như thế cân nặng bao nhiêu kg?`;
    steps = [
      `Bước 1: Cân nặng của 1 ${item} là: ${formatViNumber(b)} : ${a} = ${unitVal} (kg).`,
      `Bước 2: Cân nặng của ${c} ${item} là: ${unitVal} × ${c} = ${formatViNumber(ans)} (kg).`,
    ];
  } else if (domain === 'distance') {
    unitVal = randInt(rng, 35, 65);
    b = a * unitVal;
    ans = c * unitVal;
    unit = 'km';
    const vehicle = pick(rng, ['Một ô tô', 'Một đoàn tàu', 'Một xe khách']);
    promptText = `${vehicle} đi đều trong ${a} giờ được quãng đường dài ${formatViNumber(b)} km. Hỏi trong ${c} giờ, phương tiện đó đi được bao nhiêu km?`;
    steps = [
      `Bước 1: Trong 1 giờ đi được: ${formatViNumber(b)} : ${a} = ${unitVal} (km).`,
      `Bước 2: Trong ${c} giờ đi được: ${unitVal} × ${c} = ${formatViNumber(ans)} (km).`,
    ];
  } else {
    unitVal = randInt(rng, 6, 28);
    b = a * unitVal;
    ans = c * unitVal;
    unit = 'cây';
    promptText = `Có ${a} tổ học sinh trồng được đều nhau tất cả ${formatViNumber(b)} cây xanh. Hỏi ${c} tổ như thế trồng được bao nhiêu cây xanh?`;
    steps = [
      `Bước 1: Mỗi tổ trồng được: ${formatViNumber(b)} : ${a} = ${unitVal} (cây).`,
      `Bước 2: ${c} tổ trồng được: ${unitVal} × ${c} = ${formatViNumber(ans)} (cây).`,
    ];
  }

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);
  if (useInput) {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return finalizeQuestion4(
      {
        id: uid('g4_t6_unit_in', rng),
        grade: 4,
        topic: 6,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, [`${a}`, `${c}`]),
        answerType,
        correctAnswer: String(ans),
        unit: answerType === 'number_with_unit' ? unit : undefined,
        kidExplanationSteps: steps,
        hintText: `Rút về đơn vị: chia ${formatViNumber(b)} cho ${a} để tìm giá trị 1 phần, rồi nhân với ${c}.`,
      },
      'g4_t6_unitary_diverse',
    );
  }

  const correctStr = `${formatViNumber(ans)} ${unit}`;
  return finalizeQuestion4(
    {
      id: uid('g4_t6_unit_mc', rng),
      grade: 4,
      topic: 6,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, [`${a}`, `${c}`]),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(rng, ans, [ans + unitVal, Math.max(1, ans - unitVal), unitVal], 1, 999_999, (v) => `${formatViNumber(v)} ${unit}`),
      kidExplanationSteps: steps,
      hintText: `Chia cho ${a} để tìm 1 phần rồi nhân với ${c}.`,
    },
    'g4_t6_unitary_diverse',
  );
}

/** Template 8: 2-step shopping change problem (HK1 strictly 1-digit quantity!) */
function genShoppingChange(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
  ctxSession?: ContextSession,
): Question {
  const buyer = rng() < 0.6 ? `Bạn ${pickStudentName(rng, ctxSession)}` : pickFamilyRole4(rng, ctxSession);
  const qty = randInt(rng, 3, 8);
  const price = randInt(rng, 4, 15) * 1_000;
  const cost = qty * price;
  const paid = cost < 50_000 ? 50_000 : cost < 100_000 ? 100_000 : 200_000;
  const change = paid - cost;

  const item = pick(rng, ['quyển vở', 'hộp bút màu', 'chiếc bánh ngọt', 'quyển truyện', 'gói kẹo']);
  const promptText = `${buyer} mua ${qty} ${item}, mỗi cái giá ${formatViNumber(price)} đồng. Khi thanh toán đưa tờ ${formatViNumber(paid)} đồng thì được trả lại bao nhiêu tiền?`;
  const steps = [
    `Bước 1: Tính tổng tiền mua ${qty} ${item}: ${formatViNumber(price)} × ${qty} = ${formatViNumber(cost)} (đồng).`,
    `Bước 2: Số tiền được trả lại là: ${formatViNumber(paid)} - ${formatViNumber(cost)} = ${formatViNumber(change)} (đồng).`,
  ];

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);
  if (useInput) {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return finalizeQuestion4(
      {
        id: uid('g4_t6_shop_in', rng),
        grade: 4,
        topic: 6,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, [`${qty}`, 'trả lại']),
        answerType,
        correctAnswer: String(change),
        unit: answerType === 'number_with_unit' ? 'đồng' : undefined,
        kidExplanationSteps: steps,
        hintText: 'Tính tổng tiền phải trả trước, rồi lấy số tiền đã đưa trừ đi tổng tiền mua hàng.',
      },
      'g4_t6_shopping_change',
    );
  }

  const correctStr = `${formatViNumber(change)} đồng`;
  return finalizeQuestion4(
    {
      id: uid('g4_t6_shop_mc', rng),
      grade: 4,
      topic: 6,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, [`${qty}`, 'trả lại']),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(rng, change, [cost, change + 5_000, Math.max(1_000, change - 5_000)], 1_000, 200_000, (v) => `${formatViNumber(v)} đồng`),
      kidExplanationSteps: steps,
      hintText: 'Nhân đơn giá với số lượng rồi lấy tiền đưa trừ đi.',
    },
    'g4_t6_shopping_change',
  );
}

/** Template 9: 3-step comparison word problem (3 classes / 3 days -> total or average) */
function genThreeStepCompare(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
  ctxSession?: ContextSession,
): Question {
  const obj = pickContextObject4(rng, ctxSession);
  const a = randInt(rng, 22, 55);
  const d1 = randInt(rng, 5, 18);
  const b = a + d1;
  const d2 = randInt(rng, 3, Math.min(15, b - 10));
  const c = b - d2;
  const total = a + b + c;
  const unit = obj.classifier;
  const itemLabel = `${obj.classifier} ${obj.noun}`;

  const promptText = `Lớp 4A quyên góp được ${a} ${itemLabel}. Lớp 4B quyên góp được nhiều hơn lớp 4A là ${d1} ${unit}. Lớp 4C quyên góp được ít hơn lớp 4B là ${d2} ${unit}. Hỏi cả ba lớp quyên góp được tất cả bao nhiêu ${itemLabel}?`;
  const steps = [
    `Số ${obj.noun} của lớp 4B là: ${a} + ${d1} = ${b} (${unit}).`,
    `Số ${obj.noun} của lớp 4C là: ${b} - ${d2} = ${c} (${unit}).`,
    `Tổng cả ba lớp quyên góp được là: ${a} + ${b} + ${c} = ${total} (${unit}).`,
  ];

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);
  if (useInput) {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return finalizeQuestion4(
      {
        id: uid('g4_t6_3step_in', rng),
        grade: 4,
        topic: 6,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, ['nhiều hơn', 'ít hơn', 'tất cả']),
        answerType,
        correctAnswer: String(total),
        unit: answerType === 'number_with_unit' ? unit : undefined,
        kidExplanationSteps: steps,
        hintText: 'Tìm lần lượt số lượng của lớp 4B, lớp 4C rồi cộng cả ba lớp lại.',
      },
      'g4_t6_three_step_cmp',
    );
  }

  const correctStr = `${total} ${unit}`;
  return finalizeQuestion4(
    {
      id: uid('g4_t6_3step_mc', rng),
      grade: 4,
      topic: 6,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, ['nhiều hơn', 'ít hơn', 'tất cả']),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(rng, total, [b + c, total + d2, Math.max(1, total - d1)], 1, 999, (v) => `${v} ${unit}`),
      kidExplanationSteps: steps,
      hintText: 'Tính riêng từng lớp 4B và 4C trước khi tính tổng.',
    },
    'g4_t6_three_step_cmp',
  );
}

/** Template 10: Multi-step Fraction Word Problem (HK2 / all) */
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

  const g1 = gcd(p, den);
  const g2 = gcd(q, den);
  const f1Str = `${p / g1}/${den / g1}`;
  const f2Str = `${q / g2}/${den / g2}`;

  const sc = pick(rng, [
    { container: 'Một kho gạo', unit: 'kg', item: 'gạo', verb: 'xuất đi' },
    { container: 'Một cuộn vải', unit: 'm', item: 'vải', verb: 'cắt bán' },
    { container: 'Một bể nước', unit: 'lít', item: 'nước', verb: 'dùng hết' },
    { container: 'Một thư viện', unit: 'quyển', item: 'sách', verb: 'cho mượn' },
  ]);

  const promptText = `${sc.container} có ${formatViNumber(total)} ${sc.unit} ${sc.item}. Buổi sáng ${sc.verb} ${f1Str} số ${sc.item}, buổi chiều ${sc.verb} thêm ${f2Str} số ${sc.item} ban đầu. Hỏi CÒN LẠI bao nhiêu ${sc.unit} ${sc.item}?`;
  const steps = [
    `Buổi sáng ${sc.verb}: ${formatViNumber(total)} × ${f1Str} = ${formatViNumber(soldMorning)} (${sc.unit}).`,
    `Buổi chiều ${sc.verb} thêm: ${formatViNumber(total)} × ${f2Str} = ${formatViNumber(soldAfternoon)} (${sc.unit}).`,
    `Số ${sc.item} CÒN LẠI là: ${formatViNumber(total)} - ${formatViNumber(soldMorning)} - ${formatViNumber(soldAfternoon)} = ${formatViNumber(remaining)} (${sc.unit}).`,
  ];

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);
  if (useInput) {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return finalizeQuestion4(
      {
        id: uid('g4_t6_frac_in', rng),
        grade: 4,
        topic: 6,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, [f1Str, f2Str, 'CÒN LẠI']),
        answerType,
        correctAnswer: String(remaining),
        unit: answerType === 'number_with_unit' ? sc.unit : undefined,
        trapTag: 'phan_so_phan_con_lai',
        kidExplanationSteps: steps,
        hintText: `Tính số ${sc.item} đã ${sc.verb} ở cả hai buổi rồi lấy tổng ban đầu trừ đi.`,
      },
      'g4_t6_frac_two_step',
    );
  }

  const correctStr = `${formatViNumber(remaining)} ${sc.unit}`;
  return finalizeQuestion4(
    {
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
        (v) => `${formatViNumber(v)} ${sc.unit}`,
      ),
      trapTag: 'phan_so_phan_con_lai',
      kidExplanationSteps: steps,
      hintText: 'Cẩn thận bẫy: Đề hỏi phần CÒN LẠI, không phải phần đã dùng/đã bán!',
    },
    'g4_t6_frac_two_step',
  );
}

export function getTopic6TemplateIds4(
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): string[] {
  const isHk1 = options.semester === 'hk1';
  if (forceAnswerType === 'number_with_unit') {
    const ids = [
      'g4_t6_sumdiff_basic',
      'g4_t6_sumdiff_transfer',
      'g4_t6_sumdiff_age_parity',
      'g4_t6_unitary_diverse',
      'g4_t6_shopping_change',
      'g4_t6_three_step_cmp',
    ];
    if (options.level !== 'truong') ids.push('g4_t6_sumdiff_perim');
    if (!isHk1) ids.push('g4_t6_frac_two_step');
    return ids;
  }

  const ids = [
    'g4_t6_sumdiff_basic',
    'g4_t6_sumdiff_transfer',
    'g4_t6_sumdiff_age_parity',
    'g4_t6_avg_basic_missing',
    'g4_t6_avg_exceed_seq',
    'g4_t6_unitary_diverse',
    'g4_t6_shopping_change',
    'g4_t6_three_step_cmp',
  ];
  if (options.level !== 'truong') ids.push('g4_t6_sumdiff_perim');
  if (!isHk1) ids.push('g4_t6_frac_two_step');
  return ids;
}

export function generateTopic6Grade4(
  options: GeneratorOptions,
  rng: Rng,
  forceAnswerType?: ForceAnswerType4,
  templateId?: string,
  ctxSession?: ContextSession,
): Question {
  const validIds = getTopic6TemplateIds4(options, forceAnswerType);
  const chosen = templateId && validIds.includes(templateId) ? templateId : pick(rng, validIds);

  switch (chosen) {
    case 'g4_t6_sumdiff_basic':
      return genSumDiffBasic(rng, options, forceAnswerType, ctxSession);
    case 'g4_t6_sumdiff_perim':
      return genSumDiffPerimeter(rng, options, forceAnswerType);
    case 'g4_t6_sumdiff_transfer':
      return genHiddenDiffTransferTrap4(rng, options, forceAnswerType, ctxSession);
    case 'g4_t6_sumdiff_age_parity':
      return genSumDiffAgeOrParity(rng, options, forceAnswerType, ctxSession);
    case 'g4_t6_avg_basic_missing':
      return genAverageBasicMissing(rng, options, forceAnswerType, ctxSession);
    case 'g4_t6_avg_exceed_seq':
      return genAverageExceedOrSeq(rng, options, forceAnswerType);
    case 'g4_t6_unitary_diverse':
      return genUnitaryDiverse(rng, options, forceAnswerType, ctxSession);
    case 'g4_t6_shopping_change':
      return genShoppingChange(rng, options, forceAnswerType, ctxSession);
    case 'g4_t6_three_step_cmp':
      return genThreeStepCompare(rng, options, forceAnswerType, ctxSession);
    case 'g4_t6_frac_two_step':
    default:
      return genFractionWordProblem(rng, options, forceAnswerType);
  }
}
