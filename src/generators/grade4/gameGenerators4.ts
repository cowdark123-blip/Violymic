import type { GeneratorOptions, WorksheetConfig } from '../../contracts';
import type {
  Fraction,
  Level,
  MatchingCard,
  MatchingGameSet,
  MatchingPair,
  Question,
  Semester,
  SortingGameSet,
  SortingItem,
  TopicId,
  TrapTag,
} from '../../types';
import {
  compareExactKey,
  formatFrac,
  parseFractionInput,
  simplify,
} from '../../utils/fraction';
import { createRng, pick, randInt, shuffle, uid, type Rng } from '../rng';
import {
  capitalizeFirst,
  formatViNumber,
  normalizeNumericInput,
  numberToVietnameseLarge,
} from '../vietnameseNumbers';
import {
  buildFractionOptions4,
  buildStringOptions4,
  kw4,
  toRomanCentury,
  type ForceAnswerType4,
} from './helpers4';
import { generateTopic1Grade4 } from './topic1BigNumbers';
import { generateTopic2Grade4 } from './topic2Arithmetic4';
import { generateTopic3Grade4 } from './topic3Fractions4';
import { generateTopic4Grade4 } from './topic4Geometry4';
import { generateTopic5Grade4 } from './topic5MeasureStats4';
import { generateTopic6Grade4 } from './topic6WordProblems4';
import { generateTopic7Grade4 } from './topic7PatternsIQ4';
import { generateTopic8Grade4 } from './topic8AntiTrap4';
import {
  validateMatchingSet4,
  validateQuestion4,
  validateSortingSet4,
} from './validators4';

export function generateTopicQuestion4Internal(
  topic: TopicId,
  options: GeneratorOptions,
  rng: Rng,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const opts4: GeneratorOptions = { ...options, grade: 4 };
  const valOpts = { allowDivisibilityRules: opts4.allowDivisibilityRules };

  for (let attempt = 0; attempt < 25; attempt++) {
    let q: Question;
    switch (topic) {
      case 1:
        q = generateTopic1Grade4(opts4, rng, forceAnswerType);
        break;
      case 2:
        q = generateTopic2Grade4(opts4, rng, forceAnswerType);
        break;
      case 3:
        q = generateTopic3Grade4(opts4, rng, forceAnswerType);
        break;
      case 4:
        q = generateTopic4Grade4(opts4, rng, forceAnswerType);
        break;
      case 5:
        q = generateTopic5Grade4(opts4, rng, forceAnswerType);
        break;
      case 6:
        q = generateTopic6Grade4(opts4, rng, forceAnswerType);
        break;
      case 7:
        q = generateTopic7Grade4(opts4, rng, forceAnswerType);
        break;
      case 8:
        q = generateTopic8Grade4(opts4, rng, forceAnswerType);
        break;
    }
    const res = validateQuestion4(q, valOpts);
    if (res.valid) return q;
  }

  // Deterministic safe fallback (Topic 2 order of operations)
  return generateTopic2Grade4(opts4, rng, forceAnswerType);
}

export function generateTopicQuestion4(topic: TopicId, options: GeneratorOptions): Question {
  const rng = createRng(options.seed);
  return generateTopicQuestion4Internal(topic, options, rng);
}

interface CandidatePair {
  sortKeyNum: number;
  sortKeyDen: number;
  leftDisplay: string;
  rightDisplay: string;
  leftVisual?: MatchingCard['subVisual'];
  rightVisual?: MatchingCard['subVisual'];
  explainText: string;
  trapTag?: TrapTag;
}

