import type { GeneratorOptions } from '../contracts';
import type { CountingItemType, Question } from '../types';
import { singularLabel } from './contextBank';
import { attachDiversityMetadata } from './diversity';
import {
  buildNumericOptions,
  isNoBorrowSub,
  isNoCarryAdd,
  kw,
  maxRangeFor,
  pickNoBorrowSubPair,
  pickNoCarryAddPair,
  resolveContextSession,
  runTemplateEntry,
  type TemplateEntry,
  type TopicGenContext,
} from './helpers';
import { createRng, pick, randInt, uid, type Rng } from './rng';

const VISUAL_GROUP_ITEMS: Array<{ item: CountingItemType; label: string; unit: string }> = [
  { item: 'apple', label: 'quả táo', unit: 'quả' },
  { item: 'candy', label: 'viên kẹo', unit: 'viên' },
  { item: 'flower', label: 'bông hoa', unit: 'bông' },
  { item: 'star', label: 'ngôi sao', unit: 'ngôi sao' },
  { item: 'balloon', label: 'quả bóng bay', unit: 'quả' },
  { item: 'fish', label: 'con cá', unit: 'con' },
];

function genAddStory(
  rng: Rng,
  options: GeneratorOptions,
  asInput: boolean,
  ctx?: TopicGenContext,
): Question {
  const { semester, level } = options;
  const session = resolveContextSession(rng, ctx);
  const maxN = maxRangeFor(semester, level);
  const twoDigitBias = semester !== 'hk1' && level !== 'truong';
  const name = session.nextName();
  const giver = session.nextFamilyRole();
  const obj = session.nextObject();
  const label = singularLabel(obj);
  const askTotal = session.nextPhrase('addTotal');

  const [a, b] = pickNoCarryAddPair(rng, maxN, 2, 1, twoDigitBias);
  const ans = a + b;
  return attachDiversityMetadata(
    {
      id: uid('t6_add', rng),
      topic: 6,
      semester,
      level,
      promptText: `Bạn ${name} có ${a} ${label}. Được ${giver} tặng thêm ${b} ${label} nữa. Hỏi ${name} ${askTotal} ${label}?`,
      highlightKeywords: kw(options, ['tặng thêm', 'tất cả', 'tổng cộng']),
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(ans),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, ans, [Math.abs(a - b), ans + 1, Math.max(0, ans - 1)], 0, semester === 'hk1' ? 10 : 100),
      unit: obj.classifier,
      kidExplanationSteps: [
        `Từ khóa "tặng thêm" và hỏi tổng số nghĩa là ta dùng phép CỘNG.`,
        `Số ${label} bạn ${name} có tất cả là: ${a} + ${b} = ${ans} (${label}).`,
      ],
      hintText: `"Thêm" và hỏi tất cả thì mình làm phép tính cộng nhé!`,
    },
    't6_add_story',
    `g1:t6_add_story:${Math.min(a, b)}+${Math.max(a, b)}`,
  );
}

function genSubStory(
  rng: Rng,
  options: GeneratorOptions,
  asInput: boolean,
  ctx?: TopicGenContext,
): Question {
  const { semester, level } = options;
  const session = resolveContextSession(rng, ctx);
  const maxN = maxRangeFor(semester, level);
  const twoDigitBias = semester !== 'hk1' && level !== 'truong';
  const [name, friend] = session.nextDistinctNames(2);
  const obj = session.nextObject();
  const label = singularLabel(obj);
  const askRem = session.nextPhrase('subRemaining');

  const [a, b] = pickNoBorrowSubPair(rng, maxN, 1, 1, twoDigitBias);
  const ans = a - b;
  return attachDiversityMetadata(
    {
      id: uid('t6_sub', rng),
      topic: 6,
      semester,
      level,
      promptText: `Bạn ${name} có ${a} ${label}. ${name} tặng cho ${friend} ${b} ${label}. Hỏi ${name} ${askRem} ${label}?`,
      highlightKeywords: kw(options, ['tặng', 'còn lại']),
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(ans),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, ans, [ans + 1, Math.max(0, ans - 1), Math.min(semester === 'hk1' ? 10 : 100, a + b)], 0, semester === 'hk1' ? 10 : 100),
      unit: obj.classifier,
      kidExplanationSteps: [
        `Từ khóa "tặng" và "còn lại" nghĩa là ta dùng phép TRỪ.`,
        `Số ${label} bạn ${name} còn lại là: ${a} - ${b} = ${ans} (${label}).`,
      ],
      hintText: `Đem tặng đi tức là bớt đi, ta dùng phép trừ.`,
    },
    't6_sub_story',
    `g1:t6_sub_story:${a}-${b}`,
  );
}

