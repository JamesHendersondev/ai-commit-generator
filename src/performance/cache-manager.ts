import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { CacheEntry, CommitResult } from '@/types';

export class CacheManager {
  private static readonly CACHE_FILE = '.local/ai-commit-cache.json';
  private static readonly TTL_MS = 1000 * 60 * 60;

  async get(diff: string): Promise<CommitResult | null> {
    const hash = this.hashDiff(diff);
    const cache = await this.loadCache();

    const entry = cache[hash];
    if (entry) {
      if (Date.now() - entry.timestamp < CacheManager.TTL_MS) {
        return entry.result;
      } else {
        delete cache[hash];
        await this.saveCache(cache);
      }
    }

    return null;
  }

  async set(diff: string, result: CommitResult): Promise<void> {
    const hash = this.hashDiff(diff);
    const cache = await this.loadCache();

    cache[hash] = {
      hash,
      timestamp: Date.now(),
      result,
    };

    await this.saveCache(cache);
  }

  private hashDiff(diff: string): string {
    return crypto.createHash('md5').update(diff).digest('hex');
  }

  private async loadCache(): Promise<Record<string, CacheEntry>> {
    const filePath = path.join(process.cwd(), CacheManager.CACHE_FILE);
    try {
      if (fs.existsSync(filePath)) {
        const content = await fs.promises.readFile(filePath, 'utf-8');
        return JSON.parse(content);
      }
    } catch {
      // ignore
    }
    return {};
  }

  private async saveCache(cache: Record<string, CacheEntry>): Promise<void> {
    const filePath = path.join(process.cwd(), CacheManager.CACHE_FILE);
    const dir = path.dirname(filePath);

    try {
      if (!fs.existsSync(dir)) {
        await fs.promises.mkdir(dir, { recursive: true });
      }
      await fs.promises.writeFile(filePath, JSON.stringify(cache, null, 2));
    } catch {
      // ignore
    }
  }
}
