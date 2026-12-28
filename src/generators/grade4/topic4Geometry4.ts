import type { GeneratorOptions } from '../../contracts';
import type {
  GeometryCountVisualPayload,
  ParallelPerpVisualPayload,
  ProtractorAngleVisualPayload,
  Question,
  RectCompositeVisualPayload,
} from '../../types';
import { pick, randInt, uid, type Rng } from '../rng';
import { formatViNumber } from '../vietnameseNumbers';
import {
  buildNumericOptions4,
  buildStringOptions4,
  kw4,
  shouldUseInput4,
  type ForceAnswerType4,
} from './helpers4';

const BASE_ROTATIONS = [0, 15, 20, 30] as const;

/** Variant 1: Classify angles & Read angle on ProtractorAngleVisualPayload */
function genAngleQuestion(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const mode =
    forceAnswerType === 'number_input' ||
    forceAnswerType === 'number_with_unit' ||
    forceAnswerType === 'any_input'
      ? pick(rng, ['read', 'comp_supp'] as const)
      : pick(rng, ['classify', 'read', 'comp_supp'] as const);

  const labelTriples: Array<[string, string, string]> = [
    ['O', 'x', 'y'],
    ['A', 'B', 'C'],
    ['M', 'N', 'P'],
  ];
  const [vertexLabel, ray1Label, ray2Label] = pick(rng, labelTriples);

  if (mode === 'classify') {
    const angleTypes = [
      { kind: 'Góc nhọn', degrees: pick(rng, [30, 45, 55, 65, 75]), rule: 'bé hơn 90°' },
      { kind: 'Góc vuông', degrees: 90, rule: 'bằng đúng 90°' },
      { kind: 'Góc tù', degrees: pick(rng, [105, 120, 135, 150, 160]), rule: 'lớn hơn 90° và bé hơn 180°' },
      { kind: 'Góc bẹt', degrees: 180, rule: 'bằng đúng 180° (hai tia đối nhau)' },
    ];
    const chosen = pick(rng, angleTypes);
    const baseRotation = pick(rng, BASE_ROTATIONS);

    const visualPayload: ProtractorAngleVisualPayload = {
      kind: 'protractor_angle',
      degrees: chosen.degrees,
      baseRotation,
      vertexLabel,
      ray1Label,
      ray2Label,
      showProtractorDefault: false,
      hideDegreeLabel: true,
    };
    const explainVisualPayload: ProtractorAngleVisualPayload = {
      ...visualPayload,
      showProtractorDefault: true,
      hideDegreeLabel: false,
    };

    return {
      id: uid('g4_t4_ang_cls', rng),
      grade: 4,
      topic: 4,
      semester: options.semester,
      level: options.level,
      promptText: `Quan sát hình vẽ, góc đỉnh ${vertexLabel} cạnh ${vertexLabel}${ray1Label}, ${vertexLabel}${ray2Label} là loại góc nào?`,
      highlightKeywords: kw4(options, ['loại góc nào']),
      visualPayload,
      explainVisualPayload,
      answerType: 'multiple_choice',
      correctAnswer: chosen.kind,
      options: buildStringOptions4(rng, chosen.kind, ['Góc nhọn', 'Góc vuông', 'Góc tù', 'Góc bẹt']),
      kidExplanationSteps: [
        `Đo góc đỉnh ${vertexLabel} bằng thước đo góc ta thấy số đo là ${chosen.degrees}°.`,
        `Vì góc có số đo ${chosen.rule} nên đây là ${chosen.kind}.`,
      ],
      hintText: 'So sánh với góc vuông 90°: nhỏ hơn là góc nhọn, lớn hơn là góc tù, thẳng hàng là góc bẹt.',
    };
  }

  if (mode === 'read') {
    const step = options.level === 'truong' ? 10 : 5;
    const minSteps = Math.ceil(20 / step);
    const maxSteps = Math.floor(170 / step);
    const degrees = randInt(rng, minSteps, maxSteps) * step;
    const baseRotation = pick(rng, BASE_ROTATIONS);

    const visualPayload: ProtractorAngleVisualPayload = {
      kind: 'protractor_angle',
      degrees,
      baseRotation,
      vertexLabel,
      ray1Label,
      ray2Label,
      showProtractorDefault: true,
      hideDegreeLabel: true,
    };
    const explainVisualPayload: ProtractorAngleVisualPayload = {
      ...visualPayload,
      hideDegreeLabel: false,
    };

    const useInput = shouldUseInput4(rng, forceAnswerType, 0.5);
    const steps = [
      `Đặt tâm thước trùng đỉnh ${vertexLabel}, một cạnh trùng vạch 0° trên thước đo góc.`,
      `Đọc số đo tại cạnh còn lại theo đúng vòng chia độ bắt đầu từ 0°: ta được ${degrees}°.`,
    ];

    if (useInput) {
      const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
      return {
        id: uid('g4_t4_ang_rd_in', rng),
        grade: 4,
        topic: 4,
        semester: options.semester,
        level: options.level,
        promptText: `Quan sát thước đo góc, góc đỉnh ${vertexLabel} có số đo bằng bao nhiêu độ?`,
        highlightKeywords: kw4(options, ['thước đo góc', 'số đo']),
        visualPayload,
        explainVisualPayload,
        answerType,
        correctAnswer: String(degrees),
        unit: answerType === 'number_with_unit' ? '°' : undefined,
        kidExplanationSteps: steps,
        hintText: 'Chú ý chọn đúng vòng số bắt đầu từ vạch 0° ở cạnh thứ nhất.',
      };
    }

    const correctStr = `${degrees}°`;
    const supplDistractor = 180 - degrees;
    return {
      id: uid('g4_t4_ang_rd_mc', rng),
      grade: 4,
      topic: 4,
      semester: options.semester,
      level: options.level,
      promptText: `Quan sát thước đo góc dưới đây. Số đo của góc đỉnh ${vertexLabel} là:`,
      highlightKeywords: kw4(options, ['thước đo góc', 'Số đo']),
      visualPayload,
      explainVisualPayload,
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(
        rng,
        degrees,
        [supplDistractor !== degrees ? supplDistractor : degrees + 10, degrees + 15, Math.max(10, degrees - 15)],
        10,
        175,
        (v) => `${v}°`,
      ),
      kidExplanationSteps: steps,
      hintText: 'Kiểm tra xem góc là nhọn (< 90°) hay tù (> 90°) để không đọc nhầm vòng chia độ đối diện!',
    };
  }

  // Complementary (90°) or Supplementary (180°)
  const total: 90 | 180 = rng() < 0.5 ? 90 : 180;
  const given = total === 90 ? randInt(rng, 4, 14) * 5 : randInt(rng, 5, 29) * 5;
  const ans = total - given;
  const totalName = total === 90 ? 'góc vuông (90°)' : 'góc bẹt (180°)';

  const visualPayload: ProtractorAngleVisualPayload = {
    kind: 'protractor_angle',
    degrees: given,
    baseRotation: 0,
    vertexLabel,
    ray1Label,
    ray2Label,
    showProtractorDefault: false,
    splitTotalDegrees: total,
    hideDegreeLabel: false,
  };

  const steps = [
    `Tổng số đo hai góc tạo thành một ${totalName}.`,
    `Biết một góc bằng ${given}°, nên góc còn lại là: ${total}° - ${given}° = ${ans}°.`,
  ];

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.5);
  if (useInput) {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return {
      id: uid('g4_t4_ang_sp_in', rng),
      grade: 4,
      topic: 4,
      semester: options.semester,
      level: options.level,
      promptText: `Hai góc kề nhau ghép lại thành một ${totalName}. Biết một góc đo được ${given}°. Tính số đo góc còn lại.`,
      highlightKeywords: kw4(options, [totalName, 'góc còn lại']),
      visualPayload,
      answerType,
      correctAnswer: String(ans),
      unit: answerType === 'number_with_unit' ? '°' : undefined,
      kidExplanationSteps: steps,
      hintText: `Lấy ${total}° trừ đi số đo góc đã biết.`,
    };
  }

  const correctStr = `${ans}°`;
  return {
    id: uid('g4_t4_ang_sp_mc', rng),
    grade: 4,
    topic: 4,
    semester: options.semester,
    level: options.level,
    promptText: `Hai góc ghép lại thành một ${totalName}. Biết góc thứ nhất bằng ${given}°. Số đo góc thứ hai là:`,
    highlightKeywords: kw4(options, [totalName, 'góc thứ hai']),
    visualPayload,
    answerType: 'multiple_choice',
    correctAnswer: correctStr,
    options: buildNumericOptions4(rng, ans, [given, Math.abs(90 - given) || ans + 10, ans + 10], 5, 175, (v) => `${v}°`),
    kidExplanationSteps: steps,
    hintText: `Góc vuông bằng 90°, góc bẹt bằng 180°.`,
  };
}

