import { AIServiceInterface } from '@/types/ai.types';
import { AIProviderConfig } from '@/types/config.types';
import { GoogleAIService } from './google-ai.service';
import { OllamaAIService } from './ollama-ai.service';

export class AIServiceFactory {
  static create(config: AIProviderConfig): AIServiceInterface {
    switch (config.provider) {
      case 'google':
        if (!config.google) {
          throw new Error('Google AI configuration is missing');
        }
        return new GoogleAIService(config.google);

      case 'ollama':
        if (!config.ollama) {
          throw new Error('Ollama configuration is missing');
        }
        return new OllamaAIService(config.ollama);

      default:
        throw new Error(`Unsupported AI provider: ${config.provider}`);
    }
  }
}
