import { AppConfig } from '@/types';

export interface ConfigRepositoryPort {
  getConfig(): AppConfig;
}
