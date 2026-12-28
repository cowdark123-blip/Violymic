import type { GeneratorOptions } from '../../contracts';
import type { Question } from '../../types';
import type { ContextSession } from '../contextBank';
import { pick, randInt, shuffle, uid, type Rng } from '../rng';
import { formatViNumber } from '../vietnameseNumbers';
import {
  allowDivisibility,
  buildNumericOptions4,
  finalizeQuestion4,
  kw4,
  pickStudentName,
  shouldUseInput4,
  type ForceAnswerType4,
} from './helpers4';

function countPageDigits(n: number): number {
  if (n <= 9) return n;
  if (n <= 99) return 9 + (n - 9) * 2;
  return 9 + 180 + (n - 99) * 3;
}

/** Core Template 1: Arithmetic sequence forward / backward / missing middle */
function genCoreArithSequence(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const useInput = shouldUseInput4(rng, forceAnswerType, 0.5);
  const mode = pick(rng, ['next_add', 'next_sub', 'missing_mid'] as const);
  let promptText = '';
  let ans = 0;
  let steps: string[] = [];
  let hint = '';

  if (mode === 'next_add') {
    const first = randInt(rng, 3, 25);
    const d = pick(rng, [2, 3, 4, 5, 6, 7, 8, 9]);
    const terms = [first, first + d, first + 2 * d, first + 3 * d];
    ans = first + 4 * d;
    promptText = `Tìm số tiếp theo của dãy số cách đều sau: ${terms.join('; ')}; ...`;
    steps = [
      `Quy luật của dãy số: mỗi số đứng sau lớn hơn số đứng trước ${d} đơn vị (${terms[1]} - ${terms[0]} = ${d}).`,
      `Số tiếp theo là: ${terms[3]} + ${d} = ${ans}.`,
    ];
    hint = 'Tìm khoảng cách giữa hai số liên tiếp rồi cộng thêm vào số cuối cùng.';
  } else if (mode === 'next_sub') {
    const d = pick(rng, [3, 4, 5, 6, 7, 8]);
    const ansVal = randInt(rng, 5, 30);
    const terms = [ansVal + 4 * d, ansVal + 3 * d, ansVal + 2 * d, ansVal + d];
    ans = ansVal;
    promptText = `Tìm số tiếp theo của dãy số giảm đều sau: ${terms.join('; ')}; ...`;
    steps = [
      `Quy luật của dãy số: mỗi số đứng sau bé hơn số đứng trước ${d} đơn vị (${terms[0]} - ${terms[1]} = ${d}).`,
      `Số tiếp theo là: ${terms[3]} - ${d} = ${ans}.`,
    ];
    hint = 'Tìm xem mỗi bước dãy số giảm đi bao nhiêu đơn vị rồi trừ tiếp.';
  } else {
    const first = randInt(rng, 4, 24);
    const d = pick(rng, [3, 4, 5, 6, 8, 9]);
    ans = first + 2 * d;
    const seqStr = `${first}; ${first + d}; ...; ${first + 3 * d}; ${first + 4 * d}`;
    promptText = `Điền số thích hợp vào chỗ chấm trong dãy số cách đều: ${seqStr}.`;
    steps = [
      `Khoảng cách giữa hai số liên tiếp là: ${first + d} - ${first} = ${d}.`,
      `Số cần điền là: ${first + d} + ${d} = ${ans} (kiểm tra: ${ans} + ${d} = ${first + 3 * d}).`,
    ];
    hint = 'Xác định khoảng cách giữa hai số liền kề rồi cộng vào số đứng trước chỗ chấm.';
  }

  if (useInput) {
    return finalizeQuestion4(
      {
        id: uid('g4_t7_core_in', rng),
        grade: 4,
        topic: 7,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, ['dãy số', 'quy luật']),
        answerType: 'number_input',
        correctAnswer: String(ans),
        kidExplanationSteps: steps,
        hintText: hint,
      },
      'g4_t7_core_arith_fwd',
    );
  }

  return finalizeQuestion4(
    {
      id: uid('g4_t7_core_mc', rng),
      grade: 4,
      topic: 7,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, ['dãy số']),
      answerType: 'multiple_choice',
      correctAnswer: formatViNumber(ans),
      options: buildNumericOptions4(rng, ans, [ans + 2, Math.max(1, ans - 2), ans + 4], 1, 9_999, formatViNumber),
      kidExplanationSteps: steps,
      hintText: hint,
    },
    'g4_t7_core_arith_fwd',
  );
}

/** Core Template 2: Alternating 2-rule sequence (+a, +b, +a, +b...) */
function genAltTwoRuleSequence(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const start = randInt(rng, 2, 18);
  const d1 = randInt(rng, 2, 6);
  let d2 = randInt(rng, 3, 9);
  while (d2 === d1) d2 = randInt(rng, 3, 9);

  const t1 = start;
  const t2 = t1 + d1;
  const t3 = t2 + d2;
  const t4 = t3 + d1;
  const t5 = t4 + d2;
  const ans = t5 + d1;

  const promptText = `Tìm số thích hợp điền vào chỗ chấm theo quy luật: ${t1}; ${t2}; ${t3}; ${t4}; ${t5}; ...`;
  const steps = [
    `Xét hiệu giữa các số liên tiếp: +${d1}; +${d2}; +${d1}; +${d2}.`,
    `Quy luật lặp lại xen kẽ cộng ${d1} rồi cộng ${d2}.`,
    `Số tiếp theo là: ${t5} + ${d1} = ${ans}.`,
  ];

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.5);
  if (useInput) {
    return finalizeQuestion4(
      {
        id: uid('g4_t7_alt_in', rng),
        grade: 4,
        topic: 7,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, ['quy luật']),
        answerType: 'number_input',
        correctAnswer: String(ans),
        kidExplanationSteps: steps,
        hintText: 'Tính hiệu giữa hai số liên tiếp để phát hiện hai bước tăng xen kẽ nhau.',
      },
      'g4_t7_core_alt_two_rule',
    );
  }

  return finalizeQuestion4(
    {
      id: uid('g4_t7_alt_mc', rng),
      grade: 4,
      topic: 7,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, ['quy luật']),
      answerType: 'multiple_choice',
      correctAnswer: String(ans),
      options: buildNumericOptions4(rng, ans, [t5 + d2, ans + 2, Math.max(1, ans - 2)], 1, 999, String),
      kidExplanationSteps: steps,
      hintText: 'Quan sát khoảng cách xen kẽ giữa các số liên tiếp.',
    },
    'g4_t7_core_alt_two_rule',
  );
}

