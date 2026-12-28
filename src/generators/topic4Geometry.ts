import type { GeneratorOptions } from '../contracts';
import type {
  GeometryTargetShape,
  Level,
  PositionGridIcon,
  Question,
  Semester,
} from '../types';
import { attachDiversityMetadata } from './diversity';
import {
  buildNumericOptions,
  buildStringOptions,
  canUseCarryOver10,
  isAllowedAdd,
  kw,
  runTemplateEntry,
  type TemplateEntry,
  type TopicGenContext,
} from './helpers';
import { createRng, pick, pickDistinct, randInt, uid, type Rng } from './rng';
import { sumCubes3D, validateCubes3D } from './validators';

const SHAPE_INFO: Record<GeometryTargetShape, { name: string; desc: string }> = {
  square: { name: 'Hình vuông', desc: 'có 4 cạnh bằng nhau và 4 góc vuông' },
  circle: { name: 'Hình tròn', desc: 'có đường viền cong khép kín, không có góc nhọn' },
  triangle: { name: 'Hình tam giác', desc: 'có 3 cạnh và 3 đỉnh' },
  rectangle: { name: 'Hình chữ nhật', desc: 'có 4 góc vuông, 2 cạnh dài bằng nhau và 2 cạnh ngắn bằng nhau' },
  cube: { name: 'Khối lập phương', desc: 'có 6 mặt đều là hình vuông bằng nhau (như cục xúc xắc)' },
  cuboid: { name: 'Khối hộp chữ nhật', desc: 'có 6 mặt là hình chữ nhật (như hộp sữa, viên gạch)' },
};

const POS_ICONS: Array<{ icon: PositionGridIcon; label: string }> = [
  { icon: 'apple', label: 'quả táo' },
  { icon: 'star', label: 'ngôi sao' },
  { icon: 'flower', label: 'bông hoa' },
  { icon: 'ball', label: 'quả bóng' },
  { icon: 'book', label: 'quyển sách' },
  { icon: 'cat', label: 'chú mèo' },
  { icon: 'bird', label: 'chú chim' },
  { icon: 'car', label: 'chiếc ô tô' },
];

// Curated bank of strictly valid, non-occluded, no-carry-layer-sum StackedCubes3D matrices
const CUBES_2X2_BANK: readonly number[][][] = [
  [[2, 1], [1, 0]], // 4
  [[2, 1], [1, 1]], // 5
  [[2, 2], [1, 0]], // 5
  [[2, 1], [2, 0]], // 5
  [[2, 2], [1, 1]], // 6
  [[2, 1], [2, 1]], // 6
  [[2, 2], [2, 1]], // 7
  [[3, 1], [1, 0]], // 5
  [[3, 2], [1, 0]], // 6
  [[3, 1], [2, 0]], // 6
  [[3, 2], [1, 1]], // 7
  [[3, 1], [2, 1]], // 7
  [[3, 2], [2, 1]], // 8
  [[3, 3], [2, 1]], // 9
  [[3, 2], [3, 1]], // 9
  [[3, 3], [2, 2]], // 10
  [[3, 2], [3, 2]], // 10
];

const CUBES_RECT_AND_3X3_BANK: readonly number[][][] = [
  // 2x3 matrices
  [[2, 1, 1], [1, 0, 0]], // 5
  [[2, 2, 1], [1, 0, 0]], // 6
  [[2, 2, 1], [1, 1, 0]], // 7
  [[3, 2, 1], [1, 0, 0]], // 7
  [[3, 2, 1], [1, 1, 0]], // 8
  [[3, 2, 1], [2, 1, 0]], // 9
  [[2, 2, 2], [1, 1, 1]], // 9
  [[3, 2, 2], [2, 1, 1]], // 11
  // 3x2 matrices
  [[2, 1], [1, 0], [1, 0]], // 5
  [[2, 1], [2, 0], [1, 0]], // 6
  [[2, 1], [2, 1], [1, 0]], // 7
  [[3, 1], [2, 1], [1, 0]], // 8
  [[3, 2], [2, 1], [1, 0]], // 9
  [[2, 1], [2, 1], [2, 1]], // 9
  [[3, 2], [2, 1], [2, 1]], // 11
  // 3x3 matrices
  [[2, 1, 1], [1, 0, 0], [1, 0, 0]], // 6
  [[2, 2, 1], [2, 1, 0], [1, 0, 0]], // 9
  [[3, 2, 1], [1, 1, 0], [1, 0, 0]], // 9
  [[3, 2, 1], [2, 1, 0], [1, 0, 0]], // 10
  [[3, 2, 2], [2, 1, 0], [1, 0, 0]], // 11
];

function genShapeIdentify(rng: Rng, options: GeneratorOptions): Question {
  const { semester, level } = options;
  const shapes: GeometryTargetShape[] = ['square', 'circle', 'triangle', 'rectangle', 'cube', 'cuboid'];
  const target = pick(rng, shapes);
  const others = pickDistinct(
    rng,
    shapes.filter((s) => s !== target),
    3,
  ).map((s) => SHAPE_INFO[s].name);

  return attachDiversityMetadata(
    {
      id: uid('t4_shape', rng),
      topic: 4,
      semester,
      level,
      promptText: 'Hình vẽ bên dưới là hình gì?',
      highlightKeywords: kw(options, ['hình gì']),
      visualPayload: {
        kind: 'geometry_count',
        variant: 'shape_identify',
        targetShape: target,
      },
      answerType: 'multiple_choice',
      correctAnswer: SHAPE_INFO[target].name,
      options: buildStringOptions(rng, SHAPE_INFO[target].name, others, 4),
      kidExplanationSteps: [
        `Quan sát đặc điểm của hình vẽ: ${SHAPE_INFO[target].desc}.`,
        `Đó chính là ${SHAPE_INFO[target].name}.`,
      ],
      hintText: `Gợi ý: ${SHAPE_INFO[target].desc}.`,
    },
    't4_shape_identify',
    `g1:t4_shape_identify:${target}`,
  );
}