/** Variant 2: Parallel & Perpendicular edges on labeled polygon (ParallelPerpVisualPayload) */
function genParallelPerp(rng: Rng, options: GeneratorOptions): Question {
  const isTrapezoid = rng() < 0.5;
  if (isTrapezoid) {
    // Right trapezoid ABCD: AB // DC, AD ⊥ AB, AD ⊥ DC
    const visualPayload: ParallelPerpVisualPayload = {
      kind: 'parallel_perp',
      vertices: [
        { id: 'A', x: 60, y: 50 },
        { id: 'B', x: 185, y: 50 },
        { id: 'C', x: 245, y: 155 },
        { id: 'D', x: 60, y: 155 },
      ],
      edges: [
        ['A', 'B'],
        ['B', 'C'],
        ['C', 'D'],
        ['D', 'A'],
      ],
      parallelPairs: [[['A', 'B'], ['D', 'C']]],
      perpPairs: [
        [['A', 'D'], ['A', 'B']],
        [['A', 'D'], ['D', 'C']],
      ],
      caption: 'Hình tứ giác ABCD',
    };

    const askParallel = rng() < 0.5;
    if (askParallel) {
      return {
        id: uid('g4_t4_pp_par', rng),
        grade: 4,
        topic: 4,
        semester: options.semester,
        level: options.level,
        promptText: 'Quan sát hình tứ giác ABCD. Cạnh nào SONG SONG với cạnh AB?',
        highlightKeywords: kw4(options, ['SONG SONG', 'cạnh AB']),
        visualPayload,
        answerType: 'multiple_choice',
        correctAnswer: 'Cạnh DC',
        options: buildStringOptions4(rng, 'Cạnh DC', ['Cạnh AD', 'Cạnh BC', 'Cạnh AC']),
        kidExplanationSteps: [
          'Hai đường thẳng song song thì không bao giờ cắt nhau dù kéo dài về hai phía.',
          'Trong hình tứ giác ABCD, cạnh AB và cạnh DC đều vuông góc với AD nên AB song song với DC.',
        ],
        hintText: 'Tìm cạnh nằm ngang cùng hướng với AB và không cắt AB.',
      };
    }

    return {
      id: uid('g4_t4_pp_perp', rng),
      grade: 4,
      topic: 4,
      semester: options.semester,
      level: options.level,
      promptText: 'Quan sát hình tứ giác ABCD. Cạnh AD VUÔNG GÓC với cặp cạnh nào sau đây?',
      highlightKeywords: kw4(options, ['VUÔNG GÓC', 'Cạnh AD']),
      visualPayload,
      answerType: 'multiple_choice',
      correctAnswer: 'Cạnh AB và cạnh DC',
      options: buildStringOptions4(rng, 'Cạnh AB và cạnh DC', [
        'Cạnh AB và cạnh BC',
        'Cạnh BC và cạnh DC',
        'Chỉ vuông góc với cạnh BC',
      ]),
      kidExplanationSteps: [
        'Quan sát hai góc tại đỉnh A và đỉnh D đều là góc vuông (90°).',
        'Do đó cạnh AD vuông góc với cả cạnh AB và cạnh DC.',
      ],
      hintText: 'Kiểm tra các góc vuông ở hai đầu mút A và D của cạnh AD.',
    };
  }

  // Rectangle MNPQ
  const visualPayload: ParallelPerpVisualPayload = {
    kind: 'parallel_perp',
    vertices: [
      { id: 'M', x: 55, y: 50 },
      { id: 'N', x: 245, y: 50 },
      { id: 'P', x: 245, y: 155 },
      { id: 'Q', x: 55, y: 155 },
    ],
    edges: [
      ['M', 'N'],
      ['N', 'P'],
      ['P', 'Q'],
      ['Q', 'M'],
    ],
    parallelPairs: [
      [['M', 'N'], ['Q', 'P']],
      [['M', 'Q'], ['N', 'P']],
    ],
    perpPairs: [
      [['M', 'N'], ['N', 'P']],
      [['M', 'N'], ['M', 'Q']],
    ],
    caption: 'Hình chữ nhật MNPQ',
  };

  return {
    id: uid('g4_t4_pp_rect', rng),
    grade: 4,
    topic: 4,
    semester: options.semester,
    level: options.level,
    promptText: 'Trong hình chữ nhật MNPQ, có tất cả bao nhiêu cặp cạnh SONG SONG với nhau?',
    highlightKeywords: kw4(options, ['cặp cạnh SONG SONG']),
    visualPayload,
    answerType: 'multiple_choice',
    correctAnswer: '2 cặp',
    options: buildStringOptions4(rng, '2 cặp', ['1 cặp', '3 cặp', '4 cặp']),
    kidExplanationSteps: [
      'Cặp cạnh song song thứ nhất: MN song song với QP.',
      'Cặp cạnh song song thứ hai: MQ song song với NP.',
      'Vậy hình chữ nhật MNPQ có tất cả 2 cặp cạnh song song.',
    ],
    hintText: 'Trong hình chữ nhật, các cặp cạnh đối diện song song với nhau.',
  };
}