/** Core Template 3: Small Fibonacci-like additive sequence */
function genFibonacciAdditive(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const a = randInt(rng, 1, 6);
  const b = randInt(rng, a + 1, a + 6);
  const c = a + b;
  const d = b + c;
  const e = c + d;
  const ans = d + e;

  const promptText = `Tìm số tiếp theo của dãy số theo quy luật sau: ${a}; ${b}; ${c}; ${d}; ${e}; ...`;
  const steps = [
    `Nhận xét quy luật: kể từ số thứ ba, mỗi số bằng tổng của hai số đứng liền trước nó (${a} + ${b} = ${c}; ${b} + ${c} = ${d}; ${c} + ${d} = ${e}).`,
    `Vậy số tiếp theo là: ${d} + ${e} = ${ans}.`,
  ];

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.5);
  if (useInput) {
    return finalizeQuestion4(
      {
        id: uid('g4_t7_fib_in', rng),
        grade: 4,
        topic: 7,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, ['quy luật']),
        answerType: 'number_input',
        correctAnswer: String(ans),
        kidExplanationSteps: steps,
        hintText: 'Thử cộng hai số đứng liền trước nhau xem có ra số tiếp theo không!',
      },
      'g4_t7_core_fib_add',
    );
  }

  return finalizeQuestion4(
    {
      id: uid('g4_t7_fib_mc', rng),
      grade: 4,
      topic: 7,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, ['quy luật']),
      answerType: 'multiple_choice',
      correctAnswer: String(ans),
      options: buildNumericOptions4(rng, ans, [e + d - c, ans + 3, Math.max(1, ans - 3)], 1, 999, String),
      kidExplanationSteps: steps,
      hintText: 'Mỗi số bằng tổng của hai số ngay trước nó.',
    },
    'g4_t7_core_fib_add',
  );
}

/** Core Template 4: Daily growth word pattern (with unit, safe for level='truong') */
function genCoreWordGrowth(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
  ctxSession?: ContextSession,
): Question {
  const student = pickStudentName(rng, ctxSession);
  const start = randInt(rng, 5, 18);
  const step = pick(rng, [3, 4, 5, 6, 8]);
  const ans = start + step * 3;
  const sc = pick(rng, [
    { unit: 'trang', action: 'đọc sách', noun: 'trang sách' },
    { unit: 'bài', action: 'làm bài tập toán', noun: 'bài tập' },
    { unit: 'bước', action: 'nhảy dây', noun: 'lượt nhảy' },
  ]);

  const promptText = `Bạn ${student} ${sc.action} theo quy luật tăng đều mỗi ngày: ngày thứ nhất đạt ${start} ${sc.unit}, ngày thứ hai đạt ${start + step} ${sc.unit}, ngày thứ ba đạt ${start + step * 2} ${sc.unit}. Hỏi ngày thứ tư bạn ${student} đạt bao nhiêu ${sc.unit}?`;
  const steps = [
    `Mỗi ngày số ${sc.noun} tăng thêm: ${start + step} - ${start} = ${step} (${sc.unit}).`,
    `Ngày thứ tư bạn ${student} đạt: ${start + step * 2} + ${step} = ${ans} (${sc.unit}).`,
  ];

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);
  if (useInput) {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return finalizeQuestion4(
      {
        id: uid('g4_t7_cw_in', rng),
        grade: 4,
        topic: 7,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, ['quy luật tăng đều', 'ngày thứ tư']),
        answerType,
        correctAnswer: String(ans),
        unit: answerType === 'number_with_unit' ? sc.unit : undefined,
        kidExplanationSteps: steps,
        hintText: `Tìm xem mỗi ngày tăng thêm bao nhiêu ${sc.unit} rồi cộng tiếp vào ngày thứ ba.`,
      },
      'g4_t7_core_word_growth',
    );
  }

  const correctStr = `${ans} ${sc.unit}`;
  return finalizeQuestion4(
    {
      id: uid('g4_t7_cw_mc', rng),
      grade: 4,
      topic: 7,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, ['quy luật tăng đều', 'ngày thứ tư']),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(rng, ans, [ans + step, Math.max(1, ans - step), ans + 2], 1, 500, (v) => `${v} ${sc.unit}`),
      kidExplanationSteps: steps,
      hintText: 'Cộng khoảng tăng mỗi ngày vào kết quả của ngày thứ ba.',
    },
    'g4_t7_core_word_growth',
  );
}

/** Template 5: Arithmetic sequence nth term & count terms (huyen+) */
function genSeqNthOrCount(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const mode = rng() < 0.5 ? 'nth' : 'count';
  const first = randInt(rng, 2, 15);
  const d = pick(rng, [2, 3, 4, 5]);
  const count = randInt(rng, 10, options.level === 'huyen' ? 24 : 40);
  const last = first + (count - 1) * d;
  const seqPreview = `${first}; ${first + d}; ${first + 2 * d}; ...`;

  const ans = mode === 'nth' ? last : count;
  const promptText =
    mode === 'nth'
      ? `Cho dãy số cách đều: ${seqPreview}. Tìm số hạng thứ ${count} của dãy số trên.`
      : `Dãy số cách đều ${seqPreview}; ${last} có tất cả bao nhiêu số hạng?`;
  const steps =
    mode === 'nth'
      ? [
          `Khoảng cách giữa hai số liên tiếp là d = ${first + d} - ${first} = ${d}.`,
          `Áp dụng công thức: Số hạng thứ ${count} = Số đầu + (${count} - 1) × ${d}.`,
          `Kết quả: ${first} + ${count - 1} × ${d} = ${first} + ${(count - 1) * d} = ${ans}.`,
        ]
      : [
          `Khoảng cách giữa hai số liên tiếp là d = ${d}.`,
          'Công thức tính số số hạng: (Số cuối - Số đầu) : d + 1.',
          `Số số hạng = (${last} - ${first}) : ${d} + 1 = ${(last - first) / d} + 1 = ${count} (số hạng).`,
        ];

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);
  if (useInput) {
    return finalizeQuestion4(
      {
        id: uid('g4_t7_seq_in', rng),
        grade: 4,
        topic: 7,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, ['dãy số cách đều', mode === 'nth' ? `thứ ${count}` : 'bao nhiêu số hạng']),
        answerType: 'number_input',
        correctAnswer: String(ans),
        kidExplanationSteps: steps,
        hintText:
          mode === 'nth'
            ? 'Số hạng thứ n = Số đầu + (n - 1) × khoảng cách.'
            : 'Số số hạng = (Số cuối - Số đầu) : khoảng cách + 1.',
      },
      'g4_t7_seq_nth_count',
    );
  }

  const correctStr = formatViNumber(ans);
  return finalizeQuestion4(
    {
      id: uid('g4_t7_seq_mc', rng),
      grade: 4,
      topic: 7,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, ['dãy số cách đều']),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(rng, ans, [ans + d, Math.max(1, ans - d), ans + 1], 1, 999_999, formatViNumber),
      kidExplanationSteps: steps,
      hintText: 'Xác định khoảng cách d rồi áp dụng công thức dãy số cách đều.',
    },
    'g4_t7_seq_nth_count',
  );
}

