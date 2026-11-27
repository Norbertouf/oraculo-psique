import { executeOpenAICompatibleChat, type LLMAdapter } from './types';

const DEFAULT_MODEL = 'deepseek-chat';

export class DeepSeekAdapter implements LLMAdapter {
  readonly provider = 'deepseek' as const;
  readonly label = 'DeepSeek (deepseek-chat)';

  async generate(prompt: string, apiKey: string, model?: string): Promise<string> {
    return executeOpenAICompatibleChat(
      this.provider,
      'DeepSeek',
      'https://api.deepseek.com/chat/completions',
      model?.trim() || DEFAULT_MODEL,
      prompt,
      apiKey,
    );
  }
}
