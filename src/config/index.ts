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
      model: 'llama3', // Default to a common model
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
    // 1. Load from yaml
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

    // 2. Merge with defaults
    const mergedConfig = this.mergeConfig(DEFAULT_CONFIG, fileConfig);

    // 3. Environment variable overrides (Priority)
    if (process.env.AI_PROVIDER === 'ollama') {
      mergedConfig.llm.provider = 'ollama';
    }
    if (process.env.OLLAMA_MODEL) {
      mergedConfig.llm.ollama.model = process.env.OLLAMA_MODEL;
    }
    if (process.env.OLLAMA_BASE_URL) {
      mergedConfig.llm.ollama.baseUrl = process.env.OLLAMA_BASE_URL;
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
      },
    };
  }

  public getConfig(): AppConfig {
    return this.config;
  }
}
