import type {
  GeneratorModuleContract,
  GeneratorOptions,
  ValidationResult,
  WorksheetConfig,
} from '../contracts';
import type {
  Grade,
  Level,
  MatchingGameSet,
  MatchingPair,
  Question,
  RecentQuestionHistory,
  Semester,
  SortingGameSet,
  SortingItem,
  TopicId,
} from '../types';
import {
  createMistakeQuestionFromPair as createMistakeQuestionFromPair1,
  createMistakeQuestionFromSorting as createMistakeQuestionFromSorting1,
  generateAdventureSet as generateAdventureSet1,
  generateMatchingSet as generateMatchingSet1,
  generateMixedFinalSet as generateMixedFinalSet1,
  generatePracticeSet as generatePracticeSet1,
  generateSortingGrid as generateSortingGrid1,
  generateTopicQuestion as generateTopicQuestion1,
  generateTreasureSet as generateTreasureSet1,
  generateWorksheet as generateWorksheet1,
} from './gameGenerators';
import {
  createMistakeQuestionFromPair4,
  createMistakeQuestionFromSorting4,
  generateAdventureSet4,
  generateMatchingSet4,
  generateMixedFinalSet4,
  generatePracticeSet4,
  generateSortingGrid4,
  generateTopicQuestion4,
  generateTreasureSet4,
  generateWorksheet4,
} from './grade4/gameGenerators4';
import {
  validateMatchingSet4,
  validateQuestion4,
  validateSortingSet4,
} from './grade4/validators4';
import {
  CONTEXT_OBJECTS,
  FAMILY_ROLES,
  PARAPHRASE_POOLS,
  VIETNAMESE_NAMES,
  createContextSession,
  pluralLabel,
  singularLabel,
  type ContextObject,
  type ContextObjectCategory,
  type ContextSession,
  type ParaphrasePoolKey,
} from './contextBank';
import {
  RECENT_EXACT_LIMIT,
  RECENT_SKELETON_LIMIT,
  RECENT_TEMPLATE_LIMIT,
  ShuffleDeck,
  attachDiversityMetadata,
  balanceMcqOptions,
  computeExactFingerprint,
  computeSkeletonKey,
  deriveTemplateId,
  generateUniqueQuestion,
  mergeIntoRecentHistory,
  pickAlternatingDirection,
  type UniqueQuestionContext,
} from './diversity';
import {
  createRng,
  pick,
  pickDistinct,
  randInt,
  shuffle,
  uid,
  type Rng,
} from './rng';
import {
  sumCubes3D,
  validateArithmeticText,
  validateCubes3D,
  validateMatchingSet as validateMatchingSet1,
  validateQuestion as validateQuestion1,
  validateSortingSet as validateSortingSet1,
} from './validators';
import {
  capitalizeFirst,
  formatViNumber,
  normalizeNumericInput,
  numberToVietnamese,
  numberToVietnameseLarge,
} from './vietnameseNumbers';

export function generateTopicQuestion(topic: TopicId, options: GeneratorOptions): Question {
  return options.grade === 4
    ? generateTopicQuestion4(topic, options)
    : generateTopicQuestion1(topic, options);
}

export function generatePracticeSet(options: GeneratorOptions & { count: number }): Question[] {
  return options.grade === 4
    ? generatePracticeSet4(options)
    : generatePracticeSet1(options);
}

export function generateMatchingSet(options: GeneratorOptions): MatchingGameSet {
  return options.grade === 4
    ? generateMatchingSet4(options)
    : generateMatchingSet1(options);
}

export function generateSortingGrid(options: GeneratorOptions): SortingGameSet {
  return options.grade === 4
    ? generateSortingGrid4(options)
    : generateSortingGrid1(options);
}

export function generateAdventureSet(options: GeneratorOptions): Question[] {
  return options.grade === 4
    ? generateAdventureSet4(options)
    : generateAdventureSet1(options);
}

export function generateTreasureSet(options: GeneratorOptions): Question[] {
  return options.grade === 4
    ? generateTreasureSet4(options)
    : generateTreasureSet1(options);
}

export function generateMixedFinalSet(options: GeneratorOptions): Question[] {
  return options.grade === 4
    ? generateMixedFinalSet4(options)
    : generateMixedFinalSet1(options);
}

