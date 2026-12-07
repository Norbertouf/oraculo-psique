import { describe, expect, it } from 'vitest';
import arcanosData from '../../data/arcanos.json';
import type { Arcano, CartaExtraida, EnfoqueOraculo } from '../../types/oracle';
import { FULL_DECK } from '../deckData';
import { MINOR_ARCANA } from '../minorArcana';
import { enforceMaxWords, generateLocalReading } from '../localEngine';
import { buildMasterPrompt } from '../promptBuilder';

const ARCANOS = arcanosData as Arcano[];

function extractVerdict(markdown: string): string {
  const match = markdown.match(/### 🧭 Veredicto e Inclinación del Oráculo\s*\n>\s*(.+)/);
  return match ? match[1].trim() : '';
}

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

const VERDICT_PREFIX_REGEX = /^(SÍ:|NO:|SÍ, CON UNA CONDICIÓN:)/;

describe('localEngine y arcanos.json (Motor Offline Literario)', () => {
  it('contiene los 22 Arcanos Mayores (0..21) con veredicto <= 15 palabras, prefijo claro y pregunta para la mesa', () => {
    expect(ARCANOS).toHaveLength(22);
    ARCANOS.forEach((arcano, idx) => {
      expect(arcano.id).toBe(String(idx));
      const bloques = [
        arcano.junguiano.upright,
        arcano.junguiano.reversed,
        arcano.mistico.upright,
        arcano.mistico.reversed,
      ];
      for (const b of bloques) {
        expect(b.veredictoBase).toMatch(VERDICT_PREFIX_REGEX);
        expect(countWords(b.veredictoBase)).toBeLessThanOrEqual(15);
        expect(b.preguntaMesa.trim().length).toBeGreaterThan(10);
      }
    });
  });

  it('enforceMaxWords recorta correctamente a <= 15 palabras', () => {
    const larga = 'uno dos tres cuatro cinco seis siete ocho nueve diez once doce trece catorce quince dieciseis';
    const resultado = enforceMaxWords(larga, 15);
    expect(countWords(resultado)).toBe(15);
  });

  it('genera lectura literaria de 1 y 3 cartas en ambos enfoques con <= 15 palabras y 3 bloques para leer en voz alta', () => {
    const enfoques: EnfoqueOraculo[] = ['junguiano', 'mistico'];

    for (const enfoque of enfoques) {
      const unaCarta: CartaExtraida[] = [
        { arcano: ARCANOS[0], invertida: false, posicion: 'Eje Central', revelada: true },
      ];
      const pregunta1 = '¿Debo dejar este trabajo ahora?';
      const md1 = generateLocalReading(pregunta1, enfoque, unaCarta);
      expect(md1).toContain('### 🧭 Veredicto e Inclinación del Oráculo');
      expect(md1).toContain('### 🎬 La Escena');
      expect(md1).toContain('### 🪞 La Verdad Incómoda / El Giro');
      expect(md1).toContain('### 🔥 El Cierre y Pregunta para la Mesa');
      expect(md1).toContain('**Para comentar en la mesa:**');
      expect(md1).toContain(pregunta1);

      const v1 = extractVerdict(md1);
      expect(v1).toMatch(VERDICT_PREFIX_REGEX);
      expect(countWords(v1)).toBeGreaterThan(0);
      expect(countWords(v1)).toBeLessThanOrEqual(15);

      const tresCartas: CartaExtraida[] = [
        { arcano: ARCANOS[12], invertida: true, posicion: 'Origen / Bloqueo', revelada: true },
        { arcano: ARCANOS[16], invertida: false, posicion: 'Realidad Presente', revelada: true },
        { arcano: ARCANOS[19], invertida: false, posicion: 'Desenlace Potencial', revelada: true },
      ];
      const pregunta3 = '¿Cómo evolucionará nuestra sociedad?';
      const md3 = generateLocalReading(pregunta3, enfoque, tresCartas);
      expect(md3).toContain('### 🎬 La Escena');
      expect(md3).toContain('### 🪞 La Verdad Incómoda / El Giro');
      expect(md3).toContain('### 🔥 El Cierre y Pregunta para la Mesa');
      expect(md3).toContain('**Para comentar en la mesa:**');
      expect(md3).toContain(pregunta3);

      const v3 = extractVerdict(md3);
      expect(v3).toMatch(VERDICT_PREFIX_REGEX);
      expect(countWords(v3)).toBeGreaterThan(0);
      expect(countWords(v3)).toBeLessThanOrEqual(15);

      const cincoCartas: CartaExtraida[] = [
        { arcano: ARCANOS[1], invertida: false, posicion: 'Situación Actual', revelada: true },
        { arcano: ARCANOS[6], invertida: false, posicion: 'Camino A · Desarrollo', revelada: true },
        { arcano: ARCANOS[19], invertida: false, posicion: 'Camino A · Desenlace', revelada: true },
        { arcano: ARCANOS[15], invertida: true, posicion: 'Camino B · Desarrollo', revelada: true },
        { arcano: ARCANOS[16], invertida: true, posicion: 'Camino B · Desenlace', revelada: true },
      ];
      const pregunta5 = '¿Acepto el nuevo puesto o emprendo por mi cuenta?';
      const md5 = generateLocalReading(pregunta5, enfoque, cincoCartas);
      expect(md5).toContain('### 🧭 Veredicto e Inclinación del Oráculo');
      expect(md5).toContain('### 🎬 La Escena');
      expect(md5).toContain('### 🪞 La Verdad Incómoda / El Giro');
      expect(md5).toContain('### 🔥 El Cierre y Pregunta para la Mesa');
      expect(md5).toContain('Situación Actual');
      expect(md5).toContain('Camino A');
      expect(md5).toContain('Camino B');
      expect(md5).toContain('**Para comentar en la mesa:**');
      expect(md5).toContain(pregunta5);

      const v5 = extractVerdict(md5);
      expect(v5).toMatch(VERDICT_PREFIX_REGEX);
      expect(countWords(v5)).toBeGreaterThan(0);
      expect(countWords(v5)).toBeLessThanOrEqual(15);

      const prompt5 = buildMasterPrompt(pregunta5, enfoque, cincoCartas);
      expect(prompt5).toContain('[Situación Actual]');
      expect(prompt5).toContain('[Camino A · Desarrollo]');
      expect(prompt5).toContain('[Camino A · Desenlace]');
      expect(prompt5).toContain('[Camino B · Desarrollo]');
      expect(prompt5).toContain('[Camino B · Desenlace]');
    }
  });

  it('valida la integridad de los 56 Arcanos Menores (78 en total) y genera lecturas offline con ellos', () => {
    expect(MINOR_ARCANA).toHaveLength(56);
    expect(FULL_DECK).toHaveLength(78);

    for (const palo of ['bastos', 'copas', 'espadas', 'oros'] as const) {
      const delPalo = MINOR_ARCANA.filter((c) => c.palo === palo);
      expect(delPalo).toHaveLength(14);
    }

    for (const arcano of MINOR_ARCANA) {
      const bloques = [
        arcano.junguiano.upright,
        arcano.junguiano.reversed,
        arcano.mistico.upright,
        arcano.mistico.reversed,
      ];
      for (const b of bloques) {
        expect(b.veredictoBase).toMatch(VERDICT_PREFIX_REGEX);
        expect(countWords(b.veredictoBase)).toBeLessThanOrEqual(15);
        expect(b.preguntaMesa.trim().length).toBeGreaterThan(10);
      }
    }

    const tiradaMenor: CartaExtraida[] = [
      { arcano: MINOR_ARCANA[0], invertida: false, posicion: 'Origen / Bloqueo', revelada: true },
      { arcano: MINOR_ARCANA[20], invertida: true, posicion: 'Realidad Presente', revelada: true },
      { arcano: MINOR_ARCANA[55], invertida: false, posicion: 'Desenlace Potencial', revelada: true },
    ];
    const md = generateLocalReading('¿Conviene cerrar este acuerdo este mes?', 'mistico', tiradaMenor);
    expect(md).toContain('As de Bastos');
    expect(md).toContain('Rey de Oros');
    const verdict = extractVerdict(md);
    expect(verdict).toMatch(VERDICT_PREFIX_REGEX);
    expect(countWords(verdict)).toBeLessThanOrEqual(15);
  });
});
