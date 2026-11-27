import { executeOpenAICompatibleChat, type LLMAdapter } from './types';

const DEFAULT_MODEL = 'gpt-4o-mini';

export class OpenAIAdapter implements LLMAdapter {
  readonly provider = 'openai' as const;
  readonly label = 'OpenAI (gpt-4o-mini)';

  async generate(prompt: string, apiKey: string, model?: string): Promise<string> {
    return executeOpenAICompatibleChat(
      this.provider,
      'OpenAI',
      'https://api.openai.com/v1/chat/completions',
      model?.trim() || DEFAULT_MODEL,
      prompt,
      apiKey,
    );
  }
}
