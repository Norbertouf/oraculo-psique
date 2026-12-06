export const EMPTY_QUESTION_ERROR =
  'Por favor, escribe tu pregunta o intención antes de barajar las cartas.';

/**
 * Valida que el usuario haya introducido una pregunta o intención no vacía
 * antes de permitir barajar o extraer cartas.
 */
export function validateQuestionForShuffle(pregunta: string): string | null {
  if (!pregunta.trim()) {
    return EMPTY_QUESTION_ERROR;
  }
  return null;
}
