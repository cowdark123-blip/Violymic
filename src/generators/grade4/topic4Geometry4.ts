import type { GeneratorOptions } from '../../contracts';
import type {
  ClockVisualPayload,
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
  finalizeQuestion4,
  kw4,
  shouldUseInput4,
  type ForceAnswerType4,
} from './helpers4';

const WIDE_BASE_ROTATIONS = [0, 10, 15, 20, 25, 30, 40, 45, 60, 75, 90, 110, 135, 150, 180] as const;
const PROTRACTOR_ROTATIONS = [0, 10, 15, 20, 25, 30, 35, 45, 60] as const;
const LABEL_TRIPLES: ReadonlyArray<[string, string, string]> = [
  ['O', 'x', 'y'],
  ['A', 'B', 'C'],
  ['M', 'N', 'P'],
  ['I', 'H', 'K'],
  ['D', 'E', 'F'],
  ['Q', 'R', 'S'],
];

/** Template 1: Classify angles with wide baseRotation & label variety */
function genAngleClassify(rng: Rng, options: GeneratorOptions): Question {
  const [vertexLabel, ray1Label, ray2Label] = pick(rng, LABEL_TRIPLES);
  const angleTypes = [
    { kind: 'Góc nhọn', degrees: pick(rng, [25, 30, 40, 45, 55, 65, 75, 80]), rule: 'bé hơn 90°' },
    { kind: 'Góc vuông', degrees: 90, rule: 'bằng đúng 90°' },
    { kind: 'Góc tù', degrees: pick(rng, [100, 105, 115, 120, 135, 150, 160]), rule: 'lớn hơn 90° và bé hơn 180°' },
    { kind: 'Góc bẹt', degrees: 180, rule: 'bằng đúng 180° (hai tia đối nhau)' },
  ];
  const chosen = pick(rng, angleTypes);
  const baseRotation = pick(rng, WIDE_BASE_ROTATIONS);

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

  return finalizeQuestion4(
    {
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
    },
    'g4_t4_angle_classify',
  );
}

/** Template 2: Read angle on ProtractorAngleVisualPayload */
function genAngleRead(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const [vertexLabel, ray1Label, ray2Label] = pick(rng, LABEL_TRIPLES);
  const step = options.level === 'truong' ? 10 : 5;
  const minSteps = Math.ceil(20 / step);
  const maxSteps = Math.floor(170 / step);
  const degrees = randInt(rng, minSteps, maxSteps) * step;
  const baseRotation = pick(rng, PROTRACTOR_ROTATIONS);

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
    return finalizeQuestion4(
      {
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
      },
      'g4_t4_angle_read',
    );
  }

  const correctStr = `${degrees}°`;
  const supplDistractor = 180 - degrees;
  return finalizeQuestion4(
    {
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
        [
          supplDistractor !== degrees ? supplDistractor : degrees + 10,
          degrees + 15,
          Math.max(10, degrees - 15),
        ],
        10,
        175,
        (v) => `${v}°`,
      ),
      kidExplanationSteps: steps,
      hintText: 'Kiểm tra xem góc là nhọn (< 90°) hay tù (> 90°) để không đọc nhầm vòng chia độ đối diện!',
    },
    'g4_t4_angle_read',
  );
}

