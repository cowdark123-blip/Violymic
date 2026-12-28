import type { ValidationResult } from '../contracts';
import type {
  Cubes3DVisualPayload,
  MatchingGameSet,
  Question,
  SortingGameSet,
  VisualPayload,
} from '../types';
import { isAllowedAdd, isAllowedSub } from './helpers';

const BAD_TOKEN_RE = /\b(NaN|undefined|null)\b/;
const TEMPLATE_MARKER_RE = /\$\{|\}/;
const DUPLICATE_UNIT_RE = /(?:^|\s)(cm|giờ|kg|g|m²|dm²|cm²)\s+\1(?=\s|$|[.,!?:;])/i;
const NEGATIVE_STEP_RE = /=\s*-\d+/;
const GRADE1_FORBIDDEN_OP_RE = /[×÷*]|\s:\s|\d:\d/;

/**
 * Validates the 3D Stacked Cubes visibility invariant:
 * - Rectangular 2D grid (2..3 rows, 2..3 cols) of non-negative integers with sum > 0.
 * - Monotone non-increasing along rows: heights[r][c] >= heights[r+1][c].
 * - Monotone non-increasing along cols: heights[r][c] >= heights[r][c+1].
 * - Strict occlusion-diagonal visibility: whenever (r+1, c+1) exists,
 *   heights[r][c] === 0 || heights[r][c] > heights[r+1][c+1].
 * - Zero ambiguity: no 0 cell sits behind any non-zero cell.
 */
export function validateCubes3D(heights: number[][]): string[] {
  const errors: string[] = [];
  if (!Array.isArray(heights) || heights.length < 2 || heights.length > 3) {
    return ['cubes_3d: heights must have 2 or 3 rows'];
  }
  const cols = heights[0]?.length ?? 0;
  if (cols < 2 || cols > 3) {
    return ['cubes_3d: heights must have 2 or 3 columns'];
  }

  let total = 0;
  for (let r = 0; r < heights.length; r++) {
    if (!Array.isArray(heights[r]) || heights[r].length !== cols) {
      errors.push(`cubes_3d: row ${r} length mismatch`);
      continue;
    }
    for (let c = 0; c < cols; c++) {
      const h = heights[r][c];
      if (!Number.isInteger(h) || h < 0 || h > 5) {
        errors.push(`cubes_3d: invalid height at (${r},${c}): ${h}`);
      } else {
        total += h;
      }
    }
  }
  if (total <= 0) {
    errors.push('cubes_3d: total cube count must be > 0');
  }

  if (errors.length > 0) return errors;

  const rows = heights.length;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const h = heights[r][c];
      if (r + 1 < rows && h < heights[r + 1][c]) {
        errors.push(`cubes_3d: row non-monotone at (${r},${c})=${h} < (${r + 1},${c})=${heights[r + 1][c]}`);
      }
      if (c + 1 < cols && h < heights[r][c + 1]) {
        errors.push(`cubes_3d: col non-monotone at (${r},${c})=${h} < (${r},${c + 1})=${heights[r][c + 1]}`);
      }
      if (r + 1 < rows && c + 1 < cols) {
        const front = heights[r + 1][c + 1];
        if (h > 0 && h <= front) {
          errors.push(`cubes_3d: diagonal occlusion at (${r},${c})=${h} <= (${r + 1},${c + 1})=${front}`);
        }
        if (h === 0 && front > 0) {
          errors.push(`cubes_3d: hidden zero ambiguity at (${r},${c})=0 behind (${r + 1},${c + 1})=${front}`);
        }
      }
      if (h === 0) {
        for (let r2 = r; r2 < rows; r2++) {
          for (let c2 = c; c2 < cols; c2++) {
            if ((r2 !== r || c2 !== c) && heights[r2][c2] > 0) {
              errors.push(`cubes_3d: zero at (${r},${c}) behind non-zero (${r2},${c2})=${heights[r2][c2]}`);
            }
          }
        }
      }
    }
  }

  return errors;
}

export function sumCubes3D(heights: number[][]): number {
  let total = 0;
  for (const row of heights) {
    for (const h of row) total += h;
  }
  return total;
}

/**
 * Extracts concrete arithmetic chains (e.g. "12 + 5", "18 - 6 + 3") from a string
 * and verifies:
 * - No negative intermediate values or negative final results.
 * - Strict Grade 1 no-carry / no-borrow rules unless allowCarryOver10 is true.
 */
