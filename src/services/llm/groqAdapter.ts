import { executeOpenAICompatibleChat, type LLMAdapter } from './types';

const DEFAULT_MODEL = 'llama-3.1-8b-instant';

export class GroqAdapter implements LLMAdapter {
  readonly provider = 'groq' as const;
  readonly label = 'Groq (llama-3.1-8b-instant)';

  async generate(prompt: string, apiKey: string, model?: string): Promise<string> {
    return executeOpenAICompatibleChat(
      this.provider,
      'Groq',
      'https://api.groq.com/openai/v1/chat/completions',
      model?.trim() || DEFAULT_MODEL,
      prompt,
      apiKey,
    );
  }
}
