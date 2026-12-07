/* Service Worker Offline — Oráculo de la Psique (Noruf_Labs) */
const CACHE_NAME = 'oraculo-psique-static-v1';

const EXCLUDED_API_HOSTS = [
  'api.openai.com',
  'api.anthropic.com',
  'generativelanguage.googleapis.com',
  'api.groq.com',
  'api.deepseek.com',
  'api.mistral.ai',
  'openrouter.ai',
];

function isExternalOrApiRequest(request) {
  if (request.method !== 'GET') return true;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return true;
  if (
    EXCLUDED_API_HOSTS.includes(url.hostname) ||
    url.hostname.endsWith('.workers.dev')
  ) {
    return true;
  }
  return false;
}

function getCorePrecacheUrls() {
  const scope = self.registration.scope;
  const baseAssets = [
    '',
    'index.html',
    'manifest.webmanifest',
    'icon-192.png',
    'icon-512.png',
    'apple-touch-icon.png',
  ];
  const cardAssets = Array.from({ length: 22 }, (_, i) => `cards/${i}.webp`);
  return [...baseAssets, ...cardAssets].map((path) => new URL(path, scope).toString());
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) =>
        Promise.allSettled(
          getCorePrecacheUrls().map((url) =>
            fetch(url, { cache: 'no-cache' })
              .then((res) => (res.ok ? cache.put(url, res) : undefined))
              .catch(() => undefined),
          ),
        ),
      )
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys
            .filter((key) => key.startsWith('oraculo-psique-') && key !== CACHE_NAME)
            .map((key) => caches.delete(key)),
        ),
      )
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;

  // Network-only para cualquier llamada a APIs de IA, Worker de cortesía o método no-GET
  if (isExternalOrApiRequest(request)) {
    return;
  }

  // Cache-first para activos estáticos propios (HTML, JS, CSS, manifiesto, iconos y /cards/*.webp)
  event.respondWith(
    caches.match(request).then((cached) => {
      if (cached) {
        return cached;
      }

      return fetch(request)
        .then((response) => {
          if (response && response.ok && response.type === 'basic') {
            const copy = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, copy));
          }
          return response;
        })
        .catch(() => {
          if (request.mode === 'navigate') {
            const fallbackUrl = new URL('index.html', self.registration.scope).toString();
            return caches.match(fallbackUrl);
          }
          return new Response('', { status: 503, statusText: 'Offline' });
        });
    }),
  );
});
