import type { GeneratorOptions } from '../contracts';
import type { CountingItemType, Question } from '../types';
import { attachDiversityMetadata } from './diversity';
import {
  buildNumericOptions,
  buildStringOptions,
  kw,
  maxRangeFor,
  resolveContextSession,
  runTemplateEntry,
  type TemplateEntry,
  type TopicGenContext,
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

function genCounting(
  rng: Rng,
  options: GeneratorOptions,
  asInput: boolean,
  ctx?: TopicGenContext,
): Question {
  const { semester, level } = options;
  const session = resolveContextSession(rng, ctx);
  const item = pick(rng, COUNTING_ITEMS);
  const askIntro = session.nextPhrase('askHowMany');

  if (semester === 'hk1' || level === 'truong') {
    const total = semester === 'hk1' ? randInt(rng, 3, 10) : randInt(rng, 6, 16);
    const groups =
      total > 10
        ? [
            { item: item.type, count: 10, label: '1 chục (10)' },
            { item: item.type, count: total - 10, label: `${total - 10} lẻ` },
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

    return attachDiversityMetadata(
      {
        id: uid('t1_cnt', rng),
        topic: 1,
        semester,
        level,
        promptText: `${askIntro} ${item.label} trong hình bên dưới?`,
        highlightKeywords: kw(options, ['tất cả', 'bao nhiêu']),
        visualPayload: { kind: 'counting', groups },
        answerType: asInput ? 'number_input' : 'multiple_choice',
        correctAnswer: String(total),
        options: asInput
          ? undefined
          : buildNumericOptions(rng, total, [total - 1, total + 1, total + 2], 1, semester === 'hk1' ? 10 : 20),
        kidExplanationSteps: steps,
        hintText: `Bé hãy chỉ tay đếm chậm từng ${item.label} một nhé!`,
      },
      't1_counting',
      `g1:t1_counting:${semester}:${item.type}:${total}`,
    );
  }

  // Two-group counting within 20 for HK2/all at higher levels
  const g1 = 10;
  const g2 = randInt(rng, 2, 9);
  const total = g1 + g2;
  return attachDiversityMetadata(
    {
      id: uid('t1_cnt2', rng),
      topic: 1,
      semester,
      level,
      promptText: `Quan sát hai nhóm hình. ${askIntro} ${item.label}?`,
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
    },
    't1_counting',
    `g1:t1_counting:${semester}:${item.type}:${total}`,
  );
}

function genCountingSplit5(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const item = pick(rng, COUNTING_ITEMS);
  const g1 = semester === 'hk1' ? 5 : pick(rng, [5, 6, 7, 8, 9, 10] as const);
  const g2 = semester === 'hk1' ? randInt(rng, 1, 5) : randInt(rng, 1, Math.min(9, 10 - (g1 % 10 === 0 ? 1 : g1 % 10)));
  // Ensure g1 + g2 is strictly no-carry and <= 10 in HK1
  const safeG2 = semester === 'hk1' ? Math.min(g2, 10 - g1) : g1 === 10 ? randInt(rng, 1, 9) : Math.min(g2, 9 - g1);
  const total = g1 + safeG2;

  return attachDiversityMetadata(
    {
      id: uid('t1_split5', rng),
      topic: 1,
      semester,
      level,
      promptText: `Gộp hai nhóm ${item.label} bên dưới lại thì có tất cả bao nhiêu ${item.label}?`,
      highlightKeywords: kw(options, ['Gộp', 'tất cả']),
      visualPayload: {
        kind: 'counting',
        groups: [
          { item: item.type, count: g1, label: `Nhóm 1 (${g1})` },
          { item: item.type, count: safeG2, label: `Nhóm 2 (${safeG2})` },
        ],
        operator: '+',
      },
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(total),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, total, [total - 1, total + 1, Math.abs(g1 - safeG2)], 1, semester === 'hk1' ? 10 : 20),
      kidExplanationSteps: [
        `Nhóm 1 có ${g1} ${item.label}, nhóm 2 có ${safeG2} ${item.label}.`,
        `Gộp hai nhóm lại: ${g1} + ${safeG2} = ${total} ${item.label}.`,
      ],
      hintText: `Đếm nhanh nhóm thứ nhất (${g1}) rồi đếm tiếp thêm ${safeG2} ở nhóm thứ hai.`,
    },
    't1_counting_split5',
    `g1:t1_counting_split5:${g1}+${safeG2}`,
  );
}

function genCompareVisualGroups(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const item = pick(rng, COUNTING_ITEMS);
  const maxG = semester === 'hk1' ? 9 : 10;
  const a = randInt(rng, 2, maxG);
  let b = randInt(rng, 2, maxG);
  while (b === a) {
    b = randInt(rng, 2, maxG);
  }
  const big = Math.max(a, b);
  const small = Math.min(a, b);
  const diff = big - small;

  if (asInput || rng() < 0.5) {
    const askMore = a > b;
    const promptText = askMore
      ? `Quan sát hình. Nhóm A có nhiều hơn nhóm B mấy ${item.label}?`
      : `Quan sát hình. Nhóm B có nhiều hơn nhóm A mấy ${item.label}?`;
    return attachDiversityMetadata(
      {
        id: uid('t1_cmpvis_diff', rng),
        topic: 1,
        semester,
        level,
        promptText,
        highlightKeywords: kw(options, ['nhiều hơn', 'mấy']),
        visualPayload: {
          kind: 'counting',
          groups: [
            { item: item.type, count: a, label: 'Nhóm A' },
            { item: item.type, count: b, label: 'Nhóm B' },
          ],
        },
        answerType: asInput ? 'number_input' : 'multiple_choice',
        correctAnswer: String(diff),
        options: asInput
          ? undefined
          : buildNumericOptions(rng, diff, [big, small, diff + 1], 1, semester === 'hk1' ? 10 : 15),
        kidExplanationSteps: [
          `Đếm từng nhóm: Nhóm A có ${a} ${item.label}, Nhóm B có ${b} ${item.label}.`,
          `Phần nhiều hơn là: ${big} - ${small} = ${diff} ${item.label}.`,
        ],
        hintText: `Đếm số ${item.label} ở mỗi nhóm rồi lấy số lớn trừ số bé.`,
      },
      't1_compare_visual',
      `g1:t1_compare_visual:diff:${a}:${b}`,
    );
  }

  const askMore = rng() < 0.5;
  const ans = askMore ? (a > b ? 'Nhóm A' : 'Nhóm B') : a < b ? 'Nhóm A' : 'Nhóm B';
  const keyword = askMore ? 'NHIỀU HƠN' : 'ÍT HƠN';
  return attachDiversityMetadata(
    {
      id: uid('t1_cmpvis', rng),
      topic: 1,
      semester,
      level,
      promptText: `Quan sát hai nhóm ${item.label} bên dưới. Nhóm nào có ${keyword}?`,
      highlightKeywords: kw(options, [keyword]),
      visualPayload: {
        kind: 'counting',
        groups: [
          { item: item.type, count: a, label: 'Nhóm A' },
          { item: item.type, count: b, label: 'Nhóm B' },
        ],
      },
      answerType: 'multiple_choice',
      correctAnswer: ans,
      options: buildStringOptions(rng, ans, ['Nhóm A', 'Nhóm B', 'Hai nhóm bằng nhau'], 3),
      kidExplanationSteps: [
        `Nhóm A có ${a} ${item.label}, Nhóm B có ${b} ${item.label}.`,
        `Vì ${a > b ? `${a} > ${b}` : `${a} < ${b}`} nên ${ans} có ${keyword.toLowerCase()}.`,
      ],
      hintText: `Đếm kĩ số ${item.label} ở Nhóm A và Nhóm B rồi so sánh nhé!`,
    },
    't1_compare_visual',
    `g1:t1_compare_visual:${askMore ? 'more' : 'less'}:${a}:${b}`,
  );
}

function genMatchRepresentation(rng: Rng, options: GeneratorOptions): Question {
  const { semester, level } = options;
  const item = pick(rng, COUNTING_ITEMS);
  const count = semester === 'hk1' ? randInt(rng, 2, 10) : randInt(rng, 4, 15);
  const correctWord = capitalizeFirst(numberToVietnamese(count));
  const maxOpt = semester === 'hk1' ? 10 : 20;

  const wrongNums = new Set<number>();
  for (const d of [-2, -1, 1, 2, 3, -3]) {
    const c = count + d;
    if (c >= 1 && c <= maxOpt && c !== count) wrongNums.add(c);
  }
  const wrongWords = Array.from(wrongNums).map((n) => capitalizeFirst(numberToVietnamese(n)));

  const groups =
    count > 10
      ? [
          { item: item.type, count: 10, label: '10' },
          { item: item.type, count: count - 10, label: `${count - 10}` },
        ]
      : [{ item: item.type, count }];

  return attachDiversityMetadata(
    {
      id: uid('t1_mrepr', rng),
      topic: 1,
      semester,
      level,
      promptText: `Số lượng ${item.label} trong hình được đọc bằng chữ là gì?`,
      highlightKeywords: kw(options, ['đọc bằng chữ']),
      visualPayload: { kind: 'counting', groups },
      answerType: 'multiple_choice',
      correctAnswer: correctWord,
      options: buildStringOptions(rng, correctWord, wrongWords, 4),
      kidExplanationSteps: [
        `Đếm trong hình có tất cả ${count} ${item.label}.`,
        `Số ${count} đọc là "${correctWord}".`,
      ],
      hintText: `Đếm xem có bao nhiêu ${item.label} rồi chọn đúng cách đọc bằng chữ nhé!`,
    },
    't1_match_repr',
    `g1:t1_match_repr:${item.type}:${count}`,
  );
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
    return attachDiversityMetadata(
      {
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
      },
      't1_tens_ones',
      `g1:t1_tens_ones:compose:${n}`,
    );
  }

  const askTens = rng() < 0.5;
  const answer = askTens ? tens : ones;
  const distractor = askTens ? ones : tens;
  const placeName = askTens ? 'hàng chục' : 'hàng đơn vị';
  return attachDiversityMetadata(
    {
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
    },
    't1_tens_ones',
    `g1:t1_tens_ones:place:${askTens ? 't' : 'o'}:${n}`,
  );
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
    return attachDiversityMetadata(
      {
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
      },
      't1_read_write',
      `g1:t1_read_write:write:${n}`,
    );
  }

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
  return attachDiversityMetadata(
    {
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
    },
    't1_read_write',
    `g1:t1_read_write:read:${n}`,
  );
}

