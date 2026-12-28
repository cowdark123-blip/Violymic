import type { GeneratorOptions } from '../contracts';
import type { Question } from '../types';
import { attachDiversityMetadata } from './diversity';
import {
  buildNumericOptions,
  buildStringOptions,
  isNoBorrowSub,
  isNoCarryAdd,
  kw,
  maxRangeFor,
  pickNoBorrowSubPair,
  pickNoCarryAddPair,
  runTemplateEntry,
  type TemplateEntry,
  type TopicGenContext,
} from './helpers';
import { createRng, pick, pickDistinct, randInt, uid, type Rng } from './rng';
import { genBetweenVsFromTo } from './topic1Numbers';
import { genMissingFirst } from './topic2Arithmetic';
import { genExtremumOfFourExpressions } from './topic3Comparison';
import { genTrianglesRays } from './topic4Geometry';
import { genCmArithmetic, genRulerQuestion, genScaleTransitive } from './topic5MeasurementTime';
import {
  genAgeInvarianceProblem,
  genFindInitialStory,
  genMoreFewerStory,
  genQueueProblem,
} from './topic6WordProblems';

function genNegationTrap(rng: Rng, options: GeneratorOptions): Question {
  const { semester, level } = options;
  const maxN = maxRangeFor(semester, level);
  const target = semester === 'hk1' ? randInt(rng, 5, 9) : randInt(rng, 12, Math.min(28, maxN));

  const matchingExprs: string[] = [];
  const used = new Set<string>();
  for (let attempt = 0; attempt < 250 && matchingExprs.length < 3; attempt++) {
    if (rng() < 0.55) {
      const a = randInt(rng, 1, target - 1);
      const b = target - a;
      const expr = `${a} + ${b}`;
      if (isNoCarryAdd(a, b) && !used.has(expr)) {
        used.add(expr);
        matchingExprs.push(expr);
      }
    } else {
      const b = randInt(rng, 1, Math.min(9, maxN - target));
      const a = target + b;
      const expr = `${a} - ${b}`;
      if (a <= maxN && isNoBorrowSub(a, b) && !used.has(expr)) {
        used.add(expr);
        matchingExprs.push(expr);
      }
    }
  }

  for (let a = 0; a <= target && matchingExprs.length < 3; a++) {
    const b = target - a;
    const expr = `${a} + ${b}`;
    if (isNoCarryAdd(a, b) && !used.has(expr)) {
      used.add(expr);
      matchingExprs.push(expr);
    }
  }

  let wrongExpr = `${target} + 1`;
  let wrongVal = target + 1;
  for (let attempt = 0; attempt < 100; attempt++) {
    const delta = pick(rng, [-2, -1, 1, 2] as const);
    const val = target + delta;
    if (val < 1 || val > maxN) continue;
    const a = randInt(rng, 1, val - 1);
    const b = val - a;
    if (isNoCarryAdd(a, b)) {
      wrongExpr = `${a} + ${b}`;
      wrongVal = val;
      break;
    }
  }

  return attachDiversityMetadata(
    {
      id: uid('t8_neg', rng),
      topic: 8,
      semester,
      level,
      promptText: `Phép tính nào dưới đây KHÔNG có kết quả bằng ${target}?`,
      highlightKeywords: kw(options, ['KHÔNG', String(target)]),
      answerType: 'multiple_choice',
      correctAnswer: wrongExpr,
      options: buildStringOptions(rng, wrongExpr, matchingExprs, 4),
      trapTag: 'khong_phai_phu_dinh',
      kidExplanationSteps: [
        `Chú ý từ khóa "KHÔNG"! Ta phải tìm phép tính cho kết quả KHÁC ${target}.`,
        `3 phép tính ${matchingExprs.join(', ')} đều bằng ${target}.`,
        `Riêng ${wrongExpr} = ${wrongVal} (khác ${target}) nên chọn ${wrongExpr}.`,
      ],
      hintText: `Đọc kĩ chữ "KHÔNG"! Đừng vội chọn phép tính bằng ${target} nhé.`,
    },
    't8_negation',
    `g1:t8_negation:${target}:${wrongVal}`,
  );
}