/** Template 6: Gauss sum of arithmetic sequence (huyen+, HK1 keeps count 5..9!) */
function genSeqGaussSum(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const isHk1 = options.semester === 'hk1';
  const first = randInt(rng, 2, 12);
  const d = pick(rng, [2, 3, 4, 5]);
  const count = isHk1 ? randInt(rng, 5, 9) : randInt(rng, 8, 22);
  const last = first + (count - 1) * d;
  const ans = ((first + last) * count) / 2;

  const promptText = `Tính tổng của dãy số cách đều sau: ${first} + ${first + d} + ${first + 2 * d} + ... + ${last}.`;
  const steps = [
    `Bước 1: Tìm số số hạng = (${last} - ${first}) : ${d} + 1 = ${count} (số hạng).`,
    `Bước 2: Tính tổng = (Số đầu + Số cuối) × Số số hạng : 2 = (${first} + ${last}) × ${count} : 2 = ${formatViNumber(ans)}.`,
  ];

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);
  if (useInput) {
    return finalizeQuestion4(
      {
        id: uid('g4_t7_sum_in', rng),
        grade: 4,
        topic: 7,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, ['tổng', 'dãy số cách đều']),
        answerType: 'number_input',
        correctAnswer: String(ans),
        kidExplanationSteps: steps,
        hintText: 'Tìm số số hạng trước, rồi Tổng = (Số đầu + Số cuối) × Số số hạng : 2.',
      },
      'g4_t7_seq_sum',
    );
  }

  const correctStr = formatViNumber(ans);
  return finalizeQuestion4(
    {
      id: uid('g4_t7_sum_mc', rng),
      grade: 4,
      topic: 7,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, ['tổng', 'dãy số cách đều']),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(rng, ans, [ans + d, Math.max(1, ans - d), ans + first], 1, 999_999, formatViNumber),
      kidExplanationSteps: steps,
      hintText: 'Áp dụng công thức tính tổng dãy số cách đều.',
    },
    'g4_t7_seq_sum',
  );
}

/** Template 7: Book page digit counting (forward & reverse, huyen+) */
function genBookPages(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const reverse = (options.level === 'tinh' || options.level === 'quoc_gia') && rng() < 0.5;
  const pages = randInt(rng, 45, 220);
  const digits = countPageDigits(pages);

  const ans = reverse ? pages : digits;
  const unit = reverse ? 'trang' : 'chữ số';

  const promptText = reverse
    ? `Để đánh số trang một quyển sách bắt đầu từ trang 1, người ta đã dùng tất cả ${formatViNumber(digits)} chữ số. Hỏi quyển sách đó có bao nhiêu trang?`
    : `Để đánh số trang một quyển sách dày ${pages} trang (từ trang 1 đến trang ${pages}), cần dùng tất cả bao nhiêu chữ số?`;

  const steps = reverse
    ? pages <= 99
      ? [
          'Từ trang 1 đến trang 9 (9 trang) dùng: 9 × 1 = 9 chữ số.',
          `Số chữ số còn lại dùng cho các trang có 2 chữ số: ${digits} - 9 = ${digits - 9} chữ số.`,
          `Số trang có 2 chữ số là: ${digits - 9} : 2 = ${pages - 9} trang.`,
          `Tổng số trang của quyển sách là: 9 + ${pages - 9} = ${pages} trang.`,
        ]
      : [
          'Từ trang 1 đến 9 dùng 9 chữ số; từ trang 10 đến 99 (90 trang) dùng 90 × 2 = 180 chữ số (tổng 189 chữ số).',
          `Số chữ số dùng cho trang 3 chữ số: ${digits} - 189 = ${digits - 189} chữ số.`,
          `Số trang có 3 chữ số: ${digits - 189} : 3 = ${pages - 99} trang.`,
          `Tổng số trang là: 99 + ${pages - 99} = ${pages} trang.`,
        ]
    : pages <= 99
      ? [
          'Trang 1 → 9 có 9 trang (1 chữ số): 9 × 1 = 9 chữ số.',
          `Trang 10 → ${pages} có ${pages - 9} trang (2 chữ số): ${pages - 9} × 2 = ${(pages - 9) * 2} chữ số.`,
          `Tổng số chữ số: 9 + ${(pages - 9) * 2} = ${digits} chữ số.`,
        ]
      : [
          'Trang 1 → 9: 9 chữ số. Trang 10 → 99 (90 trang): 90 × 2 = 180 chữ số.',
          `Trang 100 → ${pages} (${pages - 99} trang): ${pages - 99} × 3 = ${(pages - 99) * 3} chữ số.`,
          `Tổng cộng: 9 + 180 + ${(pages - 99) * 3} = ${digits} chữ số.`,
        ];

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);
  if (useInput) {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return finalizeQuestion4(
      {
        id: uid('g4_t7_book_in', rng),
        grade: 4,
        topic: 7,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, ['đánh số trang', reverse ? 'bao nhiêu trang' : 'bao nhiêu chữ số']),
        answerType,
        correctAnswer: String(ans),
        unit: answerType === 'number_with_unit' ? unit : undefined,
        kidExplanationSteps: steps,
        hintText: 'Tách riêng nhóm trang 1 chữ số (1–9), 2 chữ số (10–99) và 3 chữ số (100 trở lên).',
      },
      'g4_t7_book_pages',
    );
  }

  const correctStr = `${formatViNumber(ans)} ${unit}`;
  return finalizeQuestion4(
    {
      id: uid('g4_t7_book_mc', rng),
      grade: 4,
      topic: 7,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, ['đánh số trang', reverse ? 'bao nhiêu trang' : 'bao nhiêu chữ số']),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(rng, ans, [ans + 9, Math.max(1, ans - 9), ans + 1], 1, 9_999, (v) => `${formatViNumber(v)} ${unit}`),
      kidExplanationSteps: steps,
      hintText: 'Nhớ nhóm 1–9 dùng 9 chữ số và 10–99 dùng 180 chữ số.',
    },
    'g4_t7_book_pages',
  );
}