function genShapeSides(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;

  if (asInput) {
    const prompts = [
      {
        shape: 'triangle' as GeometryTargetShape,
        prompt: 'Hình tam giác có tất cả bao nhiêu cạnh?',
        ans: 3,
        steps: ['Hình tam giác gồm 3 cạnh thẳng khép kín và 3 đỉnh.', 'Vậy hình tam giác có 3 cạnh.'],
        hint: 'Đếm số cạnh của hình tam giác bên dưới nhé!',
      },
      {
        shape: 'square' as GeometryTargetShape,
        prompt: 'Hình vuông có tất cả bao nhiêu cạnh?',
        ans: 4,
        steps: ['Hình vuông gồm 4 cạnh thẳng bằng nhau.', 'Vậy hình vuông có 4 cạnh.'],
        hint: 'Đếm số cạnh của hình vuông bên dưới nhé!',
      },
      {
        shape: 'rectangle' as GeometryTargetShape,
        prompt: 'Hình chữ nhật có tất cả bao nhiêu cạnh?',
        ans: 4,
        steps: ['Hình chữ nhật gồm 2 cạnh dài và 2 cạnh ngắn: 2 + 2 = 4 cạnh.'],
        hint: 'Đếm số cạnh của hình chữ nhật bên dưới nhé!',
      },
    ];
    const chosen = pick(rng, prompts);
    return attachDiversityMetadata(
      {
        id: uid('t4_sides_in', rng),
        topic: 4,
        semester,
        level,
        promptText: chosen.prompt,
        highlightKeywords: kw(options, ['bao nhiêu cạnh']),
        visualPayload: {
          kind: 'geometry_count',
          variant: 'shape_identify',
          targetShape: chosen.shape,
        },
        answerType: 'number_input',
        correctAnswer: String(chosen.ans),
        kidExplanationSteps: chosen.steps,
        hintText: chosen.hint,
      },
      't4_shape_sides',
      `g1:t4_shape_sides:in:${chosen.shape}`,
    );
  }

  const puzzles = [
    {
      prompt: 'Trong các hình phẳng sau, hình nào có NHIỀU cạnh thẳng hơn hình tam giác?',
      keyword: 'NHIỀU cạnh thẳng hơn',
      correct: 'Hình vuông',
      others: ['Hình tròn', 'Hình tam giác', 'Đoạn thẳng'],
      steps: [
        'Hình tam giác có 3 cạnh thẳng.',
        'Hình vuông có 4 cạnh thẳng, nhiều hơn hình tam giác (4 > 3).',
      ],
    },
    {
      prompt: 'Trong các hình phẳng sau, hình nào có ÍT cạnh thẳng hơn hình chữ nhật?',
      keyword: 'ÍT cạnh thẳng hơn',
      correct: 'Hình tam giác',
      others: ['Hình vuông', 'Hình chữ nhật', 'Khối lập phương'],
      steps: [
        'Hình chữ nhật có 4 cạnh thẳng.',
        'Hình tam giác chỉ có 3 cạnh thẳng, ít hơn hình chữ nhật (3 < 4).',
      ],
    },
    {
      prompt: 'Hình phẳng nào dưới đây KHÔNG có cạnh thẳng nào?',
      keyword: 'KHÔNG có cạnh thẳng',
      correct: 'Hình tròn',
      others: ['Hình tam giác', 'Hình vuông', 'Hình chữ nhật'],
      steps: [
        'Hình tam giác có 3 cạnh, hình vuông và hình chữ nhật có 4 cạnh thẳng.',
        'Riêng hình tròn có đường viền cong khép kín, không có cạnh thẳng.',
      ],
    },
    {
      prompt: 'Hình nào dưới đây có 4 cạnh bằng nhau?',
      keyword: '4 cạnh bằng nhau',
      correct: 'Hình vuông',
      others: ['Hình tam giác', 'Hình tròn', 'Hình chữ nhật'],
      steps: [
        'Hình vuông có 4 cạnh đều bằng nhau.',
        'Hình chữ nhật có 2 cạnh dài và 2 cạnh ngắn, hình tam giác có 3 cạnh.',
      ],
    },
  ];
  const p = pick(rng, puzzles);
  return attachDiversityMetadata(
    {
      id: uid('t4_sides', rng),
      topic: 4,
      semester,
      level,
      promptText: p.prompt,
      highlightKeywords: kw(options, [p.keyword]),
      answerType: 'multiple_choice',
      correctAnswer: p.correct,
      options: buildStringOptions(rng, p.correct, p.others, 4),
      kidExplanationSteps: p.steps,
      hintText: 'Nhớ lại số cạnh của hình tam giác (3), hình vuông (4), hình chữ nhật (4) và hình tròn (0).',
    },
    't4_shape_sides',
    `g1:t4_shape_sides:mc:${p.correct}:${p.keyword}`,
  );
}