export function validateArithmeticText(
  text: string,
  allowCarryOver10: boolean,
  sourceLabel: string,
): string[] {
  const errors: string[] = [];
  // Match chains of integers separated by spaced binary + or -
  const chainRe = /(?<![\d?])(\d+)(?:\s+([+-])\s+(\d+))+/g;
  let match: RegExpExecArray | null;
  while ((match = chainRe.exec(text)) !== null) {
    const expr = match[0];
    const tokens = expr.trim().split(/\s+/);
    let acc = Number(tokens[0]);
    if (!Number.isInteger(acc)) continue;

    for (let i = 1; i < tokens.length; i += 2) {
      const op = tokens[i];
      const rhs = Number(tokens[i + 1]);
      if (!Number.isInteger(rhs)) break;

      if (op === '+') {
        if (!isAllowedAdd(acc, rhs, allowCarryOver10)) {
          errors.push(
            `${sourceLabel}: illegal addition "${acc} + ${rhs}" in "${expr}" (allowCarryOver10=${allowCarryOver10})`,
          );
        }
        acc = acc + rhs;
      } else if (op === '-') {
        if (acc - rhs < 0) {
          errors.push(`${sourceLabel}: negative intermediate/result "${acc} - ${rhs}" in "${expr}"`);
        } else if (!isAllowedSub(acc, rhs, allowCarryOver10)) {
          errors.push(
            `${sourceLabel}: illegal subtraction "${acc} - ${rhs}" in "${expr}" (allowCarryOver10=${allowCarryOver10})`,
          );
        }
        acc = acc - rhs;
      }
    }
  }
  return errors;
}

