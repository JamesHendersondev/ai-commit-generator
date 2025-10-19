import { AIProvider, AppConfig } from '@/types/config.types';
import { config } from 'dotenv';

config();

const getAIProvider = (): AIProvider => {
  const provider = process.env.AI_PROVIDER?.toLowerCase();
  if (provider !== 'google' && provider !== 'ollama') {
    throw new Error(
      'Invalid AI_PROVIDER in .env file. Must be either "google" or "ollama"'
    );
  }
  return provider;
};

const validateGoogleConfig = (): void => {
  if (!process.env.GOOGLE_API_KEY) {
    throw new Error(
      'GOOGLE_API_KEY is required in .env file when using Google AI provider.\n' +
        'Get your API key from: https://makersuite.google.com/app/apikey'
    );
  }
};

const validateOllamaConfig = (): void => {
  if (!process.env.OLLAMA_BASE_URL) {
    throw new Error(
      'OLLAMA_BASE_URL is required in .env file when using Ollama provider.\n' +
        'Default: http://localhost:11434\n' +
        'Install Ollama from: https://ollama.ai'
    );
  }
};

export const appConfig: AppConfig = {
  aiProvider: {
    provider: getAIProvider(),
    google: {
      apiKey: process.env.GOOGLE_API_KEY || '',
      model: process.env.GOOGLE_MODEL || 'gemini-flash-latest',
    },
    ollama: {
      baseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434',
      model: process.env.OLLAMA_MODEL || 'llama3.2',
    },
  },
  defaultWorkDir: process.env.DEFAULT_WORK_DIR || '.',
};

if (appConfig.aiProvider.provider === 'google') {
  validateGoogleConfig();
} else if (appConfig.aiProvider.provider === 'ollama') {
  validateOllamaConfig();
}
