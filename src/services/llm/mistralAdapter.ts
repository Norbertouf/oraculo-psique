import { executeOpenAICompatibleChat, type LLMAdapter } from './types';

const DEFAULT_MODEL = 'mistral-small-latest';

export class MistralAdapter implements LLMAdapter {
  readonly provider = 'mistral' as const;
  readonly label = 'Mistral (mistral-small-latest)';

  async generate(prompt: string, apiKey: string, model?: string): Promise<string> {
    return executeOpenAICompatibleChat(
      this.provider,
      'Mistral',
      'https://api.mistral.ai/v1/chat/completions',
      model?.trim() || DEFAULT_MODEL,
      prompt,
      apiKey,
    );
  }
}