function validateVisualPayload(
  payload: VisualPayload,
  q: Question,
  isPrimary: boolean,
): string[] {
  const errors: string[] = [];
  switch (payload.kind) {
    case 'cubes_3d': {
      const cubeErrs = validateCubes3D((payload as Cubes3DVisualPayload).heights);
      errors.push(...cubeErrs);
      if (isPrimary) {
        const total = sumCubes3D(payload.heights);
        const numericAns = Number(q.correctAnswer.replace(/[^\d-]/g, ''));
        if (total !== numericAns) {
          errors.push(`cubes_3d: sum of heights (${total}) !== correctAnswer (${q.correctAnswer})`);
        }
      }
      break;
    }
    case 'ruler': {
      if (
        !Number.isInteger(payload.startCm) ||
        !Number.isInteger(payload.endCm) ||
        !Number.isInteger(payload.maxCm) ||
        payload.startCm < 0 ||
        payload.endCm <= payload.startCm ||
        payload.endCm > payload.maxCm
      ) {
        errors.push(`ruler: invalid bounds start=${payload.startCm}, end=${payload.endCm}, max=${payload.maxCm}`);
      }
      break;
    }
    case 'clock': {
      if (!Number.isInteger(payload.hour) || payload.hour < 1 || payload.hour > 12 || payload.minute !== 0) {
        errors.push(`clock: invalid time ${payload.hour}:${payload.minute}`);
      }
      if (payload.compareHour !== undefined && (payload.compareHour < 1 || payload.compareHour > 12)) {
        errors.push(`clock: invalid compareHour ${payload.compareHour}`);
      }
      break;
    }
    case 'counting': {
      if (!payload.groups || payload.groups.length === 0) {
        errors.push('counting: groups cannot be empty');
      } else {
        for (const g of payload.groups) {
          if (!Number.isInteger(g.count) || g.count < 0) {
            errors.push(`counting: invalid count ${g.count}`);
          }
          if (g.crossedOut !== undefined && (g.crossedOut < 0 || g.crossedOut > g.count)) {
            errors.push(`counting: crossedOut ${g.crossedOut} out of range for count ${g.count}`);
          }
        }
      }
      break;
    }
    case 'number_line': {
      if (payload.min < 0 || payload.max <= payload.min) {
        errors.push(`number_line: invalid min/max ${payload.min}..${payload.max}`);
      }
      let pos = payload.start;
      if (pos < payload.min || pos > payload.max) {
        errors.push(`number_line: start ${pos} out of [${payload.min}, ${payload.max}]`);
      }
      for (const jump of payload.jumps) {
        pos += jump.delta;
        if (pos < 0 || pos > payload.max) {
          errors.push(`number_line: jump lands out of range at ${pos}`);
        }
      }
      break;
    }
    case 'balance_scale': {
      if (!payload.scales || payload.scales.length === 0) {
        errors.push('balance_scale: scales cannot be empty');
      } else {
        for (const s of payload.scales) {
          if (s.leftWeight <= 0 || s.rightWeight <= 0) {
            errors.push('balance_scale: weights must be positive');
          }
        }
      }
      break;
    }
    case 'pyramid': {
      const { rows, missingPos } = payload;
      if (rows.length !== 3 || rows[0].length !== 1 || rows[1].length !== 2 || rows[2].length !== 3) {
        errors.push('pyramid: must be 3-level pyramid with row lengths [1, 2, 3]');
        break;
      }
      const [mr, mc] = missingPos;
      if (mr < 0 || mr > 2 || mc < 0 || mc >= rows[mr].length) {
        errors.push(`pyramid: invalid missingPos [${mr}, ${mc}]`);
        break;
      }
      if (isPrimary) {
        const filled = rows.map((r) => [...r]);
        const ansNum = Number(q.correctAnswer);
        if (!Number.isInteger(ansNum) || ansNum < 0) {
          errors.push(`pyramid: correctAnswer is not a non-negative integer (${q.correctAnswer})`);
          break;
        }
        filled[mr][mc] = ansNum;
        const allNums = filled.flat();
        if (allNums.some((v) => v === null || !Number.isInteger(v) || v < 0)) {
          errors.push('pyramid: contains extra null or negative cells');
          break;
        }
        const f = filled as number[][];
        if (f[1][0] !== f[2][0] + f[2][1]) {
          errors.push(`pyramid: row1[0] (${f[1][0]}) !== ${f[2][0]} + ${f[2][1]}`);
        }
        if (f[1][1] !== f[2][1] + f[2][2]) {
          errors.push(`pyramid: row1[1] (${f[1][1]}) !== ${f[2][1]} + ${f[2][2]}`);
        }
        if (f[0][0] !== f[1][0] + f[1][1]) {
          errors.push(`pyramid: top (${f[0][0]}) !== ${f[1][0]} + ${f[1][1]}`);
        }
      }
      break;
    }
    case 'pattern': {
      if (!payload.items || payload.items.length < 4) {
        errors.push('pattern: items must have at least 4 elements');
      }
      if (payload.missingIndex < 0 || payload.missingIndex >= payload.items.length) {
        errors.push(`pattern: missingIndex ${payload.missingIndex} out of range`);
      }
      break;
    }
    case 'geometry_count': {
      if (payload.variant === 'grid_squares' || payload.variant === 'grid_rectangles') {
        if (!payload.rows || !payload.cols || payload.rows > 3 || payload.cols > 3) {
          errors.push(`geometry_count: invalid grid size ${payload.rows}x${payload.cols}`);
        }
      }
      break;
    }
  }
  return errors;
}

