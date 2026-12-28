import type { GeneratorOptions } from '../../contracts';
import type { BarChartVisualPayload, Question } from '../../types';
import type { ContextSession } from '../contextBank';
import { pick, randInt, shuffle, uid, type Rng } from '../rng';
import { capitalizeFirst, formatViNumber } from '../vietnameseNumbers';
import {
  buildNumericOptions4,
  buildStringOptions4,
  finalizeQuestion4,
  kw4,
  pickStudentName,
  shouldUseInput4,
  toRomanCentury,
  type ForceAnswerType4,
} from './helpers4';

const BAR_CHART_THEMES: ReadonlyArray<{
  title: string;
  unit: string;
  groupNoun: string;
  labels: string[];
}> = [
  {
    title: 'Số sách mượn trong tuần của khối 4',
    unit: 'quyển',
    groupNoun: 'lớp',
    labels: ['4A', '4B', '4C', '4D'],
  },
  {
    title: 'Số cây xanh trồng được của các tổ',
    unit: 'cây',
    groupNoun: 'tổ',
    labels: ['Tổ 1', 'Tổ 2', 'Tổ 3', 'Tổ 4'],
  },
  {
    title: 'Số điểm 10 đạt được trong tháng',
    unit: 'điểm 10',
    groupNoun: 'tuần',
    labels: ['Tuần 1', 'Tuần 2', 'Tuần 3', 'Tuần 4'],
  },
  {
    title: 'Số chai nhựa tái chế thu gom được',
    unit: 'chai',
    groupNoun: 'tháng',
    labels: ['Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'],
  },
  {
    title: 'Số ly nước ép bán được cuối tuần',
    unit: 'ly',
    groupNoun: 'ngày',
    labels: ['Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'],
  },
  {
    title: 'Số học sinh tham gia câu lạc bộ thể thao',
    unit: 'học sinh',
    groupNoun: 'câu lạc bộ',
    labels: ['Bóng đá', 'Cờ vua', 'Bơi lội', 'Cầu lông'],
  },
  {
    title: 'Quãng đường chạy bộ rèn luyện sức khỏe',
    unit: 'km',
    groupNoun: 'tuần',
    labels: ['Tuần 1', 'Tuần 2', 'Tuần 3', 'Tuần 4'],
  },
  {
    title: 'Số bức tranh trưng bày tại triển lãm',
    unit: 'bức tranh',
    groupNoun: 'khối',
    labels: ['Khối 2', 'Khối 3', 'Khối 4', 'Khối 5'],
  },
];

/** Template 1: Area unit conversion trap (1 m² = 100 dm² = 10 000 cm²) */
export function genAreaUnitTrap4(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const cases = [
    () => {
      const m2 = randInt(rng, 2, 9);
      const dm2 = randInt(rng, 3, 9);
      const ans = m2 * 100 + dm2;
      return {
        prompt: `Đổi đơn vị đo diện tích: ${m2} m² ${dm2} dm² = ... dm²`,
        ans,
        unit: 'dm²',
        wrongTrap: m2 * 10 + dm2,
        steps: [
          'Nhớ quy tắc: 1 m² = 100 dm² (hai đơn vị diện tích liền kề gấp kém nhau 100 lần).',
          `Đổi ${m2} m² = ${m2 * 100} dm².`,
          `Cộng thêm ${dm2} dm²: ${m2 * 100} + ${dm2} = ${formatViNumber(ans)} dm².`,
        ],
      };
    },
    () => {
      const dm2 = randInt(rng, 3, 12);
      const cm2 = randInt(rng, 5, 45);
      const ans = dm2 * 100 + cm2;
      return {
        prompt: `Đổi đơn vị đo diện tích: ${dm2} dm² ${cm2} cm² = ... cm²`,
        ans,
        unit: 'cm²',
        wrongTrap: dm2 * 10 + cm2,
        steps: [
          `Vì 1 dm² = 100 cm² nên ${dm2} dm² = ${formatViNumber(dm2 * 100)} cm².`,
          `Cộng tiếp: ${formatViNumber(dm2 * 100)} + ${cm2} = ${formatViNumber(ans)} cm².`,
        ],
      };
    },
    () => {
      const m2 = randInt(rng, 1, 5);
      const cm2 = randInt(rng, 20, 80);
      const ans = m2 * 10_000 + cm2;
      return {
        prompt: `Điền số thích hợp vào chỗ chấm: ${m2} m² ${cm2} cm² = ... cm²`,
        ans,
        unit: 'cm²',
        wrongTrap: m2 * 100 + cm2,
        steps: [
          '1 m² = 100 dm² = 10 000 cm².',
          `${m2} m² = ${formatViNumber(m2 * 10_000)} cm².`,
          `Vậy ${m2} m² ${cm2} cm² = ${formatViNumber(ans)} cm².`,
        ],
      };
    },
    () => {
      const cm2 = randInt(rng, 4, 15);
      const mm2 = randInt(rng, 2, 9);
      const ans = cm2 * 100 + mm2;
      return {
        prompt: `Đổi đơn vị: ${cm2} cm² ${mm2} mm² = ... mm²`,
        ans,
        unit: 'mm²',
        wrongTrap: cm2 * 10 + mm2,
        steps: [
          `Vì 1 cm² = 100 mm² nên ${cm2} cm² = ${formatViNumber(cm2 * 100)} mm².`,
          `Tổng là ${formatViNumber(cm2 * 100)} + ${mm2} = ${formatViNumber(ans)} mm².`,
        ],
      };
    },
    () => {
      const m2 = randInt(rng, 2, 9);
      const cm2Total = m2 * 10_000;
      return {
        prompt: `Đổi đơn vị đo diện tích: ${formatViNumber(cm2Total)} cm² = ... m²`,
        ans: m2,
        unit: 'm²',
        wrongTrap: m2 * 100,
        steps: [
          '1 m² = 10 000 cm², nên muốn đổi từ cm² sang m² ta chia cho 10 000.',
          `${formatViNumber(cm2Total)} : 10 000 = ${m2} m².`,
        ],
      };
    },
  ];

  const c = pick(rng, cases)();
  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);

  if (useInput) {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return finalizeQuestion4(
      {
        id: uid('g4_t5_area_in', rng),
        grade: 4,
        topic: 5,
        semester: options.semester,
        level: options.level,
        promptText: c.prompt,
        highlightKeywords: kw4(options, ['m²', 'dm²', 'cm²', 'mm²']),
        answerType,
        correctAnswer: String(c.ans),
        unit: answerType === 'number_with_unit' ? c.unit : undefined,
        trapTag: 'don_vi_dien_tich_100',
        kidExplanationSteps: c.steps,
        hintText: 'Mỗi đơn vị đo diện tích gấp 100 lần đơn vị bé hơn tiếp liền (1 m² = 100 dm², 1 dm² = 100 cm²).',
      },
      'g4_t5_area_unit',
    );
  }

  const correctStr = `${formatViNumber(c.ans)} ${c.unit}`;
  return finalizeQuestion4(
    {
      id: uid('g4_t5_area_mc', rng),
      grade: 4,
      topic: 5,
      semester: options.semester,
      level: options.level,
      promptText: c.prompt.replace(/=\s*\.\.\.\s*\S+$/, 'bằng:'),
      highlightKeywords: kw4(options, ['m²', 'dm²', 'cm²', 'mm²']),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(
        rng,
        c.ans,
        [c.wrongTrap, c.ans + 10, c.ans * 10 <= 999_999 ? c.ans * 10 : c.ans + 100],
        1,
        999_999,
        (v) => `${formatViNumber(v)} ${c.unit}`,
      ),
      trapTag: 'don_vi_dien_tich_100',
      kidExplanationSteps: c.steps,
      hintText: 'Cẩn thận bẫy đổi diện tích: nhân 100 cho mỗi bậc (không phải nhân 10!).',
    },
    'g4_t5_area_unit',
  );
}

