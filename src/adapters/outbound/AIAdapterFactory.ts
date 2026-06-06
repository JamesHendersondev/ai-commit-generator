import { LLMProviderPort } from '@/ports/LLMProviderPort';
import { AIProviderConfig } from '@/domain/types';
import { GoogleAIAdapter } from './GoogleAIAdapter';
import { OllamaAIAdapter } from './OllamaAIAdapter';

export class AIAdapterFactory {
  static create(config: AIProviderConfig): LLMProviderPort {
    switch (config.provider) {
      case 'google':
        if (!config.google) {
          throw new Error('Google AI configuration is missing');
        }
        return new GoogleAIAdapter(config.google);

      case 'ollama':
        if (!config.ollama) {
          throw new Error('Ollama configuration is missing');
        }
        return new OllamaAIAdapter(config.ollama);

      default:
        throw new Error(`Unsupported AI provider: ${config.provider}`);
    }
  }
}

