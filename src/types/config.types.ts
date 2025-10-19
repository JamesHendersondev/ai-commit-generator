export type AIProvider = "google" | "ollama";

export interface AIProviderConfig {
  provider: AIProvider;
  google?: GoogleAIConfig;
  ollama?: OllamaAIConfig;
}

export interface GoogleAIConfig {
  apiKey: string;
  model: string;
}

export interface OllamaAIConfig {
  baseUrl: string;
  model: string;
}

export interface AppConfig {
  aiProvider: AIProviderConfig;
  defaultWorkDir: string;
}