function genPredecessorSuccessor(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const maxN = maxRangeFor(semester, level);

  if (semester !== 'hk1' && level !== 'truong' && rng() < 0.5) {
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
    return attachDiversityMetadata(
      {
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
      },
      't1_pred_succ',
      `g1:t1_pred_succ:riddle:${r.answer}`,
    );
  }

  const isAfter = rng() < 0.5;
  const base = isAfter ? randInt(rng, 1, maxN - 1) : randInt(rng, 2, maxN);
  const safeBase = !isAfter && base > 10 && base % 10 === 0 ? base + 1 : base;
  const safeAfterBase = isAfter && safeBase > 10 && safeBase % 10 === 9 ? safeBase - 1 : safeBase;
  const target = isAfter ? safeAfterBase : safeBase;
  const ans = isAfter ? target + 1 : target - 1;
  const opposite = isAfter ? target - 1 : target + 1;
  const label = isAfter ? 'liền sau' : 'liền trước';

  return attachDiversityMetadata(
    {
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
          ? `Số liền sau của một số thì lớn hơn số đó 1.`
          : `Số liền trước của một số thì bé hơn số đó 1.`,
        isAfter
          ? `Ta lấy ${target} + 1 = ${ans}.`
          : `Ta lấy ${target} - 1 = ${ans}.`,
      ],
      hintText: isAfter
        ? 'Muốn tìm số liền sau, ta đếm tiến thêm 1.'
        : 'Muốn tìm số liền trước, ta đếm lùi đi 1.',
    },
    't1_pred_succ',
    `g1:t1_pred_succ:${isAfter ? 'after' : 'before'}:${target}`,
  );
}

