import { ConfigManager } from '@/infrastructure/config/ConfigManager';
import { ConfigRepositoryPort } from '@/ports/ConfigRepositoryPort';
import { AppConfig } from '@/domain/types';

export class ConfigManagerAdapter implements ConfigRepositoryPort {
  private manager: ConfigManager;

  constructor() {
    this.manager = new ConfigManager();
  }

  getConfig(): AppConfig {
    return this.manager.getConfig();
  }
}