/** Variant 3: Perimeter & Area of Square, Rectangle, Parallelogram, Rhombus, L-Shape */
export function genPerimeterHalfTrap4(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const isHk1 = options.semester === 'hk1';
  const width = randInt(rng, 5, isHk1 ? 9 : 18);
  const length = width + randInt(rng, 3, 14);
  const perimeter = 2 * (length + width);
  const halfPerimeter = length + width;
  const askArea = options.level !== 'truong' && rng() < 0.45;
  const ans = askArea ? length * width : length;
  const unit = askArea ? 'cm²' : 'cm';

  const promptText = askArea
    ? `Một hình chữ nhật có chu vi là ${perimeter} cm và chiều rộng là ${width} cm. Tính DIỆN TÍCH của hình chữ nhật đó.`
    : `Một hình chữ nhật có chu vi là ${perimeter} cm và chiều rộng là ${width} cm. Tính CHIỀU DÀI của hình chữ nhật đó.`;

  const steps = askArea
    ? [
        `Bước 1: Tìm NỬA CHU VI (tổng chiều dài và chiều rộng): ${perimeter} : 2 = ${halfPerimeter} (cm).`,
        `Bước 2: Tìm chiều dài: ${halfPerimeter} - ${width} = ${length} (cm).`,
        `Bước 3: Diện tích hình chữ nhật là: ${length} × ${width} = ${formatViNumber(ans)} (cm²).`,
        'Cẩn thận bẫy: Phải chia chu vi cho 2 trước rồi mới trừ chiều rộng!',
      ]
    : [
        `Bước 1: Nửa chu vi hình chữ nhật là: ${perimeter} : 2 = ${halfPerimeter} (cm).`,
        `Bước 2: Chiều dài hình chữ nhật là: ${halfPerimeter} - ${width} = ${length} (cm).`,
        `Cẩn thận bẫy: Không lấy cả chu vi ${perimeter} trừ đi ${width}!`,
      ];

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);
  if (useInput) {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return {
      id: uid('g4_t4_perim_in', rng),
      grade: 4,
      topic: 4,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, ['chu vi', askArea ? 'DIỆN TÍCH' : 'CHIỀU DÀI']),
      answerType,
      correctAnswer: String(ans),
      unit: answerType === 'number_with_unit' ? unit : undefined,
      trapTag: 'quen_chia_2_chu_vi',
      kidExplanationSteps: steps,
      hintText: 'Nhớ tìm NỬA CHU VI = Chu vi : 2 trước khi tìm chiều dài!',
    };
  }

  const wrongNoHalf = askArea ? (perimeter - width) * width : perimeter - width;
  const correctStr = `${formatViNumber(ans)} ${unit}`;
  return {
    id: uid('g4_t4_perim_mc', rng),
    grade: 4,
    topic: 4,
    semester: options.semester,
    level: options.level,
    promptText,
    highlightKeywords: kw4(options, ['chu vi', askArea ? 'DIỆN TÍCH' : 'CHIỀU DÀI']),
    answerType: 'multiple_choice',
    correctAnswer: correctStr,
    options: buildNumericOptions4(
      rng,
      ans,
      [wrongNoHalf, ans + width, Math.max(1, ans - 2)],
      1,
      99_999,
      (v) => `${formatViNumber(v)} ${unit}`,
    ),
    trapTag: 'quen_chia_2_chu_vi',
    kidExplanationSteps: steps,
    hintText: 'Chu vi = (dài + rộng) × 2 nên dài + rộng = Chu vi : 2.',
  };
}

