import { ConfigManager } from '@/config';
import { ConfigRepositoryPort } from '@/ports/outbound/ConfigRepositoryPort';
import { AppConfig } from '@/types';

export class ConfigManagerAdapter implements ConfigRepositoryPort {
  private manager: ConfigManager;

  constructor() {
    this.manager = new ConfigManager();
  }

  getConfig(): AppConfig {
    return this.manager.getConfig();
  }
}
