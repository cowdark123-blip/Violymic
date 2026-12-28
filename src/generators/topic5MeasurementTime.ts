import type { GeneratorOptions } from '../contracts';
import type { Question, ScaleItemType } from '../types';
import { attachDiversityMetadata } from './diversity';
import {
  buildNumericOptions,
  buildStringOptions,
  canUseCarryOver10,
  isAllowedAdd,
  isAllowedSub,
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
import { createRng, pick, pickDistinct, randInt, uid, type Rng } from './rng';

const SCALE_ITEMS: Array<{ item: ScaleItemType; label: string }> = [
  { item: 'apple', label: 'Quả táo' },
  { item: 'melon', label: 'Quả dưa' },
  { item: 'pear', label: 'Quả lê' },
  { item: 'box', label: 'Hộp quà' },
  { item: 'ball', label: 'Quả bóng' },
  { item: 'book', label: 'Quyển sách' },
];

const RULER_OBJECTS: Array<{
  objectType: 'pencil' | 'ribbon' | 'crayon';
  label: string;
  color: string;
}> = [
  { objectType: 'pencil', label: 'chiếc bút chì', color: '#F59E0B' },
  { objectType: 'ribbon', label: 'dải ruy băng', color: '#EC4899' },
  { objectType: 'crayon', label: 'cây bút sáp', color: '#10B981' },
];

const WEEKDAYS = [
  'Thứ Hai',
  'Thứ Ba',
  'Thứ Tư',
  'Thứ Năm',
  'Thứ Sáu',
  'Thứ Bảy',
  'Chủ Nhật',
] as const;

function genScaleTwoObjects(rng: Rng, options: GeneratorOptions): Question {
  const { semester, level } = options;
  const [heavy, light] = pickDistinct(rng, SCALE_ITEMS, 2);
  const heavyOnLeft = rng() < 0.5;
  const askHeavy = rng() < 0.5;
  const ans = askHeavy ? heavy.label : light.label;
  const targetWord = askHeavy ? 'NẶNG HƠN' : 'NHẸ HƠN';

  return attachDiversityMetadata(
    {
      id: uid('t5_scale1', rng),
      topic: 5,
      semester,
      level,
      promptText: `Quan sát chiếc cân bên dưới. Vật nào ${targetWord}?`,
      highlightKeywords: kw(options, [targetWord]),
      visualPayload: {
        kind: 'balance_scale',
        scales: [
          {
            leftLabel: heavyOnLeft ? heavy.label : light.label,
            leftItem: heavyOnLeft ? heavy.item : light.item,
            leftWeight: heavyOnLeft ? 5 : 2,
            rightLabel: heavyOnLeft ? light.label : heavy.label,
            rightItem: heavyOnLeft ? light.item : heavy.item,
            rightWeight: heavyOnLeft ? 2 : 5,
          },
        ],
      },
      answerType: 'multiple_choice',
      correctAnswer: ans,
      options: buildStringOptions(rng, ans, [heavy.label, light.label, 'Nặng bằng nhau'], 3),
      kidExplanationSteps: [
        `Bên đĩa cân hạ thấp xuống là vật nặng hơn: ${heavy.label}.`,
        `Bên đĩa cân nâng cao lên là vật nhẹ hơn: ${light.label}.`,
        `Vậy vật ${targetWord.toLowerCase()} là ${ans}.`,
      ],
      hintText: `Nhìn đĩa cân nghiêng về phía nào: phía thấp hơn là nặng hơn!`,
    },
    't5_scale_2obj',
    `g1:t5_scale_2obj:${askHeavy ? 'H' : 'L'}:${heavy.item}:${light.item}`,
  );
}

function genScaleEqual(rng: Rng, options: GeneratorOptions): Question {
  const { semester, level } = options;
  const [a, b] = pickDistinct(rng, SCALE_ITEMS, 2);
  const correct = 'Hai vật nặng bằng nhau';

  return attachDiversityMetadata(
    {
      id: uid('t5_scale_eq', rng),
      topic: 5,
      semester,
      level,
      promptText: `Quan sát chiếc cân thăng bằng bên dưới. Nhận xét nào sau đây ĐÚNG?`,
      highlightKeywords: kw(options, ['cân thăng bằng', 'ĐÚNG']),
      visualPayload: {
        kind: 'balance_scale',
        scales: [
          {
            leftLabel: a.label,
            leftItem: a.item,
            leftWeight: 4,
            rightLabel: b.label,
            rightItem: b.item,
            rightWeight: 4,
          },
        ],
      },
      answerType: 'multiple_choice',
      correctAnswer: correct,
      options: buildStringOptions(
        rng,
        correct,
        [
          `${a.label} nặng hơn ${b.label}`,
          `${b.label} nặng hơn ${a.label}`,
          `${a.label} nhẹ hơn ${b.label}`,
        ],
        4,
      ),
      kidExplanationSteps: [
        `Hai đĩa cân đang nằm ngang bằng nhau, không nghiêng về bên nào.`,
        `Vì vậy ${a.label} và ${b.label} nặng bằng nhau.`,
      ],
      hintText: `Khi hai đĩa cân nằm ngang bằng nhau thì hai bên nặng như thế nào nhỉ?`,
    },
    't5_scale_equal',
    `g1:t5_scale_equal:${a.item}:${b.item}`,
  );
}

export function genScaleTransitive(
  rng: Rng,
  options: GeneratorOptions,
  mode: 'heaviest' | 'lightest' = 'heaviest',
): Question {
  const { semester, level } = options;
  const [a, b, c] = pickDistinct(rng, SCALE_ITEMS, 3);
  const swapOrder = rng() < 0.5;
  // a (6) > b (4) > c (2)
  const scales = swapOrder
    ? [
        {
          leftLabel: b.label,
          leftItem: b.item,
          leftWeight: 4,
          rightLabel: c.label,
          rightItem: c.item,
          rightWeight: 2,
        },
        {
          leftLabel: a.label,
          leftItem: a.item,
          leftWeight: 6,
          rightLabel: b.label,
          rightItem: b.item,
          rightWeight: 4,
        },
      ]
    : [
        {
          leftLabel: a.label,
          leftItem: a.item,
          leftWeight: 6,
          rightLabel: b.label,
          rightItem: b.item,
          rightWeight: 4,
        },
        {
          leftLabel: c.label,
          leftItem: c.item,
          leftWeight: 2,
          rightLabel: b.label,
          rightItem: b.item,
          rightWeight: 4,
        },
      ];

  const askHeaviest = mode === 'heaviest';
  const ans = askHeaviest ? a.label : c.label;
  const targetWord = askHeaviest ? 'NẶNG NHẤT' : 'NHẸ NHẤT';
  const tplId = askHeaviest ? 't5_scale_3obj_heaviest' : 't5_scale_3obj_lightest';

  return attachDiversityMetadata(
    {
      id: uid(askHeaviest ? 't5_scale2h' : 't5_scale2l', rng),
      topic: 5,
      semester,
      level,
      promptText: `Quan sát 2 chiếc cân thăng bằng dưới đây. Vật nào ${targetWord}?`,
      highlightKeywords: kw(options, [targetWord]),
      visualPayload: { kind: 'balance_scale', scales },
      answerType: 'multiple_choice',
      correctAnswer: ans,
      options: buildStringOptions(rng, ans, [a.label, b.label, c.label, 'Bằng nhau'], 4),
      kidExplanationSteps: [
        `Đĩa cân nào sà xuống thấp hơn thì vật ở đĩa đó NẶNG hơn.`,
        `Từ hai chiếc cân ta suy ra: ${a.label} nặng hơn ${b.label}, và ${b.label} nặng hơn ${c.label}.`,
        `Vậy vật ${targetWord.toLowerCase()} là ${ans}.`,
      ],
      hintText: `Đĩa cân nghiêng xuống thấp là bên NẶNG hơn. Hãy sắp xếp 3 vật từ nặng đến nhẹ nhé!`,
    },
    tplId,
    `g1:${tplId}:${a.item}:${b.item}:${c.item}`,
  );
}

function genScaleOrder3(rng: Rng, options: GeneratorOptions): Question {
  const { semester, level } = options;
  const [a, b, c] = pickDistinct(rng, SCALE_ITEMS, 3);
  // a (6) > b (4) > c (2)
  const askLightToHeavy = rng() < 0.55;
  const dirLabel = askLightToHeavy ? 'từ NHẸ NHẤT đến NẶNG NHẤT' : 'từ NẶNG NHẤT đến NHẸ NHẤT';
  const correctOrder = askLightToHeavy
    ? `${c.label}, ${b.label}, ${a.label}`
    : `${a.label}, ${b.label}, ${c.label}`;
  const reverseOrder = askLightToHeavy
    ? `${a.label}, ${b.label}, ${c.label}`
    : `${c.label}, ${b.label}, ${a.label}`;
  const wrong1 = `${b.label}, ${c.label}, ${a.label}`;
  const wrong2 = `${c.label}, ${a.label}, ${b.label}`;

  return attachDiversityMetadata(
    {
      id: uid('t5_scale_ord', rng),
      topic: 5,
      semester,
      level,
      promptText: `Quan sát 2 chiếc cân dưới đây. Thứ tự 3 vật ${dirLabel} là:`,
      highlightKeywords: kw(options, [askLightToHeavy ? 'NHẸ NHẤT' : 'NẶNG NHẤT']),
      visualPayload: {
        kind: 'balance_scale',
        scales: [
          {
            leftLabel: a.label,
            leftItem: a.item,
            leftWeight: 6,
            rightLabel: b.label,
            rightItem: b.item,
            rightWeight: 4,
          },
          {
            leftLabel: b.label,
            leftItem: b.item,
            leftWeight: 4,
            rightLabel: c.label,
            rightItem: c.item,
            rightWeight: 2,
          },
        ],
      },
      answerType: 'multiple_choice',
      correctAnswer: correctOrder,
      options: buildStringOptions(rng, correctOrder, [reverseOrder, wrong1, wrong2], 4),
      trapTag: 'nham_tang_giam',
      kidExplanationSteps: [
        `Cân #1 cho thấy ${a.label} nặng hơn ${b.label}.`,
        `Cân #2 cho thấy ${b.label} nặng hơn ${c.label}.`,
        `Xếp ${dirLabel}: ${correctOrder}.`,
      ],
      hintText: `Tìm vật nặng nhất và nhẹ nhất trước, vật còn lại đứng ở giữa.`,
    },
    't5_scale_order3',
    `g1:t5_scale_order3:${askLightToHeavy ? 'asc' : 'desc'}:${a.item}:${b.item}:${c.item}`,
  );
}

function genScaleCountBalance(
  rng: Rng,
  options: GeneratorOptions,
  asInput: boolean,
): Question {
  const { semester, level } = options;
  // Pure addition/comparison balance: 1 big item = k1 small items, 1 medium item = k2 small items -> together = k1 + k2 small items!
  // Zero multiplication, strictly <= 10 in HK1!
  const bigItem = pick(rng, [
    { item: 'melon' as ScaleItemType, label: '1 quả dưa' },
    { item: 'box' as ScaleItemType, label: '1 hộp quà' },
    { item: 'book' as ScaleItemType, label: '1 quyển sách' },
  ]);
  const medItem = pick(rng, [
    { item: 'pear' as ScaleItemType, label: '1 quả lê' },
    { item: 'ball' as ScaleItemType, label: '1 quả bóng' },
  ]);

  const k1 = randInt(rng, 2, 5);
  const k2 = randInt(rng, 1, Math.min(4, 9 - k1));
  const total = k1 + k2;

  return attachDiversityMetadata(
    {
      id: uid('t5_scale_cnt', rng),
      topic: 5,
      semester,
      level,
      promptText: `Quan sát 2 chiếc cân thăng bằng: ${bigItem.label} nặng bằng ${k1} quả táo, ${medItem.label} nặng bằng ${k2} quả táo. Hỏi cả ${bigItem.label} và ${medItem.label} nặng bằng mấy quả táo?`,
      highlightKeywords: kw(options, ['nặng bằng', 'mấy quả táo']),
      visualPayload: {
        kind: 'balance_scale',
        scales: [
          {
            leftLabel: bigItem.label,
            leftItem: bigItem.item,
            leftWeight: k1,
            rightLabel: `${k1} quả táo`,
            rightItem: 'apple',
            rightWeight: k1,
          },
          {
            leftLabel: medItem.label,
            leftItem: medItem.item,
            leftWeight: k2,
            rightLabel: `${k2} quả táo`,
            rightItem: 'apple',
            rightWeight: k2,
          },
        ],
      },
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(total),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, total, [Math.abs(k1 - k2), total + 1, total - 1], 1, 10),
      unit: 'quả táo',
      kidExplanationSteps: [
        `${bigItem.label} nặng bằng ${k1} quả táo.`,
        `${medItem.label} nặng bằng ${k2} quả táo.`,
        `Gộp cả hai vật lại sẽ nặng bằng: ${k1} + ${k2} = ${total} quả táo.`,
      ],
      hintText: `Cộng số quả táo ở cân #1 với số quả táo ở cân #2 nhé!`,
    },
    't5_scale_count_balance',
    `g1:t5_scale_count_balance:${k1}+${k2}`,
  );
}

