export const EXCLUDED_API_HOSTS = [
  'api.openai.com',
  'api.anthropic.com',
  'generativelanguage.googleapis.com',
  'api.groq.com',
  'api.deepseek.com',
  'api.mistral.ai',
  'openrouter.ai',
] as const;

/**
 * Construye la ruta del Service Worker respetando import.meta.env.BASE_URL
 * (compatible con '/' en raíz y '/oraculo-psique/' en GitHub Pages).
 */
export function buildServiceWorkerUrl(baseUrl = '/'): string {
  const clean = baseUrl.trim() || '/';
  const normalized = clean.endsWith('/') ? clean : `${clean}/`;
  return `${normalized}sw.js`;
}

/**
 * Determina si una URL debe ser estrictamente network-only (APIs de IA, Cloudflare Workers
 * u orígenes externos) y nunca cachearse en el Service Worker.
 */
export function isExcludedApiRequest(
  urlString: string,
  appOrigin = 'https://norbertouf.github.io',
): boolean {
  try {
    const parsed = new URL(urlString, appOrigin);
    if (
      (EXCLUDED_API_HOSTS as readonly string[]).includes(parsed.hostname) ||
      parsed.hostname.endsWith('.workers.dev')
    ) {
      return true;
    }
    return parsed.origin !== appOrigin;
  } catch {
    return true;
  }
}

/**
 * Registra el Service Worker únicamente en producción (import.meta.env.PROD).
 */
export function registerServiceWorker(): void {
  if (!import.meta.env.PROD) return;
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

  const swUrl = buildServiceWorkerUrl(import.meta.env.BASE_URL || './');

  window.addEventListener('load', () => {
    void navigator.serviceWorker.register(swUrl).catch(() => {
      // Silencioso si el navegador restringe Service Workers (p. ej. navegación privada estricta)
    });
  });
}