function buildMatchingCandidatePool4(
  rng: Rng,
  semester: Semester,
  level: Level,
): CandidatePair[] {
  const pool: CandidatePair[] = [];

  // 1. Equivalent fractions (HK2/all, or simple in HK1)
  const fracSpecs: Array<{ num: number; den: number; mult: number }> = [
    { num: 1, den: 2, mult: pick(rng, [3, 4, 5]) },
    { num: 1, den: 3, mult: pick(rng, [2, 3, 4]) },
    { num: 2, den: 3, mult: pick(rng, [2, 3, 4]) },
    { num: 3, den: 4, mult: pick(rng, [2, 3]) },
    { num: 2, den: 5, mult: pick(rng, [2, 3]) },
    { num: 3, den: 5, mult: pick(rng, [2, 3]) },
    { num: 5, den: 6, mult: 2 },
  ];
  for (const fs of shuffle(rng, fracSpecs)) {
    if (semester !== 'hk1') {
      pool.push({
        sortKeyNum: fs.num,
        sortKeyDen: fs.den,
        leftDisplay: `${fs.num * fs.mult}/${fs.den * fs.mult}`,
        rightDisplay: `${fs.num}/${fs.den}`,
        explainText: `Rút gọn ${fs.num * fs.mult}/${fs.den * fs.mult} bằng cách chia cả tử và mẫu cho ${fs.mult} được ${fs.num}/${fs.den}.`,
        trapTag: 'phan_so_chua_toi_gian',
      });
    }
  }

  // 2. Fraction visual <-> Fraction (HK2/all only)
  if (semester !== 'hk1') {
    const visFracs: Fraction[] = shuffle(rng, [
      { num: 1, den: 4 },
      { num: 3, den: 8 },
      { num: 5, den: 8 },
      { num: 4, den: 5 },
      { num: 1, den: 6 },
    ]);
    for (let i = 0; i < 2; i++) {
      const f = visFracs[i];
      pool.push({
        sortKeyNum: f.num,
        sortKeyDen: f.den,
        leftDisplay: `Hình phân số (${i + 1})`,
        leftVisual: {
          kind: 'fraction_model',
          mode: i % 2 === 0 ? 'circle' : 'bar',
          items: [{ num: f.num, den: f.den, color: i % 2 === 0 ? 'mint' : 'sky' }],
          showNumericLabels: false,
        },
        rightDisplay: `${f.num}/${f.den}`,
        explainText: `Hình chia làm ${f.den} phần bằng nhau, tô màu ${f.num} phần nên biểu diễn phân số ${f.num}/${f.den}.`,
      });
    }
  }

  // 3. Year <-> Roman century (round century trap!)
  const centurySpecs = shuffle(rng, [
    { year: 1700, c: 17 },
    { year: 1800, c: 18 },
    { year: 1900, c: 19 },
    { year: 2000, c: 20 },
    { year: 2025, c: 21 },
  ]);
  for (let i = 0; i < 2; i++) {
    const cs = centurySpecs[i];
    const roman = toRomanCentury(cs.c);
    pool.push({
      sortKeyNum: cs.c,
      sortKeyDen: 1,
      leftDisplay: `Năm ${cs.year}`,
      rightDisplay: `Thế kỉ ${roman}`,
      explainText:
        cs.year % 100 === 0
          ? `Năm tròn trăm ${cs.year} là năm cuối cùng của thế kỉ ${roman}.`
          : `Năm ${cs.year} nằm trong khoảng ${(cs.c - 1) * 100 + 1}–${cs.c * 100}, thuộc thế kỉ ${roman}.`,
      trapTag: 'nam_tron_tram_the_ki',
    });
  }

  // 4. ProtractorAngleVisualPayload <-> Angle type / degree
  const angleSpecs = shuffle(rng, [
    { deg: 45, label: 'Góc nhọn (45°)' },
    { deg: 90, label: 'Góc vuông (90°)' },
    { deg: 120, label: 'Góc tù (120°)' },
    { deg: 150, label: 'Góc tù (150°)' },
  ]);
  for (let i = 0; i < 2; i++) {
    const as = angleSpecs[i];
    pool.push({
      sortKeyNum: as.deg,
      sortKeyDen: 1,
      leftDisplay: `Hình góc (${i + 1})`,
      leftVisual: {
        kind: 'protractor_angle',
        degrees: as.deg,
        baseRotation: i === 0 ? 0 : 15,
        vertexLabel: 'O',
        ray1Label: 'x',
        ray2Label: 'y',
        showProtractorDefault: true,
        hideDegreeLabel: true,
      },
      rightDisplay: as.label,
      explainText: `Đọc trên thước đo góc, góc này có số đo bằng ${as.deg}° (${as.label}).`,
    });
  }

  // 5. Unit conversions (mass, time, area)
  const tan = randInt(rng, 2, 6);
  const ta = randInt(rng, 1, 8);
  const kgVal = tan * 1_000 + ta * 100;
  pool.push({
    sortKeyNum: kgVal,
    sortKeyDen: 1,
    leftDisplay: `${tan} tấn ${ta} tạ`,
    rightDisplay: `${formatViNumber(kgVal)} kg`,
    explainText: `${tan} tấn = ${formatViNumber(tan * 1_000)} kg, ${ta} tạ = ${ta * 100} kg → Tổng = ${formatViNumber(kgVal)} kg.`,
  });

  const gio = randInt(rng, 2, 4);
  const phut = pick(rng, [15, 25, 35, 45]);
  const phutVal = gio * 60 + phut;
  pool.push({
    sortKeyNum: phutVal,
    sortKeyDen: 1,
    leftDisplay: `${gio} giờ ${phut} phút`,
    rightDisplay: `${phutVal} phút`,
    explainText: `${gio} giờ = ${gio * 60} phút; ${gio * 60} + ${phut} = ${phutVal} phút.`,
  });

  if (semester !== 'hk1') {
    const m2 = randInt(rng, 2, 7);
    const dm2 = randInt(rng, 3, 9);
    const dm2Val = m2 * 100 + dm2;
    pool.push({
      sortKeyNum: dm2Val,
      sortKeyDen: 1,
      leftDisplay: `${m2} m² ${dm2} dm²`,
      rightDisplay: `${dm2Val} dm²`,
      explainText: `1 m² = 100 dm² nên ${m2} m² ${dm2} dm² = ${dm2Val} dm².`,
      trapTag: 'don_vi_dien_tich_100',
    });
  }

  // 6. Fast calc & Order of ops expressions <-> value
  const k25 = semester === 'hk1' ? randInt(rng, 2, 9) : randInt(rng, 4, 17);
  pool.push({
    sortKeyNum: k25 * 100,
    sortKeyDen: 1,
    leftDisplay: `25 × ${k25} × 4`,
    rightDisplay: formatViNumber(k25 * 100),
    explainText: `Nhóm (25 × 4) × ${k25} = 100 × ${k25} = ${formatViNumber(k25 * 100)}.`,
  });

  const k125 = randInt(rng, 3, 9);
  pool.push({
    sortKeyNum: k125 * 1_000,
    sortKeyDen: 1,
    leftDisplay: `125 × ${k125} × 8`,
    rightDisplay: formatViNumber(k125 * 1_000),
    explainText: `Nhóm (125 × 8) × ${k125} = 1 000 × ${k125} = ${formatViNumber(k125 * 1_000)}.`,
  });

  const opB = randInt(rng, 4, 12);
  const opC = randInt(rng, 3, 7);
  const opA = opB * opC + randInt(rng, 11, 49);
  const opVal = opA - opB * opC;
  pool.push({
    sortKeyNum: opVal,
    sortKeyDen: 1,
    leftDisplay: `${opA} - ${opB} × ${opC}`,
    rightDisplay: String(opVal),
    explainText: `Tính nhân trước: ${opB} × ${opC} = ${opB * opC}; sau đó ${opA} - ${opB * opC} = ${opVal}.`,
    trapTag: 'thu_tu_phep_tinh',
  });

  if (semester !== 'hk1') {
    const dBase = randInt(rng, 11, 29);
    pool.push({
      sortKeyNum: dBase * 100,
      sortKeyDen: 1,
      leftDisplay: `${dBase} × 99 + ${dBase}`,
      rightDisplay: formatViNumber(dBase * 100),
      explainText: `${dBase} × (99 + 1) = ${dBase} × 100 = ${formatViNumber(dBase * 100)}.`,
    });
  }

  // 7. Large number <-> Vietnamese reading
  const bigNums = shuffle(rng, [
    405_000,
    1_020_000,
    305_215,
    2_005_000,
    level === 'truong' ? 50_040 : 12_004_000,
  ]);
  for (let i = 0; i < 2; i++) {
    const bn = bigNums[i];
    const word = capitalizeFirst(numberToVietnameseLarge(bn));
    pool.push({
      sortKeyNum: bn,
      sortKeyDen: 1,
      leftDisplay: formatViNumber(bn),
      rightDisplay: word,
      explainText: `Số ${formatViNumber(bn)} đọc là "${word}".`,
    });
  }

  // Extra clean integer expression backups so we NEVER run short of strictly distinct pairs
  for (let extra = 0; extra < 12; extra++) {
    const val = 500 + extra * 73 + randInt(rng, 1, 20);
    const addPart = randInt(rng, 50, 250);
    pool.push({
      sortKeyNum: val,
      sortKeyDen: 1,
      leftDisplay: `${formatViNumber(val - addPart)} + ${addPart}`,
      rightDisplay: formatViNumber(val),
      explainText: `Tính tổng: ${formatViNumber(val - addPart)} + ${addPart} = ${formatViNumber(val)}.`,
    });
  }

  return shuffle(rng, pool);
}