/** Template 2: Mixed-unit mass conversions & arithmetic */
function genMassConversion(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const cases = [
    () => {
      const tan = randInt(rng, 1, 6);
      const ta = randInt(rng, 1, 8);
      const addKg = randInt(rng, 2, 9) * 100;
      const ans = tan * 1_000 + ta * 100 + addKg;
      return {
        prompt: `Tính và đổi ra kg: ${tan} tấn ${ta} tạ + ${addKg} kg = ... kg`,
        ans,
        unit: 'kg',
        wrongTrap: tan * 100 + ta * 10 + addKg,
        keywords: ['tấn', 'tạ', 'kg'],
        steps: [
          `Đổi về cùng đơn vị kg: ${tan} tấn = ${formatViNumber(tan * 1_000)} kg; ${ta} tạ = ${ta * 100} kg.`,
          `Vậy ${tan} tấn ${ta} tạ = ${formatViNumber(tan * 1_000 + ta * 100)} kg.`,
          `Cộng tiếp: ${formatViNumber(tan * 1_000 + ta * 100)} + ${addKg} = ${formatViNumber(ans)} kg.`,
        ],
        hint: 'Đổi tấn (× 1 000) và tạ (× 100) sang kg trước khi cộng.',
      };
    },
    () => {
      const ta = randInt(rng, 2, 7);
      const yen = randInt(rng, 1, 9);
      const subKg = randInt(rng, 15, 85);
      const ans = ta * 100 + yen * 10 - subKg;
      return {
        prompt: `Tính: ${ta} tạ ${yen} yến - ${subKg} kg = ... kg`,
        ans,
        unit: 'kg',
        wrongTrap: ta * 10 + yen - subKg > 0 ? ta * 10 + yen - subKg : ans + 100,
        keywords: ['tạ', 'yến', 'kg'],
        steps: [
          'Đổi ra kg: 1 tạ = 100 kg, 1 yến = 10 kg.',
          `${ta} tạ ${yen} yến = ${ta * 100 + yen * 10} kg.`,
          `Trừ đi ${subKg} kg: ${ta * 100 + yen * 10} - ${subKg} = ${ans} kg.`,
        ],
        hint: 'Nhớ bảng đơn vị khối lượng: tấn – tạ – yến – kg (mỗi bậc gấp 10 lần).',
      };
    },
    () => {
      const kg = randInt(rng, 2, 8);
      const g = randInt(rng, 1, 9) * 50;
      const ans = kg * 1_000 + g;
      return {
        prompt: `Đổi đơn vị khối lượng: ${kg} kg ${g} g = ... g`,
        ans,
        unit: 'g',
        wrongTrap: kg * 100 + g,
        keywords: ['kg', 'g'],
        steps: [
          `Vì 1 kg = 1 000 g nên ${kg} kg = ${formatViNumber(kg * 1_000)} g.`,
          `Tổng cộng: ${formatViNumber(kg * 1_000)} + ${g} = ${formatViNumber(ans)} g.`,
        ],
        hint: '1 kg = 1 000 g.',
      };
    },
  ];

  const c = pick(rng, cases)();
  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);

  if (useInput) {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return finalizeQuestion4(
      {
        id: uid('g4_t5_mass_in', rng),
        grade: 4,
        topic: 5,
        semester: options.semester,
        level: options.level,
        promptText: c.prompt,
        highlightKeywords: kw4(options, c.keywords),
        answerType,
        correctAnswer: String(c.ans),
        unit: answerType === 'number_with_unit' ? c.unit : undefined,
        kidExplanationSteps: c.steps,
        hintText: c.hint,
      },
      'g4_t5_mass_conv',
    );
  }

  const correctStr = `${formatViNumber(c.ans)} ${c.unit}`;
  return finalizeQuestion4(
    {
      id: uid('g4_t5_mass_mc', rng),
      grade: 4,
      topic: 5,
      semester: options.semester,
      level: options.level,
      promptText: c.prompt.replace(/=\s*\.\.\.\s*\S+$/, 'bằng:'),
      highlightKeywords: kw4(options, c.keywords),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(
        rng,
        c.ans,
        [c.wrongTrap, c.ans + 10, Math.max(1, c.ans - 10)],
        1,
        999_999,
        (v) => `${formatViNumber(v)} ${c.unit}`,
      ),
      kidExplanationSteps: c.steps,
      hintText: c.hint,
    },
    'g4_t5_mass_conv',
  );
}