/** Template 3: Clock-hand angle at exact hours (ClockVisualPayload) */
function genAngleClock(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const clockCases: ReadonlyArray<{ hour: number; deg: number; kind: string; gaps: number }> = [
    { hour: 1, deg: 30, kind: 'Góc nhọn', gaps: 1 },
    { hour: 2, deg: 60, kind: 'Góc nhọn', gaps: 2 },
    { hour: 3, deg: 90, kind: 'Góc vuông', gaps: 3 },
    { hour: 4, deg: 120, kind: 'Góc tù', gaps: 4 },
    { hour: 5, deg: 150, kind: 'Góc tù', gaps: 5 },
    { hour: 6, deg: 180, kind: 'Góc bẹt', gaps: 6 },
    { hour: 8, deg: 120, kind: 'Góc tù', gaps: 4 },
    { hour: 9, deg: 90, kind: 'Góc vuông', gaps: 3 },
    { hour: 10, deg: 60, kind: 'Góc nhọn', gaps: 2 },
  ];
  const c = pick(rng, clockCases);
  const visualPayload: ClockVisualPayload = {
    kind: 'clock',
    hour: c.hour,
    minute: 0,
    showQuarterMarks: true,
  };

  const askKind =
    forceAnswerType !== 'number_input' &&
    forceAnswerType !== 'number_with_unit' &&
    forceAnswerType !== 'any_input' &&
    rng() < 0.45;

  if (askKind) {
    return finalizeQuestion4(
      {
        id: uid('g4_t4_clk_kind', rng),
        grade: 4,
        topic: 4,
        semester: options.semester,
        level: options.level,
        promptText: `Vào lúc đúng ${c.hour} giờ, kim giờ và kim phút trên mặt đồng hồ tạo thành góc nhỏ thuộc loại góc nào?`,
        highlightKeywords: kw4(options, [`${c.hour} giờ`, 'loại góc nào']),
        visualPayload,
        answerType: 'multiple_choice',
        correctAnswer: c.kind,
        options: buildStringOptions4(rng, c.kind, ['Góc nhọn', 'Góc vuông', 'Góc tù', 'Góc bẹt']),
        kidExplanationSteps: [
          `Mỗi khoảng giữa hai số liên tiếp trên đồng hồ ứng với 30° (vì 360° : 12 = 30°).`,
          `Lúc ${c.hour} giờ, kim giờ và kim phút cách nhau ${c.gaps} khoảng giờ nên tạo thành góc ${c.gaps} × 30° = ${c.deg}°.`,
          `Do đó góc tạo thành là ${c.kind}.`,
        ],
        hintText: 'Lúc 3 giờ và 9 giờ là góc vuông (90°); lúc 6 giờ là góc bẹt (180°).',
      },
      'g4_t4_angle_clock',
    );
  }

  const steps = [
    'Cả vòng tròn mặt đồng hồ chia làm 12 khoảng giờ đều nhau, mỗi khoảng ứng với 30° (3 giờ = 90°, nên 1 giờ = 30°).',
    `Vào lúc ${c.hour} giờ đúng, hai kim tạo thành góc nhỏ gồm ${c.gaps} khoảng giờ.`,
    `Số đo góc tạo thành là: ${c.gaps} × 30° = ${c.deg}°.`,
  ];

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.5);
  if (useInput) {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return finalizeQuestion4(
      {
        id: uid('g4_t4_clk_deg_in', rng),
        grade: 4,
        topic: 4,
        semester: options.semester,
        level: options.level,
        promptText: `Lúc đúng ${c.hour} giờ, góc nhỏ tạo bởi kim giờ và kim phút có số đo bằng bao nhiêu độ?`,
        highlightKeywords: kw4(options, [`${c.hour} giờ`, 'bao nhiêu độ']),
        visualPayload,
        answerType,
        correctAnswer: String(c.deg),
        unit: answerType === 'number_with_unit' ? '°' : undefined,
        kidExplanationSteps: steps,
        hintText: 'Mỗi khoảng từ một số đến số liền kề trên đồng hồ bằng 30°.',
      },
      'g4_t4_angle_clock',
    );
  }

  const correctStr = `${c.deg}°`;
  return finalizeQuestion4(
    {
      id: uid('g4_t4_clk_deg_mc', rng),
      grade: 4,
      topic: 4,
      semester: options.semester,
      level: options.level,
      promptText: `Vào lúc đúng ${c.hour} giờ, kim giờ và kim phút tạo với nhau góc nhỏ có số đo là:`,
      highlightKeywords: kw4(options, [`${c.hour} giờ`, 'số đo']),
      visualPayload,
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(rng, c.deg, [30, 60, 90, 120, 150, 180], 30, 180, (v) => `${v}°`),
      kidExplanationSteps: steps,
      hintText: 'Lúc 3 giờ là 90° → mỗi khoảng 1 giờ ứng với 30°.',
    },
    'g4_t4_angle_clock',
  );
}

/** Template 4: Complementary (90°) / Supplementary (180°) angles */
function genAngleCompSupp(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const [vertexLabel, ray1Label, ray2Label] = pick(rng, LABEL_TRIPLES);
  const total: 90 | 180 = rng() < 0.5 ? 90 : 180;
  const given = total === 90 ? randInt(rng, 4, 14) * 5 : randInt(rng, 5, 29) * 5;
  const ans = total - given;
  const totalName = total === 90 ? 'góc vuông (90°)' : 'góc bẹt (180°)';

  const visualPayload: ProtractorAngleVisualPayload = {
    kind: 'protractor_angle',
    degrees: given,
    baseRotation: pick(rng, [0, 15, 20, 30]),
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
    return finalizeQuestion4(
      {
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
      },
      'g4_t4_angle_comp_supp',
    );
  }

  const correctStr = `${ans}°`;
  return finalizeQuestion4(
    {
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
      options: buildNumericOptions4(
        rng,
        ans,
        [given, Math.abs(90 - given) || ans + 10, ans + 10],
        5,
        175,
        (v) => `${v}°`,
      ),
      kidExplanationSteps: steps,
      hintText: 'Góc vuông bằng 90°, góc bẹt bằng 180°.',
    },
    'g4_t4_angle_comp_supp',
  );
}

