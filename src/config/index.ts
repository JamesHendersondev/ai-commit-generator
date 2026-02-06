import fs from 'fs';
import path from 'path';
import yaml from 'js-yaml';
import dotenv from 'dotenv';
import { AppConfig } from '@/types';

dotenv.config();

const DEFAULT_CONFIG: AppConfig = {
  llm: {
    provider: 'ollama',
    ollama: {
      model: 'llama3',
      baseUrl: 'http://localhost:11434',
      temperature: 0.3,
    },
  },
  commit: {
    convention: 'conventional',
  },
};

export class ConfigManager {
  private config: AppConfig;

  constructor() {
    this.config = this.loadConfig();
  }

  private loadConfig(): AppConfig {
    const configPath = path.join(process.cwd(), 'ai-commit-config.yaml');
    let fileConfig: Partial<AppConfig> = {};

    if (fs.existsSync(configPath)) {
      try {
        const fileContents = fs.readFileSync(configPath, 'utf8');
        fileConfig = yaml.load(fileContents) as Partial<AppConfig>;
      } catch (error) {
        console.warn('Failed to parse config file, using defaults.');
      }
    }

    const mergedConfig = this.mergeConfig(DEFAULT_CONFIG, fileConfig);

    if (process.env.AI_PROVIDER === 'ollama') {
      mergedConfig.llm.provider = 'ollama';
    } else if (process.env.AI_PROVIDER === 'google') {
      mergedConfig.llm.provider = 'google';
    }

    if (process.env.OLLAMA_MODEL) {
      mergedConfig.llm.ollama.model = process.env.OLLAMA_MODEL;
    }
    if (process.env.OLLAMA_BASE_URL) {
      mergedConfig.llm.ollama.baseUrl = process.env.OLLAMA_BASE_URL;
    }

    // Support up to 10 Google API Keys
    const googleKeys: string[] = [];
    if (process.env.GOOGLE_API_KEY) googleKeys.push(process.env.GOOGLE_API_KEY);

    for (let i = 1; i <= 10; i++) {
      const key = process.env[`GOOGLE_API_KEY_${i}`];
      if (key) googleKeys.push(key);
    }

    if (googleKeys.length > 0) {
      mergedConfig.llm.google = {
        apiKeys: [...new Set(googleKeys)], // Remove duplicates
        model: process.env.GOOGLE_MODEL || 'gemini-2.0-flash',
      };
    }

    return mergedConfig;
  }

  private mergeConfig(
    base: AppConfig,
    override: Partial<AppConfig>
  ): AppConfig {
    return {
      ...base,
      ...override,
      llm: {
        ...base.llm,
        ...override.llm,
        ollama: {
          ...base.llm.ollama,
          ...(override.llm?.ollama || {}),
        },
        google: override.llm?.google
          ? {
              apiKeys: override.llm.google.apiKeys || [],
              model: override.llm.google.model || 'gemini-2.5-flash-lite',
            }
          : base.llm.google,
      },
    };
  }

  public getConfig(): AppConfig {
    return this.config;
  }
}