/** Template 3: Mixed-unit time conversions & arithmetic */
function genTimeConversion(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const cases = [
    () => {
      const gio = randInt(rng, 2, 5);
      const phut = randInt(rng, 10, 45);
      const subPhut = randInt(rng, 20, 55);
      const ans = gio * 60 + phut - subPhut;
      return {
        prompt: `Tính theo đơn vị phút: ${gio} giờ ${phut} phút - ${subPhut} phút = ... phút`,
        ans,
        unit: 'phút',
        wrongTrap: gio * 100 + phut - subPhut,
        keywords: ['giờ', 'phút'],
        steps: [
          `Vì 1 giờ = 60 phút nên ${gio} giờ ${phut} phút = ${gio * 60 + phut} phút.`,
          `Thực hiện phép trừ: ${gio * 60 + phut} - ${subPhut} = ${ans} phút.`,
        ],
        hint: '1 giờ = 60 phút (không phải 100 phút!). Đổi tất cả ra phút rồi tính.',
      };
    },
    () => {
      const phut = randInt(rng, 2, 6);
      const giay = randInt(rng, 10, 50);
      const ans = phut * 60 + giay;
      return {
        prompt: `Đổi đơn vị thời gian: ${phut} phút ${giay} giây = ... giây`,
        ans,
        unit: 'giây',
        wrongTrap: phut * 100 + giay,
        keywords: ['phút', 'giây'],
        steps: [
          `Vì 1 phút = 60 giây nên ${phut} phút = ${phut * 60} giây.`,
          `Cộng thêm ${giay} giây: ${phut * 60} + ${giay} = ${ans} giây.`,
        ],
        hint: '1 phút = 60 giây.',
      };
    },
    () => {
      const fracCases: Array<{ label: string; targetUnit: string; val: number; explain: string }> = [
        { label: '1/4 giờ', targetUnit: 'phút', val: 15, explain: '60 : 4 = 15 phút' },
        { label: '1/3 giờ', targetUnit: 'phút', val: 20, explain: '60 : 3 = 20 phút' },
        { label: '1/5 giờ', targetUnit: 'phút', val: 12, explain: '60 : 5 = 12 phút' },
        { label: '1/2 ngày', targetUnit: 'giờ', val: 12, explain: '24 : 2 = 12 giờ' },
        { label: '1/4 ngày', targetUnit: 'giờ', val: 6, explain: '24 : 4 = 6 giờ' },
        { label: '1/5 phút', targetUnit: 'giây', val: 12, explain: '60 : 5 = 12 giây' },
      ];
      const fc = pick(rng, fracCases);
      const extra = randInt(rng, 5, 25);
      const ans = fc.val + extra;
      return {
        prompt: `Tính: ${fc.label} + ${extra} ${fc.targetUnit} = ... ${fc.targetUnit}`,
        ans,
        unit: fc.targetUnit,
        wrongTrap: fc.val + extra + 10,
        keywords: [fc.label, fc.targetUnit],
        steps: [
          `Đổi ${fc.label}: ${fc.explain}.`,
          `Cộng thêm ${extra} ${fc.targetUnit}: ${fc.val} + ${extra} = ${ans} ${fc.targetUnit}.`,
        ],
        hint: `Đổi ${fc.label} sang ${fc.targetUnit} trước rồi cộng thêm ${extra}.`,
      };
    },
  ];

  const c = pick(rng, cases)();
  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);

  if (useInput) {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return finalizeQuestion4(
      {
        id: uid('g4_t5_time_in', rng),
        grade: 4,
        topic: 5,
        semester: options.semester,
        level: options.level,
        promptText: c.prompt,
        highlightKeywords: kw4(options, c.keywords),
        answerType,
        correctAnswer: String(c.ans),
        unit: answerType === 'number_with_unit' ? c.unit : undefined,
        kidExplanationSteps: c.steps,
        hintText: c.hint,
      },
      'g4_t5_time_conv',
    );
  }

  const correctStr = `${formatViNumber(c.ans)} ${c.unit}`;
  return finalizeQuestion4(
    {
      id: uid('g4_t5_time_mc', rng),
      grade: 4,
      topic: 5,
      semester: options.semester,
      level: options.level,
      promptText: c.prompt.replace(/=\s*\.\.\.\s*\S+$/, 'bằng:'),
      highlightKeywords: kw4(options, c.keywords),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(
        rng,
        c.ans,
        [c.wrongTrap, c.ans + 10, Math.max(1, c.ans - 10)],
        1,
        999_999,
        (v) => `${formatViNumber(v)} ${c.unit}`,
      ),
      kidExplanationSteps: c.steps,
      hintText: c.hint,
    },
    'g4_t5_time_conv',
  );
}

/** Exported combined mixed-unit helper for Topic 8 */
export function genMixedUnitArithmetic4(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  return rng() < 0.5
    ? genMassConversion(rng, options, forceAnswerType)
    : genTimeConversion(rng, options, forceAnswerType);
}