/** Template 5: Parallel & Perpendicular on diverse polygons (quad, rectangle, square, parallelogram) */
function genParallelPerpPolygon(rng: Rng, options: GeneratorOptions): Question {
  const shape = pick(rng, ['quad_right', 'rect', 'square', 'parallelogram'] as const);

  if (shape === 'quad_right') {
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

    if (rng() < 0.5) {
      return finalizeQuestion4(
        {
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
        },
        'g4_t4_pp_polygon',
      );
    }

    return finalizeQuestion4(
      {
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
      },
      'g4_t4_pp_polygon',
    );
  }

  if (shape === 'square') {
    const visualPayload: ParallelPerpVisualPayload = {
      kind: 'parallel_perp',
      vertices: [
        { id: 'E', x: 85, y: 40 },
        { id: 'G', x: 215, y: 40 },
        { id: 'H', x: 215, y: 170 },
        { id: 'I', x: 85, y: 170 },
      ],
      edges: [
        ['E', 'G'],
        ['G', 'H'],
        ['H', 'I'],
        ['I', 'E'],
      ],
      parallelPairs: [
        [['E', 'G'], ['I', 'H']],
        [['E', 'I'], ['G', 'H']],
      ],
      perpPairs: [
        [['E', 'G'], ['G', 'H']],
        [['G', 'H'], ['H', 'I']],
        [['H', 'I'], ['I', 'E']],
        [['I', 'E'], ['E', 'G']],
      ],
      caption: 'Hình vuông EGHI',
    };
    return finalizeQuestion4(
      {
        id: uid('g4_t4_pp_sq', rng),
        grade: 4,
        topic: 4,
        semester: options.semester,
        level: options.level,
        promptText: 'Quan sát hình vuông EGHI. Có tất cả bao nhiêu cặp cạnh VUÔNG GÓC với nhau tại 4 đỉnh?',
        highlightKeywords: kw4(options, ['hình vuông', 'VUÔNG GÓC']),
        visualPayload,
        answerType: 'multiple_choice',
        correctAnswer: '4 cặp',
        options: buildStringOptions4(rng, '4 cặp', ['1 cặp', '2 cặp', '3 cặp']),
        kidExplanationSteps: [
          'Hình vuông có 4 góc vuông tại 4 đỉnh E, G, H, I.',
          'Mỗi góc vuông tạo bởi 1 cặp cạnh vuông góc nên hình vuông EGHI có tất cả 4 cặp cạnh vuông góc.',
        ],
        hintText: 'Đếm số góc vuông trong hình vuông EGHI.',
      },
      'g4_t4_pp_polygon',
    );
  }

  if (shape === 'parallelogram') {
    const visualPayload: ParallelPerpVisualPayload = {
      kind: 'parallel_perp',
      vertices: [
        { id: 'A', x: 95, y: 50 },
        { id: 'B', x: 245, y: 50 },
        { id: 'C', x: 205, y: 155 },
        { id: 'D', x: 55, y: 155 },
      ],
      edges: [
        ['A', 'B'],
        ['B', 'C'],
        ['C', 'D'],
        ['D', 'A'],
      ],
      parallelPairs: [
        [['A', 'B'], ['D', 'C']],
        [['A', 'D'], ['B', 'C']],
      ],
      caption: 'Hình tứ giác ABCD',
    };
    return finalizeQuestion4(
      {
        id: uid('g4_t4_pp_pg', rng),
        grade: 4,
        topic: 4,
        semester: options.semester,
        level: options.level,
        promptText: 'Quan sát hình ABCD có các cạnh đối diện song song. Cạnh nào SONG SONG với cạnh AD?',
        highlightKeywords: kw4(options, ['SONG SONG', 'cạnh AD']),
        visualPayload,
        answerType: 'multiple_choice',
        correctAnswer: 'Cạnh BC',
        options: buildStringOptions4(rng, 'Cạnh BC', ['Cạnh AB', 'Cạnh DC', 'Cạnh AC']),
        kidExplanationSteps: [
          'Hai cạnh đối diện của hình bình hành song song với nhau.',
          'Cạnh đối diện với cạnh AD là cạnh BC, nên AD song song với BC.',
        ],
        hintText: 'Tìm cạnh đối diện và cùng độ nghiêng với cạnh AD.',
      },
      'g4_t4_pp_polygon',
    );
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

  return finalizeQuestion4(
    {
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
    },
    'g4_t4_pp_polygon',
  );
}

/** Template 6: Parallel & Perpendicular on geometric letters E, F, H, T, Z */
function genParallelPerpLetter(rng: Rng, options: GeneratorOptions): Question {
  const letters: ReadonlyArray<{
    letter: string;
    prompt: string;
    correct: string;
    distractors: string[];
    steps: string[];
    hint: string;
    visual: ParallelPerpVisualPayload;
  }> = [
    {
      letter: 'E',
      prompt: 'Quan sát hình chữ cái E bên dưới. Có mấy đoạn thẳng nằm ngang SONG SONG với nhau?',
      correct: '3 đoạn thẳng',
      distractors: ['1 đoạn thẳng', '2 đoạn thẳng', '4 đoạn thẳng'],
      steps: [
        'Chữ E có 3 thanh nằm ngang (AB, CD, EF) cùng vuông góc với trục dọc AE.',
        'Cả 3 đoạn thẳng nằm ngang này đều song song với nhau.',
      ],
      hint: 'Đếm số nét nằm ngang của chữ E.',
      visual: {
        kind: 'parallel_perp',
        vertices: [
          { id: 'A', x: 90, y: 40 },
          { id: 'B', x: 210, y: 40 },
          { id: 'C', x: 90, y: 100 },
          { id: 'D', x: 190, y: 100 },
          { id: 'E', x: 90, y: 160 },
          { id: 'F', x: 210, y: 160 },
        ],
        edges: [
          ['A', 'E'],
          ['A', 'B'],
          ['C', 'D'],
          ['E', 'F'],
        ],
        parallelPairs: [
          [['A', 'B'], ['C', 'D']],
          [['C', 'D'], ['E', 'F']],
        ],
        perpPairs: [
          [['A', 'E'], ['A', 'B']],
          [['A', 'E'], ['E', 'F']],
        ],
        caption: 'Hình chữ cái E',
      },
    },
    {
      letter: 'H',
      prompt: 'Quan sát hình chữ cái H bên dưới. Đoạn thẳng nào SONG SONG với đoạn thẳng AB?',
      correct: 'Đoạn thẳng CD',
      distractors: ['Đoạn thẳng MN', 'Đoạn thẳng AM', 'Đoạn thẳng CN'],
      steps: [
        'Chữ H gồm hai nét thẳng đứng AB và CD cùng vuông góc với nét ngang MN.',
        'Do đó đoạn thẳng AB song song với đoạn thẳng CD.',
      ],
      hint: 'Tìm nét thẳng đứng còn lại của chữ H.',
      visual: {
        kind: 'parallel_perp',
        vertices: [
          { id: 'A', x: 90, y: 40 },
          { id: 'B', x: 90, y: 160 },
          { id: 'C', x: 210, y: 40 },
          { id: 'D', x: 210, y: 160 },
          { id: 'M', x: 90, y: 100 },
          { id: 'N', x: 210, y: 100 },
        ],
        edges: [
          ['A', 'B'],
          ['C', 'D'],
          ['M', 'N'],
        ],
        parallelPairs: [[['A', 'B'], ['C', 'D']]],
        perpPairs: [
          [['A', 'B'], ['M', 'N']],
          [['C', 'D'], ['M', 'N']],
        ],
        caption: 'Hình chữ cái H',
      },
    },
    {
      letter: 'F',
      prompt: 'Quan sát hình chữ cái F bên dưới. Nét dọc AE VUÔNG GÓC với các đoạn thẳng nào?',
      correct: 'AB và CD',
      distractors: ['Chỉ có AB', 'Chỉ có CD', 'Không vuông góc với đoạn nào'],
      steps: [
        'Trong chữ F, hai nét ngang AB và CD đều tạo góc vuông (90°) với nét dọc AE.',
        'Vậy AE vuông góc với cả AB và CD.',
      ],
      hint: 'Kiểm tra các góc vuông tạo bởi nét dọc AE và các nét nằm ngang.',
      visual: {
        kind: 'parallel_perp',
        vertices: [
          { id: 'A', x: 95, y: 40 },
          { id: 'B', x: 215, y: 40 },
          { id: 'C', x: 95, y: 100 },
          { id: 'D', x: 190, y: 100 },
          { id: 'E', x: 95, y: 165 },
        ],
        edges: [
          ['A', 'E'],
          ['A', 'B'],
          ['C', 'D'],
        ],
        parallelPairs: [[['A', 'B'], ['C', 'D']]],
        perpPairs: [
          [['A', 'E'], ['A', 'B']],
          [['A', 'E'], ['C', 'D']],
        ],
        caption: 'Hình chữ cái F',
      },
    },
    {
      letter: 'T',
      prompt: 'Quan sát hình chữ cái T bên dưới. Mối quan hệ giữa thanh ngang AC và thân dọc BD là gì?',
      correct: 'Vuông góc với nhau',
      distractors: ['Song song với nhau', 'Trùng nhau', 'Không cắt nhau'],
      steps: [
        'Thân dọc BD gặp thanh ngang AC tại điểm B tạo thành hai góc vuông (90°).',
        'Vậy AC và BD vuông góc với nhau.',
      ],
      hint: 'Kiểm tra góc tạo bởi thanh ngang AC và thân dọc BD tại điểm B.',
      visual: {
        kind: 'parallel_perp',
        vertices: [
          { id: 'A', x: 75, y: 45 },
          { id: 'B', x: 150, y: 45 },
          { id: 'C', x: 225, y: 45 },
          { id: 'D', x: 150, y: 165 },
        ],
        edges: [
          ['A', 'B'],
          ['B', 'C'],
          ['B', 'D'],
        ],
        perpPairs: [[['A', 'C'], ['B', 'D']]],
        caption: 'Hình chữ cái T',
      },
    },
    {
      letter: 'Z',
      prompt: 'Quan sát hình chữ cái Z bên dưới. Cặp đoạn thẳng nào SONG SONG với nhau?',
      correct: 'AB và CD',
      distractors: ['AB và BC', 'BC và CD', 'Không có cặp nào'],
      steps: [
        'Chữ Z có hai nét ngang ở trên (AB) và ở dưới (CD) cùng nằm ngang và không cắt nhau.',
        'Vậy đoạn thẳng AB song song với đoạn thẳng CD.',
      ],
      hint: 'Tìm hai nét nằm ngang ở đầu trên và đáy dưới của chữ Z.',
      visual: {
        kind: 'parallel_perp',
        vertices: [
          { id: 'A', x: 80, y: 45 },
          { id: 'B', x: 220, y: 45 },
          { id: 'C', x: 80, y: 160 },
          { id: 'D', x: 220, y: 160 },
        ],
        edges: [
          ['A', 'B'],
          ['B', 'C'],
          ['C', 'D'],
        ],
        parallelPairs: [[['A', 'B'], ['C', 'D']]],
        caption: 'Hình chữ cái Z',
      },
    },
  ];

  const chosen = pick(rng, letters);
  return finalizeQuestion4(
    {
      id: uid('g4_t4_pp_let', rng),
      grade: 4,
      topic: 4,
      semester: options.semester,
      level: options.level,
      promptText: chosen.prompt,
      highlightKeywords: kw4(options, ['SONG SONG', 'VUÔNG GÓC', `chữ cái ${chosen.letter}`]),
      visualPayload: chosen.visual,
      answerType: 'multiple_choice',
      correctAnswer: chosen.correct,
      options: buildStringOptions4(rng, chosen.correct, chosen.distractors),
      kidExplanationSteps: chosen.steps,
      hintText: chosen.hint,
    },
    'g4_t4_pp_letter',
  );
}

/** Template 7: Perimeter-half trap (quen_chia_2_chu_vi) */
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
    return finalizeQuestion4(
      {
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
      },
      'g4_t4_perim_half',
    );
  }

  const wrongNoHalf = askArea ? (perimeter - width) * width : perimeter - width;
  const correctStr = `${formatViNumber(ans)} ${unit}`;
  return finalizeQuestion4(
    {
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
    },
    'g4_t4_perim_half',
  );
}

