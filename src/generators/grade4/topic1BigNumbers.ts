import type { GeneratorOptions } from '../../contracts';
import type { Question } from '../../types';
import { pick, pickDistinct, randInt, shuffle, uid, type Rng } from '../rng';
import {
  capitalizeFirst,
  formatViNumber,
  numberToVietnameseLarge,
} from '../vietnameseNumbers';
import {
  buildNumericOptions4,
  buildStringOptions4,
  finalizeQuestion4,
  kw4,
  shouldUseInput4,
  type ForceAnswerType4,
} from './helpers4';

interface PlaceInfo {
  pow10: number;
  placeName: string;
  className: string;
}

const PLACE_TABLE: PlaceInfo[] = [
  { pow10: 1, placeName: 'hàng đơn vị', className: 'lớp đơn vị' },
  { pow10: 10, placeName: 'hàng chục', className: 'lớp đơn vị' },
  { pow10: 100, placeName: 'hàng trăm', className: 'lớp đơn vị' },
  { pow10: 1_000, placeName: 'hàng nghìn', className: 'lớp nghìn' },
  { pow10: 10_000, placeName: 'hàng chục nghìn', className: 'lớp nghìn' },
  { pow10: 100_000, placeName: 'hàng trăm nghìn', className: 'lớp nghìn' },
  { pow10: 1_000_000, placeName: 'hàng triệu', className: 'lớp triệu' },
  { pow10: 10_000_000, placeName: 'hàng chục triệu', className: 'lớp triệu' },
  { pow10: 100_000_000, placeName: 'hàng trăm triệu', className: 'lớp triệu' },
];

const REAL_LIFE_CONTEXTS_T1: ReadonlyArray<{
  lead: (words: string) => string;
  leadNum: (numStr: string) => string;
  unit: string;
  range: [number, number];
}> = [
  {
    lead: (w) => `Dân số một tỉnh được đọc là "${w}" người. Viết số dân đó bằng chữ số:`,
    leadNum: (s) => `Dân số một tỉnh là ${s} người. Cách đọc đúng của số ${s} là:`,
    unit: 'người',
    range: [320_000, 3_850_000],
  },
  {
    lead: (w) => `Sản lượng gạo thu hoạch của một huyện trong năm đạt "${w}" ki-lô-gam. Viết số đó:`,
    leadNum: (s) => `Sản lượng gạo của một hợp tác xã đạt ${s} kg. Số ${s} được đọc là:`,
    unit: 'kg',
    range: [105_000, 4_500_000],
  },
  {
    lead: (w) => `Một khu rừng bảo tồn có diện tích khoảng "${w}" mét vuông. Viết số đo diện tích đó:`,
    leadNum: (s) => `Diện tích một khu rừng là ${s} m². Cách đọc đúng của số ${s} là:`,
    unit: 'm²',
    range: [205_000, 8_400_000],
  },
  {
    lead: (w) => `Chiếc xe đạp thể thao có giá niêm yết là "${w}" đồng. Viết giá tiền chiếc xe đó:`,
    leadNum: (s) => `Một bộ sách giáo khoa và đồ dùng học tập có giá ${s} đồng. Số ${s} đọc là:`,
    unit: 'đồng',
    range: [125_000, 3_950_000],
  },
  {
    lead: (w) => `Một video bài giảng toán đạt "${w}" lượt xem. Viết số lượt xem đó bằng chữ số:`,
    leadNum: (s) => `Kênh học tập có ${s} lượt xem trong tháng. Cách đọc đúng của số ${s} là:`,
    unit: 'lượt xem',
    range: [102_000, 5_600_000],
  },
  {
    lead: (w) => `Quãng đường một máy bay bay trong tuần đạt "${w}" mét. Viết số đo quãng đường đó:`,
    leadNum: (s) => `Quãng đường bay ghi nhận được là ${s} m. Cách đọc đúng của số ${s} là:`,
    unit: 'm',
    range: [150_000, 6_200_000],
  },
];

function numberRangeForLevel(options: GeneratorOptions): [number, number] {
  if (options.level === 'truong') return [10_000, 999_999];
  if (options.level === 'huyen') return [100_000, 9_999_999];
  if (options.level === 'tinh') return [1_000_000, 99_999_999];
  return [10_000_000, 999_999_999];
}

function generateLargeWithZeros(rng: Rng, options: GeneratorOptions): number {
  const [minN, maxN] = numberRangeForLevel(options);
  if (rng() < 0.6) {
    const millions =
      options.level === 'truong' ? 0 : randInt(rng, 1, options.level === 'huyen' ? 9 : 95);
    const thousands = pick(rng, [
      0,
      randInt(rng, 1, 9),
      randInt(rng, 10, 99),
      randInt(rng, 101, 909),
    ]);
    const units = pick(rng, [
      0,
      randInt(rng, 1, 9),
      randInt(rng, 10, 99),
      randInt(rng, 101, 995),
    ]);
    const n = millions * 1_000_000 + thousands * 1_000 + units;
    if (n >= minN && n <= maxN) return n;
  }
  return randInt(rng, minN, maxN);
}

