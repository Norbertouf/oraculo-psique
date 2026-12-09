export const SILENT_CONSULTATION_LABEL = 'Consulta íntima en silencio (cuestión reservada)';

/**
 * Indica si la consulta se realiza en silencio (sin pregunta escrita previa).
 */
export function isSilentQuestion(pregunta: string): boolean {
  return pregunta.trim().length === 0;
}

/**
 * Valida la pregunta antes de barajar.
 * Se permite dejarla en blanco para realizar una consulta íntima en silencio
 * y verificar la pureza del azar antes de revelar la cuestión.
 */
export function validateQuestionForShuffle(_pregunta: string): string | null {
  return null;
}
