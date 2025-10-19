export const AI_PROVIDER_CONFIG = {
  google: {
    defaultModel: 'gemini-2.0-flash',
    supportedModels: [
      'gemini-flash-latest',
      'gemini-2.5-pro',
      'gemini-2.0-flash',
      'gemini-2.5-flash',
      'gemini-2.0-flash-lite',
      'gemini-2.5-flash-lite',
    ],
    responseFormat: 'application/json',
    maxTokens: 1000000,
    maxOutputTokens: 2048,
  },
  ollama: {
    defaultModel: 'llama3.2',
    supportedModels: [
      'llama3.2',
      'llama3.1',
      'llama2',
      'codellama',
      'mistral',
      'mixtral',
      'phi',
      'qwen',
    ],
    responseFormat: 'json',
    maxTokens: 4096,
  },
} as const;