function genShapeOddGroup(rng: Rng, options: GeneratorOptions): Question {
  const { semester, level } = options;
  const puzzles = [
    {
      prompt: 'Nhóm hình nào dưới đây chỉ gồm toàn HÌNH PHẲNG?',
      keyword: 'HÌNH PHẲNG',
      correct: 'Hình vuông, Hình tròn, Hình tam giác',
      others: [
        'Hình vuông, Khối lập phương, Hình tròn',
        'Khối lập phương, Khối hộp chữ nhật, Hình tròn',
        'Hình tam giác, Khối hộp chữ nhật, Hình vuông',
      ],
      steps: [
        'Hình vuông, hình tròn, hình tam giác, hình chữ nhật đều là hình phẳng.',
        'Khối lập phương và khối hộp chữ nhật là hình khối (3D).',
      ],
    },
    {
      prompt: 'Hình nào KHÁC LOẠI so với ba hình còn lại?',
      keyword: 'KHÁC LOẠI',
      correct: 'Khối hộp chữ nhật',
      others: ['Hình vuông', 'Hình chữ nhật', 'Hình tam giác'],
      steps: [
        'Hình vuông, hình chữ nhật, hình tam giác là các hình phẳng.',
        'Riêng khối hộp chữ nhật là hình khối nên khác loại.',
      ],
    },
    {
      prompt: 'Hình nào KHÁC LOẠI so với ba hình còn lại?',
      keyword: 'KHÁC LOẠI',
      correct: 'Hình tròn',
      others: ['Hình vuông', 'Hình chữ nhật', 'Hình tam giác'],
      steps: [
        'Hình vuông, hình chữ nhật và hình tam giác đều được tạo bởi các cạnh thẳng.',
        'Riêng hình tròn có đường cong khép kín, không có cạnh thẳng.',
      ],
    },
    {
      prompt: 'Hình nào KHÁC LOẠI so với ba hình còn lại?',
      keyword: 'KHÁC LOẠI',
      correct: 'Hình tam giác',
      others: ['Hình vuông', 'Hình chữ nhật', 'Khối lập phương'],
      steps: [
        'Hình vuông, hình chữ nhật và các mặt của khối lập phương đều có 4 cạnh.',
        'Riêng hình tam giác chỉ có 3 cạnh nên khác loại.',
      ],
    },
  ];
  const p = pick(rng, puzzles);
  return attachDiversityMetadata(
    {
      id: uid('t4_oddgrp', rng),
      topic: 4,
      semester,
      level,
      promptText: p.prompt,
      highlightKeywords: kw(options, [p.keyword]),
      answerType: 'multiple_choice',
      correctAnswer: p.correct,
      options: buildStringOptions(rng, p.correct, p.others, 4),
      trapTag: 'khong_phai_phu_dinh',
      kidExplanationSteps: p.steps,
      hintText: 'Phân biệt hình phẳng (nằm dẹt trên giấy) với hình khối (cầm nắm được như hộp sữa, xúc xắc).',
    },
    't4_shape_odd_group',
    `g1:t4_shape_odd_group:${p.correct}`,
  );
}