export function genFindInitialStory(
  rng: Rng,
  options: GeneratorOptions,
  asInput: boolean,
  ctx?: TopicGenContext,
): Question {
  const { semester, level } = options;
  const session = resolveContextSession(rng, ctx);
  const maxN = maxRangeFor(semester, level);
  const twoDigitBias = semester !== 'hk1' && level !== 'truong';
  const [name, friend] = session.nextDistinctNames(2);
  const obj = session.nextObject();
  const label = singularLabel(obj);

  const [given, rem] = pickNoCarryAddPair(rng, maxN, 1, 1, twoDigitBias);
  const initial = given + rem;
  const trapSub = Math.abs(given - rem);

  return attachDiversityMetadata(
    {
      id: uid('t6_init', rng),
      topic: 6,
      semester,
      level,
      promptText: `Sau khi cho ${friend} ${given} ${label}, ${name} còn lại ${rem} ${label}. Hỏi lúc đầu ${name} có bao nhiêu ${label}?`,
      highlightKeywords: kw(options, ['cho', 'còn lại', 'lúc đầu']),
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(initial),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, initial, [trapSub, initial + 1, Math.max(0, initial - 1)], 0, semester === 'hk1' ? 10 : 100),
      unit: obj.classifier,
      trapTag: 'nham_them_bot',
      kidExplanationSteps: [
        `Cẩn thận bẫy! Đề bài hỏi số ${label} LÚC ĐẦU (trước khi cho đi), nên phải nhiều hơn số còn lại.`,
        `Ta gộp phần đã cho và phần còn lại: ${given} + ${rem} = ${initial} (${label}).`,
      ],
      hintText: `Muốn tìm số lúc đầu trước khi cho đi, ta CỘNG phần đã cho với phần còn lại nhé!`,
    },
    't6_find_initial',
    `g1:t6_find_initial:${Math.min(given, rem)}+${Math.max(given, rem)}`,
  );
}

function genFindGivenAwayStory(
  rng: Rng,
  options: GeneratorOptions,
  asInput: boolean,
  ctx?: TopicGenContext,
): Question {
  const { semester, level } = options;
  const session = resolveContextSession(rng, ctx);
  const maxN = maxRangeFor(semester, level);
  const twoDigitBias = semester !== 'hk1' && level !== 'truong';
  const [name, friend] = session.nextDistinctNames(2);
  const obj = session.nextObject();
  const label = singularLabel(obj);

  const [initial, rem] = pickNoBorrowSubPair(rng, maxN, 1, 1, twoDigitBias);
  const given = initial - rem;

  return attachDiversityMetadata(
    {
      id: uid('t6_given', rng),
      topic: 6,
      semester,
      level,
      promptText: `Lúc đầu ${name} có ${initial} ${label}. Sau khi tặng cho ${friend} một số ${label}, ${name} còn lại ${rem} ${label}. Hỏi ${name} đã tặng ${friend} bao nhiêu ${label}?`,
      highlightKeywords: kw(options, ['Lúc đầu', 'còn lại', 'đã tặng']),
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(given),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, given, [given + 1, Math.max(1, given - 1), rem], 0, semester === 'hk1' ? 10 : 100),
      unit: obj.classifier,
      kidExplanationSteps: [
        `Số ${label} đã tặng đi bằng số lúc đầu trừ đi số còn lại.`,
        `Ta tính: ${initial} - ${rem} = ${given} (${label}).`,
      ],
      hintText: `Lấy số lúc đầu (${initial}) trừ đi số còn lại (${rem}) sẽ ra số đã tặng.`,
    },
    't6_find_given',
    `g1:t6_find_given:${initial}-${rem}`,
  );
}

