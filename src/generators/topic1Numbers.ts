import type { GeneratorOptions } from '../contracts';
import type { CountingItemType, Question } from '../types';
import {
  buildNumericOptions,
  buildStringOptions,
  kw,
  maxRangeFor,
} from './helpers';
import { createRng, pick, pickDistinct, randInt, uid, type Rng } from './rng';
import { capitalizeFirst, numberToVietnamese } from './vietnameseNumbers';

const COUNTING_ITEMS: Array<{ type: CountingItemType; label: string }> = [
  { type: 'apple', label: 'quả táo' },
  { type: 'star', label: 'ngôi sao' },
  { type: 'candy', label: 'viên kẹo' },
  { type: 'flower', label: 'bông hoa' },
  { type: 'balloon', label: 'quả bóng bay' },
  { type: 'fish', label: 'con cá' },
];

function genCounting(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const item = pick(rng, COUNTING_ITEMS);

  if (semester === 'hk1' || level === 'truong') {
    const total = semester === 'hk1' ? randInt(rng, 3, 10) : randInt(rng, 6, 16);
    const groups =
      total > 10
        ? [
            { item: item.type, count: 10, label: '1 chục (10)' },
            { item: item.type, count: total - 10, label: `${total - 10} đơn vị` },
          ]
        : [{ item: item.type, count: total }];

    const steps =
      total > 10
        ? [
            `Nhóm bên trái có 10 ${item.label} (1 chục).`,
            `Nhóm bên phải có ${total - 10} ${item.label}.`,
            `Gộp lại có tất cả: 10 + ${total - 10} = ${total} ${item.label}.`,
          ]
        : [
            `Đếm lần lượt từng ${item.label} từ trái sang phải.`,
            `Có tất cả ${total} ${item.label}.`,
          ];

    return {
      id: uid('t1_cnt', rng),
      topic: 1,
      semester,
      level,
      promptText: `Hãy đếm xem trong hình có tất cả bao nhiêu ${item.label}?`,
      highlightKeywords: kw(options, ['tất cả', 'bao nhiêu']),
      visualPayload: { kind: 'counting', groups },
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(total),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, total, [total - 1, total + 1, total + 2], 1, semester === 'hk1' ? 10 : 20),
      kidExplanationSteps: steps,
      hintText: `Bé hãy chỉ tay đếm chậm từng ${item.label} một nhé!`,
    };
  }

  // Two-group counting within 20 for HK2/all at higher levels
  const g1 = 10;
  const g2 = randInt(rng, 2, 9);
  const total = g1 + g2;
  return {
    id: uid('t1_cnt2', rng),
    topic: 1,
    semester,
    level,
    promptText: `Quan sát hình và cho biết có tất cả bao nhiêu ${item.label}?`,
    highlightKeywords: kw(options, ['tất cả']),
    visualPayload: {
      kind: 'counting',
      groups: [
        { item: item.type, count: g1, label: '1 chục' },
        { item: item.type, count: g2, label: `${g2} lẻ` },
      ],
      operator: '+',
    },
    answerType: asInput ? 'number_input' : 'multiple_choice',
    correctAnswer: String(total),
    options: asInput
      ? undefined
      : buildNumericOptions(rng, total, [total - 1, total + 1, g2 * 10 + 1], 10, 25),
    kidExplanationSteps: [
      `Nhóm thứ nhất có 1 chục = 10 ${item.label}.`,
      `Nhóm thứ hai có ${g2} ${item.label}.`,
      `Tổng cộng có 10 + ${g2} = ${total} ${item.label}.`,
    ],
    hintText: `Đếm nhóm 1 chục trước rồi đếm thêm các ${item.label} lẻ.`,
  };
}

