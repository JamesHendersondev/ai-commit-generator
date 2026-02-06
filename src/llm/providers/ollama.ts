import { Ollama } from 'ollama';
import { AppConfig, CommitResult } from '@/types';
import { SYSTEM_PROMPT, USER_PROMPT_TEMPLATE } from '@/prompts/templates';

export class OllamaProvider {
  private client: Ollama;
  private model: string;

  constructor(config: AppConfig['llm']['ollama']) {
    this.client = new Ollama({ host: config.baseUrl });
    this.model = config.model;
  }

  async generateCommit(diff: string): Promise<CommitResult> {
    try {
      const userPrompt = USER_PROMPT_TEMPLATE.replace(
        '{{diff}}',
        diff.substring(0, 6000)
      ); // Limit context window

      const response = await this.client.chat({
        model: this.model,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: userPrompt },
        ],
        format: 'json',
        stream: false,
      });

      const content = JSON.parse(response.message.content);

      // Validate response structure
      if (!content.title) {
        throw new Error('Invalid response from LLM: missing title');
      }

      return {
        title: content.title,
        description: content.description || '',
        fullMessage: content.description
          ? `${content.title}\n\n${content.description}`
          : content.title,
      };
    } catch (error) {
      throw new Error(
        `Ollama generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }
}