export function genRulerQuestion(
  rng: Rng,
  options: GeneratorOptions,
  asInput: boolean,
  forceNonZeroTrap = false,
): Question {
  const { semester, level } = options;
  const obj = pick(rng, RULER_OBJECTS);
  const useNonZero = forceNonZeroTrap;
  const maxCm = 12;

  let startCm = 0;
  let endCm = 5;
  if (useNonZero) {
    for (let i = 0; i < 60; i++) {
      const s = randInt(rng, 1, 4);
      const len = randInt(rng, 3, Math.min(7, maxCm - s));
      const e = s + len;
      if (e <= maxCm && isNoBorrowSub(e, s)) {
        startCm = s;
        endCm = e;
        break;
      }
    }
  } else {
    startCm = 0;
    endCm = randInt(rng, 3, maxCm - 1);
  }

  const length = endCm - startCm;
  const tplId = useNonZero ? 't5_ruler_offset' : 't5_ruler_zero';

  if (asInput) {
    return attachDiversityMetadata(
      {
        id: uid('t5_ruler', rng),
        topic: 5,
        semester,
        level,
        promptText: `Quan sát thước kẻ bên dưới. Hỏi ${obj.label} dài bao nhiêu cm?`,
        highlightKeywords: kw(options, ['dài bao nhiêu', 'cm']),
        visualPayload: {
          kind: 'ruler',
          maxCm,
          startCm,
          endCm,
          objectType: obj.objectType,
          objectColor: obj.color,
        },
        answerType: 'number_input',
        correctAnswer: String(length),
        unit: 'cm',
        trapTag: startCm > 0 ? 'sai_thuoc_ke' : undefined,
        kidExplanationSteps:
          startCm > 0
            ? [
                `Cẩn thận! Đầu bên trái của ${obj.label} đặt ở vạch ${startCm} cm (không phải vạch 0 cm).`,
                `Đầu bên phải ở vạch ${endCm} cm.`,
                `Độ dài của ${obj.label} là: ${endCm} - ${startCm} = ${length} cm.`,
              ]
            : [
                `Đầu bên trái của ${obj.label} đặt đúng vạch 0 cm.`,
                `Đầu bên phải chạm vạch ${endCm} cm nên độ dài là ${length} cm.`,
              ],
        hintText:
          startCm > 0
            ? `Chú ý đầu bên trái không ở vạch 0! Lấy số vạch cuối trừ số vạch đầu.`
            : `Nhìn xem đầu bên phải của ${obj.label} chỉ vào vạch số mấy.`,
      },
      tplId,
      `g1:${tplId}:${startCm}-${endCm}`,
    );
  }

  const correctStr = `${length} cm`;
  const distractorVals = startCm > 0 ? [endCm, length + 1, length - 1] : [length + 1, length - 1, length + 2];
  return attachDiversityMetadata(
    {
      id: uid('t5_ruler_mc', rng),
      topic: 5,
      semester,
      level,
      promptText: `Quan sát thước kẻ bên dưới. Hỏi ${obj.label} dài bao nhiêu xăng-ti-mét?`,
      highlightKeywords: kw(options, ['dài bao nhiêu', 'xăng-ti-mét']),
      visualPayload: {
        kind: 'ruler',
        maxCm,
        startCm,
        endCm,
        objectType: obj.objectType,
        objectColor: obj.color,
      },
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions(rng, length, distractorVals, 1, maxCm + 2, (v) => `${v} cm`),
      trapTag: startCm > 0 ? 'sai_thuoc_ke' : undefined,
      kidExplanationSteps:
        startCm > 0
          ? [
              `Cẩn thận bẫy thước kẻ! Đầu bên trái ở vạch ${startCm} cm, đầu bên phải ở vạch ${endCm} cm.`,
              `Độ dài thật là: ${endCm} - ${startCm} = ${length} cm.`,
            ]
          : [
              `Đầu bên trái ở vạch 0 cm, đầu bên phải ở vạch ${endCm} cm.`,
              `Vậy ${obj.label} dài ${length} cm.`,
            ],
      hintText:
        startCm > 0
          ? `Đừng đọc ngay số ${endCm} cm nhé! Hãy trừ đi vạch bắt đầu (${startCm} cm).`
          : `Đọc vạch số ngay dưới đầu bên phải của ${obj.label}.`,
    },
    tplId,
    `g1:${tplId}:${startCm}-${endCm}`,
  );
}

