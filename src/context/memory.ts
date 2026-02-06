import fs from 'fs';
import path from 'path';
import { CommitMemory, CommitMemoryEntry } from '@/types';

export class MemoryManager {
  private static readonly FILENAME = 'commit-memory.json';
  private static readonly LOCAL_DIR = '.local';
  private static readonly MAX_ENTRIES = 50;

  async loadMemory(): Promise<CommitMemory> {
    const filePath = this.getFilePath();

    try {
      if (fs.existsSync(filePath)) {
        const content = await fs.promises.readFile(filePath, 'utf-8');
        return JSON.parse(content);
      }
    } catch (error) {
      // Ignore errors
    }

    return { recentCommits: [] };
  }

  async addCommit(message: string): Promise<void> {
    const memory = await this.loadMemory();

    const entry: CommitMemoryEntry = {
      date: new Date().toISOString(),
      message,
    };

    memory.recentCommits.unshift(entry);

    if (memory.recentCommits.length > MemoryManager.MAX_ENTRIES) {
      memory.recentCommits = memory.recentCommits.slice(
        0,
        MemoryManager.MAX_ENTRIES
      );
    }

    await this.saveMemory(memory);
  }

  private async saveMemory(memory: CommitMemory): Promise<void> {
    const filePath = this.getFilePath();
    const dirPath = path.dirname(filePath);

    if (!fs.existsSync(dirPath)) {
      await fs.promises.mkdir(dirPath, { recursive: true });
    }

    await fs.promises.writeFile(filePath, JSON.stringify(memory, null, 2));
  }

  private getFilePath(): string {
    return path.join(
      process.cwd(),
      MemoryManager.LOCAL_DIR,
      MemoryManager.FILENAME
    );
  }
}