export function generateMatchingSet4(options: GeneratorOptions): MatchingGameSet {
  const rng = createRng(options.seed);
  const { semester, level } = options;
  const pairCount = level === 'truong' ? 6 : 10;
  const pairPoints =
    pairCount === 6
      ? [16, 16, 16, 16, 16, 20]
      : [10, 10, 10, 10, 10, 10, 10, 10, 10, 10];

  const candidates = buildMatchingCandidatePool4(rng, semester, level);
  const pairs: MatchingPair[] = [];
  const usedDisplays = new Set<string>();

  for (const cand of candidates) {
    if (pairs.length >= pairCount) break;
    if (
      !cand.leftDisplay ||
      !cand.rightDisplay ||
      cand.leftDisplay.trim() === cand.rightDisplay.trim() ||
      usedDisplays.has(cand.leftDisplay) ||
      usedDisplays.has(cand.rightDisplay)
    ) {
      continue;
    }

    const keyProbe = {
      sortKeyNum: cand.sortKeyNum,
      sortKeyDen: cand.sortKeyDen,
      numericValue: cand.sortKeyNum / cand.sortKeyDen,
    };

    // Strict BigInt distinctness across all pairs
    if (pairs.some((existing) => compareExactKey(existing, keyProbe) === 0)) {
      continue;
    }

    const pairId = uid('g4_mp', rng);
    const left: MatchingCard = {
      id: uid('g4_mcL', rng),
      pairId,
      display: cand.leftDisplay,
      subVisual: cand.leftVisual,
      numericValue: keyProbe.numericValue,
      sortKeyNum: cand.sortKeyNum,
      sortKeyDen: cand.sortKeyDen,
    };
    const right: MatchingCard = {
      id: uid('g4_mcR', rng),
      pairId,
      display: cand.rightDisplay,
      subVisual: cand.rightVisual,
      numericValue: keyProbe.numericValue,
      sortKeyNum: cand.sortKeyNum,
      sortKeyDen: cand.sortKeyDen,
    };

    usedDisplays.add(cand.leftDisplay);
    usedDisplays.add(cand.rightDisplay);

    pairs.push({
      pairId,
      numericValue: keyProbe.numericValue,
      sortKeyNum: cand.sortKeyNum,
      sortKeyDen: cand.sortKeyDen,
      left,
      right,
      explainText: cand.explainText,
      trapTag: cand.trapTag,
    });
  }

  const cards = shuffle(
    rng,
    pairs.flatMap((p) => [p.left, p.right]),
  );

  const set: MatchingGameSet = {
    grade: 4,
    pairs,
    cards,
    pairPoints,
    totalPoints: 100,
  };

  const check = validateMatchingSet4(set);
  if (!check.valid) {
    throw new Error(`generateMatchingSet4 failed validation: ${check.errors.join('; ')}`);
  }
  return set;
}