function genRulerReverse(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const obj = pick(rng, RULER_OBJECTS);
  const maxCm = 12;

  let startCm = 2;
  let len = 5;
  for (let i = 0; i < 80; i++) {
    const s = randInt(rng, 1, 5);
    const l = randInt(rng, 2, Math.min(7, maxCm - s));
    if (s + l <= maxCm && isNoCarryAdd(s, l)) {
      startCm = s;
      len = l;
      break;
    }
  }
  const endCm = startCm + len;

  return attachDiversityMetadata(
    {
      id: uid('t5_rrev', rng),
      topic: 5,
      semester,
      level,
      promptText: `Đặt một đầu của ${obj.label} trùng với vạch ${startCm} cm trên thước kẻ. Biết ${obj.label} dài ${len} cm, hỏi đầu kia của ${obj.label} chạm vào vạch số mấy?`,
      highlightKeywords: kw(options, [`vạch ${startCm}`, `dài ${len} cm`, 'vạch số mấy']),
      explainVisualPayload: {
        kind: 'ruler',
        maxCm,
        startCm,
        endCm,
        objectType: obj.objectType,
        objectColor: obj.color,
      },
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: asInput ? String(endCm) : `${endCm} cm`,
      options: asInput
        ? undefined
        : buildNumericOptions(rng, endCm, [len, Math.max(1, len - startCm), endCm + 1], 1, maxCm + 2, (v) => `${v} cm`),
      unit: asInput ? 'cm' : undefined,
      trapTag: 'sai_thuoc_ke',
      kidExplanationSteps: [
        `Đầu bên trái ở vạch ${startCm} cm và ${obj.label} dài ${len} cm.`,
        `Đầu bên phải sẽ chạm vào vạch: ${startCm} + ${len} = ${endCm} cm.`,
      ],
      hintText: `Bắt đầu từ vạch ${startCm}, đếm tiến thêm ${len} vạch cm nữa nhé!`,
    },
    't5_ruler_reverse',
    `g1:t5_ruler_reverse:${startCm}+${len}`,
  );
}