function genPositionShelf(rng: Rng, options: GeneratorOptions): Question {
  const { semester, level } = options;
  const use3x3 = level !== 'truong' && rng() < 0.55;
  const rows = use3x3 ? 3 : 2;
  const cols = 3;
  const chosen = use3x3
    ? [...pickDistinct(rng, POS_ICONS, 8), POS_ICONS[0]].slice(0, 9)
    : pickDistinct(rng, POS_ICONS, 6);

  // Ensure all labels in the grid are unique by picking 6 for 2x3 or using 8 icons + 1 extra unique label for 3x3
  const gridItems: Array<{ row: number; col: number; icon: PositionGridIcon; label: string }> = [];
  if (use3x3) {
    // 8 distinct icons + 1 distinct labeled item (e.g. 'bông hoa đỏ' vs 'bông hoa' avoided by using 2x3 or 3x3 with 8 unique + center)
    const eight = pickDistinct(rng, POS_ICONS, 8);
    const ninth = { icon: 'star' as PositionGridIcon, label: 'ngôi sao vàng' };
    const pool = [...eight, ninth];
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        const it = pool[r * 3 + c];
        gridItems.push({ row: r, col: c, icon: it.icon, label: it.label });
      }
    }
  } else {
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const it = chosen[r * cols + c];
        gridItems.push({ row: r, col: c, icon: it.icon, label: it.label });
      }
    }
  }

  const relations = use3x3
    ? [
        { rel: 'ở bên trái', refRow: 1, refCol: 1, ansRow: 1, ansCol: 0 },
        { rel: 'ở bên phải', refRow: 1, refCol: 1, ansRow: 1, ansCol: 2 },
        { rel: 'ở phía trên', refRow: 1, refCol: 1, ansRow: 0, ansCol: 1 },
        { rel: 'ở phía dưới', refRow: 1, refCol: 1, ansRow: 2, ansCol: 1 },
        { rel: 'ở phía trên', refRow: 2, refCol: 0, ansRow: 1, ansCol: 0 },
        { rel: 'ở phía dưới', refRow: 0, refCol: 2, ansRow: 1, ansCol: 2 },
      ]
    : [
        { rel: 'ở bên trái', refRow: 0, refCol: 1, ansRow: 0, ansCol: 0 },
        { rel: 'ở bên phải', refRow: 0, refCol: 1, ansRow: 0, ansCol: 2 },
        { rel: 'ở phía dưới', refRow: 0, refCol: 1, ansRow: 1, ansCol: 1 },
        { rel: 'ở phía trên', refRow: 1, refCol: 2, ansRow: 0, ansCol: 2 },
        { rel: 'ở bên phải', refRow: 1, refCol: 0, ansRow: 1, ansCol: 1 },
        { rel: 'ở bên trái', refRow: 1, refCol: 2, ansRow: 1, ansCol: 1 },
      ];

  const pickRel = pick(rng, relations);
  const refItem = gridItems.find((g) => g.row === pickRel.refRow && g.col === pickRel.refCol)!;
  const ansItem = gridItems.find((g) => g.row === pickRel.ansRow && g.col === pickRel.ansCol)!;
  const otherLabels = pickDistinct(
    rng,
    gridItems.filter((g) => g.label !== ansItem.label).map((g) => g.label),
    3,
  );

  return attachDiversityMetadata(
    {
      id: uid('t4_pos', rng),
      topic: 4,
      semester,
      level,
      promptText: `Quan sát kệ đồ bên dưới, đồ vật nào nằm ${pickRel.rel} của ${refItem.label}?`,
      highlightKeywords: kw(options, [pickRel.rel]),
      visualPayload: {
        kind: 'geometry_count',
        variant: 'position_grid',
        rows,
        cols,
        gridItems,
      },
      answerType: 'multiple_choice',
      correctAnswer: ansItem.label,
      options: buildStringOptions(rng, ansItem.label, otherLabels, 4),
      kidExplanationSteps: [
        `Tìm vị trí của ${refItem.label} trên kệ trước.`,
        `Nhìn sang ô ${pickRel.rel} của nó, ta thấy ${ansItem.label}.`,
      ],
      hintText: `Đặt ngón tay vào ô có ${refItem.label}, rồi di chuyển theo hướng "${pickRel.rel}".`,
    },
    't4_position_shelf',
    `g1:t4_position_shelf:${rows}x${cols}:${pickRel.rel}:${refItem.icon}`,
  );
}

function genPositionRow(rng: Rng, options: GeneratorOptions): Question {
  const { semester, level } = options;
  const cols = pick(rng, [4, 5] as const);
  const chosen = pickDistinct(rng, POS_ICONS, cols);
  const gridItems = chosen.map((it, idx) => ({
    row: 0,
    col: idx,
    icon: it.icon,
    label: it.label,
  }));

  type RowQuery = {
    prompt: string;
    keyword: string;
    ansIdx: number;
    step: string;
    hint: string;
    tag: string;
  };

  const queries: RowQuery[] = [
    {
      prompt: 'Trong hàng ngang bên dưới, đồ vật nào nằm ở BÊN TRÁI NHẤT?',
      keyword: 'BÊN TRÁI NHẤT',
      ansIdx: 0,
      step: `Đồ vật đứng đầu tiên phía bên trái là ${gridItems[0].label}.`,
      hint: 'Nhìn vào ô đầu tiên ngoài cùng bên trái.',
      tag: 'leftmost',
    },
    {
      prompt: 'Trong hàng ngang bên dưới, đồ vật nào nằm ở BÊN PHẢI NHẤT?',
      keyword: 'BÊN PHẢI NHẤT',
      ansIdx: cols - 1,
      step: `Đồ vật đứng cuối cùng phía bên phải là ${gridItems[cols - 1].label}.`,
      hint: 'Nhìn vào ô cuối cùng ngoài cùng bên phải.',
      tag: 'rightmost',
    },
    {
      prompt: `Trong hàng ngang bên dưới, đồ vật nào nằm NGAY SAU (bên phải) của ${gridItems[1].label}?`,
      keyword: 'NGAY SAU',
      ansIdx: 2,
      step: `Tìm ${gridItems[1].label} rồi nhìn sang ô ngay bên phải: đó là ${gridItems[2].label}.`,
      hint: `Tìm ${gridItems[1].label} trước, rồi bước sang phải 1 ô.`,
      tag: 'next_right',
    },
    {
      prompt: `Trong hàng ngang bên dưới, đồ vật nào nằm NGAY TRƯỚC (bên trái) của ${gridItems[cols - 2].label}?`,
      keyword: 'NGAY TRƯỚC',
      ansIdx: cols - 3,
      step: `Tìm ${gridItems[cols - 2].label} rồi nhìn sang ô ngay bên trái: đó là ${gridItems[cols - 3].label}.`,
      hint: `Tìm ${gridItems[cols - 2].label} trước, rồi bước sang trái 1 ô.`,
      tag: 'prev_left',
    },
  ];
  if (cols === 5) {
    queries.push({
      prompt: 'Trong hàng ngang gồm 5 đồ vật bên dưới, đồ vật nào nằm Ở GIỮA?',
      keyword: 'Ở GIỮA',
      ansIdx: 2,
      step: `Hàng có 5 đồ vật, hai bên mỗi bên có 2 đồ vật nên đồ vật đứng thứ 3 (ở giữa) là ${gridItems[2].label}.`,
      hint: 'Đếm từ hai đầu vào, ô chính giữa là ô số 3.',
      tag: 'middle',
    });
  }

  const qSpec = pick(rng, queries);
  const ansItem = gridItems[qSpec.ansIdx];
  const otherLabels = gridItems.filter((_, i) => i !== qSpec.ansIdx).map((g) => g.label);

  return attachDiversityMetadata(
    {
      id: uid('t4_row', rng),
      topic: 4,
      semester,
      level,
      promptText: qSpec.prompt,
      highlightKeywords: kw(options, [qSpec.keyword]),
      visualPayload: {
        kind: 'geometry_count',
        variant: 'position_grid',
        rows: 1,
        cols,
        gridItems,
      },
      answerType: 'multiple_choice',
      correctAnswer: ansItem.label,
      options: buildStringOptions(rng, ansItem.label, otherLabels, 4),
      kidExplanationSteps: [qSpec.step],
      hintText: qSpec.hint,
    },
    't4_position_row',
    `g1:t4_position_row:${cols}:${qSpec.tag}:${ansItem.icon}`,
  );
}