/** Template 1: Read / write large numbers up to millions */
function genReadWriteLarge(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const n = generateLargeWithZeros(rng, options);
  const words = capitalizeFirst(numberToVietnameseLarge(n));
  const useInput = shouldUseInput4(rng, forceAnswerType, 0.45);

  if (useInput) {
    const promptLead = pick(rng, [
      `Viết số tự nhiên tương ứng với cách đọc sau: "${words}".`,
      `Số tự nhiên đọc là "${words}" được viết là bao nhiêu?`,
      `Em hãy viết bằng chữ số số tự nhiên: "${words}".`,
    ]);
    return finalizeQuestion4(
      {
        id: uid('g4_t1_rw', rng),
        grade: 4,
        topic: 1,
        semester: options.semester,
        level: options.level,
        promptText: promptLead,
        highlightKeywords: kw4(options, ['Viết số', 'triệu', 'nghìn']),
        answerType: 'number_input',
        correctAnswer: String(n),
        kidExplanationSteps: [
          'Tách cách đọc theo từng lớp: lớp triệu, lớp nghìn và lớp đơn vị (mỗi lớp gồm 3 chữ số).',
          `Ghép lần lượt từng lớp ta được số: ${formatViNumber(n)}.`,
          'Kiểm tra lại bằng cách đọc xuôi từ trái sang phải để không sót chữ số 0 ở giữa.',
        ],
        hintText: 'Tách câu đọc thành 3 lớp: triệu – nghìn – đơn vị, mỗi lớp điền đủ 3 chữ số.',
      },
      'g4_t1_rw_standard',
    );
  }

  if (rng() < 0.5) {
    const distractors = [
      n + 1_000,
      Math.max(100, n - 1_000),
      n + 10_000,
      Math.floor(n / 10),
      n * 10 <= 999_999_999 ? n * 10 : n + 100,
      n + 100,
    ];
    const correctStr = formatViNumber(n);
    return finalizeQuestion4(
      {
        id: uid('g4_t1_rw_mc1', rng),
        grade: 4,
        topic: 1,
        semester: options.semester,
        level: options.level,
        promptText: `Số "${words}" được viết là:`,
        highlightKeywords: kw4(options, ['viết là', 'triệu', 'nghìn']),
        answerType: 'multiple_choice',
        correctAnswer: correctStr,
        options: buildNumericOptions4(rng, n, distractors, 100, 999_999_999, formatViNumber),
        kidExplanationSteps: [
          'Phân tích theo từng lớp: lớp triệu, lớp nghìn, lớp đơn vị.',
          'Mỗi lớp (trừ lớp cao nhất) phải viết đủ 3 chữ số.',
          `Vậy số cần viết là ${correctStr}.`,
        ],
        hintText: 'Chú ý các cụm "không trăm", "linh" biểu thị chữ số 0 ở các hàng tương ứng.',
      },
      'g4_t1_rw_standard',
    );
  }

  const altNums = new Set<number>([n]);
  const candidates: string[] = [];
  const deltas = [10, -10, 100, -100, 1_000, -1_000, 10_000, -10_000, 100_000];
  for (const d of shuffle(rng, deltas)) {
    const cand = n + d;
    if (cand >= 1_000 && cand <= 999_999_999 && !altNums.has(cand)) {
      altNums.add(cand);
      candidates.push(capitalizeFirst(numberToVietnameseLarge(cand)));
    }
    if (candidates.length >= 6) break;
  }

  return finalizeQuestion4(
    {
      id: uid('g4_t1_rw_mc2', rng),
      grade: 4,
      topic: 1,
      semester: options.semester,
      level: options.level,
      promptText: `Cách đọc đúng của số ${formatViNumber(n)} là:`,
      highlightKeywords: kw4(options, ['Cách đọc đúng']),
      answerType: 'multiple_choice',
      correctAnswer: words,
      options: buildStringOptions4(rng, words, candidates),
      kidExplanationSteps: [
        `Tách số ${formatViNumber(n)} thành các lớp (mỗi lớp 3 chữ số từ phải sang trái).`,
        'Đọc từng lớp từ trái sang phải kèm tên lớp (triệu, nghìn).',
        `Đọc đúng là: "${words}".`,
      ],
      hintText: 'Chia nhóm 3 chữ số từ phải sang trái rồi đọc lần lượt từng lớp.',
    },
    'g4_t1_rw_standard',
  );
}

/** Template 2: Real-life large number contexts (dân số, sản lượng gạo, quãng đường, diện tích, giá tiền, lượt xem) */
function genRealLifeLargeContext(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const ctx = pick(rng, REAL_LIFE_CONTEXTS_T1);
  const maxAllowed = options.level === 'truong' ? Math.min(ctx.range[1], 999_000) : ctx.range[1];
  const raw = randInt(rng, ctx.range[0], Math.max(ctx.range[0] + 10_000, maxAllowed));
  // Round to nearest 100 or 1000 so it reads naturally in real life
  const n = Math.floor(raw / 100) * 100 + pick(rng, [0, 50, 200, 500, 800]) % 1000;
  const words = capitalizeFirst(numberToVietnameseLarge(n));
  const useInput = shouldUseInput4(rng, forceAnswerType, 0.5);

  if (useInput) {
    return finalizeQuestion4(
      {
        id: uid('g4_t1_ctx_in', rng),
        grade: 4,
        topic: 1,
        semester: options.semester,
        level: options.level,
        promptText: ctx.lead(words),
        highlightKeywords: kw4(options, ['triệu', 'nghìn', ctx.unit]),
        answerType: 'number_input',
        correctAnswer: String(n),
        kidExplanationSteps: [
          `Tách cụm đọc "${words}" theo lớp triệu – lớp nghìn – lớp đơn vị.`,
          `Viết đúng từng lớp (đủ 3 chữ số mỗi lớp), ta được ${formatViNumber(n)}.`,
        ],
        hintText: 'Viết lần lượt từ lớp cao nhất đến lớp đơn vị, chú ý các chữ số 0 ở giữa.',
      },
      'g4_t1_rw_context',
    );
  }

  const altNums = new Set<number>([n]);
  const candidates: string[] = [];
  for (const d of shuffle(rng, [1_000, -1_000, 10_000, -10_000, 100, 100_000])) {
    const cand = n + d;
    if (cand >= 10_000 && cand <= 999_999_999 && !altNums.has(cand)) {
      altNums.add(cand);
      candidates.push(capitalizeFirst(numberToVietnameseLarge(cand)));
    }
    if (candidates.length >= 6) break;
  }

  return finalizeQuestion4(
    {
      id: uid('g4_t1_ctx_mc', rng),
      grade: 4,
      topic: 1,
      semester: options.semester,
      level: options.level,
      promptText: ctx.leadNum(formatViNumber(n)),
      highlightKeywords: kw4(options, ['Cách đọc đúng', formatViNumber(n)]),
      answerType: 'multiple_choice',
      correctAnswer: words,
      options: buildStringOptions4(rng, words, candidates),
      kidExplanationSteps: [
        `Tách số ${formatViNumber(n)} theo từng lớp 3 chữ số từ phải sang trái.`,
        `Đọc đúng là: "${words}".`,
      ],
      hintText: 'Đọc lần lượt từng lớp triệu, nghìn, đơn vị từ trái sang phải.',
    },
    'g4_t1_rw_context',
  );
}

