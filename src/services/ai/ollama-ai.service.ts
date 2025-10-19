import { AIGenerationOptions, CommitMessageResponse } from '@/types/ai.types';
import { OllamaAIConfig } from '@/types/config.types';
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
          {
            role: 'system',
            content: options.systemPrompt,
          },
          {
            role: 'user',
            content: options.userPrompt,
          },
        ],
        format: 'json',
        stream: false,
      });

      return this.parseJSONResponse(response.message.content);
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(
          `Ollama Error: ${error.message}\n` +
            `Make sure Ollama is running and the model '${this.modelName}' is installed.\n` +
            `Run: ollama pull ${this.modelName}`
        );
      }
      throw error;
    }
  }
}