export function genTrianglesRays(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const nPool =
    semester === 'hk1'
      ? level === 'truong'
        ? [2, 3]
        : [2, 3, 4]
      : level === 'truong'
        ? [2, 3, 4]
        : [3, 4, 5];
  const n = pick(rng, nPool);
  const total = (n * (n + 1)) / 2;

  const subShapes: Array<{ label: string; indices: number[] }> = [];
  for (let len = 1; len <= n; len++) {
    for (let start = 0; start + len <= n; start++) {
      const indices: number[] = [];
      for (let k = start; k < start + len; k++) indices.push(k);
      subShapes.push({
        label: len === 1 ? `Tam giác đơn (${start + 1})` : `Ghép ${len} mảnh (${indices.map((i) => i + 1).join('+')})`,
        indices,
      });
    }
  }

  const partsText = Array.from({ length: n }, (_, i) => n - i).join(' + ');
  return attachDiversityMetadata(
    {
      id: uid('t4_tri', rng),
      topic: 4,
      semester,
      level,
      promptText: 'Trong hình bên có tất cả bao nhiêu hình tam giác?',
      highlightKeywords: kw(options, ['tất cả', 'hình tam giác']),
      visualPayload: {
        kind: 'geometry_count',
        variant: 'triangles_rays',
        countParam: n,
      },
      explainVisualPayload: {
        kind: 'geometry_count',
        variant: 'triangles_rays',
        countParam: n,
        highlightSubShapes: subShapes,
      },
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(total),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, total, [n, n + 1, total - 1, total + 1], 1, semester === 'hk1' ? 10 : 18),
      trapTag: 'dem_thieu_hinh',
      kidExplanationSteps: [
        `Đánh số ${n} tam giác nhỏ từ trái sang phải.`,
        `Đếm tam giác đơn: ${n} hình; rồi đếm các tam giác ghép 2 mảnh, 3 mảnh...`,
        `Tổng số tam giác là: ${partsText} = ${total} hình.`,
      ],
      hintText: `Đừng chỉ đếm ${n} hình nhỏ nhé! Hãy ghép 2 mảnh, 3 mảnh liền nhau để tạo thêm tam giác lớn.`,
    },
    't4_triangles_rays',
    `g1:t4_triangles_rays:n=${n}`,
  );
}

function genSegmentsLine(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const kPool =
    semester === 'hk1'
      ? level === 'truong'
        ? [3, 4]
        : [3, 4, 5]
      : level === 'truong'
        ? [3, 4, 5]
        : [4, 5, 6];
  const k = pick(rng, kPool);
  const baseSegs = k - 1;
  const total = (k * (k - 1)) / 2;

  const subShapes: Array<{ label: string; indices: number[] }> = [];
  for (let len = 1; len <= baseSegs; len++) {
    for (let start = 0; start + len <= baseSegs; start++) {
      const indices: number[] = [];
      for (let i = start; i < start + len; i++) indices.push(i);
      subShapes.push({
        label: len === 1 ? `Đoạn đơn ${start + 1}` : `Đoạn ghép ${len} khúc`,
        indices,
      });
    }
  }

  const partsText = Array.from({ length: baseSegs }, (_, i) => baseSegs - i).join(' + ');
  return attachDiversityMetadata(
    {
      id: uid('t4_seg', rng),
      topic: 4,
      semester,
      level,
      promptText: 'Đếm xem trên đường thẳng bên dưới có tất cả bao nhiêu đoạn thẳng?',
      highlightKeywords: kw(options, ['tất cả', 'đoạn thẳng']),
      visualPayload: {
        kind: 'geometry_count',
        variant: 'segments_line',
        countParam: k,
      },
      explainVisualPayload: {
        kind: 'geometry_count',
        variant: 'segments_line',
        countParam: k,
        highlightSubShapes: subShapes,
      },
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(total),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, total, [baseSegs, k, total - 1, total + 1], 1, semester === 'hk1' ? 10 : 18),
      trapTag: 'dem_thieu_hinh',
      kidExplanationSteps: [
        `Trên hình có ${k} điểm tạo thành ${baseSegs} đoạn thẳng nhỏ liền nhau.`,
        `Đếm cả đoạn đơn và các đoạn dài ghép từ 2, 3... đoạn nhỏ.`,
        `Tổng số đoạn thẳng là: ${partsText} = ${total} đoạn thẳng.`,
      ],
      hintText: `Nhớ đếm cả các đoạn thẳng dài ghép từ nhiều đoạn nhỏ nữa nhé!`,
    },
    't4_segments_line',
    `g1:t4_segments_line:k=${k}`,
  );
}