function genPredecessorOfExpressionTrap(
  rng: Rng,
  options: GeneratorOptions,
  asInput: boolean,
): Question {
  const { semester, level } = options;
  const maxN = maxRangeFor(semester, level);
  const twoDigitBias = semester !== 'hk1' && level !== 'truong';
  const isAfter = rng() < 0.5;

  let exprText = '5 + 3';
  let exprVal = 8;
  for (let attempt = 0; attempt < 200; attempt++) {
    if (rng() < 0.5) {
      const [a, b] = pickNoCarryAddPair(rng, maxN - 1, 1, 1, twoDigitBias);
      const val = a + b;
      const ok = isAfter ? isNoCarryAdd(val, 1) : val >= 2 && isNoBorrowSub(val, 1);
      if (ok) {
        exprText = `${a} + ${b}`;
        exprVal = val;
        break;
      }
    } else {
      const [a, b] = pickNoBorrowSubPair(rng, maxN, 1, 2, twoDigitBias);
      const val = a - b;
      const ok = isAfter ? isNoCarryAdd(val, 1) : val >= 2 && isNoBorrowSub(val, 1);
      if (ok) {
        exprText = `${a} - ${b}`;
        exprVal = val;
        break;
      }
    }
  }

  const ans = isAfter ? exprVal + 1 : exprVal - 1;
  const label = isAfter ? 'LIỀN SAU' : 'LIỀN TRƯỚC';

  return attachDiversityMetadata(
    {
      id: uid('t8_pexpr', rng),
      topic: 8,
      semester,
      level,
      promptText: `Tìm số ${label} của kết quả phép tính: ${exprText}`,
      highlightKeywords: kw(options, [label, 'kết quả phép tính']),
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(ans),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, ans, [exprVal, isAfter ? exprVal - 1 : exprVal + 1, ans + 2], 0, semester === 'hk1' ? 10 : 100),
      trapTag: 'lien_truoc_bieu_thuc',
      kidExplanationSteps: [
        `Bước 1: Tính kết quả phép tính trước: ${exprText} = ${exprVal}.`,
        `Bước 2: Tìm số ${label.toLowerCase()} của ${exprVal}: ${exprVal} ${isAfter ? '+ 1' : '- 1'} = ${ans}.`,
        `Cẩn thận! Rất nhiều bạn tính ra ${exprVal} rồi quên tìm số ${label.toLowerCase()}.`,
      ],
      hintText: `Đề bài hỏi số ${label} của kết quả, không phải hỏi trực tiếp kết quả của ${exprText}!`,
    },
    't8_pred_expr',
    `g1:t8_pred_expr:${isAfter ? 'a' : 'b'}:${exprVal}`,
  );
}

function genZeroTensTrap(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const [d1, d2] = pickDistinct(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9], 2).sort((x, y) => x - y);
  const ans = d1 * 10;
  return attachDiversityMetadata(
    {
      id: uid('t8_zero', rng),
      topic: 8,
      semester,
      level,
      promptText: `Từ các thẻ số 0, ${d1}, ${d2}, số BÉ NHẤT có 2 chữ số ghép được là số nào?`,
      highlightKeywords: kw(options, ['BÉ NHẤT', '2 chữ số']),
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(ans),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, ans, [d1, d1 * 10 + d2, d2 * 10], 1, 99),
      trapTag: 'so_0_hang_chuc',
      kidExplanationSteps: [
        `Bẫy thường gặp: đặt số 0 lên trước thành 0${d1}, nhưng 0${d1} = ${d1} chỉ có 1 chữ số!`,
        `Chữ số hàng chục bé nhất khác 0 là ${d1}, hàng đơn vị là 0.`,
        `Vậy số cần tìm là ${ans}.`,
      ],
      hintText: `Số có 2 chữ số không bao giờ bắt đầu bằng chữ số 0!`,
    },
    't8_zero_tens_trap',
    `g1:t8_zero_tens_trap:${d1}:${d2}`,
  );
}

function genStrictInequalityTrap(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const maxN = semester === 'hk1' ? 10 : 18;
  let a = 3;
  let b = 8;
  let diff = 5;
  for (let attempt = 0; attempt < 150; attempt++) {
    const x = randInt(rng, 2, maxN - 3);
    const d = randInt(rng, 2, Math.min(6, maxN - x));
    const y = x + d;
    if (y <= maxN && isNoCarryAdd(x, d - 1) && isNoBorrowSub(y, x) && isNoBorrowSub(d, 1)) {
      a = x;
      b = y;
      diff = d;
      break;
    }
  }
  const ans = diff - 1;

  return attachDiversityMetadata(
    {
      id: uid('t8_ineq', rng),
      topic: 8,
      semester,
      level,
      promptText: `Số LỚN NHẤT có thể điền vào dấu ? để ${a} + ? < ${b} là số nào?`,
      highlightKeywords: kw(options, ['LỚN NHẤT', '<']),
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(ans),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, ans, [diff, diff + 1, Math.max(0, ans - 1)], 0, semester === 'hk1' ? 10 : 20),
      trapTag: 'bat_dang_thuc',
      kidExplanationSteps: [
        `Nếu điền ${diff} thì ${a} + ${diff} = ${b} (bằng ${b}, không bé hơn ${b}).`,
        `Để bé hơn hẳn ${b}, ta lùi đi 1 đơn vị: ${diff} - 1 = ${ans}.`,
        `Kiểm tra: ${a} + ${ans} = ${a + ans} < ${b} (đúng!).`,
      ],
      hintText: `Cẩn thận dấu < (bé hơn hẳn)! Số làm hai bên bằng nhau chưa phải đáp án đúng.`,
    },
    't8_strict_ineq',
    `g1:t8_strict_ineq:${a}:${b}`,
  );
}