function buildSortingPoolByDimension(
  rng: Rng,
  dimension: 'fraction' | 'number' | 'mass' | 'time' | 'area',
  level: Level,
  semester: Semester,
): Array<Omit<SortingItem, 'id'>> {
  if (dimension === 'fraction') {
    const rawFracs: Array<[number, number]> = [
      [1, 10],
      [1, 8],
      [1, 6],
      [1, 5],
      [1, 4],
      [2, 7],
      [1, 3],
      [3, 8],
      [2, 5],
      [4, 9],
      [1, 2],
      [5, 9],
      [3, 5],
      [5, 8],
      [2, 3],
      [7, 10],
      [3, 4],
      [4, 5],
      [5, 6],
      [7, 8],
      [9, 10],
      [11, 10],
      [5, 4],
      [4, 3],
      [3, 2],
      [7, 4],
    ];
    return rawFracs.map(([num, den]) => {
      // At tinh/quoc_gia, display occasional unsimplified forms (e.g. 2/6) while keeping exact sortKey!
      const useScaled = (level === 'tinh' || level === 'quoc_gia') && rng() < 0.25 && den <= 6;
      const mult = useScaled ? 2 : 1;
      const dNum = num * mult;
      const dDen = den * mult;
      const s = simplify({ num, den });
      return {
        display: `${dNum}/${dDen}`,
        numericValue: s.num / s.den,
        sortKeyNum: s.num,
        sortKeyDen: s.den,
        dimension: 'fraction',
        explainText:
          mult > 1
            ? `Rút gọn ${dNum}/${dDen} = ${formatFrac(s)}.`
            : `Phân số ${formatFrac(s)}.`,
      };
    });
  }

  if (dimension === 'mass') {
    // All sortKeyNum in GRAMS (exact integer!)
    const specs: Array<{ display: string; grams: number; explain: string }> = [
      { display: '250 g', grams: 250, explain: '250 g' },
      { display: '500 g', grams: 500, explain: '500 g' },
      { display: '750 g', grams: 750, explain: '750 g' },
      { display: '1 kg', grams: 1_000, explain: '1 kg = 1 000 g' },
      { display: '1 kg 200 g', grams: 1_200, explain: '1 kg 200 g = 1 200 g' },
      { display: '1 kg 850 g', grams: 1_850, explain: '1 kg 850 g = 1 850 g' },
      { display: '2 kg 50 g', grams: 2_050, explain: '2 kg 50 g = 2 050 g' },
      { display: '3 kg', grams: 3_000, explain: '3 kg = 3 000 g' },
      { display: '5 kg', grams: 5_000, explain: '5 kg = 5 000 g' },
      { display: '1 yến', grams: 10_000, explain: '1 yến = 10 kg = 10 000 g' },
      { display: '1 yến 5 kg', grams: 15_000, explain: '1 yến 5 kg = 15 kg' },
      { display: '2 yến 4 kg', grams: 24_000, explain: '2 yến 4 kg = 24 kg' },
      { display: '4 yến', grams: 40_000, explain: '4 yến = 40 kg' },
      { display: '7 yến 5 kg', grams: 75_000, explain: '7 yến 5 kg = 75 kg' },
      { display: '1 tạ', grams: 100_000, explain: '1 tạ = 100 kg' },
      { display: '1 tạ 3 yến', grams: 130_000, explain: '1 tạ 3 yến = 130 kg' },
      { display: '2 tạ 5 kg', grams: 205_000, explain: '2 tạ 5 kg = 205 kg' },
      { display: '4 tạ', grams: 400_000, explain: '4 tạ = 400 kg' },
      { display: '7 tạ 5 yến', grams: 750_000, explain: '7 tạ 5 yến = 750 kg' },
      { display: '1 tấn', grams: 1_000_000, explain: '1 tấn = 1 000 kg' },
      { display: '1 tấn 2 tạ', grams: 1_200_000, explain: '1 tấn 2 tạ = 1 200 kg' },
      { display: '2 tấn 50 kg', grams: 2_050_000, explain: '2 tấn 50 kg = 2 050 kg' },
    ];
    return specs.map((s) => ({
      display: s.display,
      numericValue: s.grams,
      sortKeyNum: s.grams,
      sortKeyDen: 1,
      dimension: 'mass',
      explainText: s.explain,
    }));
  }

  if (dimension === 'time') {
    // All sortKeyNum in SECONDS (exact integer!)
    const isHk1 = semester === 'hk1';
    const specs: Array<{ display: string; sec: number; explain: string }> = [
      { display: '30 giây', sec: 30, explain: '30 giây' },
      { display: '45 giây', sec: 45, explain: '45 giây' },
      { display: '1 phút', sec: 60, explain: '1 phút = 60 giây' },
      { display: '1 phút 20 giây', sec: 80, explain: '1 phút 20 giây = 80 giây' },
      { display: '2 phút', sec: 120, explain: '2 phút = 120 giây' },
      { display: '2 phút 30 giây', sec: 150, explain: '2 phút 30 giây = 150 giây' },
      { display: '5 phút', sec: 300, explain: '5 phút = 300 giây' },
      { display: '10 phút', sec: 600, explain: '10 phút = 600 giây' },
      isHk1
        ? { display: '15 phút', sec: 900, explain: '15 phút = 900 giây' }
        : { display: '1/4 giờ', sec: 900, explain: '1/4 giờ = 15 phút = 900 giây' },
      isHk1
        ? { display: '20 phút', sec: 1_200, explain: '20 phút = 1 200 giây' }
        : { display: '1/3 giờ', sec: 1_200, explain: '1/3 giờ = 20 phút = 1 200 giây' },
      isHk1
        ? { display: '30 phút', sec: 1_800, explain: '30 phút = 1 800 giây' }
        : { display: '1/2 giờ', sec: 1_800, explain: '1/2 giờ = 30 phút = 1 800 giây' },
      { display: '45 phút', sec: 2_700, explain: '45 phút = 2 700 giây' },
      { display: '1 giờ', sec: 3_600, explain: '1 giờ = 60 phút' },
      { display: '1 giờ 15 phút', sec: 4_500, explain: '1 giờ 15 phút = 75 phút' },
      { display: '1 giờ 40 phút', sec: 6_000, explain: '1 giờ 40 phút = 100 phút' },
      { display: '2 giờ', sec: 7_200, explain: '2 giờ = 120 phút' },
      { display: '3 giờ 10 phút', sec: 11_400, explain: '3 giờ 10 phút = 190 phút' },
      isHk1
        ? { display: '6 giờ', sec: 21_600, explain: '6 giờ = 360 phút' }
        : { display: '1/4 ngày', sec: 21_600, explain: '1/4 ngày = 6 giờ' },
      isHk1
        ? { display: '12 giờ', sec: 43_200, explain: '12 giờ = 720 phút' }
        : { display: '1/2 ngày', sec: 43_200, explain: '1/2 ngày = 12 giờ' },
      { display: '1 ngày', sec: 86_400, explain: '1 ngày = 24 giờ' },
      { display: '1 ngày 6 giờ', sec: 108_000, explain: '1 ngày 6 giờ = 30 giờ' },
    ];
    return specs.map((s) => ({
      display: s.display,
      numericValue: s.sec,
      sortKeyNum: s.sec,
      sortKeyDen: 1,
      dimension: 'time',
      explainText: s.explain,
    }));
  }

  if (dimension === 'area') {
    // All sortKeyNum in mm² (exact integer! 1 cm² = 100 mm², 1 dm² = 10 000 mm², 1 m² = 1 000 000 mm²)
    const specs: Array<{ display: string; mm2: number; explain: string }> = [
      { display: '80 mm²', mm2: 80, explain: '80 mm²' },
      { display: '2 cm²', mm2: 200, explain: '2 cm² = 200 mm²' },
      { display: '5 cm² 40 mm²', mm2: 540, explain: '5 cm² 40 mm² = 540 mm²' },
      { display: '12 cm²', mm2: 1_200, explain: '12 cm² = 1 200 mm²' },
      { display: '35 cm²', mm2: 3_500, explain: '35 cm² = 3 500 mm²' },
      { display: '80 cm²', mm2: 8_000, explain: '80 cm² = 8 000 mm²' },
      { display: '1 dm²', mm2: 10_000, explain: '1 dm² = 100 cm²' },
      { display: '1 dm² 5 cm²', mm2: 10_500, explain: '1 dm² 5 cm² = 105 cm²' },
      { display: '1 dm² 45 cm²', mm2: 14_500, explain: '1 dm² 45 cm² = 145 cm²' },
      { display: '2 dm²', mm2: 20_000, explain: '2 dm² = 200 cm²' },
      { display: '3 dm² 8 cm²', mm2: 30_800, explain: '3 dm² 8 cm² = 308 cm²' },
      { display: '5 dm²', mm2: 50_000, explain: '5 dm² = 500 cm²' },
      { display: '9 dm² 20 cm²', mm2: 92_000, explain: '9 dm² 20 cm² = 920 cm²' },
      { display: '25 dm²', mm2: 250_000, explain: '25 dm²' },
      { display: '60 dm²', mm2: 600_000, explain: '60 dm²' },
      { display: '1 m²', mm2: 1_000_000, explain: '1 m² = 100 dm²' },
      { display: '1 m² 5 dm²', mm2: 1_050_000, explain: '1 m² 5 dm² = 105 dm²' },
      { display: '1 m² 30 dm²', mm2: 1_300_000, explain: '1 m² 30 dm² = 130 dm²' },
      { display: '2 m²', mm2: 2_000_000, explain: '2 m² = 200 dm²' },
      { display: '3 m² 4 dm²', mm2: 3_040_000, explain: '3 m² 4 dm² = 304 dm²' },
    ];
    return specs.map((s) => ({
      display: s.display,
      numericValue: s.mm2,
      sortKeyNum: s.mm2,
      sortKeyDen: 1,
      dimension: 'area',
      explainText: s.explain,
    }));
  }

  // 'number': large numbers & arithmetic expressions
  const baseVals = new Set<number>();
  const scale = level === 'truong' ? 1_000 : level === 'huyen' ? 10_000 : 100_000;
  while (baseVals.size < 22) {
    const v = randInt(rng, 2, 95) * Math.floor(scale / 10) + randInt(rng, 10, 950);
    baseVals.add(v);
  }
  const arr = Array.from(baseVals);
  return arr.map((v, idx) => {
    if (idx % 3 === 1) {
      const b = randInt(rng, 20, Math.min(400, Math.floor(v / 2)));
      const a = v - b;
      return {
        display: `${formatViNumber(a)} + ${formatViNumber(b)}`,
        numericValue: v,
        sortKeyNum: v,
        sortKeyDen: 1,
        dimension: 'number',
        explainText: `${formatViNumber(a)} + ${formatViNumber(b)} = ${formatViNumber(v)}.`,
      };
    }
    if (idx % 3 === 2) {
      const b = randInt(rng, 15, 300);
      const a = v + b;
      return {
        display: `${formatViNumber(a)} - ${formatViNumber(b)}`,
        numericValue: v,
        sortKeyNum: v,
        sortKeyDen: 1,
        dimension: 'number',
        explainText: `${formatViNumber(a)} - ${formatViNumber(b)} = ${formatViNumber(v)}.`,
      };
    }
    return {
      display: formatViNumber(v),
      numericValue: v,
      sortKeyNum: v,
      sortKeyDen: 1,
      dimension: 'number',
      explainText: `Giá trị là ${formatViNumber(v)}.`,
    };
  });
}

