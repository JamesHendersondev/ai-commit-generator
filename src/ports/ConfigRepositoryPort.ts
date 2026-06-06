import { AppConfig } from '@/domain/types';

export interface ConfigRepositoryPort {
  getConfig(): AppConfig;
}