/** Template 3: Place value & class (Trap: gia_tri_chu_so_hang_lop) */
export function genPlaceValueTrap4(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const numDigits =
    options.level === 'truong'
      ? randInt(rng, 5, 6)
      : options.level === 'huyen'
        ? randInt(rng, 6, 7)
        : randInt(rng, 7, 8);

  const pool = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const distinctDigits = pickDistinct(rng, pool, numDigits);
  if (rng() < 0.5 && numDigits >= 5) {
    distinctDigits[randInt(rng, 1, numDigits - 1)] = 0;
  }

  let n = 0;
  for (const d of distinctDigits) {
    n = n * 10 + d;
  }

  const validPos: number[] = [];
  for (let idx = 0; idx < distinctDigits.length; idx++) {
    const posFromRight = distinctDigits.length - 1 - idx;
    if (distinctDigits[idx] !== 0 && posFromRight >= 2) {
      validPos.push(posFromRight);
    }
  }
  const pos = pick(rng, validPos);
  const digit = distinctDigits[distinctDigits.length - 1 - pos];
  const info = PLACE_TABLE[pos];
  const value = digit * info.pow10;

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.45);
  const askClassAndPlace = !useInput && rng() < 0.35;

  if (askClassAndPlace) {
    const correctLabel = `${capitalizeFirst(info.placeName)}, ${info.className}`;
    const otherLabels = PLACE_TABLE.filter((p) => p.pow10 !== info.pow10).map(
      (p) => `${capitalizeFirst(p.placeName)}, ${p.className}`,
    );
    return finalizeQuestion4(
      {
        id: uid('g4_t1_place', rng),
        grade: 4,
        topic: 1,
        semester: options.semester,
        level: options.level,
        promptText: `Trong số ${formatViNumber(n)}, chữ số ${digit} thuộc hàng nào, lớp nào?`,
        highlightKeywords: kw4(options, ['chữ số', 'hàng nào', 'lớp nào']),
        answerType: 'multiple_choice',
        correctAnswer: correctLabel,
        options: buildStringOptions4(rng, correctLabel, shuffle(rng, otherLabels)),
        trapTag: 'gia_tri_chu_so_hang_lop',
        kidExplanationSteps: [
          `Đếm thứ tự các hàng từ phải sang trái trong số ${formatViNumber(n)}.`,
          `Chữ số ${digit} đứng ở vị trí thứ ${pos + 1} tính từ phải sang trái.`,
          `Do đó chữ số ${digit} thuộc ${info.placeName}, ${info.className}.`,
        ],
        hintText:
          'Lớp đơn vị (hàng 1–3), lớp nghìn (hàng 4–6), lớp triệu (hàng 7–9) tính từ phải sang trái.',
      },
      'g4_t1_place_value',
    );
  }

  if (useInput) {
    return finalizeQuestion4(
      {
        id: uid('g4_t1_val_in', rng),
        grade: 4,
        topic: 1,
        semester: options.semester,
        level: options.level,
        promptText: `Trong số ${formatViNumber(n)}, GIÁ TRỊ của chữ số ${digit} là bao nhiêu?`,
        highlightKeywords: kw4(options, ['GIÁ TRỊ', 'chữ số']),
        answerType: 'number_input',
        correctAnswer: String(value),
        trapTag: 'gia_tri_chu_so_hang_lop',
        kidExplanationSteps: [
          `Trong số ${formatViNumber(n)}, chữ số ${digit} nằm ở ${info.placeName} (${info.className}).`,
          `Giá trị của chữ số ${digit} là ${digit} × ${formatViNumber(info.pow10)} = ${formatViNumber(value)}.`,
          `Cẩn thận bẫy: Đề hỏi GIÁ TRỊ (là ${formatViNumber(value)}), không phải bản thân chữ số ${digit}!`,
        ],
        hintText: `Xác định xem chữ số ${digit} thuộc hàng nào rồi nhân với giá trị của hàng đó.`,
      },
      'g4_t1_place_value',
    );
  }

  const distractors = [
    digit,
    Math.max(1, Math.floor(value / 10)),
    value * 10 <= 999_999_999 ? value * 10 : Math.floor(value / 100),
    info.pow10,
  ];
  const correctStr = formatViNumber(value);
  return finalizeQuestion4(
    {
      id: uid('g4_t1_val_mc', rng),
      grade: 4,
      topic: 1,
      semester: options.semester,
      level: options.level,
      promptText: `Trong số ${formatViNumber(n)}, GIÁ TRỊ của chữ số ${digit} là:`,
      highlightKeywords: kw4(options, ['GIÁ TRỊ', 'chữ số']),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(rng, value, distractors, 1, 999_999_999, formatViNumber),
      trapTag: 'gia_tri_chu_so_hang_lop',
      kidExplanationSteps: [
        `Xác định vị trí: chữ số ${digit} nằm ở ${info.placeName} (${info.className}).`,
        `Giá trị của chữ số ${digit} là ${digit} × ${formatViNumber(info.pow10)} = ${correctStr}.`,
        `Tránh nhầm giữa tên chữ số (${digit}) với giá trị của nó (${correctStr}).`,
      ],
      hintText: `Thay tất cả các chữ số bên phải chữ số ${digit} bằng chữ số 0 để thấy ngay giá trị của nó.`,
    },
    'g4_t1_place_value',
  );
}