function genRulerCompareTwo(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const [obj1, obj2] = pickDistinct(rng, RULER_OBJECTS, 2);
  const maxN = Math.min(20, maxRangeFor(semester, level));
  const askDiff = rng() < 0.55;

  if (askDiff) {
    const [a, b] = pickNoBorrowSubPair(rng, maxN, 2, 2, false);
    const diff = a - b;
    return attachDiversityMetadata(
      {
        id: uid('t5_rcmpd', rng),
        topic: 5,
        semester,
        level,
        promptText: `Một ${obj1.label} dài ${a} cm, một ${obj2.label} dài ${b} cm. Hỏi ${obj1.label} dài hơn ${obj2.label} bao nhiêu cm?`,
        highlightKeywords: kw(options, ['dài hơn', 'cm']),
        answerType: asInput ? 'number_input' : 'multiple_choice',
        correctAnswer: asInput ? String(diff) : `${diff} cm`,
        options: asInput
          ? undefined
          : buildNumericOptions(rng, diff, [diff + 1, Math.max(1, diff - 1), a], 1, 25, (v) => `${v} cm`),
        unit: asInput ? 'cm' : undefined,
        kidExplanationSteps: [
          `Để biết ${obj1.label} dài hơn ${obj2.label} bao nhiêu cm, ta làm phép trừ.`,
          `Độ dài chênh lệch là: ${a} - ${b} = ${diff} cm.`,
        ],
        hintText: `Lấy độ dài của vật dài hơn trừ đi độ dài của vật ngắn hơn.`,
      },
      't5_ruler_compare',
      `g1:t5_ruler_compare:diff:${a}-${b}`,
    );
  }

  const [a, b] = pickNoCarryAddPair(rng, maxN, 2, 2, false);
  const sum = a + b;
  return attachDiversityMetadata(
    {
      id: uid('t5_rcmps', rng),
      topic: 5,
      semester,
      level,
      promptText: `Đoạn dây thứ nhất dài ${a} cm, đoạn dây thứ hai dài ${b} cm. Hỏi cả hai đoạn dây dài tất cả bao nhiêu cm?`,
      highlightKeywords: kw(options, ['tất cả', 'cm']),
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: asInput ? String(sum) : `${sum} cm`,
      options: asInput
        ? undefined
        : buildNumericOptions(rng, sum, [sum + 1, Math.max(1, sum - 1), Math.abs(a - b)], 1, 30, (v) => `${v} cm`),
      unit: asInput ? 'cm' : undefined,
      kidExplanationSteps: [
        `Tính tổng độ dài cả hai đoạn dây bằng phép cộng.`,
        `Cả hai đoạn dây dài: ${a} + ${b} = ${sum} cm.`,
      ],
      hintText: `Cộng độ dài của hai đoạn dây lại với nhau nhé!`,
    },
    't5_ruler_compare',
    `g1:t5_ruler_compare:sum:${Math.min(a, b)}+${Math.max(a, b)}`,
  );
}