/** Template 4: Century from year (XV–XXI, round centuries + start-of-century, Trap: nam_tron_tram_the_ki) */
export function genCenturyTrap4(rng: Rng, options: GeneratorOptions): Question {
  const roundCenturyYears = [1500, 1600, 1700, 1800, 1900, 2000];
  const startYears = [1401, 1501, 1601, 1701, 1801, 1901, 2001];
  const regularYears = [1428, 1558, 1698, 1789, 1858, 1911, 1945, 1975, 2018, 2024, 2026];
  const bucket = rng();
  const year =
    bucket < 0.45
      ? pick(rng, roundCenturyYears)
      : bucket < 0.72
        ? pick(rng, startYears)
        : pick(rng, regularYears);
  const century = Math.ceil(year / 100);
  const roman = toRomanCentury(century);
  const isRound = year % 100 === 0;
  const startYear = (century - 1) * 100 + 1;
  const endYear = century * 100;

  const correctStr = `Thế kỉ ${roman}`;
  const wrongNext = `Thế kỉ ${toRomanCentury(century + 1)}`;
  const wrongPrev = `Thế kỉ ${toRomanCentury(Math.max(1, century - 1))}`;
  const wrongExtra = `Thế kỉ ${toRomanCentury(century + 2)}`;

  return finalizeQuestion4(
    {
      id: uid('g4_t5_cent', rng),
      grade: 4,
      topic: 5,
      semester: options.semester,
      level: options.level,
      promptText: `Năm ${year} thuộc thế kỉ nào?`,
      highlightKeywords: kw4(options, [`Năm ${year}`, 'thế kỉ']),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildStringOptions4(rng, correctStr, [wrongNext, wrongPrev, wrongExtra]),
      trapTag: 'nam_tron_tram_the_ki',
      kidExplanationSteps: isRound
        ? [
            `Cẩn thận bẫy năm tròn trăm! Thế kỉ ${roman} kéo dài từ năm ${startYear} đến hết năm ${endYear}.`,
            `Vì ${year} chia hết cho 100 nên năm ${year} là năm CUỐI CÙNG của thế kỉ ${roman} (không phải thế kỉ ${toRomanCentury(century + 1)}!).`,
            `Đáp án đúng: ${correctStr}.`,
          ]
        : [
            `Thế kỉ ${roman} kéo dài từ năm ${startYear} đến năm ${endYear}.`,
            `Vì ${startYear} ≤ ${year} ≤ ${endYear} (tính nhanh: lấy số trăm là ${Math.floor(year / 100)} cộng thêm 1 = ${century}), nên năm ${year} thuộc ${correctStr}.`,
          ],
      hintText:
        'Lưu ý: Năm tròn trăm (như 1900, 2000) là năm cuối của thế kỉ đó — KHÔNG cộng thêm 1!',
    },
    'g4_t5_century_forward',
  );
}

/** Template 5: Reverse Century ("Năm nào dưới đây thuộc thế kỉ XVIII?") covering XIV–XXI */
function genCenturyReverse(rng: Rng, options: GeneratorOptions): Question {
  const century = pick(rng, [14, 15, 16, 17, 18, 19, 20, 21]);
  const roman = toRomanCentury(century);
  const startYear = (century - 1) * 100 + 1;
  const endYear = century * 100;

  // Pick 1 valid year (often the round-century boundary year `endYear` or `startYear`!)
  const validYear =
    century <= 20 && rng() < 0.45
      ? endYear
      : rng() < 0.5
        ? startYear
        : randInt(rng, startYear + 5, Math.min(endYear - 5, 2026));

  // Build 3 distractors strictly OUTSIDE [startYear, endYear]
  const wrong1 = startYear - 1; // Previous round century! Classic trap (e.g. 1800 for XIX)
  const wrong2 = endYear + 1; // Next century's first year! Classic trap (e.g. 1901 for XIX)
  const wrong3 = century >= 16 ? startYear - randInt(rng, 25, 80) : endYear + randInt(rng, 25, 80);

  const correctStr = `Năm ${validYear}`;
  const opts = shuffle(rng, [validYear, wrong1, wrong2, wrong3].map((y) => `Năm ${y}`));

  return finalizeQuestion4(
    {
      id: uid('g4_t5_crev', rng),
      grade: 4,
      topic: 5,
      semester: options.semester,
      level: options.level,
      promptText: `Năm nào dưới đây thuộc thế kỉ ${roman}?`,
      highlightKeywords: kw4(options, [`thế kỉ ${roman}`]),
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: opts,
      trapTag: 'nam_tron_tram_the_ki',
      kidExplanationSteps: [
        `Thế kỉ ${roman} tính từ năm ${startYear} đến hết năm ${endYear}.`,
        `Kiểm tra 4 đáp án, chỉ có ${correctStr} nằm trong khoảng từ ${startYear} đến ${endYear}.`,
      ],
      hintText: `Thế kỉ ${roman} gồm các năm từ ${startYear} đến ${endYear}.`,
    },
    'g4_t5_century_reverse',
  );
}