/** Template 8: Tree planting — ALL 4 types (hai đầu, một đầu, không đầu nào, vòng kín, + cả hai bên đường) */
export function genTreePlantingTrap4(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const mode = pick(rng, ['both_ends', 'one_end', 'no_ends', 'closed_loop', 'both_sides'] as const);
  const d = pick(rng, [4, 5, 6, 8, 10]);
  const gaps = randInt(rng, 10, 35);
  const length = gaps * d;

  let ans = 0;
  let promptText = '';
  let steps: string[] = [];
  let keywords: string[] = [];
  let hint = '';
  let wrongTrap = gaps;

  if (mode === 'both_ends') {
    ans = gaps + 1;
    wrongTrap = gaps;
    promptText = `Trên một bên đoạn đường thẳng dài ${length} m, người ta trồng cây cách đều nhau ${d} m, biết HAI ĐẦU ĐƯỜNG ĐỀU CÓ CÂY. Hỏi có tất cả bao nhiêu cây?`;
    keywords = ['HAI ĐẦU ĐƯỜNG ĐỀU CÓ CÂY'];
    steps = [
      `Số khoảng cách giữa các cây là: ${length} : ${d} = ${gaps} (khoảng).`,
      `Vì hai đầu đường đều trồng cây nên số cây = số khoảng + 1 = ${gaps} + 1 = ${ans} (cây).`,
    ];
    hint = 'Đường thẳng trồng cả hai đầu: Số cây = (Chiều dài : Khoảng cách) + 1.';
  } else if (mode === 'one_end') {
    ans = gaps;
    wrongTrap = gaps + 1;
    promptText = `Dọc theo một bên đoạn đường thẳng dài ${length} m, người ta trồng cây cách đều nhau ${d} m, biết CHỈ CÓ MỘT ĐẦU ĐƯỜNG CÓ CÂY (đầu kia là cổng trường không trồng). Hỏi trồng được bao nhiêu cây?`;
    keywords = ['CHỈ CÓ MỘT ĐẦU ĐƯỜNG CÓ CÂY'];
    steps = [
      `Số khoảng cách là: ${length} : ${d} = ${gaps} (khoảng).`,
      `Vì chỉ trồng cây ở MỘT đầu đường nên số cây đúng bằng số khoảng: ${ans} (cây).`,
    ];
    hint = 'Trồng ở đúng một đầu đường: Số cây = Chiều dài : Khoảng cách.';
  } else if (mode === 'no_ends') {
    ans = gaps - 1;
    wrongTrap = gaps + 1;
    promptText = `Giữa hai tòa nhà cách nhau ${length} m, người ta trồng một hàng cây cách đều nhau ${d} m sao cho KHÔNG CÓ CÂY NÀO Ở HAI ĐẦU sát tường. Hỏi trồng được bao nhiêu cây?`;
    keywords = ['KHÔNG CÓ CÂY NÀO Ở HAI ĐẦU'];
    steps = [
      `Số khoảng cách là: ${length} : ${d} = ${gaps} (khoảng).`,
      `Vì KHÔNG trồng cây ở cả hai đầu nên số cây = số khoảng - 1 = ${gaps} - 1 = ${ans} (cây).`,
    ];
    hint = 'Không trồng cây ở hai đầu đường: Số cây = (Chiều dài : Khoảng cách) - 1.';
  } else if (mode === 'closed_loop') {
    ans = gaps;
    wrongTrap = gaps + 1;
    promptText = `Xung quanh một hồ nước hình tròn có chu vi ${length} m, người ta trồng cây cách đều nhau ${d} m một cây. Hỏi trồng được tất cả bao nhiêu cây?`;
    keywords = ['hình tròn', 'chu vi'];
    steps = [
      'Hồ nước là đường KHÉP KÍN, nên số cây đúng bằng số khoảng cách.',
      `Số cây trồng được là: ${length} : ${d} = ${gaps} (cây).`,
    ];
    hint = 'Đường khép kín (vòng tròn): Số cây = Chu vi : Khoảng cách.';
  } else {
    ans = (gaps + 1) * 2;
    wrongTrap = gaps * 2;
    promptText = `Trên một đoạn đường thẳng dài ${length} m, người ta trồng cây ở CẢ HAI BÊN ĐƯỜNG, cây cách cây ${d} m và HAI ĐẦU ĐƯỜNG ĐỀU CÓ CÂY. Hỏi trồng được tất cả bao nhiêu cây?`;
    keywords = ['CẢ HAI BÊN ĐƯỜNG', 'HAI ĐẦU ĐƯỜNG ĐỀU CÓ CÂY'];
    steps = [
      `Số khoảng cách trên một bên đường: ${length} : ${d} = ${gaps} (khoảng).`,
      `Vì trồng ở cả hai đầu đường nên mỗi bên có: ${gaps} + 1 = ${gaps + 1} (cây).`,
      `Trồng CẢ HAI BÊN ĐƯỜNG nên tổng số cây là: ${gaps + 1} × 2 = ${ans} (cây).`,
    ];
    hint = 'Tính số cây một bên đường (+1 vì trồng hai đầu), sau đó nhân 2 cho cả hai bên đường.';
  }

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);
  if (useInput) {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return finalizeQuestion4(
      {
        id: uid('g4_t7_tree_in', rng),
        grade: 4,
        topic: 7,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, keywords),
        answerType,
        correctAnswer: String(ans),
        unit: answerType === 'number_with_unit' ? 'cây' : undefined,
        trapTag: 'trong_cay_hai_dau',
        kidExplanationSteps: steps,
        hintText: hint,
      },
      'g4_t7_tree_planting',
    );
  }

  const correctStr = `${ans} cây`;
  return finalizeQuestion4(
    {
      id: uid('g4_t7_tree_mc', rng),
      grade: 4,
      topic: 7,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, keywords),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(rng, ans, [wrongTrap, ans + 2, Math.max(1, ans - 2)], 1, 500, (v) => `${v} cây`),
      trapTag: 'trong_cay_hai_dau',
      kidExplanationSteps: steps,
      hintText: hint,
    },
    'g4_t7_tree_planting',
  );
}