function genRiddleFindNumber(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const maxN = maxRangeFor(semester, level);
  // Unique integer strictly between a and b where b = a + 2
  const a = semester === 'hk1' ? randInt(rng, 1, 8) : randInt(rng, 10, Math.min(97, maxN - 2));
  const safeA = semester !== 'hk1' && a % 10 >= 8 ? a - 2 : a;
  const b = safeA + 2;
  const ans = safeA + 1;

  const variant = randInt(rng, 0, 1);
  if (variant === 0) {
    return attachDiversityMetadata(
      {
        id: uid('t1_ridnum', rng),
        topic: 1,
        semester,
        level,
        promptText: `Đố em tìm được số vừa LỚN HƠN ${safeA} vừa BÉ HƠN ${b}?`,
        highlightKeywords: kw(options, ['LỚN HƠN', 'BÉ HƠN']),
        answerType: asInput ? 'number_input' : 'multiple_choice',
        correctAnswer: String(ans),
        options: asInput
          ? undefined
          : buildNumericOptions(rng, ans, [safeA, b, ans + 2], 0, semester === 'hk1' ? 10 : 100),
        kidExplanationSteps: [
          `Đếm lần lượt từ ${safeA} đến ${b}: ${safeA}, ${ans}, ${b}.`,
          `Số đứng giữa, vừa lớn hơn ${safeA} vừa bé hơn ${b}, chính là ${ans}.`,
        ],
        hintText: `Đếm nhẩm từ ${safeA} lên ${b} để thấy số ở giữa nhé!`,
      },
      't1_riddle_between',
      `g1:t1_riddle_between:${safeA}:${b}`,
    );
  }

  // Ask largest number strictly less than b (ans = b - 1)
  return attachDiversityMetadata(
    {
      id: uid('t1_ridmax', rng),
      topic: 1,
      semester,
      level,
      promptText: `Số LỚN NHẤT nhưng vẫn BÉ HƠN ${b} là số nào?`,
      highlightKeywords: kw(options, ['LỚN NHẤT', 'BÉ HƠN']),
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(ans),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, ans, [b, safeA, b + 1], 0, semester === 'hk1' ? 10 : 100),
      kidExplanationSteps: [
        `Các số bé hơn ${b} gần nhất là ${safeA}, ${ans}.`,
        `Số lớn nhất trong các số bé hơn ${b} là ${b} - 1 = ${ans}.`,
      ],
      hintText: `Số bé hơn ${b} mà lớn nhất chính là số đứng liền trước ${b}.`,
    },
    't1_riddle_between',
    `g1:t1_riddle_between:maxlt:${b}`,
  );
}