/** Template 6: BarChartVisualPayload reading (8 everyday themes: max/min/total/diff) */
function genBarChartRead(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const cfg = pick(rng, BAR_CHART_THEMES);
  const colors = ['mint', 'sky', 'honey', 'peach'] as const;
  const baseAvg = randInt(rng, 18, 48);
  const deltas = shuffle(rng, [-8, -2, 2, 8]);
  const values = deltas.map((d) => baseAvg + d);
  const bars = cfg.labels.map((label, idx) => ({
    label,
    value: values[idx],
    color: colors[idx],
  }));

  const maxVal = Math.max(...values);
  const minVal = Math.min(...values);
  const sumVal = values.reduce((a, b) => a + b, 0);
  const diffVal = maxVal - minVal;

  const qKind =
    forceAnswerType === 'number_input' ||
    forceAnswerType === 'number_with_unit' ||
    forceAnswerType === 'any_input'
      ? pick(rng, ['total', 'diff'] as const)
      : pick(rng, ['total', 'diff', 'max_label', 'min_label'] as const);

  const visualPayload: BarChartVisualPayload = {
    kind: 'bar_chart',
    title: cfg.title,
    unit: cfg.unit,
    bars,
  };

  if (qKind === 'max_label' || qKind === 'min_label') {
    const isMax = qKind === 'max_label';
    const targetVal = isMax ? maxVal : minVal;
    const idx = values.indexOf(targetVal);
    const correctLabel = cfg.labels[idx];
    const word = isMax ? 'NHIỀU NHẤT' : 'ÍT NHẤT';
    return finalizeQuestion4(
      {
        id: uid('g4_t5_bar_ext', rng),
        grade: 4,
        topic: 5,
        semester: options.semester,
        level: options.level,
        promptText: `Quan sát biểu đồ cột "${cfg.title}". ${capitalizeFirst(cfg.groupNoun)} nào có số lượng ${word}?`,
        highlightKeywords: kw4(options, ['biểu đồ cột', word]),
        visualPayload,
        explainVisualPayload: { ...visualPayload, highlightMode: isMax ? 'max' : 'min' },
        answerType: 'multiple_choice',
        correctAnswer: correctLabel,
        options: buildStringOptions4(rng, correctLabel, cfg.labels),
        kidExplanationSteps: [
          `Đọc số liệu từng cột: ${bars.map((b) => `${b.label}: ${b.value}`).join(', ')}.`,
          `Cột ${isMax ? 'cao nhất' : 'thấp nhất'} là ${correctLabel} với ${targetVal} ${cfg.unit}.`,
        ],
        hintText: `Tìm cột ${isMax ? 'cao nhất' : 'thấp nhất'} trên biểu đồ và đọc tên ở trục ngang.`,
      },
      'g4_t5_bar_read',
    );
  }

  const ans = qKind === 'total' ? sumVal : diffVal;
  const promptText =
    qKind === 'total'
      ? `Quan sát biểu đồ cột "${cfg.title}". Tính TỔNG số ${cfg.unit} của cả 4 ${cfg.groupNoun}.`
      : `Quan sát biểu đồ cột "${cfg.title}". ${capitalizeFirst(cfg.groupNoun)} nhiều nhất hơn ${cfg.groupNoun} ít nhất bao nhiêu ${cfg.unit}?`;
  const steps =
    qKind === 'total'
      ? [`Cộng số liệu của cả 4 cột: ${values.join(' + ')} = ${sumVal} (${cfg.unit}).`]
      : [
          `Số liệu cao nhất là ${maxVal}, thấp nhất là ${minVal}.`,
          `Hiệu số là: ${maxVal} - ${minVal} = ${diffVal} (${cfg.unit}).`,
        ];

  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);
  if (useInput) {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return finalizeQuestion4(
      {
        id: uid('g4_t5_bar_in', rng),
        grade: 4,
        topic: 5,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, ['biểu đồ cột', qKind === 'total' ? 'TỔNG' : 'hơn']),
        visualPayload,
        answerType,
        correctAnswer: String(ans),
        unit: answerType === 'number_with_unit' ? cfg.unit : undefined,
        kidExplanationSteps: steps,
        hintText: 'Đọc kỹ số ghi trên đỉnh từng cột rồi thực hiện phép tính theo yêu cầu.',
      },
      'g4_t5_bar_read',
    );
  }

  const correctStr = `${formatViNumber(ans)} ${cfg.unit}`;
  return finalizeQuestion4(
    {
      id: uid('g4_t5_bar_mc', rng),
      grade: 4,
      topic: 5,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, ['biểu đồ cột', qKind === 'total' ? 'TỔNG' : 'hơn']),
      visualPayload,
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(rng, ans, [ans + 2, Math.max(1, ans - 2), ans + 4], 1, 9_999, (v) => `${formatViNumber(v)} ${cfg.unit}`),
      kidExplanationSteps: steps,
      hintText: 'Đọc chính xác giá trị từng cột trước khi cộng/trừ.',
    },
    'g4_t5_bar_read',
  );
}