/** Template 4: Expanded form sum with missing zero places */
function genExpandedForm(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const maxExp = options.level === 'truong' ? 5 : options.level === 'huyen' ? 6 : 7;
  const topExp = randInt(rng, 4, maxExp);
  const chosenExps = [
    topExp,
    ...pickDistinct(
      rng,
      Array.from({ length: topExp }, (_, i) => i),
      randInt(rng, 2, 3),
    ),
  ].sort((a, b) => b - a);

  const terms: number[] = [];
  let total = 0;
  for (const e of chosenExps) {
    const d = randInt(rng, 1, 9);
    const val = d * 10 ** e;
    terms.push(val);
    total += val;
  }

  const expr = terms.map(formatViNumber).join(' + ');
  const useInput = shouldUseInput4(rng, forceAnswerType, 0.5);

  if (useInput) {
    return finalizeQuestion4(
      {
        id: uid('g4_t1_exp_in', rng),
        grade: 4,
        topic: 1,
        semester: options.semester,
        level: options.level,
        promptText: `Viết số tự nhiên thích hợp cho tổng sau: ${expr} = ?`,
        highlightKeywords: kw4(options, ['tổng sau']),
        answerType: 'number_input',
        correctAnswer: String(total),
        kidExplanationSteps: [
          'Đặt từng số hạng vào đúng hàng của nó (hàng nào khuyết thì ghi chữ số 0).',
          `Cộng các hàng tương ứng: ${expr} = ${formatViNumber(total)}.`,
        ],
        hintText: 'Kiểm tra kỹ những hàng không xuất hiện trong tổng — ở đó phải điền chữ số 0.',
      },
      'g4_t1_expanded_sum',
    );
  }

  const distractors = [
    total + 10,
    total + 100,
    Math.floor(total / 10),
    total + 1_000,
    Math.max(100, total - 1_000),
  ];
  const correctStr = formatViNumber(total);
  return finalizeQuestion4(
    {
      id: uid('g4_t1_exp_mc', rng),
      grade: 4,
      topic: 1,
      semester: options.semester,
      level: options.level,
      promptText: `Tổng ${expr} bằng số nào sau đây?`,
      highlightKeywords: kw4(options, ['Tổng']),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(rng, total, distractors, 100, 999_999_999, formatViNumber),
      kidExplanationSteps: [
        'Xác định hàng của mỗi số hạng và điền chữ số 0 vào các hàng bị khuyết.',
        `Kết quả đúng là ${correctStr}.`,
      ],
      hintText: 'Đếm số chữ số của số hạng lớn nhất trước, rồi điền từng chữ số vào đúng hàng.',
    },
    'g4_t1_expanded_sum',
  );
}