export function generateSortingGrid4(options: GeneratorOptions): SortingGameSet {
  const rng = createRng(options.seed);
  const { semester, level } = options;

  const itemCount = level === 'truong' ? 9 : level === 'quoc_gia' ? 16 : 12;
  const gridCols: 3 | 4 = itemCount === 9 ? 3 : 4;
  const direction: 'asc' | 'desc' = rng() < 0.5 ? 'asc' : 'desc';

  const dimensions: Array<'fraction' | 'number' | 'mass' | 'time' | 'area'> =
    semester === 'hk1'
      ? ['number', 'mass', 'time']
      : ['fraction', 'number', 'mass', 'time', 'area'];
  const chosenDimension = pick(rng, dimensions);

  const pool = shuffle(rng, buildSortingPoolByDimension(rng, chosenDimension, level, semester));
  const selected: SortingItem[] = [];
  const usedDisplays = new Set<string>();

  for (const cand of pool) {
    if (selected.length >= itemCount) break;
    if (usedDisplays.has(cand.display)) continue;
    if (selected.some((existing) => compareExactKey(existing, cand) === 0)) continue;
    usedDisplays.add(cand.display);
    selected.push({
      id: uid('g4_sort', rng),
      ...cand,
    });
  }

  const set: SortingGameSet = {
    grade: 4,
    direction,
    items: shuffle(rng, selected),
    gridCols,
    highlightDirection: options.highlightKeywords !== false,
    totalPoints: 100,
  };

  const check = validateSortingSet4(set);
  if (!check.valid) {
    throw new Error(`generateSortingGrid4 failed validation: ${check.errors.join('; ')}`);
  }
  return set;
}

export function generateAdventureSet4(options: GeneratorOptions): Question[] {
  const rng = createRng(options.seed);
  const topics: TopicId[] =
    options.semester === 'hk1'
      ? [1, 2, 4, 5, 6, 7, 1, 2, 6, 8]
      : [1, 2, 3, 4, 5, 6, 7, 3, 5, 8];

  return topics.map((topic) =>
    generateTopicQuestion4Internal(topic, options, rng, 'multiple_choice'),
  );
}

export function generateTreasureSet4(options: GeneratorOptions): Question[] {
  const rng = createRng(options.seed);
  const plan: Array<{ topic: TopicId; force: ForceAnswerType4 }> =
    options.semester === 'hk1'
      ? [
          { topic: 1, force: 'number_input' },
          { topic: 2, force: 'number_input' },
          { topic: 4, force: 'number_with_unit' },
          { topic: 5, force: 'number_with_unit' },
          { topic: 6, force: 'number_with_unit' },
          { topic: 7, force: 'number_input' },
          { topic: 2, force: 'number_with_unit' },
          { topic: 4, force: 'number_with_unit' },
          { topic: 6, force: 'number_input' },
          { topic: 8, force: 'any_input' },
        ]
      : [
          { topic: 1, force: 'number_input' },
          { topic: 2, force: 'number_input' },
          { topic: 3, force: 'fraction' },
          { topic: 4, force: 'number_with_unit' },
          { topic: 5, force: 'number_with_unit' },
          { topic: 6, force: 'number_with_unit' },
          { topic: 3, force: 'fraction' },
          { topic: 7, force: 'number_input' },
          { topic: 5, force: 'number_with_unit' },
          { topic: 8, force: 'any_input' },
        ];

  return plan.map((slot) =>
    generateTopicQuestion4Internal(slot.topic, options, rng, slot.force),
  );
}