/** Template 7: BarChart Average & "Có bao nhiêu cột/tháng lớn hơn mức trung bình?" */
function genBarChartAverage(
  rng: Rng,
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const cfg = pick(rng, BAR_CHART_THEMES);
  const colors = ['mint', 'sky', 'honey', 'peach'] as const;
  const baseAvg = randInt(rng, 20, 48);
  // Pick asymmetric deltas summing to 0 so countAboveAvg can be 1, 2, or 3!
  const deltaPattern = pick(rng, [
    [-6, -2, 2, 6],   // 2 above avg
    [-9, -3, 1, 11],  // 2 above avg
    [-12, 2, 4, 6],   // 3 above avg
    [-6, -4, -2, 12], // 1 above avg
  ]);
  const deltas = shuffle(rng, deltaPattern);
  const values = deltas.map((d) => baseAvg + d);
  const sumVal = values.reduce((a, b) => a + b, 0);
  const aboveBars = cfg.labels.filter((_, idx) => values[idx] > baseAvg);
  const countAbove = aboveBars.length;

  const bars = cfg.labels.map((label, idx) => ({
    label,
    value: values[idx],
    color: colors[idx],
  }));
  const visualPayload: BarChartVisualPayload = {
    kind: 'bar_chart',
    title: cfg.title,
    unit: cfg.unit,
    bars,
  };
  const explainVisualPayload: BarChartVisualPayload = {
    ...visualPayload,
    highlightMode: 'average',
    averageValue: baseAvg,
  };

  const askAboveAvg = rng() < 0.5;
  const useInput = shouldUseInput4(rng, forceAnswerType, 0.55);

  if (askAboveAvg) {
    const promptText = `Quan sát biểu đồ cột "${cfg.title}". Có bao nhiêu ${cfg.groupNoun} có số liệu LỚN HƠN mức trung bình của cả 4 ${cfg.groupNoun}?`;
    const steps = [
      `Bước 1: Tính mức trung bình: (${values.join(' + ')}) : 4 = ${sumVal} : 4 = ${baseAvg} (${cfg.unit}).`,
      `Bước 2: So sánh từng cột với ${baseAvg}: các ${cfg.groupNoun} lớn hơn mức trung bình là ${aboveBars.join(', ')}.`,
      `Vậy có ${countAbove} ${cfg.groupNoun} lớn hơn mức trung bình.`,
    ];

    if (useInput) {
      const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
      return finalizeQuestion4(
        {
          id: uid('g4_t5_bavg_cnt_in', rng),
          grade: 4,
          topic: 5,
          semester: options.semester,
          level: options.level,
          promptText,
          highlightKeywords: kw4(options, ['LỚN HƠN mức trung bình']),
          visualPayload,
          explainVisualPayload,
          answerType,
          correctAnswer: String(countAbove),
          unit: answerType === 'number_with_unit' ? cfg.groupNoun : undefined,
          kidExplanationSteps: steps,
          hintText: 'Tính trung bình cộng của cả 4 cột trước rồi đếm xem có mấy cột lớn hơn số đó.',
        },
        'g4_t5_bar_avg',
      );
    }

    const correctStr = `${countAbove} ${cfg.groupNoun}`;
    return finalizeQuestion4(
      {
        id: uid('g4_t5_bavg_cnt_mc', rng),
        grade: 4,
        topic: 5,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, ['LỚN HƠN mức trung bình']),
        visualPayload,
        explainVisualPayload,
        answerType: 'multiple_choice',
        correctAnswer: correctStr,
        options: buildNumericOptions4(rng, countAbove, [1, 2, 3, 4], 0, 4, (v) => `${v} ${cfg.groupNoun}`),
        kidExplanationSteps: steps,
        hintText: 'Tính trung bình cộng rồi đếm số cột cao hơn mức trung bình.',
      },
      'g4_t5_bar_avg',
    );
  }

  const promptText = `Quan sát biểu đồ cột "${cfg.title}". Trung bình mỗi ${cfg.groupNoun} đạt bao nhiêu ${cfg.unit}?`;
  const steps = [
    `Tổng số ${cfg.unit} của cả 4 ${cfg.groupNoun} là: ${values.join(' + ')} = ${sumVal} (${cfg.unit}).`,
    `Trung bình mỗi ${cfg.groupNoun} đạt: ${sumVal} : 4 = ${baseAvg} (${cfg.unit}).`,
  ];

  if (useInput) {
    const answerType = forceAnswerType === 'number_input' ? 'number_input' : 'number_with_unit';
    return finalizeQuestion4(
      {
        id: uid('g4_t5_bavg_in', rng),
        grade: 4,
        topic: 5,
        semester: options.semester,
        level: options.level,
        promptText,
        highlightKeywords: kw4(options, ['biểu đồ cột', 'Trung bình']),
        visualPayload,
        explainVisualPayload,
        answerType,
        correctAnswer: String(baseAvg),
        unit: answerType === 'number_with_unit' ? cfg.unit : undefined,
        kidExplanationSteps: steps,
        hintText: 'Cộng giá trị cả 4 cột rồi chia cho 4.',
      },
      'g4_t5_bar_avg',
    );
  }

  const correctStr = `${formatViNumber(baseAvg)} ${cfg.unit}`;
  return finalizeQuestion4(
    {
      id: uid('g4_t5_bavg_mc', rng),
      grade: 4,
      topic: 5,
      semester: options.semester,
      level: options.level,
      promptText,
      highlightKeywords: kw4(options, ['biểu đồ cột', 'Trung bình']),
      visualPayload,
      explainVisualPayload,
      answerType: 'multiple_choice',
      correctAnswer: correctStr,
      options: buildNumericOptions4(rng, baseAvg, [baseAvg + 2, Math.max(1, baseAvg - 2), baseAvg + 4], 1, 9_999, (v) => `${formatViNumber(v)} ${cfg.unit}`),
      kidExplanationSteps: steps,
      hintText: 'Tính tổng 4 cột rồi chia đều cho 4.',
    },
    'g4_t5_bar_avg',
  );
}