export function genCmArithmetic(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const maxN = maxRangeFor(semester, level);
  const isAdd = rng() < 0.55;
  let a: number;
  let b: number;
  let ans: number;
  let op: '+' | '-';

  if (isAdd) {
    [a, b] = pickNoCarryAddPair(rng, maxN, 1, 1, semester !== 'hk1');
    ans = a + b;
    op = '+';
  } else {
    [a, b] = pickNoBorrowSubPair(rng, maxN, 1, 1, semester !== 'hk1');
    ans = a - b;
    op = '-';
  }

  if (asInput) {
    return attachDiversityMetadata(
      {
        id: uid('t5_cmin', rng),
        topic: 5,
        semester,
        level,
        promptText: `Tính: ${a} cm ${op} ${b} cm = ? cm`,
        highlightKeywords: kw(options, ['cm']),
        answerType: 'number_input',
        correctAnswer: String(ans),
        unit: 'cm',
        kidExplanationSteps: [
          `Thực hiện phép tính với các số: ${a} ${op} ${b} = ${ans}.`,
          `Viết kèm đơn vị đo độ dài cm: ${ans} cm.`,
        ],
        hintText: `Tính ${a} ${op} ${b} như bình thường rồi ghi kết quả vào ô trống.`,
      },
      't5_cm_arith',
      `g1:t5_cm_arith:${op}:${a}:${b}`,
    );
  }

  const correctStr = `${ans} cm`;
  const wrongOptions = [
    String(ans),
    `${ans + 1} cm`,
    `${Math.max(1, ans - 1)} cm`,
    `${ans + 2} cm`,
  ];

  return attachDiversityMetadata(
    {
      id: uid('t5_cm', rng),
      topic: 5,
      semester,
      level,
      promptText: `Kết quả đúng của phép tính ${a} cm ${op} ${b} cm là:`,
      highlightKeywords: kw(options, ['cm', 'Kết quả đúng']),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildStringOptions(rng, correctStr, wrongOptions, 4),
      trapTag: 'thieu_don_vi_cm',
      kidExplanationSteps: [
        `Tính số đo: ${a} ${op} ${b} = ${ans}.`,
        `Cẩn thận! Phép tính có đơn vị cm nên kết quả PHẢI ghi đầy đủ là "${ans} cm" (không chọn "${ans}" thiếu đơn vị).`,
      ],
      hintText: `Nhớ chọn đáp án có đầy đủ đơn vị "cm" nhé!`,
    },
    't5_cm_arith',
    `g1:t5_cm_arith:${op}:${a}:${b}`,
  );
}

