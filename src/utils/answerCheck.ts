import { normalizeNumericInput } from '../generators/vietnameseNumbers';
import type { Question } from '../types';
import { checkFractionAnswer } from './fraction';

export type AnswerEvaluation = 'correct' | 'needs_simplify' | 'zero_denominator' | 'wrong';

/**
 * Single source of truth for checking answers across Practice, Mini-games, Mock Exam, and Mistakes Review.
 * - multiple_choice: case-insensitive trimmed match (and numeric space-normalized fallback)
 * - number_input / number_with_unit: ignores thousand-separator spaces ("12 500" === "12500")
 * - fraction: exact BigInt fraction check via checkFractionAnswer
 */
export function evaluateAnswer(
  question: Question,
  rawAnswer: string,
  requireSimplifiedFraction = true,
): AnswerEvaluation {
  const trimmed = rawAnswer.trim();
  if (!trimmed) return 'wrong';

  if (question.answerType === 'fraction') {
    return checkFractionAnswer(trimmed, question.correctAnswer, requireSimplifiedFraction);
  }

  if (question.answerType === 'number_input' || question.answerType === 'number_with_unit') {
    const normUser = normalizeNumericInput(trimmed);
    const normExpected = normalizeNumericInput(question.correctAnswer);
    if (!normUser) return 'wrong';
    // Compare numerically if both are pure integer digits (handles leading zeros like "05" vs "5" gracefully)
    if (/^\d+$/.test(normUser) && /^\d+$/.test(normExpected)) {
      return BigInt(normUser) === BigInt(normExpected) ? 'correct' : 'wrong';
    }
    return normUser.toLowerCase() === normExpected.toLowerCase() ? 'correct' : 'wrong';
  }

  // multiple_choice
  if (trimmed.toLowerCase() === question.correctAnswer.trim().toLowerCase()) {
    return 'correct';
  }
  const normUser = normalizeNumericInput(trimmed).toLowerCase();
  const normExpected = normalizeNumericInput(question.correctAnswer).toLowerCase();
  return normUser === normExpected ? 'correct' : 'wrong';
}
