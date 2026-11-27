import type { ProveedorLLM } from '../../types/oracle';
import { AnthropicAdapter } from './anthropicAdapter';
import { DeepSeekAdapter } from './deepseekAdapter';
import { GeminiAdapter } from './geminiAdapter';
import { GroqAdapter } from './groqAdapter';
import { MistralAdapter } from './mistralAdapter';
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
