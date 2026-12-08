import { afterEach, describe, expect, it, vi } from 'vitest';
import { MAJOR_ARCANA } from '../../../core/deckData';
import { buildMasterPrompt } from '../../../core/promptBuilder';
import type { ProveedorLLM } from '../../../types/oracle';
import { generateCourtesyReading } from '../courtesyAdapter';
import { getLLMAdapter, resolveByokTargetForVoice } from '../llmFactory';
import {
  detectProviderFromApiKey,
  getDefaultModelForProvider,
  LLM_MODELS_BY_PROVIDER,
} from '../modelsCatalog';
import { LLMError, LLM_TEMPERATURE } from '../types';
// @ts-expect-error Worker ESM JS sin declaraciones TS
import courtesyWorker, { resolveProviderForVoice } from '../../../../worker/cloudflare-worker.js';

const originalFetch = globalThis.fetch;

afterEach(() => {
  globalThis.fetch = originalFetch;
  vi.restoreAllMocks();
});

describe('Adaptadores LLM BYOK, catálogo de modelos y llmFactory', () => {
  it('registra los 6 proveedores y coloca el modelo más barato primero en el catálogo', () => {
    const expectedDefaults: Record<ProveedorLLM, string> = {
      gemini: 'gemini-3.5-flash-lite',
      openai: 'gpt-4o-mini',
      groq: 'llama-3.1-8b-instant',
      anthropic: 'claude-3-5-haiku-latest',
      deepseek: 'deepseek-chat',
      mistral: 'mistral-small-latest',
    };

    (Object.keys(expectedDefaults) as ProveedorLLM[]).forEach((p) => {
      const adapter = getLLMAdapter(p);
      expect(adapter.provider).toBe(p);
      expect(typeof adapter.generate).toBe('function');

      const models = LLM_MODELS_BY_PROVIDER[p];
      expect(models.length).toBeGreaterThanOrEqual(2);
      expect(models[0].id).toBe(expectedDefaults[p]);
      expect(models[0].label).toContain('Más barato');
      expect(getDefaultModelForProvider(p)).toBe(expectedDefaults[p]);
    });
  });

  it('GeminiAdapter usa gemini-3.5-flash-lite por defecto y respeta modelo personalizado', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        candidates: [{ content: { parts: [{ text: 'SÍ: Claridad total.' }] } }],
      }),
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const adapter = getLLMAdapter('gemini');
    await adapter.generate('Prompt', 'AIza-key');
    expect((fetchMock.mock.calls[0] as [string])[0]).toBe(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent',
    );

    await adapter.generate('Prompt', 'AIza-key', 'gemini-3.5-flash');
    expect((fetchMock.mock.calls[1] as [string])[0]).toBe(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash:generateContent',
    );
  });

  it('AnthropicAdapter envía cabeceras CORS obligatorias, usa haiku por defecto y acepta sonnet', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        content: [{ type: 'text', text: 'SÍ: Avanza con lucidez.' }],
      }),
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const adapter = getLLMAdapter('anthropic');
    const result = await adapter.generate('Prompt de prueba', 'sk-ant-test123');

    expect(result).toBe('SÍ: Avanza con lucidez.');
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://api.anthropic.com/v1/messages');
    expect(init.headers).toEqual({
      'Content-Type': 'application/json',
      'x-api-key': 'sk-ant-test123',
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    });
    expect(JSON.parse(init.body as string)).toMatchObject({
      model: 'claude-3-5-haiku-latest',
      temperature: LLM_TEMPERATURE,
    });

    await adapter.generate('Prompt de prueba', 'sk-ant-test123', 'claude-3-5-sonnet-latest');
    const [, customInit] = fetchMock.mock.calls[1] as [string, RequestInit];
    expect(JSON.parse(customInit.body as string)).toMatchObject({
      model: 'claude-3-5-sonnet-latest',
    });
  });

  it('OpenAI, Groq, DeepSeek y Mistral usan su modelo económico por defecto y aceptan modelo personalizado', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        choices: [{ message: { content: 'NO: Frena antes de firmar.' } }],
      }),
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const cases: Array<{
      provider: ProveedorLLM;
      url: string;
      defaultModel: string;
      customModel: string;
    }> = [
      {
        provider: 'openai',
        url: 'https://api.openai.com/v1/chat/completions',
        defaultModel: 'gpt-4o-mini',
        customModel: 'gpt-4o',
      },
      {
        provider: 'groq',
        url: 'https://api.groq.com/openai/v1/chat/completions',
        defaultModel: 'llama-3.1-8b-instant',
        customModel: 'llama-3.3-70b-versatile',
      },
      {
        provider: 'deepseek',
        url: 'https://api.deepseek.com/chat/completions',
        defaultModel: 'deepseek-chat',
        customModel: 'deepseek-reasoner',
      },
      {
        provider: 'mistral',
        url: 'https://api.mistral.ai/v1/chat/completions',
        defaultModel: 'mistral-small-latest',
        customModel: 'mistral-large-latest',
      },
    ];

    for (const c of cases) {
      fetchMock.mockClear();
      const adapter = getLLMAdapter(c.provider);

      await adapter.generate('Consulta', 'test-key');
      const [urlDefault, initDefault] = fetchMock.mock.calls[0] as [string, RequestInit];
      expect(urlDefault).toBe(c.url);
      expect(JSON.parse(initDefault.body as string)).toMatchObject({
        model: c.defaultModel,
        temperature: LLM_TEMPERATURE,
      });

      await adapter.generate('Consulta', 'test-key', c.customModel);
      const [, initCustom] = fetchMock.mock.calls[1] as [string, RequestInit];
      expect(JSON.parse(initCustom.body as string)).toMatchObject({
        model: c.customModel,
      });
    }
  });

  it('lanza LLMError tipado ante clave vacía, 401, 429, error de red y respuesta vacía', async () => {
    const anthropic = getLLMAdapter('anthropic');
    await expect(anthropic.generate('Hola', '   ')).rejects.toMatchObject({
      name: 'LLMError',
      code: 'INVALID_KEY',
      provider: 'anthropic',
    });

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      json: async () => ({ error: { message: 'Invalid API key' } }),
    }) as unknown as typeof fetch;

    await expect(getLLMAdapter('deepseek').generate('Hola', 'bad-key')).rejects.toMatchObject({
      code: 'INVALID_KEY',
      provider: 'deepseek',
      status: 401,
    });

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: false,
      status: 429,
      json: async () => ({}),
    }) as unknown as typeof fetch;

    await expect(getLLMAdapter('mistral').generate('Hola', 'key')).rejects.toMatchObject({
      code: 'RATE_LIMIT',
      provider: 'mistral',
      status: 429,
    });

    globalThis.fetch = vi.fn().mockRejectedValue(new TypeError('Failed to fetch')) as unknown as typeof fetch;

    await expect(anthropic.generate('Hola', 'key')).rejects.toBeInstanceOf(LLMError);
    await expect(anthropic.generate('Hola', 'key')).rejects.toMatchObject({
      code: 'CORS_OR_NETWORK',
    });

    globalThis.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ content: [] }),
    }) as unknown as typeof fetch;

    await expect(anthropic.generate('Hola', 'key')).rejects.toMatchObject({
      code: 'EMPTY_RESPONSE',
    });
  });

  it('detectProviderFromApiKey detecta el proveedor correcto según el prefijo y respeta DeepSeek', () => {
    expect(detectProviderFromApiKey('AIzaSyD-12345')).toBe('gemini');
    expect(detectProviderFromApiKey('  AIzaSyD-12345  ')).toBe('gemini');
    expect(detectProviderFromApiKey('sk-ant-api03-xyz')).toBe('anthropic');
    expect(detectProviderFromApiKey('gsk_1234567890')).toBe('groq');
    expect(detectProviderFromApiKey('sk-proj-abcdef')).toBe('openai');
    expect(detectProviderFromApiKey('sk-1234567890', 'gemini')).toBe('openai');
    expect(detectProviderFromApiKey('sk-1234567890', 'deepseek')).toBeNull();
    expect(detectProviderFromApiKey('clave-desconocida')).toBeNull();
    expect(detectProviderFromApiKey('   ')).toBeNull();
  });

  it('temperamentos del Oráculo: envía voice en cortesía, enruta BYOK con ambas claves y matiza el prompt', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ text: 'SÍ: Avanza.', remaining: 9 }),
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await generateCourtesyReading('Prompt sensato', 'sensato');
    expect(JSON.parse((fetchMock.mock.calls[0] as [string, RequestInit])[1].body as string)).toEqual(
      { prompt: 'Prompt sensato', voice: 'sensato' },
    );

    await generateCourtesyReading('Prompt respetuoso', 'respetuoso');
    expect(JSON.parse((fetchMock.mock.calls[1] as [string, RequestInit])[1].body as string)).toEqual(
      { prompt: 'Prompt respetuoso', voice: 'respetuoso' },
    );

    const bothKeys = (p: ProveedorLLM) =>
      p === 'deepseek' ? 'sk-ds-key' : p === 'openai' ? 'sk-proj-oa-key' : '';

    expect(
      resolveByokTargetForVoice(
        { proveedor: 'openai', apiKey: 'sk-proj-oa-key', modelo: 'gpt-4o-mini', voz: 'sensato' },
        bothKeys,
      ),
    ).toEqual({
      provider: 'deepseek',
      apiKey: 'sk-ds-key',
      model: 'deepseek-chat',
    });

    expect(
      resolveByokTargetForVoice(
        { proveedor: 'deepseek', apiKey: 'sk-ds-key', modelo: 'deepseek-chat', voz: 'respetuoso' },
        bothKeys,
      ),
    ).toEqual({
      provider: 'openai',
      apiKey: 'sk-proj-oa-key',
      model: 'gpt-4o-mini',
    });

    const onlyGemini = () => '';
    expect(
      resolveByokTargetForVoice(
        { proveedor: 'gemini', apiKey: 'AIza-key', modelo: 'gemini-3.5-flash', voz: 'respetuoso' },
        onlyGemini,
      ),
    ).toEqual({
      provider: 'gemini',
      apiKey: 'AIza-key',
      model: 'gemini-3.5-flash',
    });

    const carta = [
      {
        arcano: MAJOR_ARCANA[0],
        invertida: false,
        posicion: 'Eje Central' as const,
        revelada: true,
      },
    ];
    const promptSensato = buildMasterPrompt('¿Debo cambiar?', 'junguiano', carta, 'sensato');
    const promptRespetuoso = buildMasterPrompt('¿Debo cambiar?', 'junguiano', carta, 'respetuoso');
    expect(promptSensato).toContain('ORÁCULO SENSATO');
    expect(promptRespetuoso).toContain('ORÁCULO RESPETUOSO');
  });

  it('Cloudflare Worker enruta "sensato" a DeepSeek y "respetuoso" a OpenAI con fallback automático', async () => {
    const bothEnv = { DEEPSEEK_API_KEY: 'sk-ds', OPENAI_API_KEY: 'sk-oa' };
    const onlyOpenAIEnv = { OPENAI_API_KEY: 'sk-oa' };
    const onlyDeepSeekEnv = { DEEPSEEK_API_KEY: 'sk-ds' };

    expect(resolveProviderForVoice(undefined, bothEnv)).toMatchObject({
      voice: 'sensato',
      provider: 'deepseek',
      endpoint: 'https://api.deepseek.com/chat/completions',
      model: 'deepseek-chat',
    });
    expect(resolveProviderForVoice('sensato', bothEnv)).toMatchObject({
      provider: 'deepseek',
      model: 'deepseek-chat',
    });
    expect(resolveProviderForVoice('sensato', onlyOpenAIEnv)).toMatchObject({
      provider: 'openai',
      endpoint: 'https://api.openai.com/v1/chat/completions',
      model: 'gpt-4o-mini',
    });
    expect(resolveProviderForVoice('respetuoso', bothEnv)).toMatchObject({
      voice: 'respetuoso',
      provider: 'openai',
      endpoint: 'https://api.openai.com/v1/chat/completions',
      model: 'gpt-4o-mini',
    });
    expect(resolveProviderForVoice('respetuoso', onlyDeepSeekEnv)).toMatchObject({
      provider: 'deepseek',
      endpoint: 'https://api.deepseek.com/chat/completions',
      model: 'deepseek-chat',
    });

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ choices: [{ message: { content: 'SÍ: Camino claro.' } }] }),
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const reqSensato = new Request('https://worker.test/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '1.1.1.1' },
      body: JSON.stringify({ prompt: 'Prueba sensato', voice: 'sensato' }),
    });
    const resSensato = await courtesyWorker.fetch(reqSensato, bothEnv);
    expect(resSensato.status).toBe(200);
    expect((fetchMock.mock.calls[0] as [string])[0]).toBe(
      'https://api.deepseek.com/chat/completions',
    );
    expect(JSON.parse((fetchMock.mock.calls[0] as [string, RequestInit])[1].body as string)).toMatchObject({
      model: 'deepseek-chat',
    });

    const reqRespetuoso = new Request('https://worker.test/', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': '2.2.2.2' },
      body: JSON.stringify({ prompt: 'Prueba respetuoso', voice: 'respetuoso' }),
    });
    const resRespetuoso = await courtesyWorker.fetch(reqRespetuoso, bothEnv);
    expect(resRespetuoso.status).toBe(200);
    expect((fetchMock.mock.calls[1] as [string])[0]).toBe(
      'https://api.openai.com/v1/chat/completions',
    );
    expect(JSON.parse((fetchMock.mock.calls[1] as [string, RequestInit])[1].body as string)).toMatchObject({
      model: 'gpt-4o-mini',
    });
  });
});
