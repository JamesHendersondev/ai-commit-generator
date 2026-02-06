import {
  AIGenerationOptions,
  CommitMessageResponse,
  GoogleAIConfig,
} from '@/types';
import { GoogleGenAI } from '@google/genai';
import { BaseAIService } from './base-ai.service';
import { KeyRotationManager } from '@/key-management/rotation-manager';

export class GoogleAIService extends BaseAIService {
  private rotationManager: KeyRotationManager;
  private modelName: string;

  constructor(config: GoogleAIConfig) {
    super();
    this.rotationManager = new KeyRotationManager(config.apiKeys);
    this.modelName = config.model;
  }

  async generateCommitMessage(
    options: AIGenerationOptions
  ): Promise<CommitMessageResponse> {
    const maxRetries = 3;
    let attempts = 0;

    while (attempts < maxRetries) {
      try {
        const apiKey = this.rotationManager.getCurrentKey();
        const client = new GoogleGenAI({ apiKey });

        const result = await client.models.generateContent({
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
        attempts++;
        const errorMessage =
          error instanceof Error ? error.message : 'Unknown error';

        if (errorMessage.includes('429') || errorMessage.includes('quota')) {
          const currentKey = this.rotationManager.getCurrentKey();
          this.rotationManager.markFailed(currentKey);
          continue;
        }

        if (attempts === maxRetries) {
          throw new Error(
            `Google AI Error after ${attempts} attempts: ${errorMessage}`
          );
        }
      }
    }

    throw new Error('Failed to generate commit message after multiple retries');
  }
}
