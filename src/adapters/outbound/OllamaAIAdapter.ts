import {
  AIGenerationOptions,
  CommitMessageResponse,
  OllamaAIConfig,
} from '@/domain/types';
import { Ollama } from 'ollama';
import { BaseAIAdapter } from './BaseAIAdapter';

export class OllamaAIAdapter extends BaseAIAdapter {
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
            `Make sure Ollama is running and model '${this.modelName}' is installed.`
        );
      }
      throw error;
    }
  }
}