/** Template 8: Probability — Marbles / Balls / Number Cards */
function genProbabilityBallsCards(
  rng: Rng,
  options: GeneratorOptions,
  ctxSession?: ContextSession,
): Question {
  const student = pickStudentName(rng, ctxSession);
  const c1 = randInt(rng, 3, 7);
  const c2 = randInt(rng, 2, 6);
  const scenarios = [
    {
      prompt: `Trong hộp có ${c1} quả bóng đều màu đỏ. Không nhìn vào hộp, bạn ${student} lấy ngẫu nhiên 1 quả bóng. Sự kiện "lấy được quả bóng màu đỏ" là:`,
      ans: 'Chắc chắn xảy ra',
      steps: [
        `Tất cả ${c1} quả bóng trong hộp đều màu đỏ, không có màu nào khác.`,
        'Do đó việc lấy được quả bóng màu đỏ là CHẮC CHẮN xảy ra.',
      ],
    },
    {
      prompt: `Trong túi có ${c1} viên bi xanh và ${c2} viên bi vàng. Bạn ${student} lấy ngẫu nhiên 1 viên bi. Sự kiện "lấy được viên bi màu đỏ" là:`,
      ans: 'Không thể xảy ra',
      steps: [
        'Trong túi chỉ có bi xanh và bi vàng, KHÔNG có viên bi màu đỏ nào.',
        'Do đó sự kiện lấy được bi đỏ là KHÔNG THỂ xảy ra.',
      ],
    },
    {
      prompt: `Trong hộp có ${c1} viên bi xanh và ${c2} viên bi đỏ. Bạn ${student} rút ngẫu nhiên 1 viên bi. Sự kiện "lấy được viên bi màu xanh" là:`,
      ans: 'Có thể xảy ra',
      steps: [
        'Trong hộp có cả bi xanh và bi đỏ, nên kết quả có thể là xanh hoặc đỏ.',
        'Do đó sự kiện lấy được bi xanh là CÓ THỂ xảy ra.',
      ],
    },
    {
      prompt: `Trên bàn có 5 thẻ số ghi các số chẵn: 2, 4, 6, 8, 10. Bạn ${student} rút ngẫu nhiên 1 thẻ. Sự kiện "rút được thẻ ghi số lẻ" là:`,
      ans: 'Không thể xảy ra',
      steps: [
        'Cả 5 thẻ đều ghi số chẵn, không có thẻ nào ghi số lẻ.',
        'Vậy sự kiện rút được số lẻ là KHÔNG THỂ xảy ra.',
      ],
    },
    {
      prompt: `Trên bàn có 4 thẻ ghi các số: 1, 3, 5, 7. Bạn ${student} rút ngẫu nhiên 1 thẻ. Sự kiện "rút được thẻ ghi số lẻ" là:`,
      ans: 'Chắc chắn xảy ra',
      steps: [
        'Tất cả các thẻ (1, 3, 5, 7) đều là số lẻ.',
        'Vậy sự kiện rút được số lẻ là CHẮC CHẮN xảy ra.',
      ],
    },
  ];

  const sc = pick(rng, scenarios);
  return finalizeQuestion4(
    {
      id: uid('g4_t5_prob1', rng),
      grade: 4,
      topic: 5,
      semester: options.semester,
      level: options.level,
      promptText: sc.prompt,
      highlightKeywords: kw4(options, ['ngẫu nhiên', 'Sự kiện']),
      answerType: 'multiple_choice',
      correctAnswer: sc.ans,
      options: buildStringOptions4(rng, sc.ans, [
        'Chắc chắn xảy ra',
        'Có thể xảy ra',
        'Không thể xảy ra',
        'Không xác định được',
      ]),
      kidExplanationSteps: sc.steps,
      hintText: 'Xét xem sự kiện luôn đúng (Chắc chắn), lúc đúng lúc sai (Có thể), hay không bao giờ đúng (Không thể).',
    },
    'g4_t5_prob_balls',
  );
}

/** Template 9: Probability — Dice, Spinner, Weather */
function genProbabilityDiceSpinner(
  rng: Rng,
  options: GeneratorOptions,
  ctxSession?: ContextSession,
): Question {
  const student = pickStudentName(rng, ctxSession);
  const scenarios = [
    {
      prompt: 'Gieo một con xúc xắc 6 mặt (đánh số từ 1 đến 6). Sự kiện "mặt xuất hiện có số chấm bằng 7" là:',
      ans: 'Không thể xảy ra',
      steps: [
        'Xúc xắc 6 mặt chỉ có các số chấm từ 1 đến 6, không có mặt 7 chấm.',
        'Vậy sự kiện này KHÔNG THỂ xảy ra.',
      ],
    },
    {
      prompt: 'Gieo một con xúc xắc 6 mặt (từ 1 đến 6). Sự kiện "số chấm xuất hiện bé hơn 7" là:',
      ans: 'Chắc chắn xảy ra',
      steps: [
        'Mọi mặt của xúc xắc (1, 2, 3, 4, 5, 6) đều bé hơn 7.',
        'Vì vậy sự kiện này CHẮC CHẮN xảy ra.',
      ],
    },
    {
      prompt: `Bạn ${student} quay một vòng tròn chia 4 phần bằng nhau ghi các số 1, 2, 3, 4. Sự kiện "kim dừng ở ô ghi số chẵn" là:`,
      ans: 'Có thể xảy ra',
      steps: [
        'Trên vòng quay có cả số chẵn (2, 4) và số lẻ (1, 3).',
        'Nên kim có thể dừng ở ô số chẵn hoặc số lẻ → sự kiện CÓ THỂ xảy ra.',
      ],
    },
    {
      prompt: `Bạn ${student} quay vòng quay may mắn gồm 6 ô đều ghi số 10. Sự kiện "kim dừng ở ô ghi số 10" là:`,
      ans: 'Chắc chắn xảy ra',
      steps: [
        'Mọi ô trên vòng quay đều ghi số 10.',
        'Do đó kim CHẮC CHẮN dừng ở ô ghi số 10.',
      ],
    },
    {
      prompt: 'Xem dự báo thời tiết cho ngày mai vào mùa hè. Sự kiện "ngày mai trời có mưa rào" là:',
      ans: 'Có thể xảy ra',
      steps: [
        'Thời tiết ngày mai có thể nắng hoặc có thể có mưa rào.',
        'Do đó sự kiện này CÓ THỂ xảy ra.',
      ],
    },
  ];

  const sc = pick(rng, scenarios);
  return finalizeQuestion4(
    {
      id: uid('g4_t5_prob2', rng),
      grade: 4,
      topic: 5,
      semester: options.semester,
      level: options.level,
      promptText: sc.prompt,
      highlightKeywords: kw4(options, ['Sự kiện']),
      answerType: 'multiple_choice',
      correctAnswer: sc.ans,
      options: buildStringOptions4(rng, sc.ans, [
        'Chắc chắn xảy ra',
        'Có thể xảy ra',
        'Không thể xảy ra',
        'Không xác định được',
      ]),
      kidExplanationSteps: sc.steps,
      hintText: 'Phân tích mọi khả năng có thể xảy ra trước khi chọn đáp án.',
    },
    'g4_t5_prob_dice_spinner',
  );
}

