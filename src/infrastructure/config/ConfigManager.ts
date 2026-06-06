import fs from 'fs';
import path from 'path';
import yaml from 'js-yaml';
import dotenv from 'dotenv';
import { AppConfig } from '@/domain/types';

const toolRoot = path.join(__dirname, '../../');
dotenv.config({ path: path.join(toolRoot, '.env') });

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
    const projectConfigPath = path.join(process.cwd(), 'ai-commit-config.yaml');
    let fileConfig: Partial<AppConfig> = {};

    if (fs.existsSync(projectConfigPath)) {
      try {
        const fileContents = fs.readFileSync(projectConfigPath, 'utf8');
        fileConfig = yaml.load(fileContents) as Partial<AppConfig>;
      } catch (error) {
        console.warn('Failed to parse project config file, using defaults.');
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

    const googleKeys: string[] = [];
    if (process.env.GOOGLE_API_KEY) googleKeys.push(process.env.GOOGLE_API_KEY);

    for (let i = 1; i <= 10; i++) {
      const key = process.env[`GOOGLE_API_KEY_${i}`];
      if (key) googleKeys.push(key);
    }

    if (googleKeys.length > 0) {
      mergedConfig.llm.google = {
        apiKeys: [...new Set(googleKeys)],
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
              model: override.llm.google.model || 'gemini-2.0-flash',
            }
          : base.llm.google,
      },
    };
  }

  public getConfig(): AppConfig {
    return this.config;
  }
}

