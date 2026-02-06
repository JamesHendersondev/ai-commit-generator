export type AIProvider = 'google' | 'ollama';

export interface GoogleAIConfig {
  apiKey: string;
  model: string;
}

export interface OllamaAIConfig {
  baseUrl: string;
  model: string;
}

export interface AIProviderConfig {
  provider: AIProvider;
  google?: GoogleAIConfig;
  ollama?: OllamaAIConfig;
}

export interface AppConfig {
  aiProvider: AIProviderConfig;
  defaultWorkDir: string;
}