/** Template 9: Last digit of simple product (huyen+, HK1 1-digit factors!) */
function genLastDigitProduct(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const isHk1 = options.semester === 'hk1';
  const mode = pick(rng, ['ends_zero', 'ends_five', 'three_factors'] as const);
  let expr = '';
  let ans = 0;
  let steps: string[] = [];

  if (mode === 'ends_zero') {
    const start = isHk1 ? 1 : pick(rng, [1, 11, 21]);
    expr = `${start} × ${start + 1} × ${start + 2} × ${start + 3} × ${start + 4}`;
    ans = 0;
    steps = [
      'Trong tích 5 số tự nhiên liên tiếp luôn có ít nhất một thừa số tận cùng là 5 (hoặc 0) và một thừa số chẵn.',
      'Vì số chẵn nhân với số tận cùng là 5 luôn tận cùng bằng 0, nên chữ số tận cùng của tích là 0.',
    ];
  } else if (mode === 'ends_five') {
    const start = isHk1 ? 1 : pick(rng, [1, 11, 21]);
    expr = `${start} × ${start + 2} × ${start + 4} × ${start + 6} × ${start + 8}`;
    ans = 5;
    steps = [
      'Tất cả các thừa số trong tích đều là số lẻ, trong đó có thừa số tận cùng là 5.',
      'Số tận cùng là 5 nhân với mọi số lẻ luôn cho kết quả có chữ số tận cùng là 5.',
    ];
  } else {
    const a = isHk1 ? randInt(rng, 2, 9) : randInt(rng, 12, 98);
    const b = isHk1 ? randInt(rng, 2, 9) : randInt(rng, 13, 97);
    const c = isHk1 ? randInt(rng, 2, 9) : randInt(rng, 14, 96);
    expr = `${a} × ${b} × ${c}`;
    ans = ((a % 10) * (b % 10) * (c % 10)) % 10;
    steps = [
      'Chữ số tận cùng của tích chỉ phụ thuộc vào tích các chữ số hàng đơn vị.',
      `Tính: ${a % 10} × ${b % 10} × ${c % 10} = ${(a % 10) * (b % 10) * (c % 10)}, có chữ số tận cùng là ${ans}.`,
    ];
  }

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.5);
  if (useInput) {
    return finalizeQuestion4(
      {
        id: uid('g4_t7_ld_in', rng),
        grade: 4,
        topic: 7,
        semester: options.semester,
        level: options.level,
        promptText: `Tìm CHỮ SỐ TẬN CÙNG của tích sau: ${expr}`,
        highlightKeywords: kw4(options, ['CHỮ SỐ TẬN CÙNG']),
        answerType: 'number_input',
        correctAnswer: String(ans),
        kidExplanationSteps: steps,
        hintText: 'Chỉ cần nhân các chữ số hàng đơn vị với nhau rồi lấy chữ số cuối cùng.',
      },
      'g4_t7_last_digit',
    );
  }

  return finalizeQuestion4(
    {
      id: uid('g4_t7_ld_mc', rng),
      grade: 4,
      topic: 7,
      semester: options.semester,
      level: options.level,
      promptText: `Chữ số tận cùng của tích ${expr} là:`,
      highlightKeywords: kw4(options, ['Chữ số tận cùng']),
      answerType: 'multiple_choice',
      correctAnswer: String(ans),
      options: buildNumericOptions4(rng, ans, [0, 2, 5, 8], 0, 9, String),
      kidExplanationSteps: steps,
      hintText: 'Xét chữ số hàng đơn vị của từng thừa số trong tích.',
    },
    'g4_t7_last_digit',
  );
}

