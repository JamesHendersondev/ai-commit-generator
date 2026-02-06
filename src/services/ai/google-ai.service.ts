import { AIGenerationOptions, CommitMessageResponse } from '@/types/ai.types';
import { GoogleAIConfig } from '@/types/config.types';
import { GoogleGenAI } from '@google/genai';
import { BaseAIService } from './base-ai.service';

export class GoogleAIService extends BaseAIService {
  private client: GoogleGenAI;
  private modelName: string;

  constructor(config: GoogleAIConfig) {
    super();
    this.client = new GoogleGenAI({ apiKey: config.apiKey });
    this.modelName = config.model;
  }

  async generateCommitMessage(
    options: AIGenerationOptions
  ): Promise<CommitMessageResponse> {
    try {
      const result = await this.client.models.generateContent({
        model: this.modelName,
        contents: [
          {
            role: 'user',
            parts: [{ text: options.userPrompt }],
          },
        ],
        config: {
          responseMimeType: 'application/json',
          systemInstruction: {
            parts: [{ text: options.systemPrompt }],
          },
        },
      });

      const text = result?.text;

      if (!text) {
        throw new Error('No response text received from Google AI');
      }

      return this.parseJSONResponse(text);
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Google AI Error: ${error.message}`);
      }
      throw error;
    }
  }
}
