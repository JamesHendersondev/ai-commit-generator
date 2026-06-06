import { existsSync, statSync } from 'fs';
import { join } from 'path';

export class ValidationUtil {
  static isValidDirectory(path: string): boolean {
    try {
      const stats = statSync(path);
      return stats.isDirectory();
    } catch {
      return false;
    }
  }

  static isGitRepository(path: string): boolean {
    try {
      const gitPath = join(path, '.git');
      return existsSync(gitPath);
    } catch {
      return false;
    }
  }

  static validateWorkingDirectory(path: string): void {
    if (!this.isValidDirectory(path)) {
      throw new Error(`Invalid directory: ${path}`);
    }

    if (!this.isGitRepository(path)) {
      throw new Error(
        `Not a git repository: ${path}\nPlease run 'git init' first or specify a valid git repository.`
      );
    }
  }
}