/** Template 10: Chicken-Rabbit / Age logic at tinh/quoc_gia */
function genLogicPuzzle(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const isChickenRabbit = rng() < 0.6;
  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);

  if (isChickenRabbit) {
    const chickens = randInt(rng, 6, 22);
    const rabbits = randInt(rng, 5, 18);
    const heads = chickens + rabbits;
    const legs = chickens * 2 + rabbits * 4;
    const askRabbits = rng() < 0.5;
    const ans = askRabbits ? rabbits : chickens;
    const targetName = askRabbits ? 'con thỏ' : 'con gà';

    const promptText = `Trong vườn có tất cả ${heads} con vừa gà vừa thỏ. Đếm tất cả thấy có ${legs} cái chân. Hỏi có bao nhiêu ${targetName}?`;
    const steps = [
      `Giả sử tất cả ${heads} con đều là gà thì tổng số chân là: ${heads} × 2 = ${heads * 2} (chân).`,
      `Số chân bị hụt đi so với thực tế là: ${legs} - ${heads * 2} = ${legs - heads * 2} (chân).`,
      `Mỗi con thỏ hơn mỗi con gà 4 - 2 = 2 chân, nên số con thỏ là: ${legs - heads * 2} : 2 = ${rabbits} (con).`,
      askRabbits
        ? `Vậy có ${rabbits} con thỏ.`
        : `Suy ra số con gà là: ${heads} - ${rabbits} = ${chickens} (con).`,
    ];

    if (useInput) {
      const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
      return finalizeQuestion4(
        {
          id: uid('g4_t7_cr_in', rng),
          grade: 4,
          topic: 7,
          semester: options.semester,
          level: options.level,
          promptText,
          highlightKeywords: kw4(options, [`${heads} con`, `${legs} cái chân`, targetName]),
          answerType,
          correctAnswer: String(ans),
          unit: answerType === 'number_with_unit' ? 'con' : undefined,
          kidExplanationSteps: steps,
          hintText: 'Dùng phương pháp giả thiết tạm: giả sử tất cả đều là gà (2 chân) rồi tìm số chân chênh lệch.',
        },
        'g4_t7_logic_puzzle',
      );
    }

    const correctStr = `${ans} con`;
    return finalizeQuestion4(
      {
        id: uid('g4_t7_cr_mc', rng),
        grade: 4,
        topic: 7,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, [`${heads} con`, `${legs} cái chân`, targetName]),
        answerType: 'multiple_choice',
        correctAnswer: correctStr,
        options: buildNumericOptions4(rng, ans, [askRabbits ? chickens : rabbits, ans + 2, Math.max(1, ans - 2)], 1, heads, (v) => `${v} con`),
        kidExplanationSteps: steps,
        hintText: 'Mỗi con thỏ có 4 chân, mỗi con gà có 2 chân (hơn nhau 2 chân).',
      },
      'g4_t7_logic_puzzle',
    );
  }

  const childNow = randInt(rng, 7, 13);
  const diff = randInt(rng, 24, 32);
  const momNow = childNow + diff;
  const yearsLater = randInt(rng, 3, 6);
  const sumLater = momNow + childNow + 2 * yearsLater;

  const promptText = `Hiện nay mẹ hơn con ${diff} tuổi. Biết ${yearsLater} năm nữa, tổng số tuổi của hai mẹ con là ${sumLater} tuổi. Hỏi HIỆN NAY con bao nhiêu tuổi?`;
  const steps = [
    `Sau ${yearsLater} năm, mỗi người đều tăng thêm ${yearsLater} tuổi nên tổng số tuổi tăng thêm ${yearsLater} × 2 = ${2 * yearsLater} tuổi.`,
    `Tổng số tuổi hai mẹ con HIỆN NAY là: ${sumLater} - ${2 * yearsLater} = ${momNow + childNow} (tuổi).`,
    `Áp dụng Tổng - Hiệu: Tuổi con hiện nay là (${momNow + childNow} - ${diff}) : 2 = ${childNow} (tuổi).`,
  ];

  if (useInput) {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return finalizeQuestion4(
      {
        id: uid('g4_t7_age_in', rng),
        grade: 4,
        topic: 7,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, [`${yearsLater} năm nữa`, 'HIỆN NAY']),
        answerType,
        correctAnswer: String(childNow),
        unit: answerType === 'number_with_unit' ? 'tuổi' : undefined,
        trapTag: 'tuoi_khong_doi',
        kidExplanationSteps: steps,
        hintText: `Nhớ trừ đi ${yearsLater} × 2 để tìm tổng số tuổi hiện nay của cả hai người!`,
      },
      'g4_t7_logic_puzzle',
    );
  }

  const correctStr = `${childNow} tuổi`;
  return finalizeQuestion4(
    {
      id: uid('g4_t7_age_mc', rng),
      grade: 4,
      topic: 7,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, [`${yearsLater} năm nữa`, 'HIỆN NAY']),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(rng, childNow, [childNow + yearsLater, childNow + 2, Math.max(1, childNow - 2)], 1, 50, (v) => `${v} tuổi`),
      trapTag: 'tuoi_khong_doi',
      kidExplanationSteps: steps,
      hintText: 'Hiệu số tuổi không thay đổi theo thời gian, còn tổng tuổi mỗi năm tăng thêm 2!',
    },
    'g4_t7_logic_puzzle',
  );
}

/**
 * Template 11: Divisibility rules for 2, 3, 5, 9 (ONLY when allowDivisibilityRules !== false AND level !== 'truong')
 */
