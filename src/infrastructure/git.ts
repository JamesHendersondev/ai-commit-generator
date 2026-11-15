import { execa } from 'execa';
import type { CommitHistoryItem, GitFileStatus, GitFileStatusCode } from '../core/types';

export class GitClient {
  constructor(private readonly cwd: string = process.cwd()) {}

  private async run(args: string[], input?: string): Promise<string> {
    try {
      const { stdout } = await execa('git', args, {
        cwd: this.cwd,
        input,
        maxBuffer: 1024 * 1024 * 64, // 64 MB buffer limit
      });
      return stdout.trim();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      throw new Error(`Git command failed [git ${args.join(' ')}]: ${message}`);
    }
  }

  async isRepo(): Promise<boolean> {
    try {
      await this.run(['rev-parse', '--git-dir']);
      return true;
    } catch {
      return false;
    }
  }

  async getRepoRoot(): Promise<string> {
    return this.run(['rev-parse', '--show-toplevel']);
  }

  async getBranch(): Promise<string> {
    try {
      return await this.run(['symbolic-ref', '--short', 'HEAD']);
    } catch {
      return 'HEAD';
    }
  }

  async getWriteTree(): Promise<string> {
    return this.run(['write-tree']);
  }
}
