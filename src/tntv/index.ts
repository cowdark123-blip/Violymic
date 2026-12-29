export * from './types';
export { TNTV_ICON_CATALOG, type TntvIconEntry, type TntvIconKey } from './iconCatalog';
export {
  VI_ALPHABET_29,
  compareViAlphabet,
  normalizeText,
  stripTone,
  getTone,
  parseSyllable,
  extractSyllables,
  textHasRhyme,
  textHasOnset,
  checkOrthography,
  isAmbiguousSpelling,
  AMBIGUOUS_SPELLING_WORDS,
  computeQuestionFingerprint,
  validateTntvQuestion,
} from './vietnamesePhonology';
export * from './dictionary';
export { CURATED_BANK } from './curatedBank';
export { LEGACY_RAW_BANK, adaptLegacyQuestions, deduplicateQuestions } from './legacyAdapter';
export {
  generateV8Exam,
  generateTntvPracticeSet,
  checkTntvAnswer,
  getTntvBankStats,
  TNTV_POINTS_PER_QUESTION,
  TNTV_EXAM_SIZE,
  type TntvCheckResult,
} from './examEngine';
export {
  TNTV_STORAGE_KEY,
  loadTntvState,
  saveTntvState,
  recordTntvAttempt,
  recordTntvExamResult,
  appendTntvRecentHistory,
  clearTntvRecentHistory,
  resolveTntvMistake,
  createDefaultTntvState,
} from './storage';