function genMoreStory(
  rng: Rng,
  options: GeneratorOptions,
  asInput: boolean,
  ctx?: TopicGenContext,
): Question {
  const { semester, level } = options;
  const session = resolveContextSession(rng, ctx);
  const maxN = maxRangeFor(semester, level);
  const twoDigitBias = semester !== 'hk1' && level !== 'truong';
  const [n1, n2] = session.nextDistinctNames(2);
  const obj = session.nextObject();
  const label = singularLabel(obj);

  const [a, b] = pickNoCarryAddPair(rng, maxN, 2, 1, twoDigitBias);
  const ans = a + b;
  return attachDiversityMetadata(
    {
      id: uid('t6_more', rng),
      topic: 6,
      semester,
      level,
      promptText: `${n1} có ${a} ${label}. ${n2} có NHIỀU HƠN ${n1} ${b} ${label}. Hỏi ${n2} có bao nhiêu ${label}?`,
      highlightKeywords: kw(options, ['NHIỀU HƠN']),
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(ans),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, ans, [Math.abs(a - b), ans + 1, Math.max(0, ans - 1)], 0, semester === 'hk1' ? 10 : 100),
      unit: obj.classifier,
      kidExplanationSteps: [
        `${n2} có NHIỀU HƠN ${n1} ${b} ${label} nên ta làm phép CỘNG.`,
        `Số ${label} của ${n2} là: ${a} + ${b} = ${ans} (${label}).`,
      ],
      hintText: `"Nhiều hơn" nghĩa là cộng thêm vào số của ${n1}.`,
    },
    't6_more_story',
    `g1:t6_more_story:${Math.min(a, b)}+${Math.max(a, b)}`,
  );
}

export function genMoreFewerStory(
  rng: Rng,
  options: GeneratorOptions,
  asInput: boolean,
  reverseTrap = false,
  ctx?: TopicGenContext,
): Question {
  const { semester, level } = options;
  const session = resolveContextSession(rng, ctx);
  const maxN = maxRangeFor(semester, level);
  const twoDigitBias = semester !== 'hk1' && level !== 'truong';
  const [n1, n2] = session.nextDistinctNames(2);
  const obj = session.nextObject();
  const label = singularLabel(obj);

  if (reverseTrap || (level !== 'truong' && rng() < 0.5)) {
    const [a, b] = pickNoBorrowSubPair(rng, maxN, 1, 2, twoDigitBias);
    const ans = a - b;
    const trapVal = a + b <= (semester === 'hk1' ? 10 : 100) ? a + b : ans + 2;
    return attachDiversityMetadata(
      {
        id: uid('t6_rev', rng),
        topic: 6,
        semester,
        level,
        promptText: `${n1} có ${a} ${label}. ${n1} có NHIỀU HƠN ${n2} ${b} ${label}. Hỏi ${n2} có bao nhiêu ${label}?`,
        highlightKeywords: kw(options, ['NHIỀU HƠN', n1, n2]),
        answerType: asInput ? 'number_input' : 'multiple_choice',
        correctAnswer: String(ans),
        options: asInput
          ? undefined
          : buildNumericOptions(rng, ans, [trapVal, ans + 1, Math.max(0, ans - 1)], 0, semester === 'hk1' ? 10 : 100),
        unit: obj.classifier,
        trapTag: 'nham_them_bot',
        kidExplanationSteps: [
          `Đọc thật kĩ ai nhiều hơn! ${n1} có nhiều hơn ${n2}, nghĩa là ${n2} có ÍT HƠN ${n1}.`,
          `Nên ta phải làm phép TRỪ: ${a} - ${b} = ${ans} (${label}).`,
        ],
        hintText: `Cẩn thận bẫy! ${n1} nhiều hơn ${n2} thì ${n2} phải có ÍT hơn ${n1} nhé.`,
      },
      't6_fewer_story',
      `g1:t6_fewer_story:rev:${a}-${b}`,
    );
  }

  const [a, b] = pickNoBorrowSubPair(rng, maxN, 1, 1, twoDigitBias);
  const ans = a - b;
  const trapVal = a + b <= (semester === 'hk1' ? 10 : 100) ? a + b : ans + 2;
  return attachDiversityMetadata(
    {
      id: uid('t6_few', rng),
      topic: 6,
      semester,
      level,
      promptText: `${n1} có ${a} ${label}. ${n2} có ÍT HƠN ${n1} ${b} ${label}. Hỏi ${n2} có bao nhiêu ${label}?`,
      highlightKeywords: kw(options, ['ÍT HƠN']),
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(ans),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, ans, [trapVal, ans + 1, Math.max(0, ans - 1)], 0, semester === 'hk1' ? 10 : 100),
      unit: obj.classifier,
      trapTag: 'nham_them_bot',
      kidExplanationSteps: [
        `${n2} có ÍT HƠN ${n1} ${b} ${label} nên ta làm phép TRỪ.`,
        `Số ${label} của ${n2} là: ${a} - ${b} = ${ans} (${label}).`,
      ],
      hintText: `"Ít hơn" nghĩa là số lượng nhỏ hơn, ta làm phép trừ.`,
    },
    't6_fewer_story',
    `g1:t6_fewer_story:dir:${a}-${b}`,
  );
}