export function genBetweenVsFromTo(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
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
    b = a + gap;
  }

  const list: number[] = [];
  if (isBetween) {
    for (let x = a + 1; x < b; x++) list.push(x);
  } else {
    for (let x = a; x <= b; x++) list.push(x);
  }
  const ans = list.length;
  const trapDistractor = isBetween ? b - a + 1 : b - a - 1;

  return attachDiversityMetadata(
    {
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
    },
    't1_between_fromto',
    `g1:t1_between_fromto:${isBetween ? 'mid' : 'inc'}:${a}:${b}`,
  );
}

function genDigitCards(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const mode = pick(rng, ['zero_min', 'zero_max', 'nonzero_min', 'nonzero_max_repeat'] as const);

  if (mode === 'zero_min') {
    const [d1, d2] = pickDistinct(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9], 2).sort((x, y) => x - y);
    const ans = d1 * 10;
    return attachDiversityMetadata(
      {
        id: uid('t1_zero', rng),
        topic: 1,
        semester,
        level,
        promptText: `Từ ba chữ số 0, ${d1}, ${d2}, hãy lập số BÉ NHẤT có 2 chữ số khác nhau.`,
        highlightKeywords: kw(options, ['BÉ NHẤT', '2 chữ số khác nhau']),
        answerType: asInput ? 'number_input' : 'multiple_choice',
        correctAnswer: String(ans),
        options: asInput
          ? undefined
          : buildNumericOptions(rng, ans, [d1 * 10 + d2, d2 * 10, d1], 1, 99),
        trapTag: 'so_0_hang_chuc',
        kidExplanationSteps: [
          `Chữ số hàng chục KHÔNG ĐƯỢC là 0 (vì 0${d1} chỉ có 1 chữ số).`,
          `Chọn chữ số bé nhất khác 0 làm hàng chục: ${d1}.`,
          `Chọn chữ số bé nhất còn lại làm hàng đơn vị: 0. Số cần tìm là ${ans}.`,
        ],
        hintText: `Cẩn thận bẫy! Số có 2 chữ số không thể bắt đầu bằng chữ số 0.`,
      },
      't1_digit_cards',
      `g1:t1_digit_cards:zero_min:${d1}:${d2}`,
    );
  }

  if (mode === 'zero_max') {
    const [d1, d2] = pickDistinct(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9], 2).sort((x, y) => x - y);
    const ans = d2 * 10 + d1;
    return attachDiversityMetadata(
      {
        id: uid('t1_max2', rng),
        topic: 1,
        semester,
        level,
        promptText: `Từ ba chữ số 0, ${d1}, ${d2}, hãy lập số LỚN NHẤT có 2 chữ số khác nhau.`,
        highlightKeywords: kw(options, ['LỚN NHẤT', '2 chữ số khác nhau']),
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
      },
      't1_digit_cards',
      `g1:t1_digit_cards:zero_max:${d1}:${d2}`,
    );
  }

  const [d1, d2, d3] = pickDistinct(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9], 3).sort((x, y) => x - y);
  if (mode === 'nonzero_min') {
    const ans = d1 * 10 + d2;
    return attachDiversityMetadata(
      {
        id: uid('t1_card_min', rng),
        topic: 1,
        semester,
        level,
        promptText: `Từ ba thẻ số ${d1}, ${d2}, ${d3}, hãy ghép số BÉ NHẤT có 2 chữ số khác nhau.`,
        highlightKeywords: kw(options, ['BÉ NHẤT', '2 chữ số khác nhau']),
        answerType: asInput ? 'number_input' : 'multiple_choice',
        correctAnswer: String(ans),
        options: asInput
          ? undefined
          : buildNumericOptions(rng, ans, [d2 * 10 + d1, d1 * 10 + d3, d1 * 10 + d1], 10, 99),
        kidExplanationSteps: [
          `Chọn chữ số bé nhất làm hàng chục: ${d1}.`,
          `Chọn chữ số bé tiếp theo làm hàng đơn vị: ${d2}.`,
          `Số bé nhất ghép được là ${ans}.`,
        ],
        hintText: `Đặt chữ số bé nhất ở hàng chục rồi đến chữ số bé thứ hai.`,
      },
      't1_digit_cards',
      `g1:t1_digit_cards:nz_min:${d1}:${d2}:${d3}`,
    );
  }

  const ans = d3 * 10 + d3;
  return attachDiversityMetadata(
    {
      id: uid('t1_card_rep', rng),
      topic: 1,
      semester,
      level,
      promptText: `Từ các chữ số ${d1}, ${d2}, ${d3}, số LỚN NHẤT có 2 chữ số (có thể lặp lại chữ số) là số nào?`,
      highlightKeywords: kw(options, ['LỚN NHẤT', 'có thể lặp lại']),
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(ans),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, ans, [d3 * 10 + d2, d2 * 10 + d3, d2 * 10 + d2], 10, 99),
      kidExplanationSteps: [
        `Vì được phép lặp lại chữ số, ta chọn chữ số lớn nhất (${d3}) cho cả hàng chục và hàng đơn vị.`,
        `Số cần tìm là ${ans}.`,
      ],
      hintText: `Được lặp lại chữ số nên cả hàng chục và hàng đơn vị đều chọn chữ số lớn nhất!`,
    },
    't1_digit_cards',
    `g1:t1_digit_cards:nz_rep:${d1}:${d2}:${d3}`,
  );
}