/** Template 10: Compare two measurements in different units (>, <, =) */
function genMeasureCompare(rng: Rng, options: GeneratorOptions): Question {
  const isHk1 = options.semester === 'hk1';
  const cases = isHk1
    ? (['mass', 'time'] as const)
    : (['mass', 'time', 'area'] as const);
  const kind = pick(rng, cases);

  let left = '';
  let right = '';
  let sign: '>' | '<' | '=' = '=';
  let steps: string[] = [];

  if (kind === 'mass') {
    const tan = randInt(rng, 1, 5);
    const kgExtra = pick(rng, [50, 80, 200, 500]);
    const leftVal = tan * 1_000 + kgExtra;
    const mode = pick(rng, ['lt', 'gt', 'eq'] as const);
    const rightVal =
      mode === 'eq' ? leftVal : mode === 'lt' ? leftVal + 100 : Math.max(100, leftVal - 100);
    left = `${tan} tấn ${kgExtra} kg`;
    right = `${formatViNumber(rightVal)} kg`;
    sign = leftVal > rightVal ? '>' : leftVal < rightVal ? '<' : '=';
    steps = [
      `Đổi về cùng đơn vị kg: ${left} = ${formatViNumber(leftVal)} kg.`,
      `So sánh ${formatViNumber(leftVal)} kg ${sign} ${right}.`,
    ];
  } else if (kind === 'time') {
    const gio = randInt(rng, 1, 4);
    const phut = pick(rng, [15, 25, 35, 45]);
    const leftVal = gio * 60 + phut;
    const mode = pick(rng, ['lt', 'gt', 'eq'] as const);
    const rightVal = mode === 'eq' ? leftVal : mode === 'lt' ? leftVal + 20 : leftVal - 15;
    left = `${gio} giờ ${phut} phút`;
    right = `${rightVal} phút`;
    sign = leftVal > rightVal ? '>' : leftVal < rightVal ? '<' : '=';
    steps = [
      `Đổi về cùng đơn vị phút: ${left} = ${leftVal} phút.`,
      `So sánh ${leftVal} phút ${sign} ${right}.`,
    ];
  } else {
    const m2 = randInt(rng, 2, 7);
    const dm2 = randInt(rng, 3, 9);
    const leftVal = m2 * 100 + dm2;
    const mode = pick(rng, ['lt', 'gt', 'eq'] as const);
    const rightVal = mode === 'eq' ? leftVal : mode === 'lt' ? m2 * 100 + dm2 * 10 : leftVal - 20;
    left = `${m2} m² ${dm2} dm²`;
    right = `${rightVal} dm²`;
    sign = leftVal > rightVal ? '>' : leftVal < rightVal ? '<' : '=';
    steps = [
      `Đổi về cùng đơn vị dm²: ${left} = ${leftVal} dm².`,
      `So sánh ${leftVal} dm² ${sign} ${right}.`,
    ];
  }

  return finalizeQuestion4(
    {
      id: uid('g4_t5_mcmp', rng),
      grade: 4,
      topic: 5,
      semester: options.semester,
      level: options.level,
      promptText: `Chọn dấu thích hợp (>, <, =) điền vào chỗ chấm: ${left} ... ${right}`,
      highlightKeywords: kw4(options, ['dấu thích hợp', left, right]),
      answerType: 'multiple_choice',
      correctAnswer: sign,
      options: buildStringOptions4(rng, sign, ['>', '<', '=', 'Không so sánh được']),
      kidExplanationSteps: steps,
      hintText: 'Đổi cả hai vế về cùng một đơn vị đo bé hơn rồi mới so sánh.',
    },
    'g4_t5_measure_compare',
  );
}

export function getTopic5TemplateIds4(
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): string[] {
  const isHk1 = options.semester === 'hk1';
  const inputOnly =
    forceAnswerType === 'number_input' ||
    forceAnswerType === 'number_with_unit' ||
    forceAnswerType === 'any_input';

  if (inputOnly) {
    return isHk1
      ? ['g4_t5_mass_conv', 'g4_t5_time_conv', 'g4_t5_bar_read', 'g4_t5_bar_avg']
      : ['g4_t5_area_unit', 'g4_t5_mass_conv', 'g4_t5_time_conv', 'g4_t5_bar_read', 'g4_t5_bar_avg'];
  }

  if (isHk1) {
    return [
      'g4_t5_mass_conv',
      'g4_t5_time_conv',
      'g4_t5_century_forward',
      'g4_t5_century_reverse',
      'g4_t5_bar_read',
      'g4_t5_bar_avg',
      'g4_t5_measure_compare',
    ];
  }

  return [
    'g4_t5_area_unit',
    'g4_t5_mass_conv',
    'g4_t5_time_conv',
    'g4_t5_century_forward',
    'g4_t5_century_reverse',
    'g4_t5_bar_read',
    'g4_t5_bar_avg',
    'g4_t5_prob_balls',
    'g4_t5_prob_dice_spinner',
    'g4_t5_measure_compare',
  ];
}

export function generateTopic5Grade4(
  options: GeneratorOptions,
  rng: Rng,
  forceAnswerType?: ForceAnswerType4,
  templateId?: string,
  ctxSession?: ContextSession,
): Question {
  const validIds = getTopic5TemplateIds4(options, forceAnswerType);
  const chosen = templateId && validIds.includes(templateId) ? templateId : pick(rng, validIds);

  switch (chosen) {
    case 'g4_t5_area_unit':
      return genAreaUnitTrap4(rng, options, forceAnswerType);
    case 'g4_t5_mass_conv':
      return genMassConversion(rng, options, forceAnswerType);
    case 'g4_t5_time_conv':
      return genTimeConversion(rng, options, forceAnswerType);
    case 'g4_t5_century_forward':
      return genCenturyTrap4(rng, options);
    case 'g4_t5_century_reverse':
      return genCenturyReverse(rng, options);
    case 'g4_t5_bar_read':
      return genBarChartRead(rng, options, forceAnswerType);
    case 'g4_t5_bar_avg':
      return genBarChartAverage(rng, options, forceAnswerType);
    case 'g4_t5_prob_balls':
      return genProbabilityBallsCards(rng, options, ctxSession);
    case 'g4_t5_prob_dice_spinner':
      return genProbabilityDiceSpinner(rng, options, ctxSession);
    case 'g4_t5_measure_compare':
    default:
      return genMeasureCompare(rng, options);
  }
}
