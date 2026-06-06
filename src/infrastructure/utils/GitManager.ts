import { exec } from 'child_process';
import { promisify } from 'util';
import { GitStatus } from '@/domain/types';

const execAsync = promisify(exec);

export class GitManager {
  async isRepo(): Promise<boolean> {
    try {
      await execAsync('git rev-parse --is-inside-work-tree');
      return true;
    } catch {
      return false;
    }
  }

  async getStatus(): Promise<GitStatus> {
    const { stdout } = await execAsync('git status --porcelain');
    const lines = stdout.split('\n').filter(Boolean);

    const status: GitStatus = {
      staged: [],
      unstaged: [],
      untracked: [],
    };

    for (const line of lines) {
      const code = line.substring(0, 2);
      const file = line.substring(3);

      if (code[0] !== ' ' && code[0] !== '?') {
        status.staged.push(file);
      }
      if (code[1] !== ' ' && code[1] !== '?') {
        status.unstaged.push(file);
      }
      if (code.startsWith('??')) {
        status.untracked.push(file);
      }
    }

    return status;
  }

  async getDiff(staged: boolean = true): Promise<string> {
    const args = staged ? '--cached' : 'HEAD';
    try {
      const { stdout } = await execAsync(`git diff ${args}`);
      return stdout;
    } catch (e) {
      return '';
    }
  }

  async commit(message: string): Promise<void> {
    const escapedMessage = message.replace(/"/g, '\\"');
    await execAsync(`git commit -m "${escapedMessage}"`);
  }

  async addAll(): Promise<void> {
    await execAsync('git add .');
  }
}