function genNumberChart100Neighbor(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const maxN = maxRangeFor(semester, level);
  // 1-100 chart has 10 numbers per row (1..10, 11..20, ..., 91..100)
  // Pick a cell N so right (+1), left (-1), below (+10), above (-10) are all strictly no-carry / no-borrow!
  const maxRow = Math.max(2, Math.min(9, Math.floor(maxN / 10)));
  const row = randInt(rng, 2, maxRow); // tens digit = row - 1 (at least 1)
  const col = randInt(rng, 2, 8); // ones digit in 2..8 -> +1 and -1 never cross ten!
  const n = (row - 1) * 10 + col;

  const dirs = [
    { label: 'ngay bên phải', delta: 1, op: '+ 1', ans: n + 1 },
    { label: 'ngay bên trái', delta: -1, op: '- 1', ans: n - 1 },
    { label: 'ngay phía dưới', delta: 10, op: '+ 10', ans: n + 10 },
    { label: 'ngay phía trên', delta: -10, op: '- 10', ans: n - 10 },
  ].filter((d) => d.ans >= 1 && d.ans <= maxN);

  const chosen = pick(rng, dirs);
  const ans = chosen.ans;

  return attachDiversityMetadata(
    {
      id: uid('t1_chart', rng),
      topic: 1,
      semester,
      level,
      promptText: `Trên bảng các số từ 1 đến 100 (mỗi hàng có 10 số), số nằm ${chosen.label} của ô số ${n} là số nào?`,
      highlightKeywords: kw(options, ['bảng các số từ 1 đến 100', chosen.label]),
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(ans),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, ans, [n + 1, n - 1, n + 10, n - 10].filter((v) => v !== ans), 1, 100),
      kidExplanationSteps: [
        `Trên bảng 100 số (mỗi hàng 10 số): sang phải tăng 1, sang trái giảm 1, xuống dưới tăng 10, lên trên giảm 10.`,
        `Ô nằm ${chosen.label} của số ${n} là: ${n} ${chosen.op} = ${ans}.`,
      ],
      hintText: `Mỗi hàng có 10 số: ngang thì cộng/trừ 1, dọc thì cộng/trừ 10 nhé!`,
    },
    't1_chart_100',
    `g1:t1_chart_100:${chosen.delta}:${n}`,
  );
}

