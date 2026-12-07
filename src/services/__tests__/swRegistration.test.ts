import { describe, expect, it } from 'vitest';
import { buildServiceWorkerUrl, isExcludedApiRequest } from '../swRegistration';

describe('swRegistration (Service Worker offline y exclusión de APIs)', () => {
  it('construye la URL del Service Worker respetando BASE_URL en raíz y subdirectorio GitHub Pages', () => {
    expect(buildServiceWorkerUrl('/')).toBe('/sw.js');
    expect(buildServiceWorkerUrl('./')).toBe('./sw.js');
    expect(buildServiceWorkerUrl('/oraculo-psique/')).toBe('/oraculo-psique/sw.js');
    expect(buildServiceWorkerUrl('/oraculo-psique')).toBe('/oraculo-psique/sw.js');
    expect(buildServiceWorkerUrl('')).toBe('/sw.js');
  });

  it('excluye todas las llamadas a APIs de IA y Cloudflare Workers (network-only)', () => {
    const appOrigin = 'https://norbertouf.github.io';

    expect(isExcludedApiRequest('https://api.openai.com/v1/chat/completions', appOrigin)).toBe(true);
    expect(isExcludedApiRequest('https://api.anthropic.com/v1/messages', appOrigin)).toBe(true);
    expect(
      isExcludedApiRequest(
        'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
        appOrigin,
      ),
    ).toBe(true);
    expect(isExcludedApiRequest('https://api.groq.com/openai/v1/chat/completions', appOrigin)).toBe(true);
    expect(isExcludedApiRequest('https://openrouter.ai/api/v1/chat/completions', appOrigin)).toBe(true);
    expect(
      isExcludedApiRequest('https://oraculo-psique-cortesia.norbertouf.workers.dev/', appOrigin),
    ).toBe(true);
  });

  it('permite cachear los activos estáticos propios y las cartas WebP del mismo origen', () => {
    const appOrigin = 'https://norbertouf.github.io';

    expect(isExcludedApiRequest('https://norbertouf.github.io/oraculo-psique/cards/17.webp', appOrigin)).toBe(
      false,
    );
    expect(isExcludedApiRequest('/oraculo-psique/manifest.webmanifest', appOrigin)).toBe(false);
    expect(isExcludedApiRequest('/oraculo-psique/assets/index.js', appOrigin)).toBe(false);
  });
});