/** Template 8: Forward AND Reverse Area/Perimeter of Square & Rectangle (HK1 strictly 1-digit ×/:) */
function genRectSquareReverse(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const isHk1 = options.semester === 'hk1';
  const mode = pick(rng, ['rect_rev_side', 'rect_rev_perim', 'sq_rev_area', 'sq_forward'] as const);
  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);

  let promptText = '';
  let ans = 0;
  let unit = 'cm';
  let steps: string[] = [];
  let hint = '';
  let visualPayload: RectCompositeVisualPayload | undefined;

  if (mode === 'rect_rev_side') {
    const w = randInt(rng, 3, isHk1 ? 9 : 14);
    const l = w + randInt(rng, 2, isHk1 ? 15 : 22);
    const area = l * w;
    ans = l;
    unit = 'cm';
    promptText = `Một hình chữ nhật có diện tích ${formatViNumber(area)} cm² và chiều rộng ${w} cm. Tính chiều dài của hình chữ nhật đó.`;
    steps = [
      'Muốn tìm chiều dài hình chữ nhật khi biết diện tích và chiều rộng, ta lấy diện tích chia cho chiều rộng.',
      `Chiều dài là: ${formatViNumber(area)} : ${w} = ${l} (cm).`,
    ];
    hint = 'Chiều dài = Diện tích : Chiều rộng.';
  } else if (mode === 'rect_rev_perim') {
    const w = randInt(rng, 3, isHk1 ? 9 : 12);
    const l = w + randInt(rng, 3, 14);
    const area = l * w;
    ans = 2 * (l + w);
    unit = 'cm';
    promptText = `Một hình chữ nhật có diện tích ${formatViNumber(area)} cm² và chiều rộng ${w} cm. Tính CHU VI của hình chữ nhật đó.`;
    steps = [
      `Bước 1: Tìm chiều dài: ${formatViNumber(area)} : ${w} = ${l} (cm).`,
      `Bước 2: Chu vi hình chữ nhật là: (${l} + ${w}) × 2 = ${ans} (cm).`,
    ];
    hint = 'Tìm chiều dài bằng (Diện tích : Chiều rộng), rồi tính chu vi = (dài + rộng) × 2.';
  } else if (mode === 'sq_rev_area') {
    const a = randInt(rng, 4, isHk1 ? 9 : 18);
    const perim = a * 4;
    ans = a * a;
    unit = 'cm²';
    promptText = `Một hình vuông có chu vi là ${perim} cm. Tính DIỆN TÍCH của hình vuông đó.`;
    steps = [
      `Bước 1: Độ dài một cạnh hình vuông là: ${perim} : 4 = ${a} (cm).`,
      `Bước 2: Diện tích hình vuông là: ${a} × ${a} = ${formatViNumber(ans)} (cm²).`,
    ];
    hint = 'Tìm cạnh hình vuông = Chu vi : 4, sau đó tính diện tích = cạnh × cạnh.';
  } else {
    const a = randInt(rng, 4, isHk1 ? 9 : 25);
    const askArea = rng() < 0.6;
    ans = askArea ? a * a : a * 4;
    unit = askArea ? 'cm²' : 'cm';
    visualPayload = {
      kind: 'rect_composite',
      shape: 'square',
      unit: 'cm',
      width: a,
    };
    promptText = askArea
      ? `Tính diện tích hình vuông có cạnh dài ${a} cm.`
      : `Tính chu vi hình vuông có cạnh dài ${a} cm.`;
    steps = askArea
      ? [`Diện tích hình vuông = cạnh × cạnh = ${a} × ${a} = ${ans} (cm²).`]
      : [`Chu vi hình vuông = cạnh × 4 = ${a} × 4 = ${ans} (cm).`];
    hint = askArea ? 'Diện tích hình vuông = cạnh × cạnh.' : 'Chu vi hình vuông = cạnh × 4.';
  }

  if (useInput) {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return finalizeQuestion4(
      {
        id: uid('g4_t4_rev_in', rng),
        grade: 4,
        topic: 4,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, ['diện tích', 'chu vi', 'chiều dài']),
        visualPayload,
        answerType,
        correctAnswer: String(ans),
        unit: answerType === 'number_with_unit' ? unit : undefined,
        kidExplanationSteps: steps,
        hintText: hint,
      },
      'g4_t4_rect_reverse',
    );
  }

  const correctStr = `${formatViNumber(ans)} ${unit}`;
  return finalizeQuestion4(
    {
      id: uid('g4_t4_rev_mc', rng),
      grade: 4,
      topic: 4,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, ['diện tích', 'chu vi', 'chiều dài']),
      visualPayload,
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(rng, ans, [ans + 4, Math.max(1, ans - 4), ans + 8], 1, 9_999, (v) => `${formatViNumber(v)} ${unit}`),
      kidExplanationSteps: steps,
      hintText: hint,
    },
    'g4_t4_rect_reverse',
  );
}