function genShapesArea(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const isHk1 = options.semester === 'hk1';
  const shapes =
    isHk1 || options.level === 'truong'
      ? (['square', 'rect_unit_trap', 'perim_half'] as const)
      : (['parallelogram', 'rhombus', 'l_shape', 'rect_unit_trap', 'perim_half'] as const);
  const shape = pick(rng, shapes);

  if (shape === 'perim_half') {
    return genPerimeterHalfTrap4(rng, options, forceAnswerType);
  }

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);

  if (shape === 'square') {
    const a = randInt(rng, 4, isHk1 ? 9 : 25);
    const askArea = rng() < 0.6;
    const ans = askArea ? a * a : a * 4;
    const unit = askArea ? 'cm²' : 'cm';
    const visualPayload: RectCompositeVisualPayload = {
      kind: 'rect_composite',
      shape: 'square',
      unit: 'cm',
      width: a,
    };
    const promptText = askArea
      ? `Tính diện tích hình vuông có cạnh dài ${a} cm.`
      : `Tính chu vi hình vuông có cạnh dài ${a} cm.`;
    const steps = askArea
      ? [`Diện tích hình vuông = cạnh × cạnh = ${a} × ${a} = ${ans} (cm²).`]
      : [`Chu vi hình vuông = cạnh × 4 = ${a} × 4 = ${ans} (cm).`];

    if (useInput) {
      const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
      return {
        id: uid('g4_t4_sq_in', rng),
        grade: 4,
        topic: 4,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, [askArea ? 'diện tích' : 'chu vi']),
        visualPayload,
        answerType,
        correctAnswer: String(ans),
        unit: answerType === 'number_with_unit' ? unit : undefined,
        kidExplanationSteps: steps,
        hintText: askArea ? 'Diện tích hình vuông = cạnh × cạnh.' : 'Chu vi hình vuông = cạnh × 4.',
      };
    }

    const correctStr = `${ans} ${unit}`;
    return {
      id: uid('g4_t4_sq_mc', rng),
      grade: 4,
      topic: 4,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, [askArea ? 'diện tích' : 'chu vi']),
      visualPayload,
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(rng, ans, [askArea ? a * 4 : a * a, ans + a, Math.max(1, ans - a)], 1, 9_999, (v) => `${v} ${unit}`),
      kidExplanationSteps: steps,
      hintText: askArea ? 'Nhân cạnh với chính nó.' : 'Nhân cạnh với 4.',
    };
  }

  if (shape === 'rect_unit_trap') {
    const lenM = randInt(rng, 2, 7);
    const widthDm = randInt(rng, 4, isHk1 ? 9 : 15);
    const lenDm = lenM * 10;
    const areaDm2 = lenDm * widthDm;
    const promptText = `Một tấm bảng hình chữ nhật có chiều dài ${lenM} m và chiều rộng ${widthDm} dm. Tính diện tích tấm bảng theo đơn vị dm².`;
    const steps = [
      `Đổi cùng đơn vị đo: ${lenM} m = ${lenDm} dm.`,
      `Diện tích hình chữ nhật là: ${lenDm} × ${widthDm} = ${formatViNumber(areaDm2)} (dm²).`,
      'Cẩn thận bẫy: Phải đổi về cùng đơn vị dm trước khi nhân!',
    ];

    if (useInput) {
      const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
      return {
        id: uid('g4_t4_utrap_in', rng),
        grade: 4,
        topic: 4,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, [`${lenM} m`, `${widthDm} dm`, 'dm²']),
        answerType,
        correctAnswer: String(areaDm2),
        unit: answerType === 'number_with_unit' ? 'dm²' : undefined,
        trapTag: 'don_vi_dien_tich_100',
        kidExplanationSteps: steps,
        hintText: 'Đổi chiều dài từ mét sang đề-xi-mét (1 m = 10 dm) trước khi tính diện tích.',
      };
    }

    const correctStr = `${formatViNumber(areaDm2)} dm²`;
    return {
      id: uid('g4_t4_utrap_mc', rng),
      grade: 4,
      topic: 4,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, [`${lenM} m`, `${widthDm} dm`, 'dm²']),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(
        rng,
        areaDm2,
        [lenM * widthDm, lenM * 100 * widthDm, (lenDm + widthDm) * 2],
        1,
        99_999,
        (v) => `${formatViNumber(v)} dm²`,
      ),
      trapTag: 'don_vi_dien_tich_100',
      kidExplanationSteps: steps,
      hintText: 'Đổi cùng đơn vị dm trước khi nhân dài × rộng.',
    };
  }

  if (shape === 'parallelogram') {
    const base = randInt(rng, 8, 24);
    const height = randInt(rng, 5, 16);
    const side = height + randInt(rng, 2, 6);
    const area = base * height;
    const visualPayload: RectCompositeVisualPayload = {
      kind: 'rect_composite',
      shape: 'parallelogram',
      unit: 'cm',
      width: base,
      height,
      side,
    };
    const promptText = `Tính diện tích hình bình hành có độ dài đáy ${base} cm, chiều cao ${height} cm và cạnh bên ${side} cm.`;
    const steps = [
      'Công thức diện tích hình bình hành: S = đáy × chiều cao (cùng đơn vị đo).',
      `Lưu ý không nhân với cạnh bên ${side} cm!`,
      `Diện tích là: ${base} × ${height} = ${formatViNumber(area)} (cm²).`,
    ];

    if (useInput) {
      const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
      return {
        id: uid('g4_t4_para_in', rng),
        grade: 4,
        topic: 4,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, ['hình bình hành', 'đáy', 'chiều cao']),
        visualPayload,
        answerType,
        correctAnswer: String(area),
        unit: answerType === 'number_with_unit' ? 'cm²' : undefined,
        kidExplanationSteps: steps,
        hintText: 'Diện tích hình bình hành bằng độ dài đáy nhân với chiều cao.',
      };
    }

    const correctStr = `${formatViNumber(area)} cm²`;
    return {
      id: uid('g4_t4_para_mc', rng),
      grade: 4,
      topic: 4,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, ['hình bình hành', 'đáy', 'chiều cao']),
      visualPayload,
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(
        rng,
        area,
        [base * side, Math.floor(area / 2), (base + side) * 2],
        1,
        99_999,
        (v) => `${formatViNumber(v)} cm²`,
      ),
      kidExplanationSteps: steps,
      hintText: 'Chỉ dùng đáy và chiều cao, không dùng cạnh bên.',
    };
  }

  if (shape === 'rhombus') {
    const m = randInt(rng, 3, 14) * 2; // even => (m * n) % 2 === 0 guaranteed!
    const n = randInt(rng, 5, 21);
    const area = (m * n) / 2;
    const visualPayload: RectCompositeVisualPayload = {
      kind: 'rect_composite',
      shape: 'rhombus',
      unit: 'cm',
      diag1: m,
      diag2: n,
    };
    const promptText = `Tính diện tích hình thoi có độ dài hai đường chéo là ${m} cm và ${n} cm.`;
    const steps = [
      'Công thức diện tích hình thoi: S = (m × n) : 2 (tích hai đường chéo chia 2).',
      `S = (${m} × ${n}) : 2 = ${m * n} : 2 = ${formatViNumber(area)} (cm²).`,
      'Nhớ chia cho 2 sau khi nhân hai đường chéo!',
    ];

    if (useInput) {
      const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
      return {
        id: uid('g4_t4_rhom_in', rng),
        grade: 4,
        topic: 4,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, ['hình thoi', 'hai đường chéo']),
        visualPayload,
        answerType,
        correctAnswer: String(area),
        unit: answerType === 'number_with_unit' ? 'cm²' : undefined,
        kidExplanationSteps: steps,
        hintText: 'Diện tích hình thoi bằng tích độ dài hai đường chéo chia cho 2.',
      };
    }

    const correctStr = `${formatViNumber(area)} cm²`;
    return {
      id: uid('g4_t4_rhom_mc', rng),
      grade: 4,
      topic: 4,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, ['hình thoi', 'hai đường chéo']),
      visualPayload,
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(rng, area, [m * n, m + n, area + m], 1, 99_999, (v) => `${formatViNumber(v)} cm²`),
      kidExplanationSteps: steps,
      hintText: 'Nhân hai đường chéo rồi chia cho 2.',
    };
  }

  // L-shape composite (strictly totalW > cutW && totalH > cutH)
  const totalW = randInt(rng, 10, 18);
  const totalH = randInt(rng, 8, 15);
  const cutW = randInt(rng, 3, totalW - 4);
  const cutH = randInt(rng, 2, totalH - 3);
  const area = totalW * totalH - cutW * cutH;

  const visualPayload: RectCompositeVisualPayload = {
    kind: 'rect_composite',
    shape: 'l_shape',
    unit: 'cm',
    totalW,
    totalH,
    cutW,
    cutH,
    caption: 'Hình chữ L cắt góc',
  };

  const promptText = `Tính DIỆN TÍCH của hình chữ L bên dưới (được tạo từ hình chữ nhật lớn ${totalW} cm × ${totalH} cm cắt bớt một góc ${cutW} cm × ${cutH} cm).`;
  const steps = [
    `Bước 1: Diện tích hình chữ nhật lớn bao ngoài: ${totalW} × ${totalH} = ${totalW * totalH} (cm²).`,
    `Bước 2: Diện tích phần góc bị cắt bớt: ${cutW} × ${cutH} = ${cutW * cutH} (cm²).`,
    `Bước 3: Diện tích hình chữ L = ${totalW * totalH} - ${cutW * cutH} = ${area} (cm²).`,
  ];

  if (useInput) {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return {
      id: uid('g4_t4_lshape_in', rng),
      grade: 4,
      topic: 4,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, ['DIỆN TÍCH', 'hình chữ L']),
      visualPayload,
      answerType,
      correctAnswer: String(area),
      unit: answerType === 'number_with_unit' ? 'cm²' : undefined,
      kidExplanationSteps: steps,
      hintText: 'Lấy diện tích hình chữ nhật lớn trừ đi diện tích phần góc bị khuyết.',
    };
  }

  const correctStr = `${area} cm²`;
  return {
    id: uid('g4_t4_lshape_mc', rng),
    grade: 4,
    topic: 4,
    semester: options.semester,
    level: options.level,
    promptText,
    highlightKeywords: kw4(options, ['DIỆN TÍCH', 'hình chữ L']),
    visualPayload,
    answerType: 'multiple_choice',
    correctAnswer: correctStr,
    options: buildNumericOptions4(
      rng,
      area,
      [totalW * totalH, totalW * totalH + cutW * cutH, 2 * (totalW + totalH)],
      1,
      9_999,
      (v) => `${v} cm²`,
    ),
    kidExplanationSteps: steps,
    hintText: 'Diện tích hình chữ L = (chiều rộng lớn × chiều cao lớn) - (phần cắt).',
  };
}