/** Template 5: Expanded form missing 1 term (e.g., 540 208 = 500 000 + ... + 200 + 8) */
function genExpandedMissingTerm(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const maxExp = options.level === 'truong' ? 5 : options.level === 'huyen' ? 6 : 7;
  const topExp = randInt(rng, 4, maxExp);
  const chosenExps = [
    topExp,
    ...pickDistinct(
      rng,
      Array.from({ length: topExp }, (_, i) => i),
      3,
    ),
  ].sort((a, b) => b - a);

  const terms = chosenExps.map((e) => randInt(rng, 1, 9) * 10 ** e);
  const total = terms.reduce((a, b) => a + b, 0);
  const hideIdx = randInt(rng, 1, terms.length - 1);
  const missingVal = terms[hideIdx];
  const exprWithBlank = terms
    .map((v, idx) => (idx === hideIdx ? '...' : formatViNumber(v)))
    .join(' + ');

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);
  const steps = [
    `Phân tích số ${formatViNumber(total)} thành tổng giá trị các chữ số theo từng hàng.`,
    `Ta có: ${formatViNumber(total)} = ${terms.map(formatViNumber).join(' + ')}.`,
    `Vậy số thích hợp điền vào chỗ chấm là ${formatViNumber(missingVal)}.`,
  ];

  if (useInput) {
    return finalizeQuestion4(
      {
        id: uid('g4_t1_expm_in', rng),
        grade: 4,
        topic: 1,
        semester: options.semester,
        level: options.level,
        promptText: `Điền số thích hợp vào chỗ chấm: ${formatViNumber(total)} = ${exprWithBlank}`,
        highlightKeywords: kw4(options, ['chỗ chấm']),
        answerType: 'number_input',
        correctAnswer: String(missingVal),
        kidExplanationSteps: steps,
        hintText: `So sánh từng hàng của số ${formatViNumber(total)} với các số hạng đã cho để tìm phần còn thiếu.`,
      },
      'g4_t1_expanded_missing',
    );
  }

  const correctStr = formatViNumber(missingVal);
  return finalizeQuestion4(
    {
      id: uid('g4_t1_expm_mc', rng),
      grade: 4,
      topic: 1,
      semester: options.semester,
      level: options.level,
      promptText: `Số thích hợp điền vào chỗ chấm trong ${formatViNumber(total)} = ${exprWithBlank} là:`,
      highlightKeywords: kw4(options, ['chỗ chấm']),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(
        rng,
        missingVal,
        [
          Math.max(1, Math.floor(missingVal / 10)),
          missingVal * 10 <= 999_999_999 ? missingVal * 10 : missingVal + 100,
          missingVal + 10 ** chosenExps[hideIdx],
        ],
        1,
        999_999_999,
        formatViNumber,
      ),
      kidExplanationSteps: steps,
      hintText: 'Xác định chữ số bị khuyết nằm ở hàng nào để tìm đúng giá trị của nó.',
    },
    'g4_t1_expanded_missing',
  );
}

/** Template 6: Forward Rounding to 100 / 1 000 / 10 000 / 100 000 */
function genRounding(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const targets: Array<{ unit: number; label: string }> =
    options.level === 'truong'
      ? [
          { unit: 100, label: 'hàng trăm' },
          { unit: 1_000, label: 'hàng nghìn' },
        ]
      : options.level === 'huyen'
        ? [
            { unit: 1_000, label: 'hàng nghìn' },
            { unit: 10_000, label: 'hàng chục nghìn' },
          ]
        : [
            { unit: 10_000, label: 'hàng chục nghìn' },
            { unit: 100_000, label: 'hàng trăm nghìn' },
          ];

  const { unit, label } = pick(rng, targets);
  const baseMult = randInt(rng, 12, 89);
  const nextDigit = pick(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const subUnit = unit / 10;
  const tail = subUnit > 1 ? randInt(rng, 1, subUnit - 1) : 0;
  const n = baseMult * unit + nextDigit * subUnit + tail;
  const rounded = nextDigit >= 5 ? (baseMult + 1) * unit : baseMult * unit;

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.45);
  const ruleStep =
    nextDigit >= 5
      ? `Chữ số ngay sau ${label} là ${nextDigit} (≥ 5), nên ta làm tròn LÊN (cộng thêm 1 vào ${label} và chuyển các chữ số sau thành 0).`
      : `Chữ số ngay sau ${label} là ${nextDigit} (< 5), nên ta làm tròn XUỐNG (giữ nguyên ${label} và chuyển các chữ số sau thành 0).`;

  const promptIn = pick(rng, [
    `Làm tròn số ${formatViNumber(n)} đến ${label} ta được số nào?`,
    `Một cuốn sách có giá ${formatViNumber(n)} đồng. Làm tròn số ${formatViNumber(n)} đến ${label} được:`,
    `Quãng đường đo được là ${formatViNumber(n)} m. Khi làm tròn số ${formatViNumber(n)} đến ${label} ta được:`,
  ]);

  if (useInput) {
    return finalizeQuestion4(
      {
        id: uid('g4_t1_rnd_in', rng),
        grade: 4,
        topic: 1,
        semester: options.semester,
        level: options.level,
        promptText: promptIn,
        highlightKeywords: kw4(options, ['Làm tròn', label]),
        answerType: 'number_input',
        correctAnswer: String(rounded),
        kidExplanationSteps: [
          `Xét chữ số đứng ngay bên phải ${label} của số ${formatViNumber(n)}: đó là chữ số ${nextDigit}.`,
          ruleStep,
          `Kết quả sau khi làm tròn là ${formatViNumber(rounded)}.`,
        ],
        hintText: `Nhìn chữ số ngay sau ${label}: từ 5 trở lên thì làm tròn lên, dưới 5 thì làm tròn xuống.`,
      },
      'g4_t1_rounding_forward',
    );
  }

  const wrongDir = nextDigit >= 5 ? baseMult * unit : (baseMult + 1) * unit;
  const distractors = [wrongDir, rounded + unit, Math.max(unit, rounded - unit), n];
  const correctStr = formatViNumber(rounded);
  return finalizeQuestion4(
    {
      id: uid('g4_t1_rnd_mc', rng),
      grade: 4,
      topic: 1,
      semester: options.semester,
      level: options.level,
      promptText: `Khi làm tròn số ${formatViNumber(n)} đến ${label}, ta được kết quả là:`,
      highlightKeywords: kw4(options, ['làm tròn', label]),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(rng, rounded, distractors, 100, 999_999_999, formatViNumber),
      kidExplanationSteps: [
        `Chữ số đứng ngay bên phải ${label} là ${nextDigit}.`,
        ruleStep,
        `Đáp án đúng là ${correctStr}.`,
      ],
      hintText: `So sánh chữ số ngay sau ${label} với 5 để quyết định làm tròn lên hay xuống.`,
    },
    'g4_t1_rounding_forward',
  );
}