export function validateQuestion(
  q: Question,
  opts?: { allowCarryOver10?: boolean },
): ValidationResult {
  const effectiveAllowCarryOver10 = Boolean(opts?.allowCarryOver10 && q?.semester !== 'hk1');
  const errors: string[] = [];

  if (!q || typeof q !== 'object') {
    return { valid: false, errors: ['Question is null or not an object'] };
  }
  if (!q.id || typeof q.id !== 'string') errors.push('Missing question id');
  if (!q.promptText || typeof q.promptText !== 'string' || q.promptText.trim().length === 0) {
    errors.push('Empty promptText');
  } else if (BAD_TOKEN_RE.test(q.promptText)) {
    errors.push(`promptText contains invalid token: ${q.promptText}`);
  }

  if (typeof q.correctAnswer !== 'string' || q.correctAnswer.trim().length === 0) {
    errors.push('Empty correctAnswer');
  } else if (BAD_TOKEN_RE.test(q.correctAnswer)) {
    errors.push(`correctAnswer contains invalid token: ${q.correctAnswer}`);
  }

  if (q.unit && typeof q.correctAnswer === 'string' && q.correctAnswer.trim().endsWith(q.unit)) {
    errors.push(`Duplicate unit "${q.unit}" already embedded in correctAnswer "${q.correctAnswer}"`);
  }

  if (!q.hintText || BAD_TOKEN_RE.test(q.hintText)) {
    errors.push('Invalid or empty hintText');
  }

  if (!Array.isArray(q.kidExplanationSteps) || q.kidExplanationSteps.length === 0) {
    errors.push('kidExplanationSteps must be a non-empty array');
  } else {
    for (let i = 0; i < q.kidExplanationSteps.length; i++) {
      const step = q.kidExplanationSteps[i];
      if (!step || BAD_TOKEN_RE.test(step)) {
        errors.push(`Invalid explanation step ${i}`);
      }
    }
  }

  if (!Array.isArray(q.highlightKeywords)) {
    errors.push('highlightKeywords must be an array');
  }

  if (q.answerType === 'multiple_choice') {
    if (!Array.isArray(q.options) || q.options.length < 2) {
      errors.push('multiple_choice must have at least 2 options');
    } else {
      const seen = new Set<string>();
      for (const opt of q.options) {
        if (!opt || typeof opt !== 'string' || BAD_TOKEN_RE.test(opt)) {
          errors.push(`Invalid option: "${opt}"`);
        }
        if (seen.has(opt)) {
          errors.push(`Duplicate option: "${opt}"`);
        }
        seen.add(opt);
      }
      if (!seen.has(q.correctAnswer)) {
        errors.push(`correctAnswer "${q.correctAnswer}" is not in options [${q.options.join(', ')}]`);
      }
    }
  } else if (q.answerType === 'number_input') {
    if (!/^\d+$/.test(q.correctAnswer.trim())) {
      errors.push(`number_input correctAnswer must be a non-negative integer string, got "${q.correctAnswer}"`);
    }
  } else {
    errors.push(`Invalid answerType: ${String(q.answerType)}`);
  }

  // Scan text fields for template leaks, duplicate units, negative steps, and out-of-grade operators
  const textFields: Array<[string, string]> = [];
  if (q.promptText) textFields.push(['promptText', q.promptText]);
  if (q.hintText) textFields.push(['hintText', q.hintText]);
  if (q.options) {
    for (const opt of q.options) {
      if (typeof opt === 'string') textFields.push(['option', opt]);
    }
  }
  if (Array.isArray(q.kidExplanationSteps)) {
    for (let i = 0; i < q.kidExplanationSteps.length; i++) {
      const step = q.kidExplanationSteps[i];
      if (typeof step === 'string') textFields.push([`kidExplanationSteps[${i}]`, step]);
    }
  }

  const isGrade1 = q.grade !== 4;
  for (const [label, text] of textFields) {
    if (TEMPLATE_MARKER_RE.test(text)) {
      errors.push(`${label}: contains uninterpolated template marker in "${text}"`);
    }
    if (DUPLICATE_UNIT_RE.test(text)) {
      errors.push(`${label}: contains duplicate adjacent unit in "${text}"`);
    }
    if (NEGATIVE_STEP_RE.test(text)) {
      errors.push(`${label}: contains negative arithmetic result in "${text}"`);
    }
    if (isGrade1 && GRADE1_FORBIDDEN_OP_RE.test(text)) {
      errors.push(`${label}: contains out-of-grade operator in "${text}"`);
    }
  }

  // Validate arithmetic chains in prompt, options, and explanation steps
  if (q.promptText) {
    errors.push(...validateArithmeticText(q.promptText, effectiveAllowCarryOver10, 'promptText'));
  }
  if (q.options) {
    for (const opt of q.options) {
      errors.push(...validateArithmeticText(opt, effectiveAllowCarryOver10, 'option'));
    }
  }
  if (Array.isArray(q.kidExplanationSteps)) {
    for (let i = 0; i < q.kidExplanationSteps.length; i++) {
      const step = q.kidExplanationSteps[i];
      if (typeof step === 'string') {
        errors.push(...validateArithmeticText(step, effectiveAllowCarryOver10, `kidExplanationSteps[${i}]`));
      }
    }
  }

  // Validate visual payloads
  if (q.visualPayload) {
    errors.push(...validateVisualPayload(q.visualPayload, q, true));
  }
  if (q.explainVisualPayload) {
    errors.push(...validateVisualPayload(q.explainVisualPayload, q, false));
  }

  return { valid: errors.length === 0, errors };
}

