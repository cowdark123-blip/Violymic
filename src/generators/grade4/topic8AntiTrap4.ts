import type { GeneratorOptions } from '../../contracts';
import type { Question } from '../../types';
import type { ContextSession } from '../contextBank';
import { pick, uid, type Rng } from '../rng';
import { allowDivisibility, finalizeQuestion4, type ForceAnswerType4 } from './helpers4';
import { genDigitCardsZeroTrap4, genPlaceValueTrap4 } from './topic1BigNumbers';
import {
  genDivisionRemainderTrap4,
  genOrderOfOpsTrap4,
  genRemainderRoundUpTrap4,
} from './topic2Arithmetic4';
import {
  genCompareSameNumTrap4,
  genFractionRemainingTrap4,
  genSimplifyTrap4,
} from './topic3Fractions4';
import { genPerimeterHalfTrap4, genRectUnitTrap4 } from './topic4Geometry4';
import {
  genAreaUnitTrap4,
  genCenturyTrap4,
  genMixedUnitArithmetic4,
} from './topic5MeasureStats4';
import { genHiddenDiffTransferTrap4 } from './topic6WordProblems4';
import { genDivisibilityTrap4, genTreePlantingTrap4 } from './topic7PatternsIQ4';

export function getTopic8TemplateIds4(
  options: GeneratorOptions,
  forceAnswerType?: ForceAnswerType4,
): string[] {
  const canDiv = allowDivisibility(options);
  const isHk1 = options.semester === 'hk1';
  const allowEnrichment = options.level !== 'truong';

  if (forceAnswerType === 'fraction') {
    return ['g4_t8_frac_simplify'];
  }

  if (forceAnswerType === 'number_with_unit') {
    const ids = [
      'g4_t8_rem_roundup',
      'g4_t8_perim_half',
      'g4_t8_rect_unit',
      'g4_t8_mixed_unit',
      'g4_t8_hidden_diff',
    ];
    if (allowEnrichment) ids.push('g4_t8_tree_planting');
    if (!isHk1) {
      ids.push('g4_t8_area_unit', 'g4_t8_frac_remaining');
    }
    return ids;
  }

  if (forceAnswerType === 'number_input' || forceAnswerType === 'any_input') {
    const ids = [
      'g4_t8_place_value',
      'g4_t8_digit_cards_zero',
      'g4_t8_order_ops',
      'g4_t8_div_rem',
      'g4_t8_rem_roundup',
      'g4_t8_perim_half',
      'g4_t8_rect_unit',
      'g4_t8_mixed_unit',
      'g4_t8_hidden_diff',
    ];
    if (allowEnrichment) ids.push('g4_t8_tree_planting');
    if (!isHk1) {
      ids.push('g4_t8_area_unit', 'g4_t8_frac_remaining');
      if (forceAnswerType === 'any_input') {
        ids.push('g4_t8_frac_simplify');
      }
    }
    if (canDiv && allowEnrichment) {
      ids.push('g4_t8_divisibility');
    }
    return ids;
  }

  // Mixed or multiple_choice: >= 10 clean HK1 trap templates even at truong + allowDivisibilityRules=false!
  const ids = [
    'g4_t8_century',
    'g4_t8_hidden_diff',
    'g4_t8_perim_half',
    'g4_t8_rect_unit',
    'g4_t8_order_ops',
    'g4_t8_rem_roundup',
    'g4_t8_div_rem',
    'g4_t8_mixed_unit',
    'g4_t8_place_value',
    'g4_t8_digit_cards_zero',
  ];
  if (allowEnrichment) ids.push('g4_t8_tree_planting');
  if (!isHk1) {
    ids.push(
      'g4_t8_frac_same_num',
      'g4_t8_frac_simplify',
      'g4_t8_area_unit',
      'g4_t8_frac_remaining',
    );
  }
  if (canDiv && allowEnrichment) {
    ids.push('g4_t8_divisibility');
  }
  return ids;
}

/**
 * Topic 8 (Grade 4): Focused Anti-Trap Mix combining all classic Grade 4 Violympic traps.
 * Strictly respects `semester`, `level`, and `allowDivisibilityRules`.
 */
export function generateTopic8Grade4(
  options: GeneratorOptions,
  rng: Rng,
  forceAnswerType?: ForceAnswerType4,
  templateId?: string,
  ctxSession?: ContextSession,
): Question {
  const validIds = getTopic8TemplateIds4(options, forceAnswerType);
  const chosen = templateId && validIds.includes(templateId) ? templateId : pick(rng, validIds);
  const subForce: ForceAnswerType4 | undefined =
    forceAnswerType === 'number_input'
      ? 'number_input'
      : forceAnswerType === 'any_input'
        ? 'any_input'
        : forceAnswerType;

  let baseQ: Question;
  switch (chosen) {
    case 'g4_t8_century':
      baseQ = genCenturyTrap4(rng, options);
      break;
    case 'g4_t8_hidden_diff':
      baseQ = genHiddenDiffTransferTrap4(rng, options, subForce, ctxSession);
      break;
    case 'g4_t8_perim_half':
      baseQ = genPerimeterHalfTrap4(rng, options, subForce);
      break;
    case 'g4_t8_rect_unit':
      baseQ = genRectUnitTrap4(rng, options, subForce);
      break;
    case 'g4_t8_order_ops':
      baseQ = genOrderOfOpsTrap4(rng, options, subForce);
      break;
    case 'g4_t8_rem_roundup':
      baseQ = genRemainderRoundUpTrap4(rng, options, subForce);
      break;
    case 'g4_t8_div_rem':
      baseQ = genDivisionRemainderTrap4(rng, options, subForce);
      break;
    case 'g4_t8_mixed_unit':
      baseQ = genMixedUnitArithmetic4(rng, options, subForce);
      break;
    case 'g4_t8_place_value':
      baseQ = genPlaceValueTrap4(rng, options, subForce);
      break;
    case 'g4_t8_digit_cards_zero':
      baseQ = genDigitCardsZeroTrap4(rng, options, subForce);
      break;
    case 'g4_t8_tree_planting':
      baseQ = genTreePlantingTrap4(rng, options, subForce);
      break;
    case 'g4_t8_frac_same_num':
      baseQ = genCompareSameNumTrap4(rng, options);
      break;
    case 'g4_t8_frac_simplify':
      baseQ = genSimplifyTrap4(rng, options, forceAnswerType === 'any_input' ? 'fraction' : subForce);
      break;
    case 'g4_t8_area_unit':
      baseQ = genAreaUnitTrap4(rng, options, subForce);
      break;
    case 'g4_t8_frac_remaining':
      baseQ = genFractionRemainingTrap4(rng, options, subForce, ctxSession);
      break;
    case 'g4_t8_divisibility':
    default:
      baseQ = genDivisibilityTrap4(
        rng,
        options,
        forceAnswerType === 'any_input' || forceAnswerType === 'number_input'
          ? 'number_input'
          : subForce,
      );
      break;
  }

  return finalizeQuestion4(
    {
      ...baseQ,
      id: uid('g4_t8', rng),
      grade: 4,
      topic: 8,
    },
    chosen,
  );
}