export function generateMixedFinalSet4(options: GeneratorOptions): Question[] {
  const rng = createRng(options.seed);
  const mcTopics: TopicId[] =
    options.semester === 'hk1' ? [1, 4, 5, 7, 8] : [1, 3, 4, 5, 8];
  const inputPlan: Array<{ topic: TopicId; force: ForceAnswerType4 }> =
    options.semester === 'hk1'
      ? [
          { topic: 2, force: 'number_input' },
          { topic: 4, force: 'number_with_unit' },
          { topic: 5, force: 'number_with_unit' },
          { topic: 6, force: 'number_with_unit' },
          { topic: 7, force: 'number_input' },
        ]
      : [
          { topic: 2, force: 'number_input' },
          { topic: 3, force: 'fraction' },
          { topic: 4, force: 'number_with_unit' },
          { topic: 6, force: 'number_with_unit' },
          { topic: 7, force: 'number_input' },
        ];

  const mcQuestions = mcTopics.map((t) =>
    generateTopicQuestion4Internal(t, options, rng, 'multiple_choice'),
  );
  const inputQuestions = inputPlan.map((slot) =>
    generateTopicQuestion4Internal(slot.topic, options, rng, slot.force),
  );

  const result: Question[] = [];
  for (let i = 0; i < 5; i++) {
    result.push(mcQuestions[i]);
    result.push(inputQuestions[i]);
  }
  return result;
}

export function generatePracticeSet4(options: GeneratorOptions & { count: number }): Question[] {
  const rng = createRng(options.seed);
  const count = Math.max(1, options.count || 10);
  const defaultTopics: TopicId[] =
    options.semester === 'hk1' ? [1, 2, 4, 5, 6, 7, 8] : [1, 2, 3, 4, 5, 6, 7, 8];

  const questions: Question[] = [];
  for (let i = 0; i < count; i++) {
    const topic = options.topic ?? defaultTopics[i % defaultTopics.length];
    questions.push(generateTopicQuestion4Internal(topic, options, rng));
  }
  return questions;
}

export function generateWorksheet4(
  config: WorksheetConfig,
  allowDivisibilityRules = true,
): Question[] {
  const rng = createRng();
  const count = Math.max(1, config.questionCount);
  const rawTopics: TopicId[] =
    config.topics.length > 0
      ? config.topics
      : config.semester === 'hk1'
        ? [1, 2, 4, 5, 6, 7, 8]
        : [1, 2, 3, 4, 5, 6, 7, 8];
  const filteredTopics =
    config.semester === 'hk1' ? rawTopics.filter((t) => t !== 3) : rawTopics;
  const topics: TopicId[] =
    filteredTopics.length > 0 ? filteredTopics : [1, 2, 4, 5, 6, 7, 8];

  const genOpts: GeneratorOptions = {
    grade: 4,
    semester: config.semester,
    level: config.level,
    allowDivisibilityRules,
    highlightKeywords: true,
  };

  const questions: Question[] = [];
  for (let i = 0; i < count; i++) {
    const topic = topics[i % topics.length];
    let q = generateTopicQuestion4Internal(topic, genOpts, rng);
    if (!config.includeVisuals && q.visualPayload) {
      for (let retry = 0; retry < 6; retry++) {
        const cand = generateTopicQuestion4Internal(topic, genOpts, rng);
        if (!cand.visualPayload) {
          q = cand;
          break;
        }
      }
    }
    questions.push(q);
  }
  return questions;
}

const VISUAL_PLACEHOLDER_RE = /^(Hình\s+(phân số|góc)|Đếm hình)\s*\(\d+\)$/i;

interface ParsedOptionKey4 {
  dim: 'fraction' | 'mass' | 'time' | 'area' | 'century' | 'angle' | 'number';
  sortKeyNum: number;
  sortKeyDen: number;
  numericValue: number;
}

function parseRomanCentury(roman: string): number | null {
  const map: Record<string, number> = { I: 1, V: 5, X: 10 };
  let total = 0;
  for (let i = 0; i < roman.length; i++) {
    const cur = map[roman[i]];
    const next = map[roman[i + 1]] ?? 0;
    if (!cur) return null;
    total += cur < next ? -cur : cur;
  }
  return total > 0 ? total : null;
}

function parseCompoundUnit(text: string, table: Record<string, number>): number | null {
  const re = /(\d+(?:\s+\d{3})*)\s*(tấn|tạ|yến|kg|g|ngày|giờ|phút|giây|m²|dm²|cm²|mm²)(?=$|\s)/gi;
  let total = 0;
  let matched = 0;
  let consumed = '';
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const unit = m[2].toLowerCase();
    const mult = table[unit];
    if (mult === undefined) return null;
    const val = Number(normalizeNumericInput(m[1]));
    if (!Number.isFinite(val)) return null;
    total += val * mult;
    matched++;
    consumed += m[0];
  }
  if (matched === 0) return null;
  if (consumed.replace(/\s+/g, '') !== text.replace(/\s+/g, '')) return null;
  return total;
}

function parseExactOptionKey4(display: string): ParsedOptionKey4 | null {
  const trimmed = display.trim();
  if (!trimmed) return null;

  if (trimmed.startsWith('Thế kỉ ')) {
    const c = parseRomanCentury(trimmed.slice('Thế kỉ '.length).trim());
    if (c !== null) return { dim: 'century', sortKeyNum: c, sortKeyDen: 1, numericValue: c };
  }

  const angleMatch = trimmed.match(/\((\d+)°\)/);
  if (angleMatch && trimmed.startsWith('Góc ')) {
    const deg = Number(angleMatch[1]);
    return { dim: 'angle', sortKeyNum: deg, sortKeyDen: 1, numericValue: deg };
  }

  if (/^\d+\s*\/\s*\d+$/.test(trimmed)) {
    const parsed = parseFractionInput(trimmed);
    if (parsed.ok && parsed.fraction) {
      const s = simplify(parsed.fraction);
      return {
        dim: 'fraction',
        sortKeyNum: s.num,
        sortKeyDen: s.den,
        numericValue: s.num / s.den,
      };
    }
  }

  const massGrams = parseCompoundUnit(trimmed, {
    tấn: 1_000_000,
    tạ: 100_000,
    yến: 10_000,
    kg: 1_000,
    g: 1,
  });
  if (massGrams !== null) {
    return { dim: 'mass', sortKeyNum: massGrams, sortKeyDen: 1, numericValue: massGrams };
  }

  const timeSec = parseCompoundUnit(trimmed, {
    ngày: 86_400,
    giờ: 3_600,
    phút: 60,
    giây: 1,
  });
  if (timeSec !== null) {
    return { dim: 'time', sortKeyNum: timeSec, sortKeyDen: 1, numericValue: timeSec };
  }

  const areaMm2 = parseCompoundUnit(trimmed, {
    'm²': 1_000_000,
    'dm²': 10_000,
    'cm²': 100,
    'mm²': 1,
  });
  if (areaMm2 !== null) {
    return { dim: 'area', sortKeyNum: areaMm2, sortKeyDen: 1, numericValue: areaMm2 };
  }

  const normNum = normalizeNumericInput(trimmed);
  if (/^\d+$/.test(normNum)) {
    const n = Number(normNum);
    if (Number.isSafeInteger(n)) {
      return { dim: 'number', sortKeyNum: n, sortKeyDen: 1, numericValue: n };
    }
  }

  return null;
}

