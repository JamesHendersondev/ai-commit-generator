import { execa } from 'execa';
import type { CommitHistoryItem, GitFileStatus, GitFileStatusCode } from '../core/types.js';

export class GitClient {
  constructor(private readonly cwd: string = process.cwd()) {}

  private async run(args: string[], input?: string): Promise<string> {
    try {
      const options = {
        cwd: this.cwd,
        maxBuffer: 1024 * 1024 * 64,
        ...(input !== undefined ? { input } : {}),
      };
      const { stdout } = await execa('git', args, options);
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

  async getStagedFiles(): Promise<GitFileStatus[]> {
    const raw = await this.run(['diff', '--cached', '--name-status', '-z']);
    if (!raw) return [];

    const tokens = raw.split('\0').filter(Boolean);
    const results: GitFileStatus[] = [];
    let i = 0;
    while (i < tokens.length) {
      const statusToken = tokens[i] ?? '';
      i += 1;
      const code = statusToken.slice(0, 1) as GitFileStatusCode;

      if (code === 'R' || code === 'C') {
        const oldPath = tokens[i] ?? '';
        const newPath = tokens[i + 1] ?? '';
        i += 2;
        results.push({ path: newPath, statusCode: code, oldPath });
      } else {
        const filePath = tokens[i] ?? '';
        i += 1;
        results.push({ path: filePath, statusCode: code });
      }
    }
    return results;
  }

  async getUntrackedFiles(): Promise<string[]> {
    const raw = await this.run(['ls-files', '--others', '--exclude-standard']);
    return raw ? raw.split('\n').filter(Boolean) : [];
  }

  async getStagedDiff(excludes: string[] = []): Promise<string> {
    const excludeArgs = excludes.map((ext) => `:!${ext}`);
    const args = ['diff', '--cached', '--no-color', '--unified=3', '--', '.', ...excludeArgs];
    return this.run(args);
  }

  async getWorkingDiff(excludes: string[] = []): Promise<string> {
    const excludeArgs = excludes.map((ext) => `:!${ext}`);
    const args = ['diff', '--no-color', '--unified=3', '--', '.', ...excludeArgs];
    return this.run(args);
  }

  async getLockfileDiff(lockFileName: string, cached = true, target?: string): Promise<string> {
    try {
      const args = target
        ? ['diff', `${target}...HEAD`, '--no-color', '--unified=3', '--', lockFileName]
        : cached
          ? ['diff', '--cached', '--no-color', '--unified=3', '--', lockFileName]
          : ['diff', '--no-color', '--unified=3', '--', lockFileName];
      return await this.run(args);
    } catch {
      return '';
    }
  }

  async diffAgainst(target: string, excludes: string[] = []): Promise<string> {
    const excludeArgs = excludes.map((ext) => `:!${ext}`);
    return this.run([
      'diff',
      `${target}...HEAD`,
      '--no-color',
      '--unified=3',
      '--',
      '.',
      ...excludeArgs,
    ]);
  }

  async commitsAgainst(target: string): Promise<string> {
    try {
      return await this.run(['log', `${target}..HEAD`, '--pretty=format:%h - %s%n%b']);
    } catch {
      return '';
    }
  }

  async getRecentCommits(n = 10): Promise<string> {
    try {
      return await this.run(['log', `-${n}`, '--pretty=format:%s%n%b%n---']);
    } catch {
      return '';
    }
  }

  async getLatestTag(): Promise<string | null> {
    try {
      const tag = await this.run(['describe', '--tags', '--abbrev=0']);
      return tag || null;
    } catch {
      return null;
    }
  }

  async getHistory(range?: string): Promise<CommitHistoryItem[]> {
    const args = range
      ? ['log', range, '--pretty=format:%H%x1f%s%x1f%b%x1e']
      : ['log', '--pretty=format:%H%x1f%s%x1f%b%x1e'];
    const raw = await this.run(args);
    if (!raw) return [];
    return raw
      .split('\x1e')
      .filter(Boolean)
      .map((entry) => {
        const [hash, subject, body] = entry.split('\x1f');
        return {
          hash: (hash ?? '').trim(),
          subject: (subject ?? '').trim(),
          body: (body ?? '').trim(),
        };
      });
  }

  async stageAll(): Promise<void> {
    await this.run(['add', '-A']);
  }

  async stageFiles(filePaths: string[]): Promise<void> {
    if (filePaths.length === 0) return;
    await this.run(['add', '--', ...filePaths]);
  }

  async commit(message: string): Promise<void> {
    await this.run(['commit', '-F', '-'], message);
  }
}
