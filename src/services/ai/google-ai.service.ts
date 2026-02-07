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
    const maxAttempts = Math.max(3, this.rotationManager['keys'].length);
    let attempts = 0;

    while (attempts < maxAttempts) {
      try {
        const apiKey = this.rotationManager.getCurrentKey();
        const client = new GoogleGenAI({ apiKey });

        const result = await client.models.generateContent({
          model: this.modelName,
          contents: [{ role: 'user', parts: [{ text: options.userPrompt }] }],
          config: {
            responseMimeType: 'application/json',
            systemInstruction: { parts: [{ text: options.systemPrompt }] },
          },
        });

        const text = result?.text;
        if (!text) throw new Error('No response text received');

        const parsed = this.parseJSONResponse(text);

        const usage = result.usageMetadata;
        parsed.metadata = {
          tokens: {
            input: usage?.promptTokenCount || 0,
            output: usage?.candidatesTokenCount || 0,
            total: usage?.totalTokenCount || 0,
          },
          contextUsed: options.userPrompt.includes(
            'PROJECT ARCHITECTURAL CONTEXT'
          ),
        };

        return parsed;
      } catch (error) {
        attempts++;
        const errorMessage =
          error instanceof Error ? error.message : 'Unknown error';
        if (errorMessage.includes('429') || errorMessage.includes('quota')) {
          this.rotationManager.markFailed(this.rotationManager.getCurrentKey());
          continue;
        }
        if (attempts >= maxAttempts)
          throw new Error(`Google AI Error: ${errorMessage}`);
      }
    }
    throw new Error('All API keys exhausted.');
  }
}