function genTensOnes(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const maxN = maxRangeFor(semester, level);
  const n = randInt(rng, 10, Math.max(10, Math.min(99, maxN)));
  const tens = Math.floor(n / 10);
  const ones = n % 10;
  const askForm = randInt(rng, 0, 1);

  if (askForm === 0) {
    const swapped = ones * 10 + tens;
    const sumDigits = tens + ones;
    return {
      id: uid('t1_to', rng),
      topic: 1,
      semester,
      level,
      promptText: `Số gồm ${tens} chục và ${ones} đơn vị là số nào?`,
      highlightKeywords: kw(options, [`${tens} chục`, `${ones} đơn vị`]),
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(n),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, n, [swapped, sumDigits, n + 10, n - 1], 1, 99),
      kidExplanationSteps: [
        `Chữ số hàng chục viết trước: ${tens}.`,
        `Chữ số hàng đơn vị viết sau: ${ones}.`,
        `Ghép lại ta được số ${n} (đọc là: ${numberToVietnamese(n)}).`,
      ],
      hintText: `Hàng chục đứng trước, hàng đơn vị đứng sau.`,
    };
  }

  const askTens = rng() < 0.5;
  const answer = askTens ? tens : ones;
  const distractor = askTens ? ones : tens;
  const placeName = askTens ? 'hàng chục' : 'hàng đơn vị';
  return {
    id: uid('t1_place', rng),
    topic: 1,
    semester,
    level,
    promptText: `Trong số ${n}, chữ số ${placeName} là chữ số mấy?`,
    highlightKeywords: kw(options, [placeName]),
    answerType: asInput ? 'number_input' : 'multiple_choice',
    correctAnswer: String(answer),
    options: asInput
      ? undefined
      : buildNumericOptions(rng, answer, [distractor, answer + 1, Math.max(0, answer - 1)], 0, 9),
    kidExplanationSteps: [
      `Số ${n} gồm ${tens} chục và ${ones} đơn vị.`,
      `Vậy chữ số ${placeName} là ${answer}.`,
    ],
    hintText: `Trong số có 2 chữ số, số đứng bên trái là hàng chục, số bên phải là hàng đơn vị.`,
  };
}

function genReadWriteVietnamese(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const maxN = maxRangeFor(semester, level);

  let n: number;
  if (semester === 'hk1') {
    n = randInt(rng, 0, 10);
  } else {
    const trickyPool = [11, 14, 15, 20, 21, 24, 25, 31, 34, 35, 41, 44, 45, 51, 54, 55, 64, 71, 85, 91, 94, 95, 100]
      .filter((x) => x <= (level === 'tinh' || level === 'quoc_gia' ? 100 : maxN));
    n = rng() < 0.7 && trickyPool.length > 0 ? pick(rng, trickyPool) : randInt(rng, 11, maxN);
  }

  const word = numberToVietnamese(n);
  const askWrite = asInput || rng() < 0.55;

  if (askWrite) {
    const tens = Math.floor(n / 10);
    const ones = n % 10;
    const maxOpt = semester === 'hk1' ? 10 : 100;
    const swapped = n >= 10 && n < 100 ? ones * 10 + tens : n + 2;
    return {
      id: uid('t1_write', rng),
      topic: 1,
      semester,
      level,
      promptText: `Số "${capitalizeFirst(word)}" được viết bằng chữ số là số nào?`,
      highlightKeywords: kw(options, [capitalizeFirst(word)]),
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(n),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, n, [swapped, n + 1, Math.max(0, n - 1), n + 10], 0, maxOpt),
      kidExplanationSteps: [
        `Đọc kĩ từng phần: "${word}".`,
        n >= 10 && n < 100 && semester !== 'hk1'
          ? `Gồm ${tens} chục và ${ones} đơn vị nên viết là ${n}.`
          : `Số "${word}" viết là ${n}.`,
      ],
      hintText:
        n >= 10 && semester !== 'hk1'
          ? `Hãy tách thành phần chục và phần đơn vị rồi viết số nhé.`
          : `Đọc kĩ tên số rồi chọn đúng chữ số tương ứng nhé.`,
    };
  }

  // Ask how to read the number (multiple choice)
  const maxOpt = semester === 'hk1' ? 10 : 100;
  const distractorNums = new Set<number>();
  if (semester !== 'hk1' && n >= 10 && n < 100) {
    const swapped = (n % 10) * 10 + Math.floor(n / 10);
    if (swapped !== n && swapped <= maxOpt) distractorNums.add(swapped);
  }
  const deltas = semester === 'hk1' ? [1, -1, 2, -2, 3, -3] : [1, -1, 10, -10, 2, -2];
  for (const delta of deltas) {
    const c = n + delta;
    if (c >= 0 && c <= maxOpt && c !== n) distractorNums.add(c);
  }
  const wrongWords: string[] = [];
  // Add common Vietnamese spelling traps for 21/24/25/15
  if (semester !== 'hk1' && n >= 21 && n < 100 && n % 10 === 1) {
    wrongWords.push(capitalizeFirst(`${numberToVietnamese(Math.floor(n / 10) * 10)} một`));
  }
  if (semester !== 'hk1' && n >= 21 && n < 100 && n % 10 === 5) {
    wrongWords.push(capitalizeFirst(`${numberToVietnamese(Math.floor(n / 10) * 10)} năm`));
  }
  for (const dn of distractorNums) {
    wrongWords.push(capitalizeFirst(numberToVietnamese(dn)));
  }

  const correctWord = capitalizeFirst(word);
  return {
    id: uid('t1_read', rng),
    topic: 1,
    semester,
    level,
    promptText: `Số ${n} được đọc là gì?`,
    highlightKeywords: kw(options, [String(n), 'đọc là']),
    answerType: 'multiple_choice',
    correctAnswer: correctWord,
    options: buildStringOptions(rng, correctWord, wrongWords, 4),
    kidExplanationSteps: [
      `Số ${n} đọc chuẩn tiếng Việt là "${correctWord}".`,
      semester === 'hk1' || n < 10
        ? `Bé nhẩm đếm từ 0 đến 10 để nhớ đúng cách đọc của số ${n} nhé.`
        : n === 10
          ? `Số 10 đọc là "Mười".`
          : n >= 21 && n % 10 === 1
            ? `Lưu ý: từ 21 trở lên, chữ số 1 ở hàng đơn vị đọc là "mốt".`
            : n >= 15 && n % 10 === 5
              ? `Lưu ý: chữ số 5 ở hàng đơn vị đứng sau hàng chục đọc là "lăm".`
              : n >= 24 && n % 10 === 4
                ? `Lưu ý: từ 24 trở lên, chữ số 4 ở hàng đơn vị thường đọc là "tư".`
                : `Bé đọc chậm từng hàng chục rồi đến hàng đơn vị nhé.`,
    ],
    hintText:
      semester === 'hk1'
        ? `Bé nhẩm đếm từ 0 đến 10 để nhớ cách đọc đúng nhé.`
        : `Chú ý cách đọc đặc biệt của số 1 ("mốt"), số 4 ("tư") và số 5 ("lăm") ở hàng đơn vị.`,
  };
}

