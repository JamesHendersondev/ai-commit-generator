import { execFile } from 'child_process';
import { promisify } from 'util';
import { readFile, access } from 'fs/promises';
import { constants } from 'fs';
import { join } from 'path';
import { GitRepositoryPort } from '@/ports/outbound/GitRepositoryPort';

const execFileAsync = promisify(execFile);

export class ChildProcessGitAdapter implements GitRepositoryPort {
  constructor(private workingDirectory: string) {}

  async executeCommand(command: string, args: string[] = []): Promise<string> {
    try {
      const { stdout } = await execFileAsync(command, args, {
        cwd: this.workingDirectory,
        maxBuffer: 1024 * 1024 * 10,
      });
      return stdout.trim();
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Git command failed: ${error.message}`);
      }
      throw error;
    }
  }

  async stageAllChanges(): Promise<void> {
    await this.executeCommand('git', ['add', '.']);
  }

  async getStatus(): Promise<string> {
    return this.executeCommand('git', ['status']);
  }

  async getCurrentBranch(): Promise<string> {
    return this.executeCommand('git', ['symbolic-ref', '--short', 'HEAD']);
  }

  async getDiff(args: string[]): Promise<string> {
    return this.executeCommand('git', ['diff', ...args]);
  }

  async commit(message: string): Promise<void> {
    await this.executeCommand('git', ['commit', '-m', message]);
  }

  async getProjectContext(): Promise<string | null> {
    const filePath = join(this.workingDirectory, '.local', 'projectCommit.md');
    try {
      await access(filePath, constants.R_OK);
      const content = await readFile(filePath, 'utf-8');
      return content.trim();
    } catch (error) {
      return null;
    }
  }
}
