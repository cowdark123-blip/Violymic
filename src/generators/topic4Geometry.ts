import type { GeneratorOptions } from '../contracts';
import type {
  GeometryTargetShape,
  Level,
  PositionGridIcon,
  Question,
  Semester,
} from '../types';
import {
  buildNumericOptions,
  buildStringOptions,
  canUseCarryOver10,
  isAllowedAdd,
  kw,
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

function genShapeIdentify(rng: Rng, options: GeneratorOptions): Question {
  const { semester, level } = options;
  const shapes: GeometryTargetShape[] = ['square', 'circle', 'triangle', 'rectangle', 'cube', 'cuboid'];
  const target = pick(rng, shapes);
  const others = pickDistinct(
    rng,
    shapes.filter((s) => s !== target),
    3,
  ).map((s) => SHAPE_INFO[s].name);

  return {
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
  };
}

function genPositionGrid(rng: Rng, options: GeneratorOptions): Question {
  const { semester, level } = options;
  const rows = 2;
  const cols = 3;
  const chosen = pickDistinct(rng, POS_ICONS, rows * cols);
  const gridItems: Array<{ row: number; col: number; icon: PositionGridIcon; label: string }> = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const item = chosen[r * cols + c];
      gridItems.push({ row: r, col: c, icon: item.icon, label: item.label });
    }
  }

  const relations = [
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

  return {
    id: uid('t4_pos', rng),
    topic: 4,
    semester,
    level,
    promptText: `Quan sát bảng hình, đồ vật nào nằm ${pickRel.rel} của ${refItem.label}?`,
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
      `Tìm vị trí của ${refItem.label} trong bảng trước.`,
      `Nhìn sang ô ${pickRel.rel} của nó, ta thấy ${ansItem.label}.`,
    ],
    hintText: `Đặt ngón tay vào ô có ${refItem.label}, rồi di chuyển theo hướng "${pickRel.rel}".`,
  };
}

function genTrianglesRays(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const n = level === 'truong' ? randInt(rng, 2, 3) : randInt(rng, 3, 4);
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
  return {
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
      : buildNumericOptions(rng, total, [n, n + 1, total - 1, total + 1], 1, semester === 'hk1' ? 10 : 15),
    trapTag: 'dem_thieu_hinh',
    kidExplanationSteps: [
      `Đánh số ${n} tam giác nhỏ từ trái sang phải.`,
      `Đếm tam giác đơn: ${n} hình; rồi đếm các tam giác ghép 2 mảnh, 3 mảnh...`,
      `Tổng số tam giác là: ${partsText} = ${total} hình.`,
    ],
    hintText: `Đừng chỉ đếm ${n} hình nhỏ nhé! Hãy ghép 2 mảnh, 3 mảnh liền nhau để tạo thêm tam giác lớn.`,
  };
}

function genSegmentsLine(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const k = level === 'truong' ? randInt(rng, 3, 4) : randInt(rng, 4, 5);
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
  return {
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
      : buildNumericOptions(rng, total, [baseSegs, k, total - 1, total + 1], 1, semester === 'hk1' ? 10 : 15),
    trapTag: 'dem_thieu_hinh',
    kidExplanationSteps: [
      `Trên hình có ${k} điểm tạo thành ${baseSegs} đoạn thẳng nhỏ liền nhau.`,
      `Đếm cả đoạn đơn và các đoạn dài ghép từ 2, 3... đoạn nhỏ.`,
      `Tổng số đoạn thẳng là: ${partsText} = ${total} đoạn thẳng.`,
    ],
    hintText: `Nhớ đếm cả các đoạn thẳng dài ghép từ nhiều đoạn nhỏ nữa nhé!`,
  };
}

function genGridSquares(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const dims: Array<[number, number]> =
    semester === 'hk1' || level === 'truong'
      ? [[2, 2]]
      : [
          [2, 2],
          [2, 3],
          [3, 2],
        ];
  const [rows, cols] = pick(rng, dims);

  const subShapes: Array<{ label: string; indices: number[] }> = [];
  // Single-cell squares
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      subShapes.push({
        label: `Ô vuông nhỏ (${r + 1},${c + 1})`,
        indices: [r * cols + c],
      });
    }
  }
  // 4-cell squares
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

  const smallCount = rows * cols;
  const bigCount = (rows - 1) * (cols - 1);
  const total = smallCount + bigCount;

  return {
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
    kidExplanationSteps: [
      `Đếm các hình vuông nhỏ (1 ô đơn): có ${smallCount} hình vuông.`,
      `Đếm các hình vuông lớn ghép từ 4 ô: có ${bigCount} hình vuông.`,
      `Tổng số hình vuông là: ${smallCount} + ${bigCount} = ${total} hình.`,
    ],
    hintText: `Ngoài ${smallCount} ô vuông nhỏ, hãy tìm thêm các hình vuông to ghép từ 4 ô nhé!`,
  };
}