function areOptionsEquivalent4(a: string, b: string): boolean {
  if (a.trim() === b.trim()) return true;
  const ka = parseExactOptionKey4(a);
  const kb = parseExactOptionKey4(b);
  if (!ka || !kb) return false;
  const compatible =
    ka.dim === kb.dim ||
    (ka.dim === 'fraction' && kb.dim === 'number') ||
    (ka.dim === 'number' && kb.dim === 'fraction');
  if (!compatible) return false;
  return compareExactKey(ka, kb) === 0;
}

export function createMistakeQuestionFromPair4(
  pair: MatchingPair,
  wrongCardDisplay: string,
  semester: Semester,
  level: Level,
): Question {
  const rng = createRng();
  const visualPayload = pair.left.subVisual ?? pair.right.subVisual;
  const promptCard = pair.left;
  const targetCard = pair.right;
  const correct = targetCard.display;

  const isVisualPlaceholder = (s: string) => VISUAL_PLACEHOLDER_RE.test(s.trim());
  const cleanWrong =
    wrongCardDisplay &&
    !isVisualPlaceholder(wrongCardDisplay) &&
    !areOptionsEquivalent4(wrongCardDisplay, correct) &&
    !areOptionsEquivalent4(wrongCardDisplay, promptCard.display)
      ? wrongCardDisplay.trim()
      : '';

  const rawDistractors: string[] = [];
  if (cleanWrong) {
    rawDistractors.push(cleanWrong);
  }

  const isReadingWords =
    !correct.startsWith('Thế kỉ ') &&
    !correct.includes('Góc ') &&
    !/^\d+\/\d+$/.test(correct) &&
    !/\d/.test(correct);

  // Generate style-matched distractors so we always have 4 unique, mathematically distinct options
  let options: string[];
  if (/^\d+\/\d+$/.test(correct)) {
    const [n, d] = correct.split('/').map(Number);
    const preferred: Fraction[] = [];
    if (cleanWrong && /^\d+\/\d+$/.test(cleanWrong)) {
      const [wn, wd] = cleanWrong.split('/').map(Number);
      preferred.push({ num: wn, den: wd });
    }
    preferred.push(
      { num: n + 1, den: d },
      { num: Math.max(1, n), den: d + 1 },
      { num: Math.max(1, d - n), den: d + 1 },
      { num: n + 2, den: d + 1 },
    );
    options = buildFractionOptions4(rng, simplify({ num: n, den: d }), preferred, true);
  } else {
    if (correct.startsWith('Thế kỉ ')) {
      const baseC = Math.round(pair.sortKeyNum ?? pair.numericValue);
      rawDistractors.push(
        `Thế kỉ ${toRomanCentury(baseC + 1)}`,
        `Thế kỉ ${toRomanCentury(Math.max(1, baseC - 1))}`,
        `Thế kỉ ${toRomanCentury(baseC + 2)}`,
        `Thế kỉ ${toRomanCentury(Math.max(1, baseC - 2))}`,
      );
    } else if (correct.includes('Góc ')) {
      rawDistractors.push('Góc nhọn (45°)', 'Góc vuông (90°)', 'Góc tù (120°)', 'Góc bẹt (180°)');
    } else if (isReadingWords) {
      const baseVal = Math.max(1_000, Math.round(pair.sortKeyNum ?? pair.numericValue));
      const deltas = shuffle(rng, [1_000, -1_000, 10_000, -10_000, 100, -100, 100_000]);
      for (const delta of deltas) {
        const cand = baseVal + delta;
        if (cand >= 1_000 && cand <= 999_999_999) {
          rawDistractors.push(capitalizeFirst(numberToVietnameseLarge(cand)));
        }
      }
    } else {
      const unitMatch = correct.match(/\s+(kg|g|phút|giây|dm²|cm²|m²|mm²|giờ|tạ|tấn)$/);
      const unitSuffix = unitMatch ? ` ${unitMatch[1]}` : '';
      const numVal = Math.max(1, Math.round(pair.sortKeyNum ?? pair.numericValue));
      const step = numVal >= 10_000 ? 1_000 : numVal >= 1_000 ? 100 : numVal >= 100 ? 10 : 1;
      rawDistractors.push(
        `${formatViNumber(numVal + step)}${unitSuffix}`,
        `${formatViNumber(Math.max(1, numVal - step))}${unitSuffix}`,
        `${formatViNumber(numVal + step * 2)}${unitSuffix}`,
        `${formatViNumber(numVal + step * 3)}${unitSuffix}`,
      );
    }

    const deduped: string[] = [correct];
    const fallbackPool = [
      `${formatViNumber(Math.round(pair.numericValue) + 11)}`,
      `${formatViNumber(Math.round(pair.numericValue) + 23)}`,
      `${formatViNumber(Math.round(pair.numericValue) + 37)}`,
    ];
    for (const cand of [...rawDistractors, ...fallbackPool]) {
      if (deduped.length >= 4) break;
      if (!cand || !cand.trim() || isVisualPlaceholder(cand)) continue;
      if (deduped.every((existing) => !areOptionsEquivalent4(existing, cand))) {
        deduped.push(cand);
      }
    }
    options = shuffle(rng, deduped);
  }

  const promptText = promptCard.subVisual
    ? 'Quan sát hình bên dưới và chọn đáp án có giá trị TƯƠNG ĐƯƠNG:'
    : `Chọn đáp án có giá trị BẰNG với "${promptCard.display}":`;
  const promptRef = promptCard.subVisual ? 'hình bên trên' : `"${promptCard.display}"`;

  return {
    id: uid('g4_msq_pair', rng),
    grade: 4,
    topic: 2,
    semester,
    level,
    promptText,
    highlightKeywords: kw4({ semester, level, highlightKeywords: true }, ['BẰNG', 'TƯƠNG ĐƯƠNG']),
    visualPayload,
    answerType: 'multiple_choice',
    correctAnswer: correct,
    options,
    trapTag: pair.trapTag,
    kidExplanationSteps: [
      pair.explainText,
      `Đáp án chính xác ghép cặp với ${promptRef} là "${correct}".`,
      cleanWrong
        ? `Lưu ý: "${cleanWrong}" không khớp giá trị với thẻ này.`
        : 'Hãy kiểm tra kỹ đơn vị hoặc rút gọn trước khi ghép cặp.',
    ],
    hintText: 'Đổi về cùng đơn vị hoặc tính giá trị rút gọn trước khi chọn cặp tương ứng.',
  };
}

