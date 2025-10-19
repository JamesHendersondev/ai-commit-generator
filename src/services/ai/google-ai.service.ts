import { AIGenerationOptions, CommitMessageResponse } from '@/types/ai.types';
import { GoogleAIConfig } from '@/types/config.types';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { BaseAIService } from './base-ai.service';

export class GoogleAIService extends BaseAIService {
  private client: GoogleGenerativeAI;
  private modelName: string;

  constructor(config: GoogleAIConfig) {
    super();
    this.client = new GoogleGenerativeAI(config.apiKey);
    this.modelName = config.model;
  }

  async generateCommitMessage(
    options: AIGenerationOptions
  ): Promise<CommitMessageResponse> {
    try {
      const model = this.client.getGenerativeModel({
        model: this.modelName,
        generationConfig: {
          responseMimeType: 'application/json',
        },
        systemInstruction: options.systemPrompt,
      });

      const result = await model.generateContentStream(options.userPrompt);

      let fullResponse = '';
      for await (const chunk of result.stream) {
        const chunkText = chunk.text();
        if (chunkText) {
          fullResponse += chunkText;
        }
      }

      return this.parseJSONResponse(fullResponse);
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Google AI Error: ${error.message}`);
      }
      throw error;
    }
  }
}