export function genClockQuestion(
  rng: Rng,
  options: GeneratorOptions,
  asInput: boolean,
  mode: 'read' | 'later' | 'earlier' = 'read',
): Question {
  const { semester, level } = options;
  const allowCarry = canUseCarryOver10(options);

  if (mode === 'later' || mode === 'earlier') {
    const isLater = mode === 'later';
    const validPairs: Array<{ hour: number; delta: number }> = [];
    for (let h = 1; h <= 12; h++) {
      for (let d = 1; d <= 3; d++) {
        if (isLater && h + d <= 12 && isAllowedAdd(h, d, allowCarry)) {
          validPairs.push({ hour: h, delta: d });
        }
        if (!isLater && h - d >= 1 && isAllowedSub(h, d, allowCarry)) {
          validPairs.push({ hour: h, delta: d });
        }
      }
    }
    const { hour, delta } = pick(rng, validPairs);
    const targetHour = isLater ? hour + delta : hour - delta;
    const phrase = isLater ? `${delta} giờ nữa` : `${delta} giờ trước`;
    const tplId = isLater ? 't5_clock_later' : 't5_clock_earlier';

    return attachDiversityMetadata(
      {
        id: uid(isLater ? 't5_clkl' : 't5_clke', rng),
        topic: 5,
        semester,
        level,
        promptText: `Quan sát đồng hồ bên dưới. Hỏi ${phrase} đồng hồ chỉ mấy giờ?`,
        highlightKeywords: kw(options, [phrase, 'mấy giờ']),
        visualPayload: { kind: 'clock', hour, minute: 0, showQuarterMarks: true },
        explainVisualPayload: {
          kind: 'clock',
          hour,
          minute: 0,
          showQuarterMarks: true,
          compareHour: targetHour,
        },
        answerType: asInput ? 'number_input' : 'multiple_choice',
        correctAnswer: asInput ? String(targetHour) : `${targetHour} giờ`,
        options: asInput
          ? undefined
          : buildNumericOptions(rng, targetHour, [hour, isLater ? Math.max(1, hour - delta) : Math.min(12, hour + delta), targetHour + 1], 1, 12, (h) => `${h} giờ`),
        unit: asInput ? 'giờ' : undefined,
        kidExplanationSteps: [
          `Kim dài chỉ số 12, kim ngắn chỉ số ${hour} nên hiện tại là ${hour} giờ.`,
          isLater
            ? `${delta} giờ nữa ta cộng thêm: ${hour} + ${delta} = ${targetHour} giờ.`
            : `${delta} giờ trước ta trừ đi: ${hour} - ${delta} = ${targetHour} giờ.`,
        ],
        hintText: `Đọc giờ trên đồng hồ trước (nhìn kim ngắn), rồi ${isLater ? 'cộng thêm' : 'bớt đi'} ${delta} giờ.`,
      },
      tplId,
      `g1:${tplId}:${hour}:${delta}`,
    );
  }

  const hour = randInt(rng, 1, 12);
  return attachDiversityMetadata(
    {
      id: uid('t5_clk1', rng),
      topic: 5,
      semester,
      level,
      promptText: 'Đồng hồ bên dưới đang chỉ mấy giờ?',
      highlightKeywords: kw(options, ['mấy giờ']),
      visualPayload: { kind: 'clock', hour, minute: 0, showQuarterMarks: true },
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: asInput ? String(hour) : `${hour} giờ`,
      options: asInput
        ? undefined
        : buildNumericOptions(rng, hour, [hour === 12 ? 1 : hour + 1, hour === 1 ? 12 : hour - 1, 12], 1, 12, (h) => `${h} giờ`),
      unit: asInput ? 'giờ' : undefined,
      kidExplanationSteps: [
        `Kim dài (kim phút) chỉ đúng số 12 nên đây là giờ đúng.`,
        `Kim ngắn (kim giờ) chỉ vào số ${hour} nên đồng hồ chỉ ${hour} giờ.`,
      ],
      hintText: `Kim ngắn chỉ giờ, kim dài chỉ số 12 là giờ đúng.`,
    },
    't5_clock_read',
    `g1:t5_clock_read:${hour}`,
  );
}