function genPredecessorSuccessor(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const maxN = maxRangeFor(semester, level);

  // Special Violympic riddle traps at huyen / tinh / quoc_gia
  if (semester !== 'hk1' && level !== 'truong' && rng() < 0.55) {
    const riddles = [
      {
        prompt: 'Số liền sau của số bé nhất có 2 chữ số giống nhau là số nào?',
        keywords: ['liền sau', 'bé nhất', '2 chữ số giống nhau'],
        answer: 12,
        distractors: [11, 10, 22],
        steps: [
          'Các số có 2 chữ số giống nhau là: 11, 22, 33, ..., 99.',
          'Số bé nhất trong các số đó là 11.',
          'Số liền sau của 11 là 11 + 1 = 12.',
        ],
        hint: 'Tìm số bé nhất có 2 chữ số giống nhau trước (11), rồi cộng thêm 1.',
      },
      {
        prompt: 'Số liền trước của số lớn nhất có 2 chữ số là số nào?',
        keywords: ['liền trước', 'lớn nhất', '2 chữ số'],
        answer: 98,
        distractors: [99, 100, 89],
        steps: [
          'Số lớn nhất có 2 chữ số là 99.',
          'Số liền trước của 99 là 99 - 1 = 98.',
        ],
        hint: 'Số lớn nhất có 2 chữ số là 99. Số liền trước thì bớt đi 1.',
      },
      {
        prompt: 'Số liền sau của số lớn nhất có 1 chữ số là số nào?',
        keywords: ['liền sau', 'lớn nhất', '1 chữ số'],
        answer: 10,
        distractors: [9, 8, 11],
        steps: [
          'Số lớn nhất có 1 chữ số là 9.',
          'Số liền sau của 9 là 9 + 1 = 10.',
        ],
        hint: 'Tìm số lớn nhất có 1 chữ số trước, sau đó cộng thêm 1.',
      },
      {
        prompt: 'Số liền trước của số tròn chục bé nhất có 2 chữ số là số nào?',
        keywords: ['liền trước', 'tròn chục bé nhất', '2 chữ số'],
        answer: 9,
        distractors: [10, 11, 19],
        steps: [
          'Số tròn chục bé nhất có 2 chữ số là 10.',
          'Số liền trước của 10 là 10 - 1 = 9.',
        ],
        hint: 'Số tròn chục bé nhất có 2 chữ số là 10.',
      },
    ];
    const r = pick(rng, riddles);
    return {
      id: uid('t1_riddle', rng),
      topic: 1,
      semester,
      level,
      promptText: r.prompt,
      highlightKeywords: kw(options, r.keywords),
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(r.answer),
      options: asInput ? undefined : buildNumericOptions(rng, r.answer, r.distractors, 0, 100),
      trapTag: 'lien_truoc_bieu_thuc',
      kidExplanationSteps: r.steps,
      hintText: r.hint,
    };
  }

  // Standard predecessor / successor
  const isAfter = rng() < 0.5;
  const base = isAfter ? randInt(rng, 1, maxN - 1) : randInt(rng, 2, maxN);
  // Avoid borrow when subtracting 1 from a round ten > 10 (e.g. 20 - 1) so arithmetic text stays no-borrow
  const safeBase = !isAfter && base > 10 && base % 10 === 0 ? base + 1 : base;
  const safeAfterBase = isAfter && safeBase > 10 && safeBase % 10 === 9 ? safeBase - 1 : safeBase;
  const target = isAfter ? safeAfterBase : safeBase;
  const ans = isAfter ? target + 1 : target - 1;
  const opposite = isAfter ? target - 1 : target + 1;
  const label = isAfter ? 'liền sau' : 'liền trước';

  return {
    id: uid('t1_ps', rng),
    topic: 1,
    semester,
    level,
    promptText: `Số ${label} của số ${target} là số nào?`,
    highlightKeywords: kw(options, [label]),
    answerType: asInput ? 'number_input' : 'multiple_choice',
    correctAnswer: String(ans),
    options: asInput
      ? undefined
      : buildNumericOptions(rng, ans, [opposite, target, ans + 2], 0, semester === 'hk1' ? 10 : 100),
    kidExplanationSteps: [
      isAfter
        ? `Số liền sau của một số thì lớn hơn số đó 1 đơn vị.`
        : `Số liền trước của một số thì bé hơn số đó 1 đơn vị.`,
      isAfter
        ? `Ta lấy ${target} + 1 = ${ans}.`
        : `Ta lấy ${target} - 1 = ${ans}.`,
    ],
    hintText: isAfter
      ? 'Muốn tìm số liền sau, ta đếm tiến thêm 1 đơn vị.'
      : 'Muốn tìm số liền trước, ta đếm lùi đi 1 đơn vị.',
  };
}