/** Template 7: Reverse Rounding ("Số nào làm tròn đến hàng nghìn ra 4 000?") */
function genReverseRounding(rng: Rng, options: GeneratorOptions): Question {
  const targets: Array<{ unit: number; label: string }> =
    options.level === 'truong'
      ? [{ unit: 1_000, label: 'hàng nghìn' }]
      : [
          { unit: 1_000, label: 'hàng nghìn' },
          { unit: 10_000, label: 'hàng chục nghìn' },
          { unit: 100_000, label: 'hàng trăm nghìn' },
        ];
  const { unit, label } = pick(rng, targets);
  const k = randInt(rng, 3, 28);
  const targetRounded = k * unit;
  const half = unit / 2;

  // Correct number in [targetRounded - half, targetRounded + half - 1]
  const fromBelow = rng() < 0.5;
  const correctVal = fromBelow
    ? targetRounded - randInt(rng, 1, half - 1)
    : targetRounded + randInt(rng, 1, half - 1);

  // 3 distractors that strictly round to a DIFFERENT multiple of `unit`
  const wrong1 = targetRounded - half - randInt(rng, 1, Math.max(2, Math.floor(half / 2))); // rounds to (k-1)*unit
  const wrong2 = targetRounded + half + randInt(rng, 1, Math.max(2, Math.floor(half / 2))); // rounds to (k+1)*unit
  const wrong3 = targetRounded + unit + randInt(rng, 1, Math.max(2, Math.floor(half / 3))); // rounds to (k+1)*unit

  const correctStr = formatViNumber(correctVal);
  const opts = shuffle(rng, [correctVal, wrong1, wrong2, wrong3].map(formatViNumber));

  return finalizeQuestion4(
    {
      id: uid('g4_t1_rrnd', rng),
      grade: 4,
      topic: 1,
      semester: options.semester,
      level: options.level,
      promptText: `Số nào dưới đây khi làm tròn đến ${label} thì được ${formatViNumber(targetRounded)}?`,
      highlightKeywords: kw4(options, ['làm tròn', label, formatViNumber(targetRounded)]),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: opts,
      kidExplanationSteps: [
        `Các số làm tròn đến ${label} được ${formatViNumber(targetRounded)} nằm từ ${formatViNumber(targetRounded - half)} đến ${formatViNumber(targetRounded + half - 1)}.`,
        `Kiểm tra từng đáp án: chỉ có ${correctStr} làm tròn đến ${label} ra đúng ${formatViNumber(targetRounded)}.`,
      ],
      hintText: `Thử làm tròn từng đáp án đến ${label} (xem chữ số ngay sau ${label} có từ 5 trở lên không).`,
    },
    'g4_t1_rounding_reverse',
  );
}

/** Template 8: Compare large numbers (MCQ) */
function genCompareLarge(rng: Rng, options: GeneratorOptions): Question {
  const [minN, maxN] = numberRangeForLevel(options);
  const base = randInt(rng, Math.floor(minN / 100) * 100, Math.floor(maxN / 100) * 100);
  const step = options.level === 'truong' ? 100 : options.level === 'huyen' ? 1_000 : 10_000;
  const nums = new Set<number>([base]);
  const offsets = shuffle(rng, [-3 * step, -2 * step, -step, step, 2 * step, 3 * step, 10, -10]);
  for (const off of offsets) {
    if (nums.size >= 4) break;
    const cand = base + off;
    if (cand >= 1_000 && cand <= 999_999_999) nums.add(cand);
  }
  const arr = Array.from(nums);
  const askLargest = rng() < 0.5;
  const ans = askLargest ? Math.max(...arr) : Math.min(...arr);
  const ansStr = formatViNumber(ans);
  const word = askLargest ? 'LỚN NHẤT' : 'BÉ NHẤT';

  return finalizeQuestion4(
    {
      id: uid('g4_t1_cmp', rng),
      grade: 4,
      topic: 1,
      semester: options.semester,
      level: options.level,
      promptText: `Trong các số sau, số nào là số ${word}?`,
      highlightKeywords: kw4(options, [word]),
      answerType: 'multiple_choice',
      correctAnswer: ansStr,
      options: shuffle(rng, arr.map(formatViNumber)),
      kidExplanationSteps: [
        'Đếm số chữ số của mỗi số (số nào có nhiều chữ số hơn thì lớn hơn).',
        'Nếu cùng số chữ số, so sánh từng cặp chữ số ở cùng một hàng từ trái sang phải.',
        `Vậy số ${word.toLowerCase()} là ${ansStr}.`,
      ],
      hintText: 'So sánh lần lượt từng chữ số từ hàng cao nhất (bên trái) sang bên phải.',
    },
    'g4_t1_compare_large',
  );
}

