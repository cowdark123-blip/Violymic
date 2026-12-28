import type { ValidationResult } from '../../contracts';
import type {
  MatchingGameSet,
  Question,
  SortingGameSet,
  VisualPayload,
} from '../../types';
import {
  compareExactKey,
  formatFrac,
  isSimplified,
  parseFractionInput,
} from '../../utils/fraction';
import { normalizeNumericInput } from '../vietnameseNumbers';

const BAD_TOKEN_RE = /\b(NaN|undefined|null)\b/;
const DIVISIBILITY_PROMPT_RE = /chia\s+hết\s+cho|dấu\s+hiệu\s+chia\s+hết/i;
const UNINTERPOLATED_TEMPLATE_RE = /\$\{|\}/;
const DUPLICATE_UNIT_RE =
  /(?:^|[\s(])(cm²|dm²|m²|mm²|cm|kg|g|yến|tạ|tấn|giờ|phút|giây)\s+\1(?=$|[\s.,!?:;)])/iu;
const NEGATIVE_STEP_RE = /=\s*-\d+/;
const RAW_MUL_OPERATOR_RE = /\d\s*\*\s*\d/;
const NON_FRACTION_DIV_RE = /\)\s*\/\s*\(|\d+\s+\/\s+\d+/;

function scanTextQuality4(label: string, text: string, errors: string[]): void {
  if (UNINTERPOLATED_TEMPLATE_RE.test(text)) {
    errors.push(`${label} contains uninterpolated template marker: "${text}"`);
  }
  if (DUPLICATE_UNIT_RE.test(text)) {
    errors.push(`${label} contains adjacent duplicate unit: "${text}"`);
  }
  if (NEGATIVE_STEP_RE.test(text)) {
    errors.push(`${label} contains negative arithmetic step: "${text}"`);
  }
  if (RAW_MUL_OPERATOR_RE.test(text)) {
    errors.push(`${label} uses '*' instead of '×': "${text}"`);
  }
  if (NON_FRACTION_DIV_RE.test(text)) {
    errors.push(`${label} uses non-fraction division '/': "${text}"`);
  }
}

function validateVisualPayload4(
  payload: VisualPayload,
  q: Question,
  isPrimary: boolean,
): string[] {
  const errors: string[] = [];

  switch (payload.kind) {
    case 'fraction_model': {
      if (!Array.isArray(payload.items) || payload.items.length === 0) {
        errors.push('fraction_model: items cannot be empty');
        break;
      }
      for (let i = 0; i < payload.items.length; i++) {
        const it = payload.items[i];
        if (!Number.isInteger(it.den) || it.den <= 0) {
          errors.push(`fraction_model: item ${i} invalid den=${it.den}`);
        }
        if (!Number.isInteger(it.num) || it.num < 0 || it.num > it.den) {
          errors.push(`fraction_model: item ${i} invalid num=${it.num} for den=${it.den}`);
        }
      }
      break;
    }

    case 'protractor_angle': {
      if (
        !Number.isFinite(payload.degrees) ||
        payload.degrees < 10 ||
        payload.degrees > 180
      ) {
        errors.push(`protractor_angle: degrees out of range (${payload.degrees})`);
      }
      if (
        !Number.isFinite(payload.baseRotation) ||
        payload.baseRotation < 0 ||
        payload.baseRotation > 360
      ) {
        errors.push(`protractor_angle: baseRotation out of range (${payload.baseRotation})`);
      }
      if (!payload.vertexLabel || !payload.ray1Label || !payload.ray2Label) {
        errors.push('protractor_angle: missing vertex or ray labels');
      }
      break;
    }

    case 'bar_chart': {
      if (!payload.title || !payload.unit) {
        errors.push('bar_chart: missing title or unit');
      }
      if (!Array.isArray(payload.bars) || payload.bars.length < 3) {
        errors.push('bar_chart: must have at least 3 bars');
      } else {
        for (const bar of payload.bars) {
          if (!bar.label || !Number.isFinite(bar.value) || bar.value < 0) {
            errors.push(`bar_chart: invalid bar (${bar.label}: ${bar.value})`);
          }
        }
      }
      break;
    }

    case 'rect_composite': {
      if (!payload.unit) {
        errors.push('rect_composite: missing unit');
      }
      if (payload.shape === 'l_shape') {
        const { totalW, totalH, cutW, cutH } = payload;
        if (
          typeof totalW !== 'number' ||
          typeof totalH !== 'number' ||
          typeof cutW !== 'number' ||
          typeof cutH !== 'number' ||
          !Number.isInteger(totalW) ||
          !Number.isInteger(totalH) ||
          !Number.isInteger(cutW) ||
          !Number.isInteger(cutH) ||
          cutW <= 0 ||
          cutH <= 0 ||
          totalW <= cutW ||
          totalH <= cutH
        ) {
          errors.push(
            `rect_composite(l_shape): invalid dimensions totalW=${totalW}, totalH=${totalH}, cutW=${cutW}, cutH=${cutH}`,
          );
        } else if (isPrimary) {
          const expectedArea = totalW * totalH - cutW * cutH;
          const expectedPerimeter = 2 * (totalW + totalH);
          const numericStr = normalizeNumericInput(q.correctAnswer).replace(/[^\d]/g, '');
          const numericAns = Number(numericStr);
          const asksArea = /diện\s+tích/i.test(q.promptText);
          const asksPerimeter = /chu\s+vi/i.test(q.promptText);
          if (asksArea && !asksPerimeter && numericAns !== expectedArea) {
            errors.push(
              `rect_composite(l_shape): area ${expectedArea} !== correctAnswer ${q.correctAnswer}`,
            );
          } else if (asksPerimeter && !asksArea && numericAns !== expectedPerimeter) {
            errors.push(
              `rect_composite(l_shape): perimeter ${expectedPerimeter} !== correctAnswer ${q.correctAnswer}`,
            );
          }
        }
      } else if (payload.shape === 'rhombus') {
        const { diag1, diag2 } = payload;
        if (
          typeof diag1 !== 'number' ||
          typeof diag2 !== 'number' ||
          diag1 <= 0 ||
          diag2 <= 0 ||
          (diag1 * diag2) % 2 !== 0
        ) {
          errors.push(`rect_composite(rhombus): invalid diagonals ${diag1}, ${diag2}`);
        }
      } else if (payload.shape === 'parallelogram') {
        if (
          typeof payload.width !== 'number' ||
          typeof payload.height !== 'number' ||
          payload.width <= 0 ||
          payload.height <= 0
        ) {
          errors.push(
            `rect_composite(parallelogram): invalid width=${payload.width}, height=${payload.height}`,
          );
        }
      } else if (payload.shape === 'rectangle') {
        if (
          typeof payload.width !== 'number' ||
          typeof payload.height !== 'number' ||
          payload.width <= 0 ||
          payload.height <= 0
        ) {
          errors.push(
            `rect_composite(rectangle): invalid width=${payload.width}, height=${payload.height}`,
          );
        }
      } else if (payload.shape === 'square') {
        if (typeof payload.width !== 'number' || payload.width <= 0) {
          errors.push(`rect_composite(square): invalid side=${payload.width}`);
        }
      }
      break;
    }

    case 'parallel_perp': {
      if (!Array.isArray(payload.vertices) || payload.vertices.length < 3) {
        errors.push('parallel_perp: must have at least 3 vertices');
        break;
      }
      const vertexIds = new Set(payload.vertices.map((v) => v.id));
      if (!Array.isArray(payload.edges) || payload.edges.length < 3) {
        errors.push('parallel_perp: must have at least 3 edges');
      } else {
        for (const [a, b] of payload.edges) {
          if (!vertexIds.has(a) || !vertexIds.has(b)) {
            errors.push(`parallel_perp: edge (${a}, ${b}) references unknown vertex`);
          }
        }
      }
      break;
    }

    case 'geometry_count': {
      if (payload.variant === 'grid_squares' || payload.variant === 'grid_rectangles') {
        if (
          !payload.rows ||
          !payload.cols ||
          payload.rows < 2 ||
          payload.rows > 4 ||
          payload.cols < 2 ||
          payload.cols > 4
        ) {
          errors.push(`geometry_count: invalid grid size ${payload.rows}x${payload.cols}`);
        }
      }
      break;
    }

    default:
      break;
  }

  return errors;
}

export function validateQuestion4(
  q: Question,
  opts?: { allowDivisibilityRules?: boolean },
): ValidationResult {
  const errors: string[] = [];

  if (!q || typeof q !== 'object') {
    return { valid: false, errors: ['Question is null or not an object'] };
  }
  if (q.grade !== 4) {
    errors.push(`Expected q.grade === 4, got ${String(q.grade)}`);
  }
  if (!q.id || typeof q.id !== 'string') {
    errors.push('Missing question id');
  }
  if (!q.promptText || typeof q.promptText !== 'string' || q.promptText.trim().length === 0) {
    errors.push('Empty promptText');
  } else {
    if (BAD_TOKEN_RE.test(q.promptText)) {
      errors.push(`promptText contains invalid token: ${q.promptText}`);
    }
    scanTextQuality4('promptText', q.promptText, errors);
  }

  if (typeof q.correctAnswer !== 'string' || q.correctAnswer.trim().length === 0) {
    errors.push('Empty correctAnswer');
  } else if (BAD_TOKEN_RE.test(q.correctAnswer)) {
    errors.push(`correctAnswer contains invalid token: ${q.correctAnswer}`);
  }

  if (!q.hintText || typeof q.hintText !== 'string' || q.hintText.trim().length === 0 || BAD_TOKEN_RE.test(q.hintText)) {
    errors.push('Invalid or empty hintText');
  } else {
    scanTextQuality4('hintText', q.hintText, errors);
  }

  if (!Array.isArray(q.kidExplanationSteps) || q.kidExplanationSteps.length === 0) {
    errors.push('kidExplanationSteps must be a non-empty array');
  } else {
    for (let i = 0; i < q.kidExplanationSteps.length; i++) {
      const step = q.kidExplanationSteps[i];
      if (!step || typeof step !== 'string' || step.trim().length === 0 || BAD_TOKEN_RE.test(step)) {
        errors.push(`Invalid explanation step ${i}`);
      } else {
        scanTextQuality4(`kidExplanationSteps[${i}]`, step, errors);
      }
    }
  }

  if (!Array.isArray(q.highlightKeywords)) {
    errors.push('highlightKeywords must be an array');
  }

  if (opts?.allowDivisibilityRules === false) {
    if (q.trapTag === 'dau_hieu_chia_het') {
      errors.push('Divisibility rules disabled (allowDivisibilityRules=false) but trapTag is dau_hieu_chia_het');
    }
    if (q.promptText && DIVISIBILITY_PROMPT_RE.test(q.promptText)) {
      errors.push(`Divisibility rules disabled (allowDivisibilityRules=false) but prompt mentions divisibility: ${q.promptText}`);
    }
  }

  if (q.answerType === 'multiple_choice') {
    if (!Array.isArray(q.options) || q.options.length !== 4) {
      errors.push(`multiple_choice must have exactly 4 options, got ${q.options?.length ?? 0}`);
    } else {
      const seen = new Set<string>();
      for (const opt of q.options) {
        if (!opt || typeof opt !== 'string' || opt.trim().length === 0 || BAD_TOKEN_RE.test(opt)) {
          errors.push(`Invalid or empty option: "${opt}"`);
        } else {
          scanTextQuality4('option', opt, errors);
        }
        if (seen.has(opt)) {
          errors.push(`Duplicate option: "${opt}"`);
        }
        seen.add(opt);
      }
      if (!seen.has(q.correctAnswer)) {
        errors.push(
          `correctAnswer "${q.correctAnswer}" is not in options [${q.options.join(', ')}]`,
        );
      }
    }
  } else if (q.answerType === 'fraction') {
    const parsed = parseFractionInput(q.correctAnswer);
    if (!parsed.ok || !parsed.fraction) {
      errors.push(`fraction correctAnswer is invalid: "${q.correctAnswer}"`);
    } else {
      if (parsed.fraction.num < 0) {
        errors.push(`fraction correctAnswer must be non-negative, got "${q.correctAnswer}"`);
      }
      if (!isSimplified(parsed.fraction)) {
        errors.push(`fraction correctAnswer must be simplified, got "${q.correctAnswer}"`);
      }
      const canonical = formatFrac(parsed.fraction);
      if (q.correctAnswer !== canonical) {
        errors.push(
          `fraction correctAnswer "${q.correctAnswer}" is not canonical (expected "${canonical}")`,
        );
      }
    }
  } else if (q.answerType === 'number_input' || q.answerType === 'number_with_unit') {
    const normalized = normalizeNumericInput(q.correctAnswer);
    if (!/^\d+$/.test(normalized)) {
      errors.push(
        `${q.answerType} correctAnswer must normalize to non-negative integer, got "${q.correctAnswer}"`,
      );
    }
    if (q.answerType === 'number_with_unit' && (!q.unit || !q.unit.trim())) {
      errors.push('number_with_unit requires a non-empty unit');
    }
  } else {
    errors.push(`Unknown answerType: ${String(q.answerType)}`);
  }

  if (q.visualPayload) {
    errors.push(...validateVisualPayload4(q.visualPayload, q, true));
  }
  if (q.explainVisualPayload) {
    errors.push(...validateVisualPayload4(q.explainVisualPayload, q, false));
  }

  return { valid: errors.length === 0, errors };
}

export function validateMatchingSet4(set: MatchingGameSet): ValidationResult {
  const errors: string[] = [];

  if (!set || typeof set !== 'object') {
    return { valid: false, errors: ['MatchingGameSet is null'] };
  }
  if (set.grade !== 4) {
    errors.push(`Expected set.grade === 4, got ${String(set.grade)}`);
  }
  if (set.totalPoints !== 100) {
    errors.push(`totalPoints must be 100, got ${set.totalPoints}`);
  }

  const n = set.pairs?.length ?? 0;
  if (n !== 6 && n !== 10) {
    errors.push(`pairs.length must be 6 or 10, got ${n}`);
  }

  if (!Array.isArray(set.pairPoints) || set.pairPoints.length !== n) {
    errors.push(`pairPoints length (${set.pairPoints?.length}) !== pairs.length (${n})`);
  } else {
    const sum = set.pairPoints.reduce((acc, v) => acc + v, 0);
    if (sum !== 100) {
      errors.push(`pairPoints sum must be 100, got ${sum}`);
    }
    if (n === 6) {
      const expected = [16, 16, 16, 16, 16, 20];
      if (!expected.every((v, idx) => set.pairPoints[idx] === v)) {
        errors.push(`6-pair pairPoints must be [16,16,16,16,16,20], got [${set.pairPoints.join(',')}]`);
      }
    } else if (n === 10) {
      if (!set.pairPoints.every((v) => v === 10)) {
        errors.push(`10-pair pairPoints must all be 10, got [${set.pairPoints.join(',')}]`);
      }
    }
  }

  if (!Array.isArray(set.cards) || set.cards.length !== n * 2) {
    errors.push(`cards.length (${set.cards?.length}) !== pairs.length * 2 (${n * 2})`);
  }

  const seenPairIds = new Set<string>();
  const seenCardIds = new Set<string>();
  const pairs = set.pairs ?? [];

  for (let i = 0; i < pairs.length; i++) {
    const pair = pairs[i];
    if (!pair.pairId || seenPairIds.has(pair.pairId)) {
      errors.push(`Invalid or duplicate pairId: ${pair.pairId}`);
    }
    seenPairIds.add(pair.pairId);

    if (
      typeof pair.sortKeyNum !== 'number' ||
      !Number.isInteger(pair.sortKeyNum) ||
      typeof pair.sortKeyDen !== 'number' ||
      !Number.isInteger(pair.sortKeyDen) ||
      pair.sortKeyDen <= 0
    ) {
      errors.push(
        `Pair ${pair.pairId} must define integer sortKeyNum & positive integer sortKeyDen`,
      );
    }

    if (!pair.left.display || !pair.right.display) {
      errors.push(`Empty card display in pair ${pair.pairId}`);
    }
    if (BAD_TOKEN_RE.test(pair.left.display) || BAD_TOKEN_RE.test(pair.right.display)) {
      errors.push(`Bad token in pair ${pair.pairId} display`);
    }
    if (pair.left.display.trim() === pair.right.display.trim()) {
      errors.push(`Identical left and right display in pair ${pair.pairId}: "${pair.left.display}"`);
    }
    if (pair.left.pairId !== pair.pairId || pair.right.pairId !== pair.pairId) {
      errors.push(`Card pairId mismatch in pair ${pair.pairId}`);
    }

    // Verify cards share exact canonical value with pair via BigInt compareExactKey
    try {
      if (compareExactKey(pair, pair.left) !== 0 || compareExactKey(pair, pair.right) !== 0) {
        errors.push(`Card exact key mismatch in pair ${pair.pairId}`);
      }
    } catch (err) {
      errors.push(`compareExactKey error on pair ${pair.pairId}: ${String(err)}`);
    }

    // Strict pairwise distinctness across ALL pairs via BigInt compareExactKey
    for (let j = i + 1; j < pairs.length; j++) {
      try {
        if (compareExactKey(pair, pairs[j]) === 0) {
          errors.push(
            `Duplicate exact value across pairs ${pair.pairId} (${pair.sortKeyNum}/${pair.sortKeyDen}) and ${pairs[j].pairId} (${pairs[j].sortKeyNum}/${pairs[j].sortKeyDen})`,
          );
        }
      } catch (err) {
        errors.push(`compareExactKey error comparing pairs ${i} and ${j}: ${String(err)}`);
      }
    }
  }

  for (const card of set.cards ?? []) {
    if (!card.id || seenCardIds.has(card.id)) {
      errors.push(`Invalid or duplicate card id: ${card.id}`);
    }
    seenCardIds.add(card.id);
    if (!seenPairIds.has(card.pairId)) {
      errors.push(`Card ${card.id} references unknown pairId ${card.pairId}`);
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateSortingSet4(set: SortingGameSet): ValidationResult {
  const errors: string[] = [];

  if (!set || typeof set !== 'object') {
    return { valid: false, errors: ['SortingGameSet is null'] };
  }
  if (set.grade !== 4) {
    errors.push(`Expected set.grade === 4, got ${String(set.grade)}`);
  }
  if (set.totalPoints !== 100) {
    errors.push(`totalPoints must be 100, got ${set.totalPoints}`);
  }
  if (set.direction !== 'asc' && set.direction !== 'desc') {
    errors.push(`Invalid direction: ${String(set.direction)}`);
  }

  const items = set.items ?? [];
  const n = items.length;
  if (n !== 9 && n !== 12 && n !== 16) {
    errors.push(`items.length must be 9, 12, or 16, got ${n}`);
  }
  if (n === 9 && set.gridCols !== 3) {
    errors.push(`gridCols must be 3 for 9 items, got ${set.gridCols}`);
  }
  if ((n === 12 || n === 16) && set.gridCols !== 4) {
    errors.push(`gridCols must be 4 for ${n} items, got ${set.gridCols}`);
  }

  const seenIds = new Set<string>();
  const seenDisplays = new Set<string>();
  const dimensions = new Set<string>();

  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (!item.id || seenIds.has(item.id)) {
      errors.push(`Invalid or duplicate item id: ${item.id}`);
    }
    seenIds.add(item.id);

    if (!item.display || BAD_TOKEN_RE.test(item.display) || seenDisplays.has(item.display)) {
      errors.push(`Invalid or duplicate item display: "${item.display}"`);
    }
    seenDisplays.add(item.display);

    if (!item.explainText || BAD_TOKEN_RE.test(item.explainText)) {
      errors.push(`Invalid explainText for item ${item.id}`);
    }

    if (
      typeof item.sortKeyNum !== 'number' ||
      !Number.isInteger(item.sortKeyNum) ||
      typeof item.sortKeyDen !== 'number' ||
      !Number.isInteger(item.sortKeyDen) ||
      item.sortKeyDen <= 0
    ) {
      errors.push(
        `Sorting item ${item.id} must have integer sortKeyNum and positive integer sortKeyDen`,
      );
    }

    if (item.dimension) {
      dimensions.add(item.dimension);
    } else {
      errors.push(`Sorting item ${item.id} is missing dimension tag`);
    }

    // Strict pairwise distinctness using BigInt compareExactKey
    for (let j = i + 1; j < items.length; j++) {
      try {
        if (compareExactKey(item, items[j]) === 0) {
          errors.push(
            `Duplicate exact value in sorting grid: "${item.display}" (${item.sortKeyNum}/${item.sortKeyDen}) === "${items[j].display}" (${items[j].sortKeyNum}/${items[j].sortKeyDen})`,
          );
        }
      } catch (err) {
        errors.push(`compareExactKey error on sorting items ${i} and ${j}: ${String(err)}`);
      }
    }
  }

  // Single-dimension invariant: all items in one grid must share the exact same dimension
  if (dimensions.size > 1) {
    errors.push(
      `Sorting grid mixes incompatible dimensions: [${Array.from(dimensions).join(', ')}]`,
    );
  }

  return { valid: errors.length === 0, errors };
}
