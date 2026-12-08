import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import type { LecturaResultado } from '../../types/oracle';
import {
  clearAllUserHistory,
  loadByokUnlocked,
  loadJournal,
  saveByokUnlocked,
  saveJournalEntry,
} from '../storageService';

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? (store.get(key) as string) : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
}

const originalLocal = globalThis.localStorage;
const originalSession = globalThis.sessionStorage;

beforeEach(() => {
  Object.defineProperty(globalThis, 'localStorage', {
    value: createMemoryStorage(),
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, 'sessionStorage', {
    value: createMemoryStorage(),
    configurable: true,
    writable: true,
  });
});

afterEach(() => {
  Object.defineProperty(globalThis, 'localStorage', {
    value: originalLocal,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(globalThis, 'sessionStorage', {
    value: originalSession,
    configurable: true,
    writable: true,
  });
});

describe('storageService (privacidad y borrado total de historial)', () => {
  it('clearAllUserHistory vacía completamente el Diario y limpia rastros de sesión', () => {
    const sample: LecturaResultado = {
      id: 'lectura-privacidad-1',
      fechaIso: '2026-12-07T00:00:00.000Z',
      pregunta: 'Consulta personal confidencial',
      enfoque: 'mistico',
      tipoTirada: '1-carta',
      motorUsado: 'local',
      cartas: [
        {
          id: '0',
          nombre: 'El Loco',
          numeroRomano: '0',
          arquetipo: 'El Impulso Ciego',
          invertida: false,
          posicion: 'Eje Central',
          simboloSvg: 'fool',
        },
      ],
      markdown: '### 🧭 Veredicto\n> SÍ: Adelante.',
    };

    saveJournalEntry(sample);
    sessionStorage.setItem('oraculo_psique_key_openai', 'sk-temp');
    sessionStorage.setItem('unrelated_key', 'keep-me');

    expect(loadJournal()).toHaveLength(1);

    clearAllUserHistory();

    expect(loadJournal()).toEqual([]);
    expect(sessionStorage.getItem('oraculo_psique_key_openai')).toBeNull();
    expect(sessionStorage.getItem('unrelated_key')).toBe('keep-me');
  });

  it('el panel BYOK arranca bloqueado por defecto y persiste desbloqueado solo en sessionStorage', () => {
    expect(loadByokUnlocked()).toBe(false);
    saveByokUnlocked(true);
    expect(loadByokUnlocked()).toBe(true);
    expect(sessionStorage.getItem('oraculo_psique_byok_unlocked')).toBe('true');

    clearAllUserHistory();
    expect(loadByokUnlocked()).toBe(false);
  });
});