function buildTopic8Entries(
  options: GeneratorOptions,
  rng: Rng,
  forceAnswerType?: 'multiple_choice' | 'number_input',
  ctx?: TopicGenContext,
): TemplateEntry[] {
  const { semester, level } = options;
  const asInput = forceAnswerType === 'number_input';
  const retag = (q: Question, tplId: string): Question =>
    attachDiversityMetadata(
      { ...q, topic: 8, templateId: tplId, exactFingerprint: undefined, skeletonKey: undefined },
      tplId,
    );

  // 12 clean HK1-safe trap templates (9 support number_input, all 12 support MC)
  const entries: TemplateEntry[] = [
    { id: 't8_pred_expr', build: () => genPredecessorOfExpressionTrap(rng, options, asInput) },
    { id: 't8_reverse_give', build: () => retag(genFindInitialStory(rng, options, asInput, ctx), 't8_reverse_give') },
    { id: 't8_between_vs_fromto', build: () => retag(genBetweenVsFromTo(rng, options, asInput), 't8_between_vs_fromto') },
    { id: 't8_composite_tri', build: () => retag(genTrianglesRays(rng, options, asInput), 't8_composite_tri') },
    { id: 't8_missing_first_sub', build: () => retag(genMissingFirst(rng, options, asInput, true, ctx), 't8_missing_first_sub') },
    { id: 't8_strict_ineq', build: () => genStrictInequalityTrap(rng, options, asInput) },
    { id: 't8_queue_trap', build: () => retag(genQueueProblem(rng, options, asInput, ctx), 't8_queue_trap') },
    { id: 't8_more_fewer_rev', build: () => retag(genMoreFewerStory(rng, options, asInput, true, ctx), 't8_more_fewer_rev') },
    { id: 't8_age_trap', build: () => retag(genAgeInvarianceProblem(rng, options, asInput, ctx), 't8_age_trap') },
  ];

  if (!asInput) {
    entries.push({ id: 't8_negation', build: () => genNegationTrap(rng, options) });
    entries.push({ id: 't8_min_vs_max', build: () => retag(genExtremumOfFourExpressions(rng, options), 't8_min_vs_max') });
    entries.push({
      id: 't8_scale_transitive',
      build: () => retag(genScaleTransitive(rng, options, rng() < 0.5 ? 'heaviest' : 'lightest'), 't8_scale_transitive'),
    });
  }

  // HK2 / all adds cm/ruler/zero-tens traps (STRICTLY excluded in HK1!)
  if (semester !== 'hk1') {
    entries.push({
      id: 't8_ruler_offset_trap',
      build: () => retag(genRulerQuestion(rng, options, asInput, true), 't8_ruler_offset_trap'),
    });
    if (!asInput) {
      entries.push({
        id: 't8_missing_unit_cm',
        build: () => retag(genCmArithmetic(rng, options, false), 't8_missing_unit_cm'),
      });
    }
    if (level !== 'truong') {
      entries.push({ id: 't8_zero_tens_trap', build: () => genZeroTensTrap(rng, options, asInput) });
    }
  }

  return entries;
}

export function getTopic8TemplateIds(
  options: GeneratorOptions,
  forceAnswerType?: 'multiple_choice' | 'number_input',
): string[] {
  return buildTopic8Entries(options, createRng(1), forceAnswerType).map((e) => e.id);
}

export function generateTopic8Question(
  options: GeneratorOptions,
  rng?: Rng,
  forceAnswerType?: 'multiple_choice' | 'number_input',
  ctx?: TopicGenContext,
): Question {
  const r = rng ?? createRng(options.seed);
  const entries = buildTopic8Entries(options, r, forceAnswerType, ctx);
  return runTemplateEntry(entries, r, ctx);
}