function genGridSquares(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const dims: Array<[number, number]> =
    semester === 'hk1'
      ? [
          [2, 2],
          [2, 3],
          [3, 2],
        ]
      : level === 'truong'
        ? [
            [2, 2],
            [2, 3],
            [3, 2],
          ]
        : [
            [2, 2],
            [2, 3],
            [3, 2],
            [3, 3],
          ];
  const [rows, cols] = pick(rng, dims);

  const subShapes: Array<{ label: string; indices: number[] }> = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      subShapes.push({
        label: `Ô vuông nhỏ (${r + 1},${c + 1})`,
        indices: [r * cols + c],
      });
    }
  }
  for (let r = 0; r < rows - 1; r++) {
    for (let c = 0; c < cols - 1; c++) {
      subShapes.push({
        label: `Hình vuông ghép 4 ô (${r + 1},${c + 1})`,
        indices: [
          r * cols + c,
          r * cols + c + 1,
          (r + 1) * cols + c,
          (r + 1) * cols + c + 1,
        ],
      });
    }
  }
  if (rows === 3 && cols === 3) {
    subShapes.push({
      label: 'Hình vuông lớn nhất ghép 9 ô',
      indices: [0, 1, 2, 3, 4, 5, 6, 7, 8],
    });
  }

  const smallCount = rows * cols;
  const midCount = (rows - 1) * (cols - 1);
  const bigCount = rows === 3 && cols === 3 ? 1 : 0;
  const total = smallCount + midCount + bigCount;

  const steps =
    rows === 3 && cols === 3
      ? [
          `Đếm các hình vuông nhỏ (1 ô đơn): có 9 hình vuông.`,
          `Đếm các hình vuông vừa (ghép 4 ô): có 4 hình vuông.`,
          `Đếm hình vuông lớn nhất (ghép cả 9 ô): có 1 hình vuông.`,
          `Tổng số hình vuông là: 9 + 1 + 4 = 14 hình.`,
        ]
      : [
          `Đếm các hình vuông nhỏ (1 ô đơn): có ${smallCount} hình vuông.`,
          `Đếm các hình vuông lớn ghép từ 4 ô: có ${midCount} hình vuông.`,
          `Tổng số hình vuông là: ${smallCount} + ${midCount} = ${total} hình.`,
        ];

  return attachDiversityMetadata(
    {
      id: uid('t4_gsq', rng),
      topic: 4,
      semester,
      level,
      promptText: 'Có tất cả bao nhiêu HÌNH VUÔNG trong lưới ô vuông bên dưới?',
      highlightKeywords: kw(options, ['tất cả', 'HÌNH VUÔNG']),
      visualPayload: {
        kind: 'geometry_count',
        variant: 'grid_squares',
        rows,
        cols,
      },
      explainVisualPayload: {
        kind: 'geometry_count',
        variant: 'grid_squares',
        rows,
        cols,
        highlightSubShapes: subShapes,
      },
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(total),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, total, [smallCount, total + 1, total - 1, smallCount + 2], 1, semester === 'hk1' ? 10 : 20),
      trapTag: 'dem_thieu_hinh',
      kidExplanationSteps: steps,
      hintText: `Ngoài ${smallCount} ô vuông nhỏ, hãy tìm thêm các hình vuông to ghép từ 4 ô nhé!`,
    },
    't4_grid_squares',
    `g1:t4_grid_squares:${rows}x${cols}`,
  );
}