function genBetweenVsFromTo(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const isBetween = rng() < 0.55;

  let a: number;
  let b: number;
  if (semester === 'hk1') {
    a = randInt(rng, 1, 5);
    b = a + randInt(rng, 3, Math.min(5, 10 - a));
  } else {
    const startTen = level === 'truong' ? 1 : randInt(rng, 1, 4);
    const onesA = randInt(rng, 1, 4);
    const gap = randInt(rng, 3, 5);
    a = startTen * 10 + onesA;
    b = a + gap; // same ten -> b % 10 > a % 10, strictly no-borrow!
  }

  const list: number[] = [];
  if (isBetween) {
    for (let x = a + 1; x < b; x++) list.push(x);
  } else {
    for (let x = a; x <= b; x++) list.push(x);
  }
  const ans = list.length;
  const trapDistractor = isBetween ? b - a + 1 : b - a - 1;

  return {
    id: uid('t1_range', rng),
    topic: 1,
    semester,
    level,
    promptText: isBetween
      ? `Có bao nhiêu số nằm ở giữa số ${a} và số ${b}?`
      : `Từ số ${a} đến số ${b} có tất cả bao nhiêu số?`,
    highlightKeywords: kw(options, isBetween ? ['ở giữa'] : ['Từ', 'đến', 'tất cả']),
    answerType: asInput ? 'number_input' : 'multiple_choice',
    correctAnswer: String(ans),
    options: asInput
      ? undefined
      : buildNumericOptions(rng, ans, [b - a, trapDistractor, ans + 2], 1, semester === 'hk1' ? 10 : 20),
    trapTag: 'o_giua_vs_tu_den',
    kidExplanationSteps: [
      isBetween
        ? `Các số nằm ở giữa ${a} và ${b} (không tính ${a} và ${b}) là: ${list.join(', ')}.`
        : `Các số từ ${a} đến ${b} (tính cả ${a} và ${b}) là: ${list.join(', ')}.`,
      `Đếm ra có tất cả ${ans} số.`,
    ],
    hintText: isBetween
      ? `Nằm "ở giữa" nghĩa là KHÔNG tính hai số ${a} và ${b}.`
      : `"Từ ${a} đến ${b}" nghĩa là tính CẢ số ${a} và số ${b}.`,
  };
}