/** Template 9: Rectangle mixed-unit area trap (m & dm, dm & cm) */
export function genRectUnitTrap4(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const isHk1 = options.semester === 'hk1';
  const useDmCm = rng() < 0.45;
  const bigUnit = useDmCm ? 'dm' : 'm';
  const smallUnit = useDmCm ? 'cm' : 'dm';
  const areaUnit = useDmCm ? 'cm²' : 'dm²';

  const lenBig = randInt(rng, 2, 7);
  const widthSmall = randInt(rng, 4, isHk1 ? 9 : 15);
  const lenSmall = lenBig * 10;
  const area = lenSmall * widthSmall;

  const objectName = useDmCm ? 'Một tấm bìa hình chữ nhật' : 'Một tấm bảng hình chữ nhật';
  const promptText = `${objectName} có chiều dài ${lenBig} ${bigUnit} và chiều rộng ${widthSmall} ${smallUnit}. Tính diện tích theo đơn vị ${areaUnit}.`;
  const steps = [
    `Đổi cùng đơn vị đo: ${lenBig} ${bigUnit} = ${lenSmall} ${smallUnit}.`,
    `Diện tích hình chữ nhật là: ${lenSmall} × ${widthSmall} = ${formatViNumber(area)} (${areaUnit}).`,
    `Cẩn thận bẫy: Phải đổi về cùng đơn vị ${smallUnit} trước khi nhân!`,
  ];

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);
  if (useInput) {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return finalizeQuestion4(
      {
        id: uid('g4_t4_utrap_in', rng),
        grade: 4,
        topic: 4,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, [`${lenBig} ${bigUnit}`, `${widthSmall} ${smallUnit}`, areaUnit]),
        answerType,
        correctAnswer: String(area),
        unit: answerType === 'number_with_unit' ? areaUnit : undefined,
        trapTag: 'don_vi_dien_tich_100',
        kidExplanationSteps: steps,
        hintText: `Đổi chiều dài từ ${bigUnit} sang ${smallUnit} (1 ${bigUnit} = 10 ${smallUnit}) trước khi tính diện tích.`,
      },
      'g4_t4_rect_unit_trap',
    );
  }

  const correctStr = `${formatViNumber(area)} ${areaUnit}`;
  return finalizeQuestion4(
    {
      id: uid('g4_t4_utrap_mc', rng),
      grade: 4,
      topic: 4,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, [`${lenBig} ${bigUnit}`, `${widthSmall} ${smallUnit}`, areaUnit]),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(
        rng,
        area,
        [lenBig * widthSmall, lenBig * 100 * widthSmall, (lenSmall + widthSmall) * 2],
        1,
        99_999,
        (v) => `${formatViNumber(v)} ${areaUnit}`,
      ),
      trapTag: 'don_vi_dien_tich_100',
      kidExplanationSteps: steps,
      hintText: `Đổi cùng đơn vị ${smallUnit} trước khi nhân dài × rộng.`,
    },
    'g4_t4_rect_unit_trap',
  );
}