/** Variant 4: Grid counting (rectangles & squares on 2x2..3x4 grids) */
function genGridCount(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const grids: Array<[number, number]> =
    options.level === 'truong'
      ? [
          [2, 2],
          [2, 3],
        ]
      : [
          [2, 3],
          [2, 4],
          [3, 3],
          [3, 4],
        ];
  const [r, c] = pick(rng, grids);
  const countRects = rng() < 0.55;

  let ans = 0;
  let steps: string[] = [];
  if (countRects) {
    const rPairs = (r * (r + 1)) / 2;
    const cPairs = (c * (c + 1)) / 2;
    ans = rPairs * cPairs;
    steps = [
      `Lưới gồm ${r} hàng và ${c} cột ô vuông nhỏ.`,
      `Số cách chọn khoảng hàng: ${r} × (${r} + 1) : 2 = ${rPairs}. Số cách chọn khoảng cột: ${c} × (${c} + 1) : 2 = ${cPairs}.`,
      `Tổng số hình chữ nhật (tính cả hình vuông) là: ${rPairs} × ${cPairs} = ${ans} hình.`,
    ];
  } else {
    const maxK = Math.min(r, c);
    const breakdown: string[] = [];
    for (let k = 0; k < maxK; k++) {
      const cnt = (r - k) * (c - k);
      ans += cnt;
      breakdown.push(`cỡ ${k + 1}×${k + 1}: ${cnt}`);
    }
    steps = [
      `Đếm lần lượt từng cỡ hình vuông trong lưới ${r} × ${c}:`,
      breakdown.join('; ') + '.',
      `Tổng cộng có ${ans} hình vuông.`,
    ];
  }

  const visualPayload: GeometryCountVisualPayload = {
    kind: 'geometry_count',
    variant: countRects ? 'grid_rectangles' : 'grid_squares',
    rows: r,
    cols: c,
  };

  const targetName = countRects ? 'hình chữ nhật (kể cả hình vuông)' : 'hình vuông';
  const promptText = `Trong lưới ô vuông ${r} × ${c} dưới đây có tất cả bao nhiêu ${targetName}?`;
  const useInput = shouldUseInput4(rng, forceAnswerType, 0.5);

  if (useInput) {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return {
      id: uid('g4_t4_grid_in', rng),
      grade: 4,
      topic: 4,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, ['tất cả bao nhiêu', countRects ? 'hình chữ nhật' : 'hình vuông']),
      visualPayload,
      answerType,
      correctAnswer: String(ans),
      unit: answerType === 'number_with_unit' ? 'hình' : undefined,
      trapTag: 'dem_thieu_hinh',
      kidExplanationSteps: steps,
      hintText: countRects
        ? 'Đừng quên đếm cả các hình ghép 2 ô, 3 ô, 4 ô và hình lớn nhất!'
        : 'Đếm lần lượt hình vuông cỡ 1×1, 2×2, 3×3 rồi cộng lại.',
    };
  }

  const correctStr = `${ans} hình`;
  return {
    id: uid('g4_t4_grid_mc', rng),
    grade: 4,
    topic: 4,
    semester: options.semester,
    level: options.level,
    promptText,
    highlightKeywords: kw4(options, ['tất cả bao nhiêu', countRects ? 'hình chữ nhật' : 'hình vuông']),
    visualPayload,
    answerType: 'multiple_choice',
    correctAnswer: correctStr,
    options: buildNumericOptions4(rng, ans, [r * c, ans - 1, ans + 2], 1, 200, (v) => `${v} hình`),
    trapTag: 'dem_thieu_hinh',
    kidExplanationSteps: steps,
    hintText: 'Liệt kê hệ thống từ hình đơn lẻ đến hình ghép nhiều ô để không bị đếm thiếu.',
  };
}

export function generateTopic4Grade4(
  options: GeneratorOptions,
  rng: Rng,
  forceAnswerType?: ForceAnswerType4,
): Question {
  if (
    forceAnswerType === 'number_input' ||
    forceAnswerType === 'number_with_unit' ||
    forceAnswerType === 'any_input'
  ) {
    return pick(rng, [
      () => genAngleQuestion(rng, options, forceAnswerType),
      () => genShapesArea(rng, options, forceAnswerType),
      () => genGridCount(rng, options, forceAnswerType),
    ])();
  }

  return pick(rng, [
    () => genAngleQuestion(rng, options, forceAnswerType),
    () => genParallelPerp(rng, options),
    () => genShapesArea(rng, options, forceAnswerType),
    () => genGridCount(rng, options, forceAnswerType),
  ])();
}