function genFormNumberZeroTrap(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const nonZeroDigits = pickDistinct(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9], 2).sort((x, y) => x - y);
  const [d1, d2] = nonZeroDigits;
  const askSmallest = rng() < 0.75;

  if (askSmallest) {
    const ans = d1 * 10 + 0; // e.g. {0, 2, 5} -> 20
    const trapZeroTens = d1; // "02" -> 2
    const alt1 = d1 * 10 + d2;
    const alt2 = d2 * 10;
    return {
      id: uid('t1_zero', rng),
      topic: 1,
      semester,
      level,
      promptText: `Từ ba chữ số 0, ${d1}, ${d2}, hãy lập số bé nhất có 2 chữ số khác nhau.`,
      highlightKeywords: kw(options, ['bé nhất', '2 chữ số khác nhau']),
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(ans),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, ans, [alt1, alt2, trapZeroTens], 1, 99),
      trapTag: 'so_0_hang_chuc',
      kidExplanationSteps: [
        `Chữ số hàng chục KHÔNG ĐƯỢC là 0 (vì 0${d1} chỉ có 1 chữ số).`,
        `Nên chọn chữ số bé nhất khác 0 làm hàng chục: đó là ${d1}.`,
        `Chọn chữ số bé nhất còn lại làm hàng đơn vị: đó là 0.`,
        `Số cần tìm là ${ans}.`,
      ],
      hintText: `Cẩn thận bẫy! Số có 2 chữ số không thể bắt đầu bằng chữ số 0.`,
    };
  }

  // Largest 2-digit number with distinct digits from {0, d1, d2}
  const ans = d2 * 10 + d1;
  return {
    id: uid('t1_max2', rng),
    topic: 1,
    semester,
    level,
    promptText: `Từ ba chữ số 0, ${d1}, ${d2}, hãy lập số lớn nhất có 2 chữ số khác nhau.`,
    highlightKeywords: kw(options, ['lớn nhất', '2 chữ số khác nhau']),
    answerType: asInput ? 'number_input' : 'multiple_choice',
    correctAnswer: String(ans),
    options: asInput
      ? undefined
      : buildNumericOptions(rng, ans, [d2 * 10, d1 * 10 + d2, d2 * 10 + d2], 10, 99),
    trapTag: 'so_0_hang_chuc',
    kidExplanationSteps: [
      `Để số lớn nhất, chọn chữ số lớn nhất làm hàng chục: ${d2}.`,
      `Chọn chữ số lớn thứ hai làm hàng đơn vị: ${d1}.`,
      `Số cần tìm là ${ans}.`,
    ],
    hintText: `Đặt chữ số lớn nhất ở hàng chục, chữ số lớn tiếp theo ở hàng đơn vị.`,
  };
}

export function generateTopic1Question(
  options: GeneratorOptions,
  rng?: Rng,
  forceAnswerType?: 'multiple_choice' | 'number_input',
): Question {
  const r = rng ?? createRng(options.seed);
  const { semester, level } = options;
  const asInput = forceAnswerType === 'number_input';

  if (semester === 'hk1') {
    const builders = [
      () => genCounting(r, options, asInput),
      () => genReadWriteVietnamese(r, options, asInput),
      () => genPredecessorSuccessor(r, options, asInput),
      ...(level !== 'truong' ? [() => genBetweenVsFromTo(r, options, asInput)] : []),
    ];
    return pick(r, builders)();
  }

  const builders = [
    () => genCounting(r, options, asInput),
    () => genTensOnes(r, options, asInput),
    () => genReadWriteVietnamese(r, options, asInput),
    () => genPredecessorSuccessor(r, options, asInput),
    () => genBetweenVsFromTo(r, options, asInput),
    ...(level !== 'truong' ? [() => genFormNumberZeroTrap(r, options, asInput)] : []),
  ];
  return pick(r, builders)();
}