/** Template 10: Enrichment Shapes (Parallelogram, Rhombus, varied L-shape) — ONLY huyen+ AND hk2/all! */
function genEnrichmentShapes(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const shape = pick(rng, ['parallelogram', 'rhombus', 'l_shape'] as const);
  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);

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
      return finalizeQuestion4(
        {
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
        },
        'g4_t4_enrichment_shapes',
      );
    }

    const correctStr = `${formatViNumber(area)} cm²`;
    return finalizeQuestion4(
      {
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
      },
      'g4_t4_enrichment_shapes',
    );
  }

  if (shape === 'rhombus') {
    const m = randInt(rng, 3, 14) * 2;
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
      return finalizeQuestion4(
        {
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
        },
        'g4_t4_enrichment_shapes',
      );
    }

    const correctStr = `${formatViNumber(area)} cm²`;
    return finalizeQuestion4(
      {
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
      },
      'g4_t4_enrichment_shapes',
    );
  }

  // Varied L-shape composite (area or perimeter)
  const totalW = randInt(rng, 10, 22);
  const totalH = randInt(rng, 8, 18);
  const cutW = randInt(rng, 3, totalW - 4);
  const cutH = randInt(rng, 2, totalH - 3);
  const askPerim = rng() < 0.35;
  const ans = askPerim ? 2 * (totalW + totalH) : totalW * totalH - cutW * cutH;
  const unit = askPerim ? 'cm' : 'cm²';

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

  const promptText = askPerim
    ? `Tính CHU VI của hình chữ L bên dưới (tạo từ hình chữ nhật ${totalW} cm × ${totalH} cm cắt bớt một góc ${cutW} cm × ${cutH} cm).`
    : `Tính DIỆN TÍCH của hình chữ L bên dưới (được tạo từ hình chữ nhật lớn ${totalW} cm × ${totalH} cm cắt bớt một góc ${cutW} cm × ${cutH} cm).`;
  const steps = askPerim
    ? [
        'Khi đẩy hai cạnh bị lõm ra ngoài, chu vi hình chữ L bằng đúng chu vi hình chữ nhật lớn bao ngoài.',
        `Chu vi hình chữ L = (${totalW} + ${totalH}) × 2 = ${ans} (cm).`,
      ]
    : [
        `Bước 1: Diện tích hình chữ nhật lớn bao ngoài: ${totalW} × ${totalH} = ${totalW * totalH} (cm²).`,
        `Bước 2: Diện tích phần góc bị cắt bớt: ${cutW} × ${cutH} = ${cutW * cutH} (cm²).`,
        `Bước 3: Diện tích hình chữ L = ${totalW * totalH} - ${cutW * cutH} = ${ans} (cm²).`,
      ];

  if (useInput) {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return finalizeQuestion4(
      {
        id: uid('g4_t4_lshape_in', rng),
        grade: 4,
        topic: 4,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, [askPerim ? 'CHU VI' : 'DIỆN TÍCH', 'hình chữ L']),
        visualPayload,
        answerType,
        correctAnswer: String(ans),
        unit: answerType === 'number_with_unit' ? unit : undefined,
        kidExplanationSteps: steps,
        hintText: askPerim
          ? 'Chu vi hình chữ L cắt góc bằng chu vi hình chữ nhật lớn bao ngoài!'
          : 'Lấy diện tích hình chữ nhật lớn trừ đi diện tích phần góc bị khuyết.',
      },
      'g4_t4_enrichment_shapes',
    );
  }

  const correctStr = `${ans} ${unit}`;
  return finalizeQuestion4(
    {
      id: uid('g4_t4_lshape_mc', rng),
      grade: 4,
      topic: 4,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, [askPerim ? 'CHU VI' : 'DIỆN TÍCH', 'hình chữ L']),
      visualPayload,
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(
        rng,
        ans,
        askPerim
          ? [ans - cutW - cutH, totalW + totalH, ans + 2 * cutW]
          : [totalW * totalH, totalW * totalH + cutW * cutH, 2 * (totalW + totalH)],
        1,
        9_999,
        (v) => `${v} ${unit}`,
      ),
      kidExplanationSteps: steps,
      hintText: askPerim
        ? 'Cộng tất cả các cạnh ngoài của hình chữ L.'
        : 'Diện tích hình chữ L = (chiều rộng lớn × chiều cao lớn) - (phần cắt).',
    },
    'g4_t4_enrichment_shapes',
  );
}

