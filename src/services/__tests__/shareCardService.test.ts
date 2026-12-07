import { describe, expect, it } from 'vitest';
import type { LecturaResultado } from '../../types/oracle';
import {
  buildShareCardPayload,
  SHARE_CARD_HEIGHT,
  SHARE_CARD_WIDTH,
} from '../shareCardService';

describe('shareCardService (Tarjeta visual compartible 1080x1350)', () => {
  it('define las dimensiones verticales 1080x1350 px', () => {
    expect(SHARE_CARD_WIDTH).toBe(1080);
    expect(SHARE_CARD_HEIGHT).toBe(1350);
  });

  it('construye los datos de una tirada de 1 carta con veredicto real, enfoque y sello Noruf_Labs', () => {
    const lectura: LecturaResultado = {
      id: 'share-1',
      fechaIso: '2026-12-07T19:00:00.000Z',
      pregunta: '¿Debo lanzar el proyecto esta semana?',
      enfoque: 'mistico',
      tipoTirada: '1-carta',
      motorUsado: 'courtesy',
      cartas: [
        {
          id: '17',
          nombre: 'La Estrella',
          numeroRomano: 'XVII',
          arquetipo: 'La Guía Serena',
          invertida: false,
          posicion: 'Eje Central',
          simboloSvg: 'star',
        },
      ],
      markdown: [
        '### 🧭 Veredicto e Inclinación del Oráculo',
        '',
        'SÍ: Avanza con claridad; el terreno está despejado.',
        '',
        '### 🎬 La Escena',
        'La Estrella marca un horizonte limpio.',
      ].join('\n'),
    };

    const payload = buildShareCardPayload(lectura, '/oraculo-psique/');
    expect(payload.headerTitle).toBe('ORÁCULO DE LA PSIQUE');
    expect(payload.enfoqueLabel).toBe('TRADICIÓN MÍSTICA');
    expect(payload.tiradaLabel).toBe('Espejo Directo · 1 Carta');
    expect(payload.badge).toEqual({ kind: 'yes', label: 'SÍ · CAMINO ABIERTO' });
    expect(payload.headline).toBe('Avanza con claridad; el terreno está despejado.');
    expect(payload.cards).toEqual([
      {
        id: '17',
        imageUrl: '/oraculo-psique/cards/17.webp',
        nombre: 'La Estrella',
        numeroRomano: 'XVII',
        posicion: 'Eje Central',
        invertida: false,
      },
    ]);
    expect(payload.filename).toBe('oraculo-psique-tarjeta-2026-12-07.png');
    expect(payload.footerSeal).toContain('Noruf_Labs');
  });

  it('preserva cartas invertidas y soporta tirada de 5 cartas (La Decisión)', () => {
    const lectura5: LecturaResultado = {
      id: 'share-5',
      fechaIso: '2026-12-07T19:30:00.000Z',
      pregunta: '¿Camino A o Camino B?',
      enfoque: 'junguiano',
      tipoTirada: '5-decision',
      motorUsado: 'local',
      cartas: [
        { id: '0', nombre: 'El Loco', numeroRomano: '0', arquetipo: 'Impulso', invertida: false, posicion: 'Situación Actual', simboloSvg: 'fool' },
        { id: '1', nombre: 'El Mago', numeroRomano: 'I', arquetipo: 'Alquimista', invertida: false, posicion: 'Camino A · Desarrollo', simboloSvg: 'magician' },
        { id: '19', nombre: 'El Sol', numeroRomano: 'XIX', arquetipo: 'Claridad', invertida: false, posicion: 'Camino A · Desenlace', simboloSvg: 'sun' },
        { id: '15', nombre: 'El Diablo', numeroRomano: 'XV', arquetipo: 'Sombra', invertida: true, posicion: 'Camino B · Desarrollo', simboloSvg: 'devil' },
        { id: '16', nombre: 'La Torre', numeroRomano: 'XVI', arquetipo: 'Ruptura', invertida: true, posicion: 'Camino B · Desenlace', simboloSvg: 'tower' },
      ],
      markdown: '### 🧭 Veredicto e Inclinación del Oráculo\n> SÍ, CON UNA CONDICIÓN: Elige el camino que sostengas con hechos.',
    };

    const payload = buildShareCardPayload(lectura5, './');
    expect(payload.enfoqueLabel).toBe('PSICOLOGÍA JUNGUIANA');
    expect(payload.tiradaLabel).toBe('La Decisión · 5 Cartas');
    expect(payload.badge).toEqual({ kind: 'cond', label: 'SÍ, CON ESTA CONDICIÓN' });
    expect(payload.cards).toHaveLength(5);
    expect(payload.cards[3].invertida).toBe(true);
    expect(payload.cards[4].imageUrl).toBe('./cards/16.webp');
  });

  it('soporta Arcanos Menores en la tarjeta compartible usando lámina vectorial de palo (imageUrl null)', () => {
    const lecturaMenor: LecturaResultado = {
      id: 'share-minor-1',
      fechaIso: '2026-12-07T19:50:00.000Z',
      pregunta: '¿Cómo enfoco esta negociación?',
      enfoque: 'mistico',
      tipoTirada: '1-carta',
      motorUsado: 'local',
      cartas: [
        {
          id: 'espadas-13',
          nombre: 'Reina de Espadas',
          numeroRomano: 'REINA',
          arquetipo: 'El Criterio Independiente',
          invertida: true,
          posicion: 'Eje Central',
          simboloSvg: 'espadas',
          palo: 'espadas',
        },
      ],
      markdown: '### 🧭 Veredicto e Inclinación del Oráculo\n> NO: La dureza excesiva nubla tu objetividad.',
    };

    const payload = buildShareCardPayload(lecturaMenor, './');
    expect(payload.badge).toEqual({ kind: 'no', label: 'NO · FRENO ACTIVO' });
    expect(payload.cards[0]).toEqual({
      id: 'espadas-13',
      imageUrl: null,
      palo: 'espadas',
      nombre: 'Reina de Espadas',
      numeroRomano: 'REINA',
      posicion: 'Eje Central',
      invertida: true,
    });
  });
});
