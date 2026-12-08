import type { VozOraculo } from '../../types/oracle';

const COURTESY_STORAGE_KEY = 'oraculo_psique_courtesy_remaining';
export const COURTESY_DEFAULT_LIMIT = 10;
export const DEFAULT_COURTESY_WORKER_URL =
  'https://oraculo-psique-cortesia.norbertouf.workers.dev';

export function getCourtesyWorkerUrl(): string {
  const url = import.meta.env.VITE_COURTESY_WORKER_URL;
  if (typeof url === 'string') {
    return url.trim();
  }
  return DEFAULT_COURTESY_WORKER_URL;
}

export function getCourtesyRemaining(): number {
  try {
    const raw = localStorage.getItem(COURTESY_STORAGE_KEY);
    if (raw === null) return COURTESY_DEFAULT_LIMIT;
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) ? Math.max(0, parsed) : COURTESY_DEFAULT_LIMIT;
  } catch {
    return COURTESY_DEFAULT_LIMIT;
  }
}

export function setCourtesyRemaining(remaining: number): void {
  try {
    localStorage.setItem(COURTESY_STORAGE_KEY, String(Math.max(0, Math.floor(remaining))));
  } catch {
    // Ignorar errores de almacenamiento en navegación privada estricta
  }
}

export function isCourtesyAvailable(): boolean {
  return Boolean(getCourtesyWorkerUrl()) && getCourtesyRemaining() > 0;
}

interface CourtesyResponse {
  text?: string;
  remaining?: number;
  error?: string;
}

/**
 * Ejecuta una lectura a través del Cloudflare Worker de cortesía (cuando VITE_COURTESY_WORKER_URL está configurada).
 */
export async function generateCourtesyReading(
  prompt: string,
  voice: VozOraculo = 'sensato',
): Promise<{ text: string; remaining: number }> {
  const endpoint = getCourtesyWorkerUrl();
  if (!endpoint) {
    throw new Error('VITE_COURTESY_WORKER_URL no está configurada.');
  }

  const controller = new AbortController();
  const timer = globalThis.setTimeout(() => controller.abort(), 25000);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt, voice }),
      signal: controller.signal,
    });

    const data = (await response.json().catch(() => ({}))) as CourtesyResponse;

    if (response.status === 429) {
      setCourtesyRemaining(0);
      throw new Error(data.error || 'Se han agotado las 10 lecturas de cortesía.');
    }

    if (!response.ok || !data.text?.trim()) {
      throw new Error(data.error || `Error en el servicio de cortesía (HTTP ${response.status}).`);
    }

    const nextRemaining =
      typeof data.remaining === 'number'
        ? Math.max(0, data.remaining)
        : Math.max(0, getCourtesyRemaining() - 1);
    setCourtesyRemaining(nextRemaining);

    return { text: data.text.trim(), remaining: nextRemaining };
  } finally {
    globalThis.clearTimeout(timer);
  }
}