export function generateWorksheet(
  config: WorksheetConfig,
  opts?:
    | boolean
    | {
        allowCarryOver10?: boolean;
        allowDivisibilityRules?: boolean;
        recentHistory?: RecentQuestionHistory;
      },
): Question[] {
  if (config.grade === 4) {
    const allowDiv =
      typeof opts === 'object' && opts !== null
        ? opts.allowDivisibilityRules !== false
        : true;
    const recentHistory =
      typeof opts === 'object' && opts !== null ? opts.recentHistory : undefined;
    return generateWorksheet4(config, allowDiv, recentHistory);
  }
  const allowCarry =
    typeof opts === 'boolean'
      ? opts
      : typeof opts === 'object' && opts !== null
        ? opts.allowCarryOver10 === true
        : false;
  return generateWorksheet1(config, allowCarry);
}

export function createMistakeQuestionFromPair(
  pair: MatchingPair,
  wrongCardDisplay: string,
  semester: Semester,
  level: Level,
  grade: Grade = 1,
): Question {
  return grade === 4
    ? createMistakeQuestionFromPair4(pair, wrongCardDisplay, semester, level)
    : createMistakeQuestionFromPair1(pair, wrongCardDisplay, semester, level);
}

export function createMistakeQuestionFromSorting(
  expectedItem: SortingItem,
  clickedItem: SortingItem,
  direction: 'asc' | 'desc',
  semester: Semester,
  level: Level,
  grade: Grade = 1,
): Question {
  return grade === 4
    ? createMistakeQuestionFromSorting4(expectedItem, clickedItem, direction, semester, level)
    : createMistakeQuestionFromSorting1(expectedItem, clickedItem, direction, semester, level);
}

export function validateQuestion(
  q: Question,
  opts?: { allowCarryOver10?: boolean; allowDivisibilityRules?: boolean },
): ValidationResult {
  return q?.grade === 4
    ? validateQuestion4(q, { allowDivisibilityRules: opts?.allowDivisibilityRules })
    : validateQuestion1(q, { allowCarryOver10: opts?.allowCarryOver10 });
}

export function validateMatchingSet(set: MatchingGameSet): ValidationResult {
  return set?.grade === 4 ? validateMatchingSet4(set) : validateMatchingSet1(set);
}

export function validateSortingSet(set: SortingGameSet): ValidationResult {
  return set?.grade === 4 ? validateSortingSet4(set) : validateSortingSet1(set);
}

export {
  CONTEXT_OBJECTS,
  FAMILY_ROLES,
  PARAPHRASE_POOLS,
  RECENT_EXACT_LIMIT,
  RECENT_SKELETON_LIMIT,
  RECENT_TEMPLATE_LIMIT,
  ShuffleDeck,
  VIETNAMESE_NAMES,
  attachDiversityMetadata,
  balanceMcqOptions,
  capitalizeFirst,
  computeExactFingerprint,
  computeSkeletonKey,
  createContextSession,
  createRng,
  deriveTemplateId,
  formatViNumber,
  generateUniqueQuestion,
  mergeIntoRecentHistory,
  normalizeNumericInput,
  numberToVietnamese,
  numberToVietnameseLarge,
  pick,
  pickAlternatingDirection,
  pickDistinct,
  pluralLabel,
  randInt,
  shuffle,
  singularLabel,
  sumCubes3D,
  uid,
  validateArithmeticText,
  validateCubes3D,
  validateMatchingSet4,
  validateQuestion4,
  validateSortingSet4,
  type ContextObject,
  type ContextObjectCategory,
  type ContextSession,
  type ParaphrasePoolKey,
  type Rng,
  type UniqueQuestionContext,
};

export const generatorModule: GeneratorModuleContract = {
  numberToVietnamese,
  numberToVietnameseLarge,
  generateTopicQuestion,
  generatePracticeSet,
  generateMatchingSet,
  generateSortingGrid,
  generateAdventureSet,
  generateTreasureSet,
  generateMixedFinalSet,
  generateWorksheet,
  createMistakeQuestionFromPair,
  createMistakeQuestionFromSorting,
  validateQuestion,
  validateMatchingSet,
  validateSortingSet,
};