export function validateMatchingSet(set: MatchingGameSet): ValidationResult {
  const errors: string[] = [];
  if (!set || typeof set !== 'object') {
    return { valid: false, errors: ['MatchingGameSet is null'] };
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
    let sum = 0;
    for (const p of set.pairPoints) {
      if (!Number.isInteger(p) || p <= 0) {
        errors.push(`pairPoints contains non-positive or non-integer value: ${p}`);
      }
      sum += p;
    }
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

  const seenValues = new Set<number>();
  const seenPairIds = new Set<string>();
  const seenCardIds = new Set<string>();

  for (const pair of set.pairs ?? []) {
    if (seenPairIds.has(pair.pairId)) {
      errors.push(`Duplicate pairId: ${pair.pairId}`);
    }
    seenPairIds.add(pair.pairId);

    if (!Number.isFinite(pair.numericValue) || pair.numericValue < 0) {
      errors.push(`Invalid numericValue for pair ${pair.pairId}: ${pair.numericValue}`);
    }
    if (seenValues.has(pair.numericValue)) {
      errors.push(`Duplicate numericValue across pairs: ${pair.numericValue}`);
    }
    seenValues.add(pair.numericValue);

    if (!pair.left.display || !pair.right.display) {
      errors.push(`Empty card display in pair ${pair.pairId}`);
    }
    if (pair.left.display.trim() === pair.right.display.trim()) {
      errors.push(`Identical left and right display in pair ${pair.pairId}: "${pair.left.display}"`);
    }
    if (pair.left.numericValue !== pair.numericValue || pair.right.numericValue !== pair.numericValue) {
      errors.push(`Card numericValue mismatch in pair ${pair.pairId}`);
    }
    if (pair.left.pairId !== pair.pairId || pair.right.pairId !== pair.pairId) {
      errors.push(`Card pairId mismatch in pair ${pair.pairId}`);
    }
  }

  for (const card of set.cards ?? []) {
    if (seenCardIds.has(card.id)) {
      errors.push(`Duplicate card id: ${card.id}`);
    }
    seenCardIds.add(card.id);
    if (!seenPairIds.has(card.pairId)) {
      errors.push(`Card ${card.id} references unknown pairId ${card.pairId}`);
    }
  }

  return { valid: errors.length === 0, errors };
}

export function validateSortingSet(set: SortingGameSet): ValidationResult {
  const errors: string[] = [];
  if (!set || typeof set !== 'object') {
    return { valid: false, errors: ['SortingGameSet is null'] };
  }
  if (set.totalPoints !== 100) {
    errors.push(`totalPoints must be 100, got ${set.totalPoints}`);
  }
  if (set.direction !== 'asc' && set.direction !== 'desc') {
    errors.push(`Invalid direction: ${String(set.direction)}`);
  }
  const n = set.items?.length ?? 0;
  if (n !== 9 && n !== 12 && n !== 16) {
    errors.push(`items.length must be 9, 12, or 16, got ${n}`);
  }
  if (n === 9 && set.gridCols !== 3) {
    errors.push(`gridCols must be 3 for 9 items, got ${set.gridCols}`);
  }
  if ((n === 12 || n === 16) && set.gridCols !== 4) {
    errors.push(`gridCols must be 4 for ${n} items, got ${set.gridCols}`);
  }

  const seenValues = new Set<number>();
  const seenIds = new Set<string>();
  const seenDisplays = new Set<string>();

  for (const item of set.items ?? []) {
    if (!item.id || seenIds.has(item.id)) {
      errors.push(`Invalid or duplicate item id: ${item.id}`);
    }
    seenIds.add(item.id);
    if (!item.display || BAD_TOKEN_RE.test(item.display) || seenDisplays.has(item.display)) {
      errors.push(`Invalid or duplicate item display: "${item.display}"`);
    }
    seenDisplays.add(item.display);
    if (!Number.isFinite(item.numericValue) || item.numericValue < 0) {
      errors.push(`Invalid numericValue: ${item.numericValue}`);
    }
    if (seenValues.has(item.numericValue)) {
      errors.push(`Duplicate numericValue in sorting set: ${item.numericValue}`);
    }
    seenValues.add(item.numericValue);
    if (!item.explainText || BAD_TOKEN_RE.test(item.explainText)) {
      errors.push(`Invalid explainText for item ${item.id}`);
    }
  }

  return { valid: errors.length === 0, errors };
}