export function genQueueProblem(
  rng: Rng,
  options: GeneratorOptions,
  asInput: boolean,
  ctx?: TopicGenContext,
): Question {
  const { semester, level } = options;
  const session = resolveContextSession(rng, ctx);
  const name = session.nextName();
  const maxTotal = semester === 'hk1' ? 10 : 18;
  const variantA = rng() < 0.6;

  if (variantA) {
    let leftPos = 3;
    let rightPos = 4;
    for (let attempt = 0; attempt < 150; attempt++) {
      const l = randInt(rng, 2, Math.min(7, maxTotal - 2));
      const r = randInt(rng, 2, Math.min(7, maxTotal - l));
      const sum = l + r;
      if (sum <= maxTotal && isNoCarryAdd(l, r) && isNoBorrowSub(sum, 1)) {
        leftPos = l;
        rightPos = r;
        break;
      }
    }
    const sum = leftPos + rightPos;
    const ans = sum - 1;
    return attachDiversityMetadata(
      {
        id: uid('t6_queue', rng),
        topic: 6,
        semester,
        level,
        promptText: `Các bạn xếp thành một hàng ngang. ${name} đứng thứ ${leftPos} từ trái sang và đứng thứ ${rightPos} từ phải sang. Hỏi hàng đó có tất cả bao nhiêu bạn?`,
        highlightKeywords: kw(options, [`thứ ${leftPos}`, `thứ ${rightPos}`, 'tất cả']),
        answerType: asInput ? 'number_input' : 'multiple_choice',
        correctAnswer: String(ans),
        options: asInput
          ? undefined
          : buildNumericOptions(rng, ans, [sum, ans - 1, sum + 1], 2, semester === 'hk1' ? 10 : 20),
        unit: 'bạn',
        trapTag: 'quen_tru_1_xep_hang',
        kidExplanationSteps: [
          `Nếu cộng ${leftPos} + ${rightPos} = ${sum} thì bạn ${name} đã bị đếm HAI LẦN!`,
          `Vì vậy ta phải trừ đi 1 lần đếm trùng của bạn ${name}.`,
          `Số bạn trong hàng là: ${leftPos} + ${rightPos} - 1 = ${ans} bạn.`,
        ],
        hintText: `Cẩn thận bẫy! Đếm từ trái và từ phải đều tính bạn ${name}, nên phải TRỪ ĐI 1 nhé!`,
      },
      't6_queue_total',
      `g1:t6_queue_total:lr:${leftPos}:${rightPos}`,
    );
  }

  let before = 2;
  let after = 3;
  for (let attempt = 0; attempt < 150; attempt++) {
    const a = randInt(rng, 2, Math.min(6, maxTotal - 3));
    const b = randInt(rng, 2, Math.min(6, maxTotal - a - 1));
    const sum = a + b;
    if (sum + 1 <= maxTotal && isNoCarryAdd(a, b) && isNoCarryAdd(sum, 1)) {
      before = a;
      after = b;
      break;
    }
  }
  const sum = before + after;
  const ans = sum + 1;
  return attachDiversityMetadata(
    {
      id: uid('t6_queue2', rng),
      topic: 6,
      semester,
      level,
      promptText: `Trong một hàng dọc, phía trước ${name} có ${before} bạn và phía sau ${name} có ${after} bạn. Hỏi hàng đó có tất cả bao nhiêu bạn?`,
      highlightKeywords: kw(options, ['phía trước', 'phía sau', 'tất cả']),
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(ans),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, ans, [sum, ans + 1, sum - 1], 2, semester === 'hk1' ? 10 : 20),
      unit: 'bạn',
      trapTag: 'quen_tru_1_xep_hang',
      kidExplanationSteps: [
        `Ngoài ${before} bạn phía trước và ${after} bạn phía sau, còn có CẢ bạn ${name} nữa!`,
        `Ta cộng thêm 1 cho bạn ${name}: ${before} + ${after} + 1 = ${ans} bạn.`,
      ],
      hintText: `Đừng quên cộng thêm chính bạn ${name} đang đứng ở giữa nhé!`,
    },
    't6_queue_total',
    `g1:t6_queue_total:ba:${before}:${after}`,
  );
}

