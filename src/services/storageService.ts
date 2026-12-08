import type { LecturaResultado, ProveedorLLM } from '../types/oracle';

const JOURNAL_KEY = 'oraculo_psique_journal_v2';
const SESSION_API_KEY_PREFIX = 'oraculo_psique_key_';
const LOCAL_API_KEY_PREFIX = 'oraculo_psique_persisted_key_';
const REMEMBER_FLAG_KEY = 'oraculo_psique_remember_key';
const LAST_PROVIDER_KEY = 'oraculo_psique_last_provider';
const BYOK_UNLOCKED_KEY = 'oraculo_psique_byok_unlocked';

const VALID_PROVIDERS: readonly ProveedorLLM[] = [
  'openai',
  'gemini',
  'anthropic',
  'deepseek',
  'groq',
  'mistral',
];

export function loadLastProvider(): ProveedorLLM | null {
  try {
    const raw = localStorage.getItem(LAST_PROVIDER_KEY);
    if (raw && (VALID_PROVIDERS as readonly string[]).includes(raw)) {
      return raw as ProveedorLLM;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveLastProvider(provider: ProveedorLLM): void {
  try {
    localStorage.setItem(LAST_PROVIDER_KEY, provider);
  } catch {
    // Ignorar errores de almacenamiento en navegación privada estricta
  }
}

export function loadJournal(): LecturaResultado[] {
  try {
    const raw = localStorage.getItem(JOURNAL_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LecturaResultado[]) : [];
  } catch {
    return [];
  }
}

export function saveJournalEntry(entry: LecturaResultado): LecturaResultado[] {
  const current = loadJournal();
  const filtered = current.filter((item) => item.id !== entry.id);
  const updated = [entry, ...filtered];
  localStorage.setItem(JOURNAL_KEY, JSON.stringify(updated));
  return updated;
}

export function deleteJournalEntry(id: string): LecturaResultado[] {
  const updated = loadJournal().filter((item) => item.id !== id);
  localStorage.setItem(JOURNAL_KEY, JSON.stringify(updated));
  return updated;
}

export function clearJournal(): void {
  try {
    localStorage.removeItem(JOURNAL_KEY);
  } catch {
    // Ignorar errores de almacenamiento en navegación privada estricta
  }
}

/**
 * Borra todas las lecturas guardadas en el Diario (localStorage)
 * y limpia cualquier rastro temporal de sesión (sessionStorage).
 */
export function clearAllUserHistory(): void {
  try {
    localStorage.removeItem(JOURNAL_KEY);
  } catch {
    // Ignorar errores de almacenamiento
  }

  try {
    if (typeof sessionStorage !== 'undefined') {
      const keysToRemove: string[] = [];
      for (let i = 0; i < sessionStorage.length; i++) {
        const k = sessionStorage.key(i);
        if (k && k.startsWith('oraculo_psique_')) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => sessionStorage.removeItem(k));
    }
  } catch {
    // Ignorar errores de almacenamiento
  }
}

export function getRememberKeyFlag(): boolean {
  try {
    return localStorage.getItem(REMEMBER_FLAG_KEY) === 'true';
  } catch {
    return false;
  }
}

export function loadByokUnlocked(): boolean {
  try {
    return sessionStorage.getItem(BYOK_UNLOCKED_KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveByokUnlocked(unlocked: boolean): void {
  try {
    if (unlocked) {
      sessionStorage.setItem(BYOK_UNLOCKED_KEY, 'true');
    } else {
      sessionStorage.removeItem(BYOK_UNLOCKED_KEY);
    }
  } catch {
    // Ignorar errores de almacenamiento en navegación privada estricta
  }
}

export function loadApiKey(provider: ProveedorLLM): string {
  try {
    const sessionVal = sessionStorage.getItem(`${SESSION_API_KEY_PREFIX}${provider}`);
    if (sessionVal) return sessionVal;
    if (getRememberKeyFlag()) {
      return localStorage.getItem(`${LOCAL_API_KEY_PREFIX}${provider}`) ?? '';
    }
    return '';
  } catch {
    return '';
  }
}

export function saveApiKey(provider: ProveedorLLM, key: string, rememberOnDevice: boolean): void {
  try {
    const clean = key.trim();
    if (clean) {
      sessionStorage.setItem(`${SESSION_API_KEY_PREFIX}${provider}`, clean);
      saveLastProvider(provider);
    } else {
      sessionStorage.removeItem(`${SESSION_API_KEY_PREFIX}${provider}`);
    }

    if (rememberOnDevice) {
      localStorage.setItem(REMEMBER_FLAG_KEY, 'true');
      saveLastProvider(provider);
      if (clean) {
        localStorage.setItem(`${LOCAL_API_KEY_PREFIX}${provider}`, clean);
      } else {
        localStorage.removeItem(`${LOCAL_API_KEY_PREFIX}${provider}`);
      }
    } else {
      localStorage.removeItem(REMEMBER_FLAG_KEY);
      localStorage.removeItem(`${LOCAL_API_KEY_PREFIX}${provider}`);
    }
  } catch {
    // Ignorar errores de almacenamiento en navegación privada estricta
  }
}