function genGridRectangles(rng: Rng, options: GeneratorOptions, asInput: boolean): Question {
  const { semester, level } = options;
  const dims: Array<[number, number]> =
    semester === 'hk1' || level === 'truong'
      ? [[2, 2]]
      : [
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
    rows === 2 && cols === 2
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

  return {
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
    hintText: `Đếm hết các hình đơn trước, sau đó đếm hình ghép 2 ô, 3 ô, 4 ô và cả hình lớn nhất.`,
  };
}

/**
 * Procedurally generates a 2x2 to 3x3 StackedCubes3D height grid that strictly satisfies
 * all isometric visibility invariants (monotone rows/cols, strict diagonal step > front,
 * zero hidden cells, zero ambiguous 0-behind-wall).
 */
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
  const use3x3 = semester !== 'hk1' && (level === 'tinh' || level === 'quoc_gia') && rng() < 0.65;
  const rows = use3x3 ? 3 : 2;
  const cols = use3x3 ? 3 : 2;
  const maxHeight = semester === 'hk1' ? 2 : level === 'truong' ? 2 : 3;
  const maxTotal = semester === 'hk1' ? 10 : level === 'truong' ? 10 : 18;

  for (let attempt = 0; attempt < 300; attempt++) {
    const grid: number[][] = Array.from({ length: rows }, () => Array(cols).fill(0));

    // Build from front-right (rows-1, cols-1) toward back-left (0, 0) to satisfy all constraints naturally
    for (let r = rows - 1; r >= 0; r--) {
      for (let c = cols - 1; c >= 0; c--) {
        let minH = 0;
        if (r + 1 < rows) minH = Math.max(minH, grid[r + 1][c]);
        if (c + 1 < cols) minH = Math.max(minH, grid[r][c + 1]);
        if (r + 1 < rows && c + 1 < cols && grid[r + 1][c + 1] > 0) {
          minH = Math.max(minH, grid[r + 1][c + 1] + 1);
        }
        // If any downstream cell is > 0, this cell must be >= minH (already > 0)
        // If minH === 0 and we want a non-empty corner at (0,0), enforce >= 1 at (0,0)
        if (r === 0 && c === 0) minH = Math.max(minH, 2);

        const cap = Math.min(maxHeight, minH + 1);
        if (minH > maxHeight) {
          grid[0][0] = -1; // mark invalid to retry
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

  // Guaranteed valid no-carry fallback (6 + 3 + 1 = 10; 4 + 1 = 5)
  if (use3x3) {
    return [
      [3, 2, 1],
      [2, 1, 0],
      [1, 0, 0],
    ];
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

  // Count by horizontal layers (tầng 1 dưới cùng, tầng 2, tầng 3...)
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

  return {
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
  };
}

export function generateTopic4Question(
  options: GeneratorOptions,
  rng?: Rng,
  forceAnswerType?: 'multiple_choice' | 'number_input',
): Question {
  const r = rng ?? createRng(options.seed);
  const { level } = options;
  const asInput = forceAnswerType === 'number_input';

  if (asInput) {
    const inputBuilders = [
      () => genTrianglesRays(r, options, true),
      () => genSegmentsLine(r, options, true),
      () => genGridSquares(r, options, true),
      () => genGridRectangles(r, options, true),
      () => genCubes3D(r, options, true),
    ];
    return pick(r, inputBuilders)();
  }

  const builders: Array<() => Question> = [
    () => genShapeIdentify(r, options),
    () => genPositionGrid(r, options),
    () => genTrianglesRays(r, options, false),
    () => genSegmentsLine(r, options, false),
    () => genGridSquares(r, options, false),
    () => genCubes3D(r, options, false),
  ];
  if (level !== 'truong') {
    builders.push(() => genGridRectangles(r, options, false));
  }
  return pick(r, builders)();
}
