import type { GeneratorOptions } from '../../contracts';
import type { Question } from '../../types';
import { pick, uid, type Rng } from '../rng';
import { allowDivisibility, type ForceAnswerType4 } from './helpers4';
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
import { genPerimeterHalfTrap4 } from './topic4Geometry4';
import {
  genAreaUnitTrap4,
  genCenturyTrap4,
  genMixedUnitArithmetic4,
} from './topic5MeasureStats4';
import { genHiddenDiffTransferTrap4 } from './topic6WordProblems4';
import { genDivisibilityTrap4, genTreePlantingTrap4 } from './topic7PatternsIQ4';

/**
 * Topic 8 (Grade 4): Focused Anti-Trap Mix combining all classic Grade 4 Violympic traps.
 * Strictly respects `semester` and `allowDivisibilityRules`.
 */
export function generateTopic8Grade4(
  options: GeneratorOptions,
  rng: Rng,
  forceAnswerType?: ForceAnswerType4,
): Question {
  const canDiv = allowDivisibility(options);
  const isHk1 = options.semester === 'hk1';
  const allowEnrichment = options.level !== 'truong';

  let builders: Array<() => Question> = [];

  if (forceAnswerType === 'fraction') {
    builders = [() => genSimplifyTrap4(rng, options, 'fraction')];
  } else if (forceAnswerType === 'number_with_unit') {
    builders = [
      () => genRemainderRoundUpTrap4(rng, options, 'number_with_unit'),
      () => genPerimeterHalfTrap4(rng, options, 'number_with_unit'),
      () => genMixedUnitArithmetic4(rng, options, 'number_with_unit'),
      () => genHiddenDiffTransferTrap4(rng, options, 'number_with_unit'),
    ];
    if (allowEnrichment) {
      builders.push(() => genTreePlantingTrap4(rng, options, 'number_with_unit'));
    }
    if (!isHk1) {
      builders.push(
        () => genAreaUnitTrap4(rng, options, 'number_with_unit'),
        () => genFractionRemainingTrap4(rng, options, 'number_with_unit'),
      );
    }
  } else if (forceAnswerType === 'number_input' || forceAnswerType === 'any_input') {
    const subForce: ForceAnswerType4 = forceAnswerType === 'number_input' ? 'number_input' : 'any_input';
    builders = [
      () => genPlaceValueTrap4(rng, options, subForce),
      () => genDigitCardsZeroTrap4(rng, options, subForce),
      () => genOrderOfOpsTrap4(rng, options, subForce),
      () => genDivisionRemainderTrap4(rng, options, subForce),
      () => genRemainderRoundUpTrap4(rng, options, subForce),
      () => genPerimeterHalfTrap4(rng, options, subForce),
      () => genMixedUnitArithmetic4(rng, options, subForce),
      () => genHiddenDiffTransferTrap4(rng, options, subForce),
    ];
    if (allowEnrichment) {
      builders.push(() => genTreePlantingTrap4(rng, options, subForce));
    }
    if (!isHk1) {
      builders.push(
        () => genAreaUnitTrap4(rng, options, subForce),
        () => genFractionRemainingTrap4(rng, options, subForce),
      );
      if (forceAnswerType === 'any_input') {
        builders.push(() => genSimplifyTrap4(rng, options, 'fraction'));
      }
    }
    if (canDiv && allowEnrichment) {
      builders.push(() => genDivisibilityTrap4(rng, options, 'number_input'));
    }
  } else {
    // Mixed or multiple_choice
    builders = [
      () => genCenturyTrap4(rng, options),
      () => genHiddenDiffTransferTrap4(rng, options, forceAnswerType),
      () => genPerimeterHalfTrap4(rng, options, forceAnswerType),
      () => genOrderOfOpsTrap4(rng, options, forceAnswerType),
      () => genRemainderRoundUpTrap4(rng, options, forceAnswerType),
      () => genDivisionRemainderTrap4(rng, options, forceAnswerType),
      () => genMixedUnitArithmetic4(rng, options, forceAnswerType),
      () => genPlaceValueTrap4(rng, options, forceAnswerType),
      () => genDigitCardsZeroTrap4(rng, options, forceAnswerType),
    ];
    if (allowEnrichment) {
      builders.push(() => genTreePlantingTrap4(rng, options, forceAnswerType));
    }
    if (!isHk1) {
      builders.push(
        () => genCompareSameNumTrap4(rng, options),
        () => genSimplifyTrap4(rng, options, forceAnswerType),
        () => genAreaUnitTrap4(rng, options, forceAnswerType),
        () => genFractionRemainingTrap4(rng, options, forceAnswerType),
      );
    }
    if (canDiv && allowEnrichment) {
      builders.push(() => genDivisibilityTrap4(rng, options, forceAnswerType));
    }
  }

  const baseQ = pick(rng, builders)();
  return {
    ...baseQ,
    id: uid('g4_t8', rng),
    grade: 4,
    topic: 8,
  };
}
