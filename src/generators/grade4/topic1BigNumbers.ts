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

function numberRangeForLevel(options: GeneratorOptions): [number, number] {
  if (options.level === 'truong') return [10_000, 999_999];
  if (options.level === 'huyen') return [100_000, 9_999_999];
  if (options.level === 'tinh') return [1_000_000, 99_999_999];
  return [10_000_000, 999_999_999];
}

/** Variant 1: Read / write large numbers up to millions */
function genReadWriteLarge(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const [minN, maxN] = numberRangeForLevel(options);
  // Frequently include numbers with internal zeros (e.g. 1 005 020) to train careful reading
  let n: number;
  if (rng() < 0.55) {
    const millions = options.level === 'truong' ? 0 : randInt(rng, 1, options.level === 'huyen' ? 9 : 95);
    const thousands = pick(rng, [0, randInt(rng, 1, 9), randInt(rng, 10, 99), randInt(rng, 101, 909)]);
    const units = pick(rng, [0, randInt(rng, 1, 9), randInt(rng, 10, 99), randInt(rng, 101, 995)]);
    n = millions * 1_000_000 + thousands * 1_000 + units;
    if (n < minN || n > maxN) {
      n = randInt(rng, minN, maxN);
    }
  } else {
    n = randInt(rng, minN, maxN);
  }

  const words = capitalizeFirst(numberToVietnameseLarge(n));
  const useInput = shouldUseInput4(rng, forceAnswerType, 0.45);

  if (useInput) {
    return {
      id: uid('g4_t1_rw', rng),
      grade: 4,
      topic: 1,
      semester: options.semester,
      level: options.level,
      promptText: `Viết số tự nhiên tương ứng với cách đọc sau: "${words}".`,
      highlightKeywords: kw4(options, ['Viết số', 'triệu', 'nghìn']),
      answerType: 'number_input',
      correctAnswer: String(n),
      kidExplanationSteps: [
        'Tách cách đọc theo từng lớp: lớp triệu, lớp nghìn và lớp đơn vị (mỗi lớp gồm 3 chữ số).',
        `Ghép lần lượt từng lớp ta được số: ${formatViNumber(n)}.`,
        'Kiểm tra lại bằng cách đọc xuôi từ trái sang phải để không sót chữ số 0 ở giữa.',
      ],
      hintText: 'Tách câu đọc thành 3 lớp: triệu – nghìn – đơn vị, mỗi lớp điền đủ 3 chữ số.',
    };
  }

  // Multiple choice: either words -> number or number -> words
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
    return {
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
        `Mỗi lớp (trừ lớp cao nhất) phải viết đủ 3 chữ số.`,
        `Vậy số cần viết là ${correctStr}.`,
      ],
      hintText: 'Chú ý các cụm "không trăm", "linh" biểu thị chữ số 0 ở các hàng tương ứng.',
    };
  }

  // Number -> words MCQ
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

  return {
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
      `Đọc từng lớp từ trái sang phải kèm tên lớp (triệu, nghìn).`,
      `Đọc đúng là: "${words}".`,
    ],
    hintText: 'Chia nhóm 3 chữ số từ phải sang trái rồi đọc lần lượt từng lớp.',
  };
}

/** Variant 2: Place value & class (Trap: gia_tri_chu_so_hang_lop) */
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

  // Pick distinct digits so the queried digit appears EXACTLY once (zero ambiguity!)
  const pool = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  const distinctDigits = pickDistinct(rng, pool, numDigits);
  // Optionally swap one non-leading digit with 0
  if (rng() < 0.5 && numDigits >= 5) {
    distinctDigits[randInt(rng, 1, numDigits - 1)] = 0;
  }

  let n = 0;
  for (const d of distinctDigits) {
    n = n * 10 + d;
  }

  // Pick a non-zero position (prefer thousands..ten-millions)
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
    return {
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
      hintText: 'Lớp đơn vị (hàng 1–3), lớp nghìn (hàng 4–6), lớp triệu (hàng 7–9) tính từ phải sang trái.',
    };
  }

  if (useInput) {
    return {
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
    };
  }

  const distractors = [
    digit,
    Math.max(1, Math.floor(value / 10)),
    value * 10 <= 999_999_999 ? value * 10 : Math.floor(value / 100),
    info.pow10,
  ];
  const correctStr = formatViNumber(value);
  return {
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
  };
}