function buildTopic1Entries(
  options: GeneratorOptions,
  rng: Rng,
  forceAnswerType?: 'multiple_choice' | 'number_input',
  ctx?: TopicGenContext,
): TemplateEntry[] {
  const { semester, level } = options;
  const asInput = forceAnswerType === 'number_input';

  if (semester === 'hk1') {
    const entries: TemplateEntry[] = [
      { id: 't1_counting', build: () => genCounting(rng, options, asInput, ctx) },
      { id: 't1_counting_split5', build: () => genCountingSplit5(rng, options, asInput) },
      { id: 't1_compare_visual', build: () => genCompareVisualGroups(rng, options, asInput) },
      { id: 't1_read_write', build: () => genReadWriteVietnamese(rng, options, asInput) },
      { id: 't1_pred_succ', build: () => genPredecessorSuccessor(rng, options, asInput) },
      { id: 't1_riddle_between', build: () => genRiddleFindNumber(rng, options, asInput) },
    ];
    if (!asInput) {
      entries.push({ id: 't1_match_repr', build: () => genMatchRepresentation(rng, options) });
    }
    if (level !== 'truong') {
      entries.push({ id: 't1_between_fromto', build: () => genBetweenVsFromTo(rng, options, asInput) });
    }
    return entries;
  }

  const entries: TemplateEntry[] = [
    { id: 't1_counting', build: () => genCounting(rng, options, asInput, ctx) },
    { id: 't1_counting_split5', build: () => genCountingSplit5(rng, options, asInput) },
    { id: 't1_compare_visual', build: () => genCompareVisualGroups(rng, options, asInput) },
    { id: 't1_tens_ones', build: () => genTensOnes(rng, options, asInput) },
    { id: 't1_read_write', build: () => genReadWriteVietnamese(rng, options, asInput) },
    { id: 't1_pred_succ', build: () => genPredecessorSuccessor(rng, options, asInput) },
    { id: 't1_riddle_between', build: () => genRiddleFindNumber(rng, options, asInput) },
    { id: 't1_between_fromto', build: () => genBetweenVsFromTo(rng, options, asInput) },
    { id: 't1_chart_100', build: () => genNumberChart100Neighbor(rng, options, asInput) },
  ];
  if (!asInput) {
    entries.push({ id: 't1_match_repr', build: () => genMatchRepresentation(rng, options) });
  }
  if (level !== 'truong') {
    entries.push({ id: 't1_digit_cards', build: () => genDigitCards(rng, options, asInput) });
  }
  return entries;
}

export function getTopic1TemplateIds(
  options: GeneratorOptions,
  forceAnswerType?: 'multiple_choice' | 'number_input',
): string[] {
  return buildTopic1Entries(options, createRng(1), forceAnswerType).map((e) => e.id);
}

export function generateTopic1Question(
  options: GeneratorOptions,
  rng?: Rng,
  forceAnswerType?: 'multiple_choice' | 'number_input',
  ctx?: TopicGenContext,
): Question {
  const r = rng ?? createRng(options.seed);
  const entries = buildTopic1Entries(options, r, forceAnswerType, ctx);
  return runTemplateEntry(entries, r, ctx);
}