function genWeekdayBasic(rng: Rng, options: GeneratorOptions): Question {
  const { semester, level } = options;
  const todayIdx = randInt(rng, 0, 6);
  const offsets =
    level === 'truong'
      ? [
          { delta: 1, label: 'ngày mai' },
          { delta: -1, label: 'hôm qua' },
        ]
      : [
          { delta: 1, label: 'ngày mai' },
          { delta: -1, label: 'hôm qua' },
          { delta: 2, label: 'ngày kia' },
          { delta: -2, label: 'hôm kia' },
        ];
  const chosen = pick(rng, offsets);
  const ansIdx = (todayIdx + chosen.delta + 7) % 7;
  const todayName = WEEKDAYS[todayIdx];
  const ansName = WEEKDAYS[ansIdx];
  const oppositeName = WEEKDAYS[(todayIdx - chosen.delta + 7) % 7];
  const others = [
    oppositeName,
    todayName,
    WEEKDAYS[(ansIdx + 1) % 7],
    WEEKDAYS[(ansIdx + 6) % 7],
  ];

  return attachDiversityMetadata(
    {
      id: uid('t5_day', rng),
      topic: 5,
      semester,
      level,
      promptText: `Hôm nay là ${todayName}. Hỏi ${chosen.label} là thứ mấy?`,
      highlightKeywords: kw(options, [todayName, chosen.label]),
      answerType: 'multiple_choice',
      correctAnswer: ansName,
      options: buildStringOptions(rng, ansName, others, 4),
      kidExplanationSteps: [
        `Thứ tự các ngày trong tuần: Thứ Hai → Thứ Ba → Thứ Tư → Thứ Năm → Thứ Sáu → Thứ Bảy → Chủ Nhật.`,
        chosen.delta > 0
          ? `Từ ${todayName}, đếm tiến thêm ${chosen.delta} ngày sẽ là ${ansName}.`
          : `Từ ${todayName}, đếm lùi lại ${Math.abs(chosen.delta)} ngày sẽ là ${ansName}.`,
      ],
      hintText: `Đọc nhẩm các ngày trong tuần từ Thứ Hai đến Chủ Nhật rồi đếm ${chosen.delta > 0 ? 'tiến' : 'lùi'} nhé!`,
    },
    't5_weekday_basic',
    `g1:t5_weekday_basic:${todayIdx}:${chosen.delta}`,
  );
}

function genWeekdayCountdown(
  rng: Rng,
  options: GeneratorOptions,
  asInput: boolean,
  ctx?: TopicGenContext,
): Question {
  const { semester, level } = options;
  const session = resolveContextSession(rng, ctx);
  const name = session.nextName();
  // Pick today in Thứ Hai (0) .. Thứ Sáu (4), target is Chủ Nhật (6)
  const todayIdx = randInt(rng, 0, 4);
  const targetIdx = 6; // Chủ Nhật
  const daysLeft = targetIdx - todayIdx;
  const todayName = WEEKDAYS[todayIdx];

  return attachDiversityMetadata(
    {
      id: uid('t5_daycnt', rng),
      topic: 5,
      semester,
      level,
      promptText: `Hôm nay là ${todayName}. Hỏi còn mấy ngày nữa thì đến Chủ Nhật để ${name} được đi công viên?`,
      highlightKeywords: kw(options, [todayName, 'Chủ Nhật', 'mấy ngày nữa']),
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(daysLeft),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, daysLeft, [daysLeft - 1, daysLeft + 1, daysLeft + 2], 1, 7),
      unit: 'ngày',
      kidExplanationSteps: [
        `Đếm từng ngày sau ${todayName} cho đến Chủ Nhật: ${WEEKDAYS.slice(todayIdx + 1, targetIdx + 1).join(', ')}.`,
        `Đếm được tất cả ${daysLeft} ngày nữa.`,
      ],
      hintText: `Từ ${todayName}, đếm từng ngày tiếp theo cho đến khi gặp Chủ Nhật nhé!`,
    },
    't5_weekday_countdown',
    `g1:t5_weekday_countdown:${todayIdx}`,
  );
}

