/**
 * Cloudflare Worker — Puente de Cortesía para Oráculo de la Psique (Noruf_Labs)
 *
 * Proxy ligero y seguro que mantiene las API Keys en el servidor (Cloudflare Secrets)
 * y aplica un límite de 10 lecturas por visitante.
 *
 * Enrutamiento según el temperamento (`voice` en el JSON de entrada, por defecto `"sensato"`):
 * - `"sensato"`: usa DeepSeek (`deepseek-chat`) si existe `DEEPSEEK_API_KEY`; si falta, cae a OpenAI (`gpt-4o-mini`).
 * - `"respetuoso"`: usa OpenAI (`gpt-4o-mini`) si existe `OPENAI_API_KEY`; si falta, cae a DeepSeek (`deepseek-chat`).
 *
 * Variables de entorno en Cloudflare:
 * - DEEPSEEK_API_KEY (Secret, usada para "sensato" y respaldo de "respetuoso")
 * - DEEPSEEK_MODEL   (Opcional, por defecto: 'deepseek-chat')
 * - OPENAI_API_KEY   (Secret, usada para "respetuoso" y respaldo de "sensato")
 * - OPENAI_MODEL     (Opcional, por defecto: 'gpt-4o-mini')
 * - ALLOWED_ORIGIN   (Opcional, por defecto: 'https://norbertouf.github.io')
 * - COURTESY_KV      (KV Namespace opcional para contador persistente entre nodos)
 */

const MAX_READINGS_PER_VISITOR = 10;
const FALLBACK_COUNTERS = new Map();

function corsHeaders(origin, allowedOrigin) {
  const allow = !allowedOrigin || allowedOrigin === '*' ? '*' : origin === allowedOrigin ? origin : allowedOrigin;
  return {
    'Access-Control-Allow-Origin': allow,
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Expose-Headers': 'X-Courtesy-Remaining',
  };
}

async function getVisitorCount(env, key) {
  if (env.COURTESY_KV) {
    const raw = await env.COURTESY_KV.get(key);
    return raw ? parseInt(raw, 10) || 0 : 0;
  }
  return FALLBACK_COUNTERS.get(key) || 0;
}

async function setVisitorCount(env, key, count) {
  if (env.COURTESY_KV) {
    await env.COURTESY_KV.put(key, String(count), { expirationTtl: 60 * 60 * 24 * 30 });
    return;
  }
  FALLBACK_COUNTERS.set(key, count);
}

export function resolveProviderForVoice(rawVoice, env) {
  const voice = rawVoice === 'respetuoso' ? 'respetuoso' : 'sensato';
  const hasDeepSeek = Boolean(env?.DEEPSEEK_API_KEY);
  const hasOpenAI = Boolean(env?.OPENAI_API_KEY);

  if (!hasDeepSeek && !hasOpenAI) {
    return null;
  }

  const useDeepSeek = voice === 'sensato' ? hasDeepSeek : !hasOpenAI;

  if (useDeepSeek) {
    return {
      voice,
      provider: 'deepseek',
      providerLabel: 'DeepSeek',
      endpoint: 'https://api.deepseek.com/chat/completions',
      model: env.DEEPSEEK_MODEL || 'deepseek-chat',
      apiKey: env.DEEPSEEK_API_KEY,
    };
  }

  return {
    voice,
    provider: 'openai',
    providerLabel: 'OpenAI',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    model: env.OPENAI_MODEL || 'gpt-4o-mini',
    apiKey: env.OPENAI_API_KEY,
  };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin') || '';
    const allowedOrigin = env.ALLOWED_ORIGIN || '*';
    const headers = {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders(origin, allowedOrigin),
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers });
    }

    if (request.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Método no permitido. Usa POST.' }), {
        status: 405,
        headers,
      });
    }

    let body;
    try {
      body = await request.json();
    } catch {
      return new Response(JSON.stringify({ error: 'Cuerpo JSON inválido.' }), {
        status: 400,
        headers,
      });
    }

    const target = resolveProviderForVoice(body?.voice, env);
    if (!target) {
      return new Response(
        JSON.stringify({
          error: 'Falta configurar DEEPSEEK_API_KEY u OPENAI_API_KEY en el Worker.',
        }),
        {
          status: 500,
          headers,
        },
      );
    }

    const prompt = typeof body?.prompt === 'string' ? body.prompt.trim() : '';
    if (!prompt || prompt.length > 8000) {
      return new Response(JSON.stringify({ error: 'Prompt ausente o demasiado largo.' }), {
        status: 400,
        headers,
      });
    }

    const visitorIp = request.headers.get('CF-Connecting-IP') || 'anonymous';
    const counterKey = `courtesy:${visitorIp}`;
    const used = await getVisitorCount(env, counterKey);

    if (used >= MAX_READINGS_PER_VISITOR) {
      return new Response(
        JSON.stringify({
          error: 'Has alcanzado el límite de 10 lecturas de cortesía.',
          remaining: 0,
        }),
        { status: 429, headers: { ...headers, 'X-Courtesy-Remaining': '0' } },
      );
    }

    const { providerLabel, endpoint, model, apiKey } = target;

    const llmRes = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        temperature: 0.35,
        max_tokens: 900,
        messages: [{ role: 'user', content: prompt }],
      }),
    });

    if (!llmRes.ok) {
      const detail = await llmRes.text().catch(() => '');
      return new Response(
        JSON.stringify({
          error: `Error del proveedor ${providerLabel} (HTTP ${llmRes.status}).`,
          detail: detail.slice(0, 300),
        }),
        { status: llmRes.status, headers },
      );
    }

    const data = await llmRes.json();
    const text = data?.choices?.[0]?.message?.content?.trim();
    if (!text) {
      return new Response(JSON.stringify({ error: 'Respuesta vacía del modelo.' }), {
        status: 502,
        headers,
      });
    }

    const nextUsed = used + 1;
    const remaining = Math.max(0, MAX_READINGS_PER_VISITOR - nextUsed);
    await setVisitorCount(env, counterKey, nextUsed);

    return new Response(JSON.stringify({ text, remaining }), {
      status: 200,
      headers: { ...headers, 'X-Courtesy-Remaining': String(remaining) },
    });
  },
};