function genQueuePositionFromRight(
  rng: Rng,
  options: GeneratorOptions,
  asInput: boolean,
  ctx?: TopicGenContext,
): Question {
  const { semester, level } = options;
  const session = resolveContextSession(rng, ctx);
  const name = session.nextName();
  const maxTotal = semester === 'hk1' ? 10 : 18;

  let total = 8;
  let leftPos = 3;
  for (let attempt = 0; attempt < 150; attempt++) {
    const t = randInt(rng, 5, maxTotal);
    const l = randInt(rng, 2, t - 2);
    const rem = t - l;
    if (isNoBorrowSub(t, l) && isNoCarryAdd(rem, 1)) {
      total = t;
      leftPos = l;
      break;
    }
  }
  const rem = total - leftPos;
  const rightPos = rem + 1;

  return attachDiversityMetadata(
    {
      id: uid('t6_qpos', rng),
      topic: 6,
      semester,
      level,
      promptText: `Một hàng ngang có tất cả ${total} bạn. ${name} đứng thứ ${leftPos} từ trái sang. Hỏi ${name} đứng thứ mấy từ phải sang?`,
      highlightKeywords: kw(options, [`tất cả ${total}`, `thứ ${leftPos}`, 'từ phải sang']),
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(rightPos),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, rightPos, [rem, rightPos + 1, Math.max(1, rightPos - 2)], 1, semester === 'hk1' ? 10 : 20),
      trapTag: 'quen_tru_1_xep_hang',
      kidExplanationSteps: [
        `Số bạn đứng bên phải của ${name} là: ${total} - ${leftPos} = ${rem} bạn.`,
        `Tính thêm chính bạn ${name}, từ phải sang ${name} đứng thứ: ${rem} + 1 = ${rightPos}.`,
      ],
      hintText: `Tìm số bạn đứng sau ${name} trước (${total} - ${leftPos}), rồi cộng thêm 1 cho chính bạn ${name}!`,
    },
    't6_queue_pos_right',
    `g1:t6_queue_pos_right:${total}:${leftPos}`,
  );
}