/** Template 11: Grid counting (rectangles & squares on 2x2..3x4 grids) */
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
    return finalizeQuestion4(
      {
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
      },
      'g4_t4_grid_count',
    );
  }

  const correctStr = `${ans} hình`;
  return finalizeQuestion4(
    {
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
    },
    'g4_t4_grid_count',
  );
}

export function getTopic4TemplateIds4(
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): string[] {
  const allowEnrichment = options.semester !== 'hk1' && options.level !== 'truong';
  const inputOnly =
    forceAnswerType === 'number_input' ||
    forceAnswerType === 'number_with_unit' ||
    forceAnswerType === 'any_input';

  if (inputOnly) {
    const ids = [
      'g4_t4_angle_read',
      'g4_t4_angle_clock',
      'g4_t4_angle_comp_supp',
      'g4_t4_perim_half',
      'g4_t4_rect_reverse',
      'g4_t4_rect_unit_trap',
      'g4_t4_grid_count',
    ];
    if (allowEnrichment) ids.push('g4_t4_enrichment_shapes');
    return ids;
  }

  const ids = [
    'g4_t4_angle_classify',
    'g4_t4_angle_read',
    'g4_t4_angle_clock',
    'g4_t4_angle_comp_supp',
    'g4_t4_pp_polygon',
    'g4_t4_pp_letter',
    'g4_t4_perim_half',
    'g4_t4_rect_reverse',
    'g4_t4_rect_unit_trap',
    'g4_t4_grid_count',
  ];
  if (allowEnrichment) ids.push('g4_t4_enrichment_shapes');
  return ids;
}