function buildTopic5Entries(
  options: GeneratorOptions,
  rng: Rng,
  forceAnswerType?: 'multiple_choice' | 'number_input',
  ctx?: TopicGenContext,
): TemplateEntry[] {
  const asInput = forceAnswerType === 'number_input';

  // HK1 strictly uses visual balance scale ONLY (ZERO cm, ruler, clock, or weekday!)
  if (options.semester === 'hk1') {
    if (asInput) {
      return [
        { id: 't5_scale_count_balance', build: () => genScaleCountBalance(rng, options, true) },
      ];
    }
    return [
      { id: 't5_scale_2obj', build: () => genScaleTwoObjects(rng, options) },
      { id: 't5_scale_equal', build: () => genScaleEqual(rng, options) },
      { id: 't5_scale_3obj_heaviest', build: () => genScaleTransitive(rng, options, 'heaviest') },
      { id: 't5_scale_3obj_lightest', build: () => genScaleTransitive(rng, options, 'lightest') },
      { id: 't5_scale_order3', build: () => genScaleOrder3(rng, options) },
      { id: 't5_scale_count_balance', build: () => genScaleCountBalance(rng, options, false) },
    ];
  }

  if (asInput) {
    return [
      { id: 't5_ruler_zero', build: () => genRulerQuestion(rng, options, true, false) },
      { id: 't5_ruler_offset', build: () => genRulerQuestion(rng, options, true, true) },
      { id: 't5_ruler_reverse', build: () => genRulerReverse(rng, options, true) },
      { id: 't5_ruler_compare', build: () => genRulerCompareTwo(rng, options, true) },
      { id: 't5_cm_arith', build: () => genCmArithmetic(rng, options, true) },
      { id: 't5_clock_read', build: () => genClockQuestion(rng, options, true, 'read') },
      { id: 't5_clock_later', build: () => genClockQuestion(rng, options, true, 'later') },
      { id: 't5_clock_earlier', build: () => genClockQuestion(rng, options, true, 'earlier') },
      { id: 't5_weekday_countdown', build: () => genWeekdayCountdown(rng, options, true, ctx) },
      { id: 't5_scale_count_balance', build: () => genScaleCountBalance(rng, options, true) },
    ];
  }

  return [
    { id: 't5_scale_2obj', build: () => genScaleTwoObjects(rng, options) },
    { id: 't5_scale_equal', build: () => genScaleEqual(rng, options) },
    { id: 't5_scale_3obj_heaviest', build: () => genScaleTransitive(rng, options, 'heaviest') },
    { id: 't5_scale_3obj_lightest', build: () => genScaleTransitive(rng, options, 'lightest') },
    { id: 't5_scale_order3', build: () => genScaleOrder3(rng, options) },
    { id: 't5_scale_count_balance', build: () => genScaleCountBalance(rng, options, false) },
    { id: 't5_ruler_zero', build: () => genRulerQuestion(rng, options, false, false) },
    { id: 't5_ruler_offset', build: () => genRulerQuestion(rng, options, false, true) },
    { id: 't5_ruler_reverse', build: () => genRulerReverse(rng, options, false) },
    { id: 't5_ruler_compare', build: () => genRulerCompareTwo(rng, options, false) },
    { id: 't5_cm_arith', build: () => genCmArithmetic(rng, options, false) },
    { id: 't5_clock_read', build: () => genClockQuestion(rng, options, false, 'read') },
    { id: 't5_clock_later', build: () => genClockQuestion(rng, options, false, 'later') },
    { id: 't5_clock_earlier', build: () => genClockQuestion(rng, options, false, 'earlier') },
    { id: 't5_weekday_basic', build: () => genWeekdayBasic(rng, options) },
    { id: 't5_weekday_countdown', build: () => genWeekdayCountdown(rng, options, false, ctx) },
  ];
}

export function getTopic5TemplateIds(
  options: GeneratorOptions,
  forceAnswerType?: 'multiple_choice' | 'number_input',
): string[] {
  return buildTopic5Entries(options, createRng(1), forceAnswerType).map((e) => e.id);
}

export function generateTopic5Question(
  options: GeneratorOptions,
  rng?: Rng,
  forceAnswerType?: 'multiple_choice' | 'number_input',
  ctx?: TopicGenContext,
): Question {
  const r = rng ?? createRng(options.seed);
  const entries = buildTopic5Entries(options, r, forceAnswerType, ctx);
  return runTemplateEntry(entries, r, ctx);
}