export function genAgeInvarianceProblem(
  rng: Rng,
  options: GeneratorOptions,
  asInput: boolean,
  ctx?: TopicGenContext,
): Question {
  const { semester, level } = options;
  const session = resolveContextSession(rng, ctx);
  const [olderName, youngerName] = session.nextDistinctNames(2);
  const maxAge = semester === 'hk1' ? 10 : 18;

  let older = 9;
  let younger = 5;
  for (let attempt = 0; attempt < 150; attempt++) {
    const o = randInt(rng, 6, maxAge);
    const y = randInt(rng, 2, o - 2);
    if (isNoBorrowSub(o, y)) {
      older = o;
      younger = y;
      break;
    }
  }
  const years = randInt(rng, 2, 5);
  const diff = older - younger;
  const trapPlusYears = diff + years <= (semester === 'hk1' ? 10 : 25) ? diff + years : diff + 2;

  return attachDiversityMetadata(
    {
      id: uid('t6_age', rng),
      topic: 6,
      semester,
      level,
      promptText: `Hiện nay anh ${olderName} ${older} tuổi, em ${youngerName} ${younger} tuổi. Hỏi ${years} năm nữa anh ${olderName} hơn em ${youngerName} bao nhiêu tuổi?`,
      highlightKeywords: kw(options, [`${years} năm nữa`, 'hơn', 'bao nhiêu tuổi']),
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(diff),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, diff, [trapPlusYears, diff + 1, Math.max(1, diff - 1)], 1, semester === 'hk1' ? 10 : 25),
      unit: 'tuổi',
      trapTag: 'tuoi_khong_doi',
      kidExplanationSteps: [
        `Mỗi năm cả anh ${olderName} và em ${youngerName} đều tăng thêm 1 tuổi, nên hiệu số tuổi của hai anh em KHÔNG BAO GIỜ THAY ĐỔI.`,
        `Hiện nay anh ${olderName} hơn em ${youngerName}: ${older} - ${younger} = ${diff} tuổi.`,
        `Vậy ${years} năm nữa anh ${olderName} vẫn hơn em ${youngerName} ${diff} tuổi.`,
      ],
      hintText: `Mẹo hay: Cả hai anh em cùng lớn lên mỗi năm, nên khoảng cách tuổi giữa hai người không đổi!`,
    },
    't6_age_invariance',
    `g1:t6_age_invariance:${older}-${younger}:${years}`,
  );
}

function genTwoPartVisualGroup(
  rng: Rng,
  options: GeneratorOptions,
  asInput: boolean,
  ctx?: TopicGenContext,
): Question {
  const { semester, level } = options;
  const session = resolveContextSession(rng, ctx);
  const name = session.nextName();
  const vis = pick(rng, VISUAL_GROUP_ITEMS);
  const maxPart = semester === 'hk1' ? 5 : 8;
  const a = randInt(rng, 2, maxPart);
  const maxB = semester === 'hk1' ? Math.min(maxPart, 10 - a) : Math.min(maxPart, 9 - (a % 10));
  const b = randInt(rng, 1, Math.max(1, maxB));
  const total = a + b;
  const askPart = rng() < 0.45 && isNoBorrowSub(total, a);

  if (askPart) {
    return attachDiversityMetadata(
      {
        id: uid('t6_grp2', rng),
        topic: 6,
        semester,
        level,
        promptText: `${name} có tất cả ${total} ${vis.label} xếp vào 2 giỏ. Biết giỏ thứ nhất có ${a} ${vis.label}. Hỏi giỏ thứ hai có mấy ${vis.label}?`,
        highlightKeywords: kw(options, [`tất cả ${total}`, `giỏ thứ nhất có ${a}`, 'giỏ thứ hai']),
        visualPayload: {
          kind: 'counting',
          groups: [{ item: vis.item, count: a, label: `Giỏ 1 (${a})` }],
        },
        answerType: asInput ? 'number_input' : 'multiple_choice',
        correctAnswer: String(b),
        options: asInput
          ? undefined
          : buildNumericOptions(rng, b, [a, b + 1, Math.max(0, b - 1)], 0, semester === 'hk1' ? 10 : 20),
        unit: vis.unit,
        kidExplanationSteps: [
          `Tổng số ${vis.label} của hai giỏ là ${total}, giỏ thứ nhất đã có ${a} ${vis.label}.`,
          `Số ${vis.label} ở giỏ thứ hai là: ${total} - ${a} = ${b} (${vis.label}).`,
        ],
        hintText: `Lấy tổng số ${vis.label} trừ đi số ${vis.label} ở giỏ thứ nhất.`,
      },
      't6_two_part_group',
      `g1:t6_two_part_group:part:${total}-${a}`,
    );
  }

  return attachDiversityMetadata(
    {
      id: uid('t6_grp1', rng),
      topic: 6,
      semester,
      level,
      promptText: `${name} xếp ${vis.label} vào 2 giỏ như hình bên dưới. Hỏi cả hai giỏ có tất cả bao nhiêu ${vis.label}?`,
      highlightKeywords: kw(options, ['cả hai giỏ', 'tất cả']),
      visualPayload: {
        kind: 'counting',
        groups: [
          { item: vis.item, count: a, label: 'Giỏ 1' },
          { item: vis.item, count: b, label: 'Giỏ 2' },
        ],
        operator: '+',
      },
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(total),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, total, [Math.abs(a - b), total + 1, total - 1], 1, semester === 'hk1' ? 10 : 20),
      unit: vis.unit,
      kidExplanationSteps: [
        `Đếm từng giỏ: giỏ 1 có ${a} ${vis.label}, giỏ 2 có ${b} ${vis.label}.`,
        `Cả hai giỏ có tất cả: ${a} + ${b} = ${total} (${vis.label}).`,
      ],
      hintText: `Đếm số ${vis.label} ở mỗi giỏ rồi cộng hai số lại nhé!`,
    },
    't6_two_part_group',
    `g1:t6_two_part_group:sum:${Math.min(a, b)}+${Math.max(a, b)}`,
  );
}

