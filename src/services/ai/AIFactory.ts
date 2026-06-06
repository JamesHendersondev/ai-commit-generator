import { AIProviderConfig } from '@/types';
import { BaseAIService } from './BaseAIService';
import { GoogleAIService } from './GoogleAIService';
import { OllamaAIService } from './OllamaAIService';

export class AIFactory {
  static create(config: AIProviderConfig): BaseAIService {
    switch (config.provider) {
      case 'google':
        if (!config.google) throw new Error('Google AI configuration is missing');
        return new GoogleAIService(config.google);
      case 'ollama':
        if (!config.ollama) throw new Error('Ollama configuration is missing');
        return new OllamaAIService(config.ollama);
      default:
        throw new Error(`Unsupported AI provider: ${config.provider}`);
    }
  }
}