export function createMistakeQuestionFromSorting4(
  expectedItem: SortingItem,
  clickedItem: SortingItem,
  direction: 'asc' | 'desc',
  semester: Semester,
  level: Level,
): Question {
  const rng = createRng();
  const dirLabel = direction === 'asc' ? 'TĂNG DẦN (từ bé đến lớn)' : 'GIẢM DẦN (từ lớn đến bé)';
  const correctDisplay = expectedItem.display;
  const dim = expectedItem.dimension ?? 'number';

  // Build 3 extra strictly worse distractors so expectedItem is uniquely first among 4 options
  const distractors: string[] = [];
  if (clickedItem.display && clickedItem.display !== correctDisplay) {
    distractors.push(clickedItem.display);
  }

  const baseNum = expectedItem.sortKeyNum ?? Math.round(expectedItem.numericValue);
  const baseDen = expectedItem.sortKeyDen ?? 1;

  if (dim === 'fraction') {
    if (direction === 'asc') {
      distractors.push(
        `${baseNum + baseDen}/${baseDen}`,
        `${baseNum + 2 * baseDen}/${baseDen}`,
        `${baseNum + 3 * baseDen}/${baseDen}`,
        `${baseNum + 4 * baseDen}/${baseDen}`,
      );
    } else {
      distractors.push(
        `1/${baseDen + 20}`,
        `1/${baseDen + 30}`,
        `1/${baseDen + 40}`,
        `1/${baseDen + 50}`,
      );
    }
  } else if (dim === 'mass') {
    if (direction === 'asc') {
      distractors.push('5 tấn', '8 tấn', '12 tấn', '15 tấn');
    } else {
      distractors.push('10 g', '20 g', '50 g', '100 g');
    }
  } else if (dim === 'time') {
    if (direction === 'asc') {
      distractors.push('3 ngày', '5 ngày', '7 ngày', '10 ngày');
    } else {
      distractors.push('5 giây', '10 giây', '15 giây', '20 giây');
    }
  } else if (dim === 'area') {
    if (direction === 'asc') {
      distractors.push('10 m²', '15 m²', '20 m²', '25 m²');
    } else {
      distractors.push('5 mm²', '10 mm²', '20 mm²', '40 mm²');
    }
  } else {
    const step = Math.max(100, Math.floor(Math.abs(baseNum) / 4) || 100);
    if (direction === 'asc') {
      distractors.push(
        formatViNumber(baseNum + step),
        formatViNumber(baseNum + step * 2),
        formatViNumber(baseNum + step * 3),
        formatViNumber(baseNum + step * 4),
      );
    } else {
      distractors.push(
        formatViNumber(Math.max(1, Math.floor(baseNum / 2))),
        formatViNumber(Math.max(2, Math.floor(baseNum / 3))),
        formatViNumber(Math.max(3, Math.floor(baseNum / 4))),
        formatViNumber(Math.max(4, Math.floor(baseNum / 5))),
      );
    }
  }

  const options = buildStringOptions4(rng, correctDisplay, distractors, [
    formatViNumber(baseNum + 99_991),
    formatViNumber(baseNum + 99_992),
    formatViNumber(baseNum + 99_993),
  ]);

  const topic: TopicId =
    dim === 'fraction'
      ? 3
      : dim === 'mass' || dim === 'time' || dim === 'area'
        ? 5
        : 1;

  return {
    id: uid('g4_msq_sort', rng),
    grade: 4,
    topic,
    semester,
    level,
    promptText: `Khi sắp xếp theo thứ tự ${dirLabel}, trong 4 giá trị dưới đây, giá trị nào cần chọn ĐẦU TIÊN?`,
    highlightKeywords: kw4({ semester, level, highlightKeywords: true }, [
      direction === 'asc' ? 'TĂNG DẦN' : 'GIẢM DẦN',
      'ĐẦU TIÊN',
    ]),
    answerType: 'multiple_choice',
    correctAnswer: correctDisplay,
    options,
    trapTag: 'nham_tang_giam',
    kidExplanationSteps: [
      `Giá trị cần chọn đầu tiên là "${expectedItem.display}" (${expectedItem.explainText}).`,
      `Ô bạn đã bấm nhầm là "${clickedItem.display}" (${clickedItem.explainText}).`,
      direction === 'asc'
        ? `Khi xếp TĂNG DẦN phải chọn giá trị BÉ nhất trước nên "${expectedItem.display}" đứng trước "${clickedItem.display}".`
        : `Khi xếp GIẢM DẦN phải chọn giá trị LỚN nhất trước nên "${expectedItem.display}" đứng trước "${clickedItem.display}".`,
    ],
    hintText:
      direction === 'asc'
        ? 'TĂNG DẦN là từ BÉ đến LỚN — đổi về cùng đơn vị (hoặc quy đồng) rồi chọn giá trị nhỏ nhất.'
        : 'GIẢM DẦN là từ LỚN đến BÉ — đổi về cùng đơn vị (hoặc quy đồng) rồi chọn giá trị lớn nhất.',
  };
}
