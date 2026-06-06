import {
  AIGenerationOptions,
  CommitMessageResponse,
  GoogleAIConfig,
} from '@/domain/types';
import { GoogleGenAI } from '@google/genai';
import { BaseAIAdapter } from './BaseAIAdapter';
import { KeyRotationManager } from '@/infrastructure/utils/KeyRotationManager';

export class GoogleAIAdapter extends BaseAIAdapter {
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
    const maxAttempts = Math.max(3, this.rotationManager['keys'].length);
    let attempts = 0;

    while (attempts < maxAttempts) {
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

        if (
          errorMessage.includes('429') ||
          errorMessage.includes('quota') ||
          errorMessage.includes('API_KEY_INVALID')
        ) {
          const currentKey = this.rotationManager.getCurrentKey();
          this.rotationManager.markFailed(currentKey);
          continue;
        }

        if (attempts >= maxAttempts) {
          throw new Error(
            `Google AI Error after ${attempts} attempts: ${errorMessage}`
          );
        }
      }
    }

    throw new Error(
      'Failed to generate commit message: All API keys exhausted or rate limited.'
    );
  }
}

