import { execFile } from 'child_process';
import { promisify } from 'util';
import { readFile, access } from 'fs/promises';
import { constants } from 'fs';
import { join } from 'path';
import { GitStatus } from '@/types';

const execFileAsync = promisify(execFile);

export class GitService {
  constructor(private workingDirectory: string) {}

  async executeCommand(command: string, args: string[] = []): Promise<string> {
    try {
      const { stdout } = await execFileAsync(command, args, { cwd: this.workingDirectory, maxBuffer: 1024 * 1024 * 10 });
      return stdout.trim();
    } catch (error) {
      if (error instanceof Error) throw new Error(`Git command failed: ${error.message}`);
      throw error;
    }
  }

  async isRepo(): Promise<boolean> {
    try {
      await this.executeCommand('git', ['rev-parse', '--is-inside-work-tree']);
      return true;
    } catch {
      return false;
    }
  }

  async stageAllChanges(): Promise<void> { await this.executeCommand('git', ['add', '.']); }
  async getStatus(): Promise<string> { return this.executeCommand('git', ['status']); }
  async getCurrentBranch(): Promise<string> { return this.executeCommand('git', ['symbolic-ref', '--short', 'HEAD']); }
  async getDiff(args: string[]): Promise<string> { return this.executeCommand('git', ['diff', ...args]); }
  async commit(message: string): Promise<void> { await this.executeCommand('git', ['commit', '-m', message]); }

  async getParsedStatus(): Promise<GitStatus> {
    const stdout = await this.executeCommand('git', ['status', '--porcelain']);
    const lines = stdout.split('\n').filter(Boolean);
    const status: GitStatus = { staged: [], unstaged: [], untracked: [] };
    for (const line of lines) {
      const code = line.substring(0, 2);
      const file = line.substring(3);
      if (code[0] !== ' ' && code[0] !== '?') status.staged.push(file);
      if (code[1] !== ' ' && code[1] !== '?') status.unstaged.push(file);
      if (code.startsWith('??')) status.untracked.push(file);
    }
    return status;
  }

  async getProjectContext(): Promise<string | null> {
    const filePath = join(this.workingDirectory, '.local', 'projectCommit.md');
    try {
      await access(filePath, constants.R_OK);
      return (await readFile(filePath, 'utf-8')).trim();
    } catch (error) {
      return null;
    }
  }
}