/** Template 9: Form largest / smallest k-digit number from distinct digit cards containing 0 (with optional parity constraint) */
export function genDigitCardsZeroTrap4(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const k = options.level === 'truong' ? 4 : options.level === 'huyen' ? 5 : 6;
  const nonZero = pickDistinct(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9], k - 1);
  const cards = shuffle(rng, [0, ...nonZero]);
  const parityConstraint =
    options.level !== 'truong' && rng() < 0.3 ? pick(rng, ['even', 'odd'] as const) : 'none';
  const askSmallest = parityConstraint === 'none' ? rng() < 0.7 : rng() < 0.5;

  const sortedAsc = [...nonZero].sort((a, b) => a - b);
  let ansDigits: number[];
  let constraintText = '';

  if (parityConstraint === 'odd') {
    const odds = sortedAsc.filter((d) => d % 2 === 1);
    if (odds.length === 0) {
      // Fallback to standard
      ansDigits = askSmallest
        ? [sortedAsc[0], 0, ...sortedAsc.slice(1)]
        : [...sortedAsc].reverse().concat(0);
    } else if (askSmallest) {
      // Largest odd goes at the end so smaller digits stay in higher places
      const lastDigit = odds[odds.length - 1];
      const rem = sortedAsc.filter((d) => d !== lastDigit);
      ansDigits = [rem[0], 0, ...rem.slice(1), lastDigit];
      constraintText = ' LẺ';
    } else {
      // Smallest odd goes at the end so larger digits stay in higher places
      const lastDigit = odds[0];
      const rem = [...sortedAsc.filter((d) => d !== lastDigit)].reverse();
      ansDigits = [...rem, 0, lastDigit];
      constraintText = ' LẺ';
    }
  } else if (parityConstraint === 'even') {
    if (askSmallest) {
      // To get smallest even: put 0 in 2nd position if another even exists for last digit, or put 0 at end
      const evens = sortedAsc.filter((d) => d % 2 === 0);
      if (evens.length > 0) {
        const lastDigit = evens[evens.length - 1];
        const rem = sortedAsc.filter((d) => d !== lastDigit);
        ansDigits = [rem[0], 0, ...rem.slice(1), lastDigit];
      } else {
        ansDigits = [...sortedAsc, 0];
      }
      constraintText = ' CHẴN';
    } else {
      // Largest even: 0 at the end is already optimal!
      ansDigits = [...sortedAsc].reverse().concat(0);
      constraintText = ' CHẴN';
    }
  } else {
    ansDigits = askSmallest
      ? [sortedAsc[0], 0, ...sortedAsc.slice(1)]
      : [...sortedAsc].reverse().concat(0);
  }

  const ans = Number(ansDigits.join(''));
  const wrongSwapZero = Number([sortedAsc[0], sortedAsc[1], 0, ...sortedAsc.slice(2)].join(''));
  const wrongLeadingZero = Number(sortedAsc.join(''));

  const cardDisplay = cards.join(', ');
  const targetLabel = askSmallest ? 'BÉ NHẤT' : 'LỚN NHẤT';
  const useInput = shouldUseInput4(rng, forceAnswerType, 0.5);

  const steps = askSmallest
    ? [
        `Để được số có ${k} chữ số${constraintText.toLowerCase()} bé nhất, hàng cao nhất KHÔNG thể là chữ số 0.`,
        constraintText
          ? `Chọn chữ số tận cùng phù hợp điều kiện số${constraintText.toLowerCase()}, đặt chữ số khác 0 nhỏ nhất ở hàng cao nhất, các chữ số còn lại xếp tăng dần.`
          : `Chọn chữ số khác 0 nhỏ nhất là ${sortedAsc[0]} đặt ở hàng cao nhất, sau đó đặt ngay chữ số 0 ở hàng kế tiếp.`,
        `Số ghép được là ${formatViNumber(ans)}.`,
      ]
    : [
        `Để được số có ${k} chữ số${constraintText.toLowerCase()} lớn nhất, xếp các chữ số lớn nhất sang bên trái.`,
        constraintText
          ? `Đảm bảo chữ số hàng đơn vị là số${constraintText.toLowerCase()}, ta được ${formatViNumber(ans)}.`
          : `Chữ số 0 đặt ở hàng đơn vị, ta được ${formatViNumber(ans)}.`,
      ];

  if (useInput) {
    return finalizeQuestion4(
      {
        id: uid('g4_t1_cards_in', rng),
        grade: 4,
        topic: 1,
        semester: options.semester,
        level: options.level,
        promptText: `Từ ${k} thẻ chữ số: ${cardDisplay}, hãy ghép thành số${constraintText} có ${k} chữ số khác nhau ${targetLabel}.`,
        highlightKeywords: kw4(options, [`${k} chữ số`, 'khác nhau', targetLabel]),
        answerType: 'number_input',
        correctAnswer: String(ans),
        trapTag: 'so_0_hang_chuc',
        kidExplanationSteps: steps,
        hintText: askSmallest
          ? 'Chữ số đầu tiên không được là 0! Hãy đặt chữ số khác 0 bé nhất lên đầu, rồi ưu tiên chữ số nhỏ cho các hàng cao.'
          : 'Xếp các chữ số từ lớn đến bé từ trái sang phải (chú ý điều kiện chẵn/lẻ ở hàng đơn vị nếu có).',
      },
      'g4_t1_digit_cards_zero',
    );
  }

  const correctStr = formatViNumber(ans);
  const distractors = [wrongSwapZero, wrongLeadingZero, ans + 10, Math.max(100, ans - 9)];

  return finalizeQuestion4(
    {
      id: uid('g4_t1_cards_mc', rng),
      grade: 4,
      topic: 1,
      semester: options.semester,
      level: options.level,
      promptText: `Từ ${k} thẻ chữ số: ${cardDisplay}, số${constraintText} có ${k} chữ số khác nhau ${targetLabel} ghép được là:`,
      highlightKeywords: kw4(options, [`${k} chữ số`, 'khác nhau', targetLabel]),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(rng, ans, distractors, 100, 999_999_999, formatViNumber),
      trapTag: 'so_0_hang_chuc',
      kidExplanationSteps: steps,
      hintText: askSmallest
        ? 'Không được đặt 0 đứng đầu; đặt chữ số khác 0 bé nhất đứng đầu rồi mới tới 0.'
        : 'Xếp các chữ số lớn nhất sang bên trái.',
    },
    'g4_t1_digit_cards_zero',
  );
}

