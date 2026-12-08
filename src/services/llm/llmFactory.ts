import type { ConfiguracionOraculo, ProveedorLLM } from '../../types/oracle';
import { AnthropicAdapter } from './anthropicAdapter';
import { DeepSeekAdapter } from './deepseekAdapter';
import { GeminiAdapter } from './geminiAdapter';
import { GroqAdapter } from './groqAdapter';
import { MistralAdapter } from './mistralAdapter';
import { getDefaultModelForProvider } from './modelsCatalog';
import { OpenAIAdapter } from './openaiAdapter';
import type { LLMAdapter } from './types';

const ADAPTERS: Record<ProveedorLLM, LLMAdapter> = {
  gemini: new GeminiAdapter(),
  openai: new OpenAIAdapter(),
  groq: new GroqAdapter(),
  anthropic: new AnthropicAdapter(),
  deepseek: new DeepSeekAdapter(),
  mistral: new MistralAdapter(),
};

export function getLLMAdapter(provider: ProveedorLLM): LLMAdapter {
  return ADAPTERS[provider];
}

export interface ResolvedByokTarget {
  provider: ProveedorLLM;
  apiKey: string;
  model: string;
}

/**
 * Resuelve el proveedor/modelo BYOK según el temperamento elegido:
 * si el usuario dispone de claves tanto de DeepSeek como de OpenAI, selecciona
 * automáticamente DeepSeek para "sensato" y OpenAI para "respetuoso".
 * En caso contrario, respeta el proveedor configurado por el usuario.
 */
export function resolveByokTargetForVoice(
  config: Pick<ConfiguracionOraculo, 'proveedor' | 'apiKey' | 'modelo' | 'voz'>,
  getStoredKey: (provider: ProveedorLLM) => string,
): ResolvedByokTarget {
  const deepseekKey = (
    config.proveedor === 'deepseek' && config.apiKey.trim()
      ? config.apiKey
      : getStoredKey('deepseek')
  ).trim();
  const openaiKey = (
    config.proveedor === 'openai' && config.apiKey.trim()
      ? config.apiKey
      : getStoredKey('openai')
  ).trim();

  if (deepseekKey && openaiKey) {
    if (config.voz === 'sensato') {
      return {
        provider: 'deepseek',
        apiKey: deepseekKey,
        model:
          config.proveedor === 'deepseek' && config.modelo?.trim()
            ? config.modelo
            : getDefaultModelForProvider('deepseek'),
      };
    }
    return {
      provider: 'openai',
      apiKey: openaiKey,
      model:
        config.proveedor === 'openai' && config.modelo?.trim()
          ? config.modelo
          : getDefaultModelForProvider('openai'),
    };
  }

  return {
    provider: config.proveedor,
    apiKey: config.apiKey,
    model: config.modelo?.trim() || getDefaultModelForProvider(config.proveedor),
  };
}