/** Variant 3: Expanded form with missing zero places */
function genExpandedForm(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const maxExp = options.level === 'truong' ? 5 : options.level === 'huyen' ? 6 : 7;
  const topExp = randInt(rng, 4, maxExp);
  const chosenExps = [topExp, ...pickDistinct(rng, Array.from({ length: topExp }, (_, i) => i), randInt(rng, 2, 3))].sort(
    (a, b) => b - a,
  );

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
    return {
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
    };
  }

  const distractors = [
    total + 10,
    total + 100,
    Math.floor(total / 10),
    total + 1_000,
    Math.max(100, total - 1_000),
  ];
  const correctStr = formatViNumber(total);
  return {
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
  };
}

/** Variant 4: Rounding to 100 / 1 000 / 10 000 / 100 000 */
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

  if (useInput) {
    return {
      id: uid('g4_t1_rnd_in', rng),
      grade: 4,
      topic: 1,
      semester: options.semester,
      level: options.level,
      promptText: `Làm tròn số ${formatViNumber(n)} đến ${label} ta được số nào?`,
      highlightKeywords: kw4(options, ['Làm tròn', label]),
      answerType: 'number_input',
      correctAnswer: String(rounded),
      kidExplanationSteps: [
        `Xét chữ số đứng ngay bên phải ${label} của số ${formatViNumber(n)}: đó là chữ số ${nextDigit}.`,
        ruleStep,
        `Kết quả sau khi làm tròn là ${formatViNumber(rounded)}.`,
      ],
      hintText: `Nhìn chữ số ngay sau ${label}: từ 5 trở lên thì làm tròn lên, dưới 5 thì làm tròn xuống.`,
    };
  }

  const wrongDir = nextDigit >= 5 ? baseMult * unit : (baseMult + 1) * unit;
  const distractors = [wrongDir, rounded + unit, Math.max(unit, rounded - unit), n];
  const correctStr = formatViNumber(rounded);
  return {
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
  };
}

/** Variant 5: Compare large numbers (MCQ) */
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

  return {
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
  };
}

