import {
  AIGenerationOptions,
  CommitMessageResponse,
  OllamaAIConfig,
} from '@/types';
import { Ollama } from 'ollama';
import { BaseAIService } from './base-ai.service';

export class OllamaAIService extends BaseAIService {
  private client: Ollama;
  private modelName: string;

  constructor(config: OllamaAIConfig) {
    super();
    this.client = new Ollama({ host: config.baseUrl });
    this.modelName = config.model;
  }

  async generateCommitMessage(
    options: AIGenerationOptions
  ): Promise<CommitMessageResponse> {
    try {
      const response = await this.client.chat({
        model: this.modelName,
        messages: [
          { role: 'system', content: options.systemPrompt },
          { role: 'user', content: options.userPrompt },
        ],
        format: 'json',
        stream: false,
      });

      const parsed = this.parseJSONResponse(response.message.content);

      parsed.metadata = {
        tokens: {
          input: response.prompt_eval_count || 0,
          output: response.eval_count || 0,
          total: (response.prompt_eval_count || 0) + (response.eval_count || 0),
        },
        contextUsed: options.userPrompt.includes(
          'PROJECT ARCHITECTURAL CONTEXT'
        ),
      };

      return parsed;
    } catch (error) {
      throw new Error(
        `Ollama Error: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }
}
