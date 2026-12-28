import type { GeneratorOptions } from '../contracts';
import type { Question, ScaleItemType } from '../types';
import {
  buildNumericOptions,
  buildStringOptions,
  canUseCarryOver10,
  isAllowedAdd,
  isAllowedSub,
  isNoBorrowSub,
  kw,
  maxRangeFor,
  pickNoBorrowSubPair,
  pickNoCarryAddPair,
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

function genBalanceScale(rng: Rng, options: GeneratorOptions): Question {
  const { semester, level } = options;

  // 2-scale transitive reasoning for tinh & quoc_gia
  if (level === 'tinh' || level === 'quoc_gia') {
    const [a, b, c] = pickDistinct(rng, SCALE_ITEMS, 3);
    const askHeaviest = rng() < 0.5;
    // a (weight 6) > b (weight 4) > c (weight 2)
    const swapOrder = rng() < 0.5;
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

    const ans = askHeaviest ? a.label : c.label;
    const targetWord = askHeaviest ? 'NẶNG NHẤT' : 'NHẸ NHẤT';

    return {
      id: uid('t5_scale2', rng),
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
    };
  }

  // 1-scale comparison for truong / huyen
  const [heavy, light] = pickDistinct(rng, SCALE_ITEMS, 2);
  const heavyOnLeft = rng() < 0.5;
  const askHeavy = rng() < 0.5;
  const ans = askHeavy ? heavy.label : light.label;
  const targetWord = askHeavy ? 'NẶNG HƠN' : 'NHẸ HƠN';

  return {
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
  };
}

export function genRulerQuestion(
  rng: Rng,
  options: GeneratorOptions,
  asInput: boolean,
  forceNonZeroTrap = false,
): Question {
  const { semester, level } = options;
  const obj = pick(rng, RULER_OBJECTS);
  const useNonZero = forceNonZeroTrap || level === 'tinh' || level === 'quoc_gia';
  const maxCm = semester === 'hk1' ? 10 : 12;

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

  if (asInput) {
    return {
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
    };
  }

  const correctStr = `${length} cm`;
  const distractorVals = startCm > 0 ? [endCm, length + 1, length - 1] : [length + 1, length - 1, length + 2];
  return {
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
  };
}

function genCmArithmetic(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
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
    return {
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
    };
  }

  const correctStr = `${ans} cm`;
  // Classic missing-unit trap: include plain `${ans}` without "cm"!
  const wrongOptions = [
    String(ans),
    `${ans + 1} cm`,
    `${Math.max(1, ans - 1)} cm`,
    `${ans + 2} cm`,
  ];

  return {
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
  };
}

export function genClockQuestion(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const askOffset = level !== 'truong' && rng() < 0.55;

  if (askOffset) {
    const allowCarry = canUseCarryOver10(options);
    const validPairs: Array<{ hour: number; delta: number; isLater: boolean }> = [];
    for (let h = 1; h <= 12; h++) {
      for (let d = 1; d <= 3; d++) {
        if (h + d <= 12 && isAllowedAdd(h, d, allowCarry)) {
          validPairs.push({ hour: h, delta: d, isLater: true });
        }
        if (h - d >= 1 && isAllowedSub(h, d, allowCarry)) {
          validPairs.push({ hour: h, delta: d, isLater: false });
        }
      }
    }
    const { hour, delta, isLater } = pick(rng, validPairs);
    const targetHour = isLater ? hour + delta : hour - delta;
    const phrase = isLater ? `${delta} giờ nữa` : `${delta} giờ trước`;

    return {
      id: uid('t5_clk2', rng),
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
        : buildNumericOptions(rng, targetHour, [hour, isLater ? hour - delta : hour + delta, targetHour + 1], 1, 12, (h) => `${h} giờ`),
      unit: asInput ? 'giờ' : undefined,
      kidExplanationSteps: [
        `Kim dài chỉ số 12, kim ngắn chỉ số ${hour} nên hiện tại là ${hour} giờ.`,
        isLater
          ? `${delta} giờ nữa ta cộng thêm: ${hour} + ${delta} = ${targetHour} giờ.`
          : `${delta} giờ trước ta trừ đi: ${hour} - ${delta} = ${targetHour} giờ.`,
      ],
      hintText: `Đọc giờ trên đồng hồ trước (nhìn kim ngắn), rồi ${isLater ? 'cộng thêm' : 'bớt đi'} ${delta} giờ.`,
    };
  }

  const hour = randInt(rng, 1, 12);
  return {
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
  };
}

function genWeekdayQuestion(rng: Rng, options: GeneratorOptions): Question {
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
          { delta: 2, label: '2 ngày nữa' },
          { delta: -2, label: '2 ngày trước' },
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

  return {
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
  };
}

export function generateTopic5Question(
  options: GeneratorOptions,
  rng?: Rng,
  forceAnswerType?: 'multiple_choice' | 'number_input',
): Question {
  const r = rng ?? createRng(options.seed);
  const asInput = forceAnswerType === 'number_input';

  // HK1 strictly uses visual balance scale comparison only (no cm, rulers, clocks, or weekdays)
  if (options.semester === 'hk1') {
    return genBalanceScale(r, options);
  }

  if (asInput) {
    const inputBuilders = [
      () => genRulerQuestion(r, options, true),
      () => genCmArithmetic(r, options, true),
      () => genClockQuestion(r, options, true),
    ];
    return pick(r, inputBuilders)();
  }

  const builders = [
    () => genBalanceScale(r, options),
    () => genRulerQuestion(r, options, false),
    () => genCmArithmetic(r, options, false),
    () => genClockQuestion(r, options, false),
    () => genWeekdayQuestion(r, options),
  ];
  return pick(r, builders)();
}
