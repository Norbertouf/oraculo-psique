import { executeProviderFetch, LLMError, LLM_TEMPERATURE, type LLMAdapter } from './types';

interface AnthropicResponse {
  content?: Array<{
    type?: string;
    text?: string;
  }>;
}

const DEFAULT_MODEL = 'claude-3-5-haiku-latest';

export class AnthropicAdapter implements LLMAdapter {
  readonly provider = 'anthropic' as const;
  readonly label = 'Anthropic (Claude 3.5)';

  async generate(prompt: string, apiKey: string, model?: string): Promise<string> {
    const cleanKey = apiKey.trim();
    if (!cleanKey) {
      throw new LLMError('INVALID_KEY', this.provider, 'Introduce tu API Key de Anthropic.');
    }

    const activeModel = model?.trim() || DEFAULT_MODEL;
    const data = (await executeProviderFetch(
      this.provider,
      'https://api.anthropic.com/v1/messages',
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': cleanKey,
          'anthropic-version': '2023-06-01',
          'anthropic-dangerous-direct-browser-access': 'true',
        },
        body: JSON.stringify({
          model: activeModel,
          max_tokens: 1500,
          temperature: LLM_TEMPERATURE,
          messages: [{ role: 'user', content: prompt }],
        }),
      },
    )) as AnthropicResponse;

    const text = data.content?.[0]?.text?.trim();
    if (!text) {
      throw new LLMError('EMPTY_RESPONSE', this.provider, 'Anthropic devolvió una respuesta vacía.');
    }
    return text;
  }
}
