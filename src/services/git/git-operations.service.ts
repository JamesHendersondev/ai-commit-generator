import { execFile } from 'child_process';
import { promisify } from 'util';

const execFileAsync = promisify(execFile);

export class GitOperationsService {
  constructor(private workingDirectory: string) {}

  async executeCommand(command: string, args: string[] = []): Promise<string> {
    try {
      const { stdout } = await execFileAsync(command, args, {
        cwd: this.workingDirectory,
        maxBuffer: 1024 * 1024 * 10, // 10MB buffer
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
    return this.executeCommand('git', ['rev-parse', '--abbrev-ref', 'HEAD']);
  }

  async getDiff(args: string[]): Promise<string> {
    return this.executeCommand('git', ['diff', ...args]);
  }

  async commit(message: string): Promise<void> {
    await this.executeCommand('git', ['commit', '-m', message]);
  }
}