export function generateTopic4Grade4(
  options: GeneratorOptions,
  rng: Rng,
  forceAnswerType?: ForceAnswerType4,
  templateId?: string,
): Question {
  const validIds = getTopic4TemplateIds4(options, forceAnswerType);
  const chosen = templateId && validIds.includes(templateId) ? templateId : pick(rng, validIds);

  switch (chosen) {
    case 'g4_t4_angle_classify':
      return genAngleClassify(rng, options);
    case 'g4_t4_angle_read':
      return genAngleRead(rng, options, forceAnswerType);
    case 'g4_t4_angle_clock':
      return genAngleClock(rng, options, forceAnswerType);
    case 'g4_t4_angle_comp_supp':
      return genAngleCompSupp(rng, options, forceAnswerType);
    case 'g4_t4_pp_polygon':
      return genParallelPerpPolygon(rng, options);
    case 'g4_t4_pp_letter':
      return genParallelPerpLetter(rng, options);
    case 'g4_t4_perim_half':
      return genPerimeterHalfTrap4(rng, options, forceAnswerType);
    case 'g4_t4_rect_reverse':
      return genRectSquareReverse(rng, options, forceAnswerType);
    case 'g4_t4_rect_unit_trap':
      return genRectUnitTrap4(rng, options, forceAnswerType);
    case 'g4_t4_enrichment_shapes':
      return genEnrichmentShapes(rng, options, forceAnswerType);
    case 'g4_t4_grid_count':
    default:
      return genGridCount(rng, options, forceAnswerType);
  }
}
