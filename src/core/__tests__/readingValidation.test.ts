import { describe, expect, it, vi } from 'vitest';
import arcanosData from '../../data/arcanos.json';
import type { Arcano } from '../../types/oracle';
import * as shuffleModule from '../cryptoShuffle';
import { EMPTY_QUESTION_ERROR, validateQuestionForShuffle } from '../readingValidation';

const ARCANOS = arcanosData as Arcano[];

describe('readingValidation (bloqueo sin pregunta previa)', () => {
  it('impide barajar o extraer cartas cuando la pregunta está vacía o solo tiene espacios', () => {
    const drawSpy = vi.spyOn(shuffleModule, 'drawArcanos');

    for (const emptyInput of ['', '   ', '\n\t  ']) {
      const error = validateQuestionForShuffle(emptyInput);
      expect(error).toBe(EMPTY_QUESTION_ERROR);
      if (!error) {
        shuffleModule.drawArcanos(ARCANOS, '1-carta', false);
      }
    }

    expect(drawSpy).not.toHaveBeenCalled();
    drawSpy.mockRestore();
  });

  it('permite barajar cuando existe una pregunta válida', () => {
    expect(validateQuestionForShuffle('¿Debo aceptar esta propuesta?')).toBeNull();
  });
});
