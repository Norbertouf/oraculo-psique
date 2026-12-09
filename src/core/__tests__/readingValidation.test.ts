import { describe, expect, it, vi } from 'vitest';
import arcanosData from '../../data/arcanos.json';
import { formatReadingAsMarkdown } from '../../services/exportService';
import type { Arcano, LecturaResultado } from '../../types/oracle';
import * as shuffleModule from '../cryptoShuffle';
import { generateLocalReading } from '../localEngine';
import { buildMasterPrompt } from '../promptBuilder';
import { isSilentQuestion, validateQuestionForShuffle } from '../readingValidation';

const ARCANOS = arcanosData as Arcano[];

describe('readingValidation y flujo de consulta íntima en silencio', () => {
  it('permite barajar y extraer cartas cuando la pregunta está vacía o solo tiene espacios', () => {
    const drawSpy = vi.spyOn(shuffleModule, 'drawArcanos');

    for (const emptyInput of ['', '   ', '\n\t  ']) {
      expect(isSilentQuestion(emptyInput)).toBe(true);
      const error = validateQuestionForShuffle(emptyInput);
      expect(error).toBeNull();
      const extraidas = shuffleModule.drawArcanos(ARCANOS, '1-carta', false);
      expect(extraidas).toHaveLength(1);
    }

    expect(drawSpy).toHaveBeenCalledTimes(3);
    drawSpy.mockRestore();
  });

  it('reconoce preguntas explícitas como no silenciosas y permite barajar', () => {
    expect(isSilentQuestion('¿Debo aceptar esta propuesta?')).toBe(false);
    expect(validateQuestionForShuffle('¿Debo aceptar esta propuesta?')).toBeNull();
  });

  it('en promptBuilder instruye una interpretación pura y abierta cuando la pregunta está vacía', () => {
    const cartas = [
      { arcano: ARCANOS[1], invertida: false, posicion: 'Eje Central' as const, revelada: true },
    ];

    const promptDirecto = buildMasterPrompt('', 'mistico', cartas, 'directo');
    expect(promptDirecto).toContain('MODO CONSULTA EN SILENCIO');
    expect(promptDirecto).toContain('cuestión reservada que el consultante guarda en silencio');
    expect(promptDirecto).toContain('ORÁCULO DIRECTO');

    const promptReflexivo = buildMasterPrompt('   ', 'junguiano', cartas, 'reflexivo');
    expect(promptReflexivo).toContain('MODO CONSULTA EN SILENCIO');
    expect(promptReflexivo).toContain('ORÁCULO REFLEXIVO');
  });

  it('adapta una lectura en silencio con una nueva pregunta sobre exactamente las mismas cartas sin volver a barajar', () => {
    const drawSpy = vi.spyOn(shuffleModule, 'drawArcanos');

    // 1. Extracción inicial en silencio (sin pregunta)
    const preguntaInicial = '';
    expect(validateQuestionForShuffle(preguntaInicial)).toBeNull();
    const cartasExtraidas = shuffleModule.drawArcanos(ARCANOS, '3-cartas', true).map((c) => ({
      ...c,
      revelada: true,
    }));
    expect(drawSpy).toHaveBeenCalledTimes(1);

    const lecturaSilenciosaMd = generateLocalReading(preguntaInicial, 'mistico', cartasExtraidas);
    expect(lecturaSilenciosaMd).toContain('la cuestión que guardas en silencio');

    // 2. Revelación posterior de la pregunta sin volver a barajar (mismas cartas, posiciones y orientaciones)
    const preguntaRevelada = '¿Me conviene cambiar de ciudad este año?';
    const promptAdaptado = buildMasterPrompt(preguntaRevelada, 'mistico', cartasExtraidas, 'reflexivo');
    expect(promptAdaptado).toContain(`Pregunta del usuario: "${preguntaRevelada}"`);
    expect(promptAdaptado).not.toContain('MODO CONSULTA EN SILENCIO');
    expect(promptAdaptado).toContain('ORÁCULO REFLEXIVO');

    for (const carta of cartasExtraidas) {
      const orientacion = carta.invertida ? 'Invertida' : 'Al Derecho';
      expect(promptAdaptado).toContain(`[${carta.posicion}] ${carta.arcano.nombre} (${orientacion})`);
    }

    const lecturaAdaptadaMd = generateLocalReading(preguntaRevelada, 'mistico', cartasExtraidas);
    expect(lecturaAdaptadaMd).toContain(preguntaRevelada);

    // Verifica que nunca se volvió a barajar
    expect(drawSpy).toHaveBeenCalledTimes(1);
    drawSpy.mockRestore();

    // 3. Verifica el sello de azar verificado al exportar
    const lecturaAdaptada: LecturaResultado = {
      id: 'silent-adapted-1',
      fechaIso: '2026-12-09T00:00:00.000Z',
      pregunta: preguntaRevelada,
      extraidaEnSilencio: true,
      enfoque: 'mistico',
      voz: 'reflexivo',
      tipoTirada: '3-cartas',
      motorUsado: 'local',
      cartas: cartasExtraidas.map((c) => ({
        id: c.arcano.id,
        nombre: c.arcano.nombre,
        numeroRomano: c.arcano.numeroRomano,
        arquetipo: c.arcano.arquetipo,
        invertida: c.invertida,
        posicion: c.posicion,
        simboloSvg: c.arcano.simboloSvg,
      })),
      markdown: lecturaAdaptadaMd,
    };

    const exportedMd = formatReadingAsMarkdown(lecturaAdaptada);
    expect(exportedMd).toContain('Cartas extraídas previamente en silencio (Azar verificado)');
  });
});