function genGridRectangles(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const dims: Array<[number, number]> =
    semester === 'hk1'
      ? [
          [1, 3],
          [3, 1],
          [2, 2],
        ]
      : level === 'truong'
        ? [
            [1, 3],
            [2, 2],
          ]
        : [
            [1, 3],
            [2, 2],
            [2, 3],
            [3, 2],
          ];
  const [rows, cols] = pick(rng, dims);

  const subShapes: Array<{ label: string; indices: number[] }> = [];
  for (let r1 = 0; r1 < rows; r1++) {
    for (let r2 = r1; r2 < rows; r2++) {
      for (let c1 = 0; c1 < cols; c1++) {
        for (let c2 = c1; c2 < cols; c2++) {
          const indices: number[] = [];
          for (let r = r1; r <= r2; r++) {
            for (let c = c1; c <= c2; c++) {
              indices.push(r * cols + c);
            }
          }
          const cells = (r2 - r1 + 1) * (c2 - c1 + 1);
          subShapes.push({
            label: cells === 1 ? 'Hình đơn 1 ô' : `Hình ghép ${cells} ô`,
            indices,
          });
        }
      }
    }
  }

  const total = subShapes.length;
  const singleCount = rows * cols;
  const rectSteps =
    (rows === 1 && cols === 3) || (rows === 3 && cols === 1)
      ? [
          `Đếm hình đơn (1 ô): có 3 hình.`,
          `Đếm hình ghép 2 ô liền nhau: có 2 hình.`,
          `Đếm hình lớn ghép cả 3 ô: có 1 hình. Tổng cộng: 3 + 2 + 1 = 6 hình chữ nhật.`,
        ]
      : rows === 2 && cols === 2
        ? [
            `Đếm hình đơn (1 ô): có 4 hình (hình vuông cũng là hình chữ nhật đặc biệt).`,
            `Đếm hình ghép 2 ô: có 2 hình ngang và 2 hình dọc, tức là 4 hình.`,
            `Đếm hình lớn ghép cả 4 ô: có 1 hình. Tổng cộng: 4 + 4 + 1 = 9 hình chữ nhật.`,
          ]
        : [
            `Đếm hình đơn (1 ô): có 6 hình (nhớ hình vuông cũng là hình chữ nhật đặc biệt).`,
            `Đếm hình ghép 2 ô: có 4 hình theo chiều dài và 3 hình theo chiều còn lại.`,
            `Đếm thêm hình ghép 3 ô (2 hình), ghép 4 ô (2 hình) và hình lớn nhất ghép cả 6 ô (1 hình).`,
            `Cộng tất cả các nhóm lại: 6 + 4 + 3 + 2 + 2 + 1 = ${total} hình chữ nhật.`,
          ];

  return attachDiversityMetadata(
    {
      id: uid('t4_grect', rng),
      topic: 4,
      semester,
      level,
      promptText: 'Có tất cả bao nhiêu HÌNH CHỮ NHẬT (tính cả hình vuông) trong hình bên dưới?',
      highlightKeywords: kw(options, ['tất cả', 'HÌNH CHỮ NHẬT']),
      visualPayload: {
        kind: 'geometry_count',
        variant: 'grid_rectangles',
        rows,
        cols,
      },
      explainVisualPayload: {
        kind: 'geometry_count',
        variant: 'grid_rectangles',
        rows,
        cols,
        highlightSubShapes: subShapes,
      },
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(total),
      options: asInput
        ? undefined
        : buildNumericOptions(rng, total, [singleCount, total - 1, total - 2, total + 2], 1, semester === 'hk1' ? 10 : 25),
      trapTag: 'dem_thieu_hinh',
      kidExplanationSteps: rectSteps,
      hintText: `Đếm hết các hình đơn trước, sau đó đếm hình ghép 2 ô, 3 ô... và cả hình lớn nhất.`,
    },
    't4_grid_rectangles',
    `g1:t4_grid_rectangles:${rows}x${cols}`,
  );
}

function hasAllowedLayerSums(grid: number[][], allowCarryOver10: boolean): boolean {
  const maxH = Math.max(...grid.flat());
  let acc = 0;
  for (let layer = 1; layer <= maxH; layer++) {
    let cnt = 0;
    for (const row of grid) {
      for (const h of row) {
        if (h >= layer) cnt++;
      }
    }
    if (acc > 0 && !isAllowedAdd(acc, cnt, allowCarryOver10)) {
      return false;
    }
    acc += cnt;
  }
  return true;
}

export function generateValidCubes3DHeights(
  rng: Rng,
  level: Level,
  semester: Semester,
  allowCarryOver10 = false,
): number[][] {
  const maxTotal = semester === 'hk1' ? 10 : level === 'truong' ? 10 : 18;

  // 75% draw directly from our rich curated bank of 30+ distinct valid matrices across 2x2, 2x3, 3x2, 3x3
  const curatedCandidates = (
    semester === 'hk1'
      ? CUBES_2X2_BANK
      : level === 'truong'
        ? [...CUBES_2X2_BANK, ...CUBES_RECT_AND_3X3_BANK.filter((m) => sumCubes3D(m) <= 10)]
        : [...CUBES_2X2_BANK, ...CUBES_RECT_AND_3X3_BANK]
  ).filter(
    (m) =>
      sumCubes3D(m) <= maxTotal &&
      validateCubes3D(m).length === 0 &&
      hasAllowedLayerSums(m, allowCarryOver10),
  );

  if (curatedCandidates.length > 0 && rng() < 0.75) {
    const chosen = pick(rng, curatedCandidates);
    return chosen.map((row) => [...row]);
  }

  // Procedural fallback across 2x2, 2x3, 3x2, 3x3
  const shapeChoices: Array<[number, number]> =
    semester === 'hk1'
      ? [[2, 2]]
      : level === 'truong'
        ? [[2, 2], [2, 3], [3, 2]]
        : [[2, 2], [2, 3], [3, 2], [3, 3]];
  const [rows, cols] = pick(rng, shapeChoices);
  const maxHeight = semester === 'hk1' ? 3 : level === 'truong' ? 2 : 3;

  for (let attempt = 0; attempt < 250; attempt++) {
    const grid: number[][] = Array.from({ length: rows }, () => Array(cols).fill(0));
    for (let r = rows - 1; r >= 0; r--) {
      for (let c = cols - 1; c >= 0; c--) {
        let minH = 0;
        if (r + 1 < rows) minH = Math.max(minH, grid[r + 1][c]);
        if (c + 1 < cols) minH = Math.max(minH, grid[r][c + 1]);
        if (r + 1 < rows && c + 1 < cols && grid[r + 1][c + 1] > 0) {
          minH = Math.max(minH, grid[r + 1][c + 1] + 1);
        }
        if (r === 0 && c === 0) minH = Math.max(minH, 2);
        const cap = Math.min(maxHeight, minH + 1);
        if (minH > maxHeight) {
          grid[0][0] = -1;
          break;
        }
        grid[r][c] = randInt(rng, minH, cap);
      }
      if (grid[0][0] === -1) break;
    }

    if (grid[0][0] === -1) continue;
    const total = sumCubes3D(grid);
    if (
      total >= 3 &&
      total <= maxTotal &&
      validateCubes3D(grid).length === 0 &&
      hasAllowedLayerSums(grid, allowCarryOver10)
    ) {
      return grid;
    }
  }

  if (curatedCandidates.length > 0) {
    return pick(rng, curatedCandidates).map((row) => [...row]);
  }
  return [
    [2, 1],
    [1, 1],
  ];
}

