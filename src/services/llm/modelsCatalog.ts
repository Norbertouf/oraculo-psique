import type { ProveedorLLM } from '../../types/oracle';

export interface ModelOption {
  id: string;
  label: string;
}

/**
 * Catálogo de modelos por proveedor ordenados de más económico (por defecto) a más potente.
 */
export const LLM_MODELS_BY_PROVIDER: Record<ProveedorLLM, readonly ModelOption[]> = {
  gemini: [
    { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (Gratis / Más barato)' },
    { id: 'gemini-3.5-flash', label: 'Gemini 3.5 Flash (Equilibrado)' },
  ],
  openai: [
    { id: 'gpt-4o-mini', label: 'GPT-4o mini (Más barato)' },
    { id: 'gpt-4o', label: 'GPT-4o (Avanzado)' },
  ],
  groq: [
    { id: 'llama-3.1-8b-instant', label: 'Llama 3.1 8B Instant (Gratis / Más barato)' },
    { id: 'llama-3.3-70b-versatile', label: 'Llama 3.3 70B Versatile (Potente)' },
  ],
  anthropic: [
    { id: 'claude-3-5-haiku-latest', label: 'Claude 3.5 Haiku (Más barato)' },
    { id: 'claude-3-5-sonnet-latest', label: 'Claude 3.5 Sonnet (Avanzado)' },
  ],
  deepseek: [
    { id: 'deepseek-chat', label: 'DeepSeek Chat V3 (Más barato)' },
    { id: 'deepseek-reasoner', label: 'DeepSeek Reasoner R1 (Razonamiento)' },
  ],
  mistral: [
    { id: 'mistral-small-latest', label: 'Mistral Small (Más barato)' },
    { id: 'mistral-large-latest', label: 'Mistral Large (Avanzado)' },
  ],
};

export function getDefaultModelForProvider(provider: ProveedorLLM): string {
  return LLM_MODELS_BY_PROVIDER[provider][0].id;
}
