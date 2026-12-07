import { describe, expect, it } from 'vitest';
import { parseHeroVerdict } from '../verdictParser';

describe('verdictParser (extracción de veredicto real de IA y motor local)', () => {
  it('extrae exactamente la frase real de OpenAI sin cita (>) y elimina la sección del cuerpo', () => {
    const openaiOutput = [
      '### 🧭 Veredicto e Inclinación del Oráculo',
      '',
      'SÍ, CON UNA CONDICIÓN: Debes confrontar tus miedos internos antes de salir.',
      '',
      '### 🎬 La Escena',
      'La Luna ilumina un terreno ambiguo donde conviene separar intuición de temor.',
      '',
      '### 🪞 La Verdad Incómoda / El Giro',
      'Lo que postergas no es falta de tiempo, sino miedo al error.',
      '',
      '### 🔥 El Cierre y Pregunta para la Mesa',
      'Da un paso medido esta semana.',
    ].join('\n');

    const parsed = parseHeroVerdict(openaiOutput);
    expect(parsed).not.toBeNull();
    expect(parsed?.badge).toEqual({ kind: 'cond', label: 'SÍ, CON ESTA CONDICIÓN' });
    expect(parsed?.sentence).toBe('Debes confrontar tus miedos internos antes de salir.');
    expect(parsed?.bodyMarkdown).not.toContain('Veredicto e Inclinación del Oráculo');
    expect(parsed?.bodyMarkdown.startsWith('### 🎬 La Escena')).toBe(true);
  });

  it('soporta también el formato con cita (>), separador (---) y prefijos SÍ: / NO: en negrita', () => {
    const localYes = [
      '### 🧭 Veredicto e Inclinación del Oráculo',
      '> SÍ: Salta sin red; la lucidez llegará en el aire.',
      '',
      '---',
      '',
      '### 🎬 La Escena',
      'Texto de la escena.',
    ].join('\n');

    const parsedYes = parseHeroVerdict(localYes);
    expect(parsedYes?.badge).toEqual({ kind: 'yes', label: 'SÍ · CAMINO ABIERTO' });
    expect(parsedYes?.sentence).toBe('Salta sin red; la lucidez llegará en el aire.');
    expect(parsedYes?.bodyMarkdown.startsWith('### 🎬 La Escena')).toBe(true);

    const boldNo = [
      '## Veredicto e Inclinación del Oráculo',
      '',
      '**NO:** No firmes nada hoy sin revisar la letra pequeña.',
      '',
      '### 🎬 La Escena',
      'Escena de cautela.',
    ].join('\n');

    const parsedNo = parseHeroVerdict(boldNo);
    expect(parsedNo?.badge).toEqual({ kind: 'no', label: 'NO · FRENO ACTIVO' });
    expect(parsedNo?.sentence).toBe('No firmes nada hoy sin revisar la letra pequeña.');
    expect(parsedNo?.bodyMarkdown.startsWith('### 🎬 La Escena')).toBe(true);
  });
});