export function genCubes3D(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const heights = generateValidCubes3DHeights(rng, level, semester, canUseCarryOver10(options));
  const total = sumCubes3D(heights);

  const maxH = Math.max(...heights.flat());
  const layerCounts: number[] = [];
  for (let layer = 1; layer <= maxH; layer++) {
    let cnt = 0;
    for (const row of heights) {
      for (const h of row) {
        if (h >= layer) cnt++;
      }
    }
    layerCounts.push(cnt);
  }

  const visibleTopColumns = heights.flat().filter((h) => h > 0).length;
  const layerSteps = layerCounts.map(
    (cnt, idx) => `Tầng ${idx + 1} (từ dưới lên): có ${cnt} khối lập phương.`,
  );

  return attachDiversityMetadata(
    {
      id: uid('t4_cube', rng),
      topic: 4,
      semester,
      level,
      promptText: 'Hình khối bên dưới được ghép từ tất cả bao nhiêu khối lập phương nhỏ?',
      highlightKeywords: kw(options, ['tất cả', 'khối lập phương']),
      visualPayload: {
        kind: 'cubes_3d',
        heights,
      },
      answerType: asInput ? 'number_input' : 'multiple_choice',
      correctAnswer: String(total),
      options: asInput
        ? undefined
        : buildNumericOptions(
            rng,
            total,
            [visibleTopColumns, total - 1, total + 1, total - 2],
            2,
            semester === 'hk1' ? 10 : 25,
          ),
      trapTag: 'dem_khoi_3d',
      kidExplanationSteps: [
        'Đếm theo từng tầng từ dưới lên trên (nhớ tính cả các khối đỡ bên dưới cột cao!).',
        ...layerSteps,
        `Cộng tất cả các tầng lại: ${layerCounts.join(' + ')} = ${total} khối.`,
      ],
      hintText: 'Đừng quên các khối ở tầng dưới làm chân đỡ cho các cột cao phía sau nhé!',
    },
    't4_cubes_3d',
    `g1:t4_cubes_3d:${heights.map((r) => r.join(',')).join(';')}`,
  );
}

function buildTopic4Entries(
  options: GeneratorOptions,
  rng: Rng,
  forceAnswerType?: 'multiple_choice' | 'number_input',
): TemplateEntry[] {
  const { level } = options;
  const asInput = forceAnswerType === 'number_input';

  if (asInput) {
    return [
      { id: 't4_triangles_rays', build: () => genTrianglesRays(rng, options, true) },
      { id: 't4_segments_line', build: () => genSegmentsLine(rng, options, true) },
      { id: 't4_grid_squares', build: () => genGridSquares(rng, options, true) },
      { id: 't4_grid_rectangles', build: () => genGridRectangles(rng, options, true) },
      { id: 't4_cubes_3d', build: () => genCubes3D(rng, options, true) },
      { id: 't4_shape_sides', build: () => genShapeSides(rng, options, true) },
    ];
  }

  const entries: TemplateEntry[] = [
    { id: 't4_shape_identify', build: () => genShapeIdentify(rng, options) },
    { id: 't4_shape_sides', build: () => genShapeSides(rng, options, false) },
    { id: 't4_shape_odd_group', build: () => genShapeOddGroup(rng, options) },
    { id: 't4_position_shelf', build: () => genPositionShelf(rng, options) },
    { id: 't4_position_row', build: () => genPositionRow(rng, options) },
    { id: 't4_triangles_rays', build: () => genTrianglesRays(rng, options, false) },
    { id: 't4_segments_line', build: () => genSegmentsLine(rng, options, false) },
    { id: 't4_grid_squares', build: () => genGridSquares(rng, options, false) },
    { id: 't4_cubes_3d', build: () => genCubes3D(rng, options, false) },
  ];
  if (level !== 'truong') {
    entries.push({ id: 't4_grid_rectangles', build: () => genGridRectangles(rng, options, false) });
  }
  return entries;
}

export function getTopic4TemplateIds(
  options: GeneratorOptions,
  forceAnswerType?: 'multiple_choice' | 'number_input',
): string[] {
  return buildTopic4Entries(options, createRng(1), forceAnswerType).map((e) => e.id);
}

export function generateTopic4Question(
  options: GeneratorOptions,
  rng?: Rng,
  forceAnswerType?: 'multiple_choice' | 'number_input',
  ctx?: TopicGenContext,
): Question {
  const r = rng ?? createRng(options.seed);
  const entries = buildTopic4Entries(options, r, forceAnswerType);
  return runTemplateEntry(entries, r, ctx);
}