/** Template 10: Predecessor / Successor of round million or hundred-thousand */
function genPredSuccRound(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const askPred = rng() < 0.55;
  const bases =
    options.level === 'truong'
      ? [10_000, 50_000, 100_000, 200_000, 500_000, 900_000]
      : [100_000, 500_000, 1_000_000, 2_000_000, 5_000_000, 10_000_000, 3_100_000];
  const base = pick(rng, bases);
  const target = askPred ? base : base - 1;
  const ans = askPred ? target - 1 : target + 1;
  const label = askPred ? 'LIỀN TRƯỚC' : 'LIỀN SAU';

  const steps = askPred
    ? [
        `Muốn tìm số liền trước của một số, ta lấy số đó trừ đi 1.`,
        `${formatViNumber(target)} - 1 = ${formatViNumber(ans)}.`,
      ]
    : [
        `Muốn tìm số liền sau của một số, ta lấy số đó cộng thêm 1.`,
        `${formatViNumber(target)} + 1 = ${formatViNumber(ans)}.`,
      ];

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);
  if (useInput) {
    return finalizeQuestion4(
      {
        id: uid('g4_t1_ps_in', rng),
        grade: 4,
        topic: 1,
        semester: options.semester,
        level: options.level,
        promptText: `Tìm số tự nhiên ${label} của số ${formatViNumber(target)}.`,
        highlightKeywords: kw4(options, [label, formatViNumber(target)]),
        answerType: 'number_input',
        correctAnswer: String(ans),
        kidExplanationSteps: steps,
        hintText: askPred
          ? 'Số liền trước kém số đã cho 1 đơn vị (lấy số đó trừ 1).'
          : 'Số liền sau hơn số đã cho 1 đơn vị (lấy số đó cộng 1).',
      },
      'g4_t1_pred_succ_round',
    );
  }

  const correctStr = formatViNumber(ans);
  const distractors = [
    askPred ? target + 1 : target - 1,
    askPred ? target - 10 : target + 10,
    askPred ? target - 100 : target + 100,
    Math.floor(target / 10),
  ];
  return finalizeQuestion4(
    {
      id: uid('g4_t1_ps_mc', rng),
      grade: 4,
      topic: 1,
      semester: options.semester,
      level: options.level,
      promptText: `Số tự nhiên ${label} của số ${formatViNumber(target)} là:`,
      highlightKeywords: kw4(options, [label, formatViNumber(target)]),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(rng, ans, distractors, 1, 999_999_999, formatViNumber),
      kidExplanationSteps: steps,
      hintText: askPred ? 'Trừ 1 đơn vị, chú ý nhớ qua nhiều chữ số 0.' : 'Cộng 1 đơn vị, chú ý nhớ qua nhiều chữ số 9.',
    },
    'g4_t1_pred_succ_round',
  );
}

export const TOPIC1_TEMPLATES_4 = [
  'g4_t1_rw_standard',
  'g4_t1_rw_context',
  'g4_t1_place_value',
  'g4_t1_expanded_sum',
  'g4_t1_expanded_missing',
  'g4_t1_rounding_forward',
  'g4_t1_rounding_reverse',
  'g4_t1_compare_large',
  'g4_t1_digit_cards_zero',
  'g4_t1_pred_succ_round',
] as const;

export function getTopic1TemplateIds4(
  _options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): string[] {
  if (forceAnswerType === 'number_input' || forceAnswerType === 'any_input') {
    return [
      'g4_t1_rw_standard',
      'g4_t1_rw_context',
      'g4_t1_place_value',
      'g4_t1_expanded_sum',
      'g4_t1_expanded_missing',
      'g4_t1_rounding_forward',
      'g4_t1_digit_cards_zero',
      'g4_t1_pred_succ_round',
    ];
  }
  return [...TOPIC1_TEMPLATES_4];
}

export function generateTopic1Grade4(
  options: GeneratorOptions,
  rng: Rng,
  forceAnswerType?: ForceAnswerType4,
  templateId?: string,
): Question {
  const validIds = getTopic1TemplateIds4(options, forceAnswerType);
  const chosen = templateId && validIds.includes(templateId) ? templateId : pick(rng, validIds);
  const subForce =
    forceAnswerType === 'number_input' || forceAnswerType === 'any_input'
      ? 'number_input'
      : forceAnswerType;

  switch (chosen) {
    case 'g4_t1_rw_standard':
      return genReadWriteLarge(rng, options, subForce);
    case 'g4_t1_rw_context':
      return genRealLifeLargeContext(rng, options, subForce);
    case 'g4_t1_place_value':
      return genPlaceValueTrap4(rng, options, subForce);
    case 'g4_t1_expanded_sum':
      return genExpandedForm(rng, options, subForce);
    case 'g4_t1_expanded_missing':
      return genExpandedMissingTerm(rng, options, subForce);
    case 'g4_t1_rounding_forward':
      return genRounding(rng, options, subForce);
    case 'g4_t1_rounding_reverse':
      return genReverseRounding(rng, options);
    case 'g4_t1_compare_large':
      return genCompareLarge(rng, options);
    case 'g4_t1_digit_cards_zero':
      return genDigitCardsZeroTrap4(rng, options, subForce);
    case 'g4_t1_pred_succ_round':
    default:
      return genPredSuccRound(rng, options, subForce);
  }
}