export function genDivisibilityTrap4(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);

  if (useInput) {
    const variant = pick(rng, ['div9_unique', 'div2_5_unique', 'div3_max', 'div3_count', 'div3_min'] as const);

    if (variant === 'div9_unique') {
      const d1 = randInt(rng, 1, 9);
      const d2 = randInt(rng, 0, 9);
      let d3 = randInt(rng, 0, 9);
      while ((d1 + d2 + d3) % 9 === 0) {
        d3 = (d3 + 1) % 10;
      }
      const prefixSum = d1 + d2 + d3;
      const solutions: number[] = [];
      for (let d = 0; d <= 9; d++) {
        if ((prefixSum + d) % 9 === 0) solutions.push(d);
      }
      const ans = solutions.length === 1 ? solutions[0] : 9 - (prefixSum % 9);

      return finalizeQuestion4(
        {
          id: uid('g4_t7_div9_in', rng),
          grade: 4,
          topic: 7,
          semester: options.semester,
          level: options.level,
          promptText: `Tìm chữ số thích hợp thay cho dấu * để số ${d1}${d2}${d3}* chia hết cho 9.`,
          highlightKeywords: kw4(options, ['chia hết cho 9', '*']),
          answerType: 'number_input',
          correctAnswer: String(ans),
          trapTag: 'dau_hieu_chia_het',
          kidExplanationSteps: [
            'Dấu hiệu chia hết cho 9: Tổng các chữ số phải chia hết cho 9.',
            `Tổng 3 chữ số đã biết là: ${d1} + ${d2} + ${d3} = ${prefixSum}.`,
            `Để (${prefixSum} + *) chia hết cho 9 thì * chỉ có duy nhất một giá trị là ${ans} (vì ${prefixSum} + ${ans} = ${prefixSum + ans} chia hết cho 9).`,
          ],
          hintText: 'Cộng 3 chữ số đã biết rồi tìm chữ số từ 0 đến 9 sao cho tổng chia hết cho 9.',
        },
        'g4_t7_divisibility',
      );
    }

    if (variant === 'div2_5_unique') {
      const prefix = randInt(rng, 123, 897);
      return finalizeQuestion4(
        {
          id: uid('g4_t7_div25_in', rng),
          grade: 4,
          topic: 7,
          semester: options.semester,
          level: options.level,
          promptText: `Tìm chữ số thay cho dấu * để số ${prefix}* chia hết cho CẢ 2 VÀ 5.`,
          highlightKeywords: kw4(options, ['chia hết cho CẢ 2 VÀ 5', '*']),
          answerType: 'number_input',
          correctAnswer: '0',
          trapTag: 'dau_hieu_chia_het',
          kidExplanationSteps: [
            'Số chia hết cho 2 có chữ số tận cùng là 0, 2, 4, 6, 8.',
            'Số chia hết cho 5 có chữ số tận cùng là 0 hoặc 5.',
            'Do đó số chia hết cho CẢ 2 và 5 bắt buộc có chữ số tận cùng là 0. Vậy * = 0.',
          ],
          hintText: 'Chữ số tận cùng vừa chẵn vừa là 0 hoặc 5 thì chỉ có thể là chữ số nào?',
        },
        'g4_t7_divisibility',
      );
    }

    if (variant === 'div3_max') {
      const d1 = randInt(rng, 1, 9);
      const d2 = randInt(rng, 0, 9);
      const d3 = randInt(rng, 0, 9);
      const prefixSum = d1 + d2 + d3;
      const validDigits: number[] = [];
      for (let d = 0; d <= 9; d++) {
        if ((prefixSum + d) % 3 === 0) validDigits.push(d);
      }
      const maxDigit = Math.max(...validDigits);

      return finalizeQuestion4(
        {
          id: uid('g4_t7_div3_in', rng),
          grade: 4,
          topic: 7,
          semester: options.semester,
          level: options.level,
          promptText: `Tìm chữ số LỚN NHẤT thay cho dấu * để số ${d1}${d2}*${d3} chia hết cho 3.`,
          highlightKeywords: kw4(options, ['chữ số LỚN NHẤT', 'chia hết cho 3']),
          answerType: 'number_input',
          correctAnswer: String(maxDigit),
          trapTag: 'dau_hieu_chia_het',
          kidExplanationSteps: [
            'Dấu hiệu chia hết cho 3: Tổng các chữ số phải chia hết cho 3.',
            `Tổng các chữ số đã biết là: ${d1} + ${d2} + ${d3} = ${prefixSum}.`,
            `Các chữ số có thể thay vào * là: ${validDigits.join(', ')}.`,
            `Đề hỏi chữ số LỚN NHẤT, nên * = ${maxDigit}.`,
          ],
          hintText: 'Liệt kê tất cả các chữ số * khiến tổng chữ số chia hết cho 3, sau đó chọn số lớn nhất.',
        },
        'g4_t7_divisibility',
      );
    }

    if (variant === 'div3_count') {
      // 5-digit pattern so we ask COUNT of valid digits cleanly
      const d1 = randInt(rng, 1, 9);
      const d2 = randInt(rng, 0, 9);
      const d3 = randInt(rng, 0, 9);
      const d4 = randInt(rng, 0, 9);
      const sum = d1 + d2 + d3 + d4;
      const validDigits: number[] = [];
      for (let d = 0; d <= 9; d++) {
        if ((sum + d) % 3 === 0) validDigits.push(d);
      }
      return finalizeQuestion4(
        {
          id: uid('g4_t7_div3c_in', rng),
          grade: 4,
          topic: 7,
          semester: options.semester,
          level: options.level,
          promptText: `Có tất cả bao nhiêu chữ số có thể thay cho dấu * để số ${d1}${d2}*${d3}${d4} chia hết cho 3?`,
          highlightKeywords: kw4(options, ['bao nhiêu chữ số', 'chia hết cho 3']),
          answerType: 'number_input',
          correctAnswer: String(validDigits.length),
          trapTag: 'dau_hieu_chia_het',
          kidExplanationSteps: [
            `Tổng các chữ số đã biết là: ${d1} + ${d2} + ${d3} + ${d4} = ${sum}.`,
            `Các chữ số thay vào * để tổng chia hết cho 3 là: ${validDigits.join(', ')}.`,
            `Vậy có tất cả ${validDigits.length} chữ số thỏa mãn.`,
          ],
          hintText: 'Thử các chữ số từ 0 đến 9 rồi đếm xem có mấy chữ số làm tổng chữ số chia hết cho 3.',
        },
        'g4_t7_divisibility',
      );
    }

    // div3_min (5-digit pattern)
    const d1 = randInt(rng, 1, 9);
    const d2 = randInt(rng, 0, 9);
    const d3 = randInt(rng, 0, 9);
    const d4 = randInt(rng, 0, 9);
    const sum = d1 + d2 + d3 + d4;
    const validDigits: number[] = [];
    for (let d = 0; d <= 9; d++) {
      if ((sum + d) % 3 === 0) validDigits.push(d);
    }
    const minDigit = Math.min(...validDigits);
    return finalizeQuestion4(
      {
        id: uid('g4_t7_div3m_in', rng),
        grade: 4,
        topic: 7,
        semester: options.semester,
        level: options.level,
        promptText: `Tìm chữ số BÉ NHẤT thay cho dấu * để số ${d1}${d2}*${d3}${d4} chia hết cho 3.`,
        highlightKeywords: kw4(options, ['chữ số BÉ NHẤT', 'chia hết cho 3']),
        answerType: 'number_input',
        correctAnswer: String(minDigit),
        trapTag: 'dau_hieu_chia_het',
        kidExplanationSteps: [
          `Tổng các chữ số đã biết là: ${d1} + ${d2} + ${d3} + ${d4} = ${sum}.`,
          `Các chữ số hợp lệ cho * là: ${validDigits.join(', ')}.`,
          `Chữ số BÉ NHẤT là ${minDigit}.`,
        ],
        hintText: 'Tìm tất cả các chữ số từ 0 đến 9 làm tổng chữ số chia hết cho 3 rồi chọn số bé nhất.',
      },
      'g4_t7_divisibility',
    );
  }

  // Multiple-choice divisibility: strictly verify EXACTLY 1 of 4 options satisfies the rule
  const rules: Array<{
    desc: string;
    check: (n: number) => boolean;
    explainRule: string;
  }> = [
    {
      desc: 'chia hết cho cả 2 và 9',
      check: (n) => n % 2 === 0 && n % 9 === 0,
      explainRule: 'Số chia hết cho cả 2 và 9 phải là số chẵn và có tổng các chữ số chia hết cho 9.',
    },
    {
      desc: 'chia hết cho cả 5 và 9',
      check: (n) => n % 5 === 0 && n % 9 === 0,
      explainRule: 'Số chia hết cho cả 5 và 9 phải tận cùng là 0 hoặc 5 và tổng các chữ số chia hết cho 9.',
    },
    {
      desc: 'chia hết cho 3 NHƯNG KHÔNG chia hết cho 9',
      check: (n) => n % 3 === 0 && n % 9 !== 0,
      explainRule: 'Tổng các chữ số phải chia hết cho 3 nhưng không chia hết cho 9.',
    },
    {
      desc: 'chia hết cho cả 2, 3 và 5',
      check: (n) => n % 2 === 0 && n % 3 === 0 && n % 5 === 0,
      explainRule: 'Số phải có chữ số tận cùng là 0 và tổng các chữ số chia hết cho 3.',
    },
    {
      desc: 'chia hết cho cả 3 và 5',
      check: (n) => n % 3 === 0 && n % 5 === 0,
      explainRule: 'Số phải có chữ số tận cùng là 0 hoặc 5 và tổng các chữ số chia hết cho 3.',
    },
  ];

  const rule = pick(rng, rules);
  let correctNum = 0;
  for (let tries = 0; tries < 500; tries++) {
    const cand = randInt(rng, 1_000, 9_990);
    if (rule.check(cand)) {
      correctNum = cand;
      break;
    }
  }
  if (correctNum === 0) {
    correctNum = 1_080;
    while (!rule.check(correctNum)) correctNum++;
  }

  const wrongNums: number[] = [];
  const used = new Set<number>([correctNum]);
  for (let tries = 0; tries < 500 && wrongNums.length < 3; tries++) {
    const cand =
      correctNum + pick(rng, [-15, -9, -6, -5, -3, -2, -1, 1, 2, 3, 5, 6, 9, 12, 15, 18, 21]);
    if (cand >= 1_000 && cand <= 9_999 && !used.has(cand) && !rule.check(cand)) {
      used.add(cand);
      wrongNums.push(cand);
    }
  }
  let probe = 1_001;
  while (wrongNums.length < 3) {
    if (!used.has(probe) && !rule.check(probe)) {
      used.add(probe);
      wrongNums.push(probe);
    }
    probe++;
  }

  const correctStr = formatViNumber(correctNum);
  const allOptions = shuffle(rng, [correctNum, ...wrongNums].map(formatViNumber));

  return finalizeQuestion4(
    {
      id: uid('g4_t7_div_mc', rng),
      grade: 4,
      topic: 7,
      semester: options.semester,
      level: options.level,
      promptText: `Trong các số dưới đây, số nào ${rule.desc}?`,
      highlightKeywords: kw4(options, [rule.desc]),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: allOptions,
      trapTag: 'dau_hieu_chia_het',
      kidExplanationSteps: [
        rule.explainRule,
        `Kiểm tra từng đáp án, chỉ có duy nhất số ${correctStr} thỏa mãn điều kiện ${rule.desc}.`,
      ],
      hintText: 'Kiểm tra chữ số tận cùng (cho 2 và 5) rồi cộng tổng các chữ số (cho 3 và 9).',
    },
    'g4_t7_divisibility',
  );
}