/** Variant 6: Form largest / smallest k-digit number from distinct digit cards containing 0 */
export function genDigitCardsZeroTrap4(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const k = options.level === 'truong' ? 4 : options.level === 'huyen' ? 5 : 6;
  const nonZero = pickDistinct(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9], k - 1);
  const cards = shuffle(rng, [0, ...nonZero]);
  const askSmallest = rng() < 0.7; // emphasize zero-leading trap

  const sortedAsc = [...nonZero].sort((a, b) => a - b);
  const smallestDigits = [sortedAsc[0], 0, ...sortedAsc.slice(1)];
  const largestDigits = [...sortedAsc].reverse().concat(0);

  const smallestVal = Number(smallestDigits.join(''));
  const largestVal = Number(largestDigits.join(''));
  const ans = askSmallest ? smallestVal : largestVal;

  const wrongSwapZero = Number([sortedAsc[0], sortedAsc[1], 0, ...sortedAsc.slice(2)].join(''));
  const wrongLeadingZero = Number(sortedAsc.join('')); // missing 0 -> k-1 digits

  const cardDisplay = cards.join(', ');
  const targetLabel = askSmallest ? 'BÉ NHẤT' : 'LỚN NHẤT';
  const useInput = shouldUseInput4(rng, forceAnswerType, 0.5);

  if (useInput) {
    return {
      id: uid('g4_t1_cards_in', rng),
      grade: 4,
      topic: 1,
      semester: options.semester,
      level: options.level,
      promptText: `Từ ${k} thẻ chữ số: ${cardDisplay}, hãy ghép thành số có ${k} chữ số khác nhau ${targetLabel}.`,
      highlightKeywords: kw4(options, [`${k} chữ số`, 'khác nhau', targetLabel]),
      answerType: 'number_input',
      correctAnswer: String(ans),
      trapTag: 'so_0_hang_chuc',
      kidExplanationSteps: askSmallest
        ? [
            `Để được số có ${k} chữ số bé nhất, hàng cao nhất KHÔNG thể là chữ số 0.`,
            `Chọn chữ số khác 0 nhỏ nhất là ${sortedAsc[0]} đặt ở hàng cao nhất, sau đó đặt ngay chữ số 0 ở hàng kế tiếp.`,
            `Các chữ số còn lại xếp tăng dần: ta được ${formatViNumber(ans)}.`,
          ]
        : [
            `Để được số có ${k} chữ số lớn nhất, xếp tất cả các chữ số theo thứ tự giảm dần từ trái sang phải.`,
            `Chữ số 0 đặt ở hàng đơn vị, ta được ${formatViNumber(ans)}.`,
          ],
      hintText: askSmallest
        ? 'Chữ số đầu tiên không được là 0! Hãy đặt chữ số khác 0 bé nhất lên đầu, rồi đặt số 0 ngay sau nó.'
        : 'Xếp các chữ số từ lớn đến bé từ trái sang phải.',
    };
  }

  const correctStr = formatViNumber(ans);
  const distractors = askSmallest
    ? [wrongSwapZero, wrongLeadingZero, largestVal, ans + 10]
    : [smallestVal, Number([...sortedAsc.slice(0, -1), 0, sortedAsc[sortedAsc.length - 1]].reverse().join('')), ans - 9];

  return {
    id: uid('g4_t1_cards_mc', rng),
    grade: 4,
    topic: 1,
    semester: options.semester,
    level: options.level,
    promptText: `Từ ${k} thẻ chữ số: ${cardDisplay}, số có ${k} chữ số khác nhau ${targetLabel} ghép được là:`,
    highlightKeywords: kw4(options, [`${k} chữ số`, 'khác nhau', targetLabel]),
    answerType: 'multiple_choice',
    correctAnswer: correctStr,
    options: buildNumericOptions4(rng, ans, distractors, 100, 999_999_999, formatViNumber),
    trapTag: 'so_0_hang_chuc',
    kidExplanationSteps: askSmallest
      ? [
          `Số có ${k} chữ số không thể bắt đầu bằng chữ số 0.`,
          `Đặt chữ số ${sortedAsc[0]} ở hàng cao nhất, chữ số 0 ở hàng thứ hai, các chữ số còn lại xếp tăng dần.`,
          `Kết quả đúng là ${correctStr}.`,
        ]
      : [
          `Xếp các thẻ chữ số theo thứ tự giảm dần từ trái sang phải.`,
          `Kết quả đúng là ${correctStr}.`,
        ],
    hintText: askSmallest
      ? 'Không được đặt 0 đứng đầu; đặt chữ số khác 0 bé nhất đứng đầu rồi mới tới 0.'
      : 'Xếp các chữ số lớn nhất sang bên trái.',
  };
}

export function generateTopic1Grade4(
  options: GeneratorOptions,
  rng: Rng,
  forceAnswerType?: ForceAnswerType4,
): Question {
  if (forceAnswerType === 'number_input' || forceAnswerType === 'any_input') {
    const builders = [
      () => genReadWriteLarge(rng, options, 'number_input'),
      () => genPlaceValueTrap4(rng, options, 'number_input'),
      () => genExpandedForm(rng, options, 'number_input'),
      () => genRounding(rng, options, 'number_input'),
      () => genDigitCardsZeroTrap4(rng, options, 'number_input'),
    ];
    return pick(rng, builders)();
  }

  const builders = [
    () => genReadWriteLarge(rng, options, forceAnswerType),
    () => genPlaceValueTrap4(rng, options, forceAnswerType),
    () => genExpandedForm(rng, options, forceAnswerType),
    () => genRounding(rng, options, forceAnswerType),
    () => genCompareLarge(rng, options),
    () => genDigitCardsZeroTrap4(rng, options, forceAnswerType),
  ];
  return pick(rng, builders)();
}
