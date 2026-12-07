import arcanosData from '../data/arcanos.json';
import type { Arcano, TipoMazo } from '../types/oracle';
import { MINOR_ARCANA } from './minorArcana';

export const MAJOR_ARCANA: readonly Arcano[] = (arcanosData as Arcano[]).map((a) => ({
  ...a,
  arcanaType: 'mayor',
}));

export const FULL_DECK: readonly Arcano[] = [...MAJOR_ARCANA, ...MINOR_ARCANA];

/**
 * Devuelve el mazo activo según la selección del usuario:
 * - 'mayores': 22 Arcanos Mayores
 * - 'completa': 78 Arcanos (22 Mayores + 56 Menores)
 */
export function getDeckByMode(tipoMazo: TipoMazo): readonly Arcano[] {
  return tipoMazo === 'completa' ? FULL_DECK : MAJOR_ARCANA;
}