export function getTopic7TemplateIds4(
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): string[] {
  // Core SGK level ('truong'): strictly gate off Violympic enrichment!
  if (options.level === 'truong') {
    if (forceAnswerType === 'number_with_unit') {
      return ['g4_t7_core_word_growth'];
    }
    return [
      'g4_t7_core_arith_fwd',
      'g4_t7_core_alt_two_rule',
      'g4_t7_core_fib_add',
      'g4_t7_core_word_growth',
    ];
  }

  const canDiv = allowDivisibility(options);
  const allowLogic = options.level === 'tinh' || options.level === 'quoc_gia';

  if (forceAnswerType === 'number_with_unit') {
    const unitIds = ['g4_t7_core_word_growth', 'g4_t7_book_pages', 'g4_t7_tree_planting'];
    if (allowLogic) unitIds.push('g4_t7_logic_puzzle');
    return unitIds;
  }

  const ids = [
    'g4_t7_core_arith_fwd',
    'g4_t7_core_alt_two_rule',
    'g4_t7_core_fib_add',
    'g4_t7_core_word_growth',
    'g4_t7_seq_nth_count',
    'g4_t7_seq_sum',
    'g4_t7_book_pages',
    'g4_t7_tree_planting',
    'g4_t7_last_digit',
  ];
  if (allowLogic) ids.push('g4_t7_logic_puzzle');
  if (canDiv) ids.push('g4_t7_divisibility');
  return ids;
}

export function generateTopic7Grade4(
  options: GeneratorOptions,
  rng: Rng,
  forceAnswerType?: ForceAnswerType4,
  templateId?: string,
  ctxSession?: ContextSession,
): Question {
  const validIds = getTopic7TemplateIds4(options, forceAnswerType);
  const chosen = templateId && validIds.includes(templateId) ? templateId : pick(rng, validIds);

  switch (chosen) {
    case 'g4_t7_core_arith_fwd':
      return genCoreArithSequence(rng, options, forceAnswerType);
    case 'g4_t7_core_alt_two_rule':
      return genAltTwoRuleSequence(rng, options, forceAnswerType);
    case 'g4_t7_core_fib_add':
      return genFibonacciAdditive(rng, options, forceAnswerType);
    case 'g4_t7_core_word_growth':
      return genCoreWordGrowth(rng, options, forceAnswerType, ctxSession);
    case 'g4_t7_seq_nth_count':
      return genSeqNthOrCount(rng, options, forceAnswerType);
    case 'g4_t7_seq_sum':
      return genSeqGaussSum(rng, options, forceAnswerType);
    case 'g4_t7_book_pages':
      return genBookPages(rng, options, forceAnswerType);
    case 'g4_t7_tree_planting':
      return genTreePlantingTrap4(rng, options, forceAnswerType);
    case 'g4_t7_last_digit':
      return genLastDigitProduct(rng, options, forceAnswerType);
    case 'g4_t7_logic_puzzle':
      return genLogicPuzzle(rng, options, forceAnswerType);
    case 'g4_t7_divisibility':
    default:
      return genDivisibilityTrap4(rng, options, forceAnswerType);
  }
}