function buildTopic6Entries(
  options: GeneratorOptions,
  rng: Rng,
  forceAnswerType?: 'multiple_choice' | 'number_input',
  ctx?: TopicGenContext,
): TemplateEntry[] {
  const { level } = options;
  const asInput = forceAnswerType === 'number_input';

  const entries: TemplateEntry[] = [
    { id: 't6_add_story', build: () => genAddStory(rng, options, asInput, ctx) },
    { id: 't6_sub_story', build: () => genSubStory(rng, options, asInput, ctx) },
    { id: 't6_find_initial', build: () => genFindInitialStory(rng, options, asInput, ctx) },
    { id: 't6_find_given', build: () => genFindGivenAwayStory(rng, options, asInput, ctx) },
    { id: 't6_more_story', build: () => genMoreStory(rng, options, asInput, ctx) },
    { id: 't6_fewer_story', build: () => genMoreFewerStory(rng, options, asInput, false, ctx) },
    { id: 't6_two_part_group', build: () => genTwoPartVisualGroup(rng, options, asInput, ctx) },
  ];

  if (level !== 'truong') {
    entries.push({ id: 't6_queue_total', build: () => genQueueProblem(rng, options, asInput, ctx) });
    entries.push({ id: 't6_queue_pos_right', build: () => genQueuePositionFromRight(rng, options, asInput, ctx) });
  }
  if (level === 'tinh' || level === 'quoc_gia') {
    entries.push({ id: 't6_age_invariance', build: () => genAgeInvarianceProblem(rng, options, asInput, ctx) });
  }
  return entries;
}

export function getTopic6TemplateIds(
  options: GeneratorOptions,
  forceAnswerType?: 'multiple_choice' | 'number_input',
): string[] {
  return buildTopic6Entries(options, createRng(1), forceAnswerType).map((e) => e.id);
}

export function generateTopic6Question(
  options: GeneratorOptions,
  rng?: Rng,
  forceAnswerType?: 'multiple_choice' | 'number_input',
  ctx?: TopicGenContext,
): Question {
  const r = rng ?? createRng(options.seed);
  const entries = buildTopic6Entries(options, r, forceAnswerType, ctx);
  return runTemplateEntry(entries, r, ctx);
}
