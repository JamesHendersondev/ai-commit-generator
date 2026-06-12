import { execFile } from 'node:child_process';
import { constants } from 'node:fs';
import { access, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import type {
  CommitHistoryEntry,
  GitChangesContext,
  GitChangeType,
  GitDiffContent,
  GitFileChange,
  GitStatus,
} from '@/types';

const execFileAsync = promisify(execFile);

export class GitService {
  constructor(private workingDirectory: string) {}

  async executeCommand(command: string, args: string[] = []): Promise<string> {
    try {
      const { stdout } = await execFileAsync(command, args, {
        cwd: this.workingDirectory,
        maxBuffer: 1024 * 1024 * 10,
      });
      return stdout.trim();
    } catch (error) {
      if (error instanceof Error)
        throw new Error(`Git command failed: ${error.message}`);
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
    } catch (_error) {
      return null;
    }
  }
}

export class GitDiffService {
  private static readonly CHANGE_TYPE_PREFIXES: readonly GitChangeType[] = [
    'new file',
    'modified',
    'deleted',
    'renamed',
    'copied',
    'typechange',
  ];
  private static readonly IGNORED_FILES = [
    'package-lock.json',
    'pnpm-lock.yaml',
    'yarn.lock',
  ];

  constructor(private gitOps: GitService) {}

  async getChangesContext(): Promise<GitChangesContext> {
    await this.gitOps.stageAllChanges();
    const changedFiles = await this.parseChangedFiles();
    const workingBranch = await this.gitOps.getCurrentBranch();
    const filteredFiles = this.filterIgnoredFiles(changedFiles);
    const changesContent = await this.collectDiffContent(filteredFiles);

    return {
      fileTree: this.buildFileTree(filteredFiles),
      changesContent: this.buildChangesMap(changesContent),
      workingBranch: workingBranch.trim(),
    };
  }

  private async parseChangedFiles(): Promise<GitFileChange[]> {
    const statusOutput = await this.gitOps.getStatus();
    const lines = statusOutput.split('\n');
    const changes: GitFileChange[] = [];
    for (const prefix of GitDiffService.CHANGE_TYPE_PREFIXES) {
      const matchingLines = lines.filter(line =>
        line.trim().startsWith(prefix)
      );
      for (const line of matchingLines) {
        const parsed = this.parseStatusLine(line, prefix);
        if (parsed) changes.push(parsed);
      }
    }
    return changes;
  }

  private parseStatusLine(
    line: string,
    expectedType: GitChangeType
  ): GitFileChange | null {
    const trimmedLine = line.trim();
    if (!trimmedLine) return null;
    const colonIndex = trimmedLine.indexOf(':');
    const fileName =
      colonIndex !== -1
        ? trimmedLine.slice(colonIndex + 1).trim()
        : trimmedLine.replace(expectedType, '').trim();
    return fileName ? { type: expectedType, fileName } : null;
  }

  private filterIgnoredFiles(files: GitFileChange[]): GitFileChange[] {
    return files.filter(
      file => !GitDiffService.IGNORED_FILES.includes(file.fileName)
    );
  }

  private async collectDiffContent(
    files: GitFileChange[]
  ): Promise<GitDiffContent[]> {
    const content: GitDiffContent[] = [];
    for (const file of files) {
      content.push({
        type: file.type,
        fileName: file.fileName,
        diff: await this.getDiffForFileType(file),
      });
    }
    return content;
  }

  private async getDiffForFileType(file: GitFileChange): Promise<string> {
    try {
      switch (file.type) {
        case 'new file':
          return await this.gitOps.getDiff([
            '--cached',
            '--unified=0',
            '--diff-filter=A',
            '-p',
            file.fileName,
          ]);
        case 'modified':
          return await this.gitOps.getDiff([
            '--cached',
            '--unified=0',
            file.fileName,
          ]);
        case 'renamed':
        case 'copied': {
          const extractedFileName = file.fileName.includes(' -> ')
            ? file.fileName.split(' -> ')[1]
            : file.fileName;
          const filter = file.type === 'renamed' ? 'R' : 'C';
          return await this.gitOps.getDiff([
            '--cached',
            `--diff-filter=${filter}`,
            extractedFileName,
          ]);
        }
        case 'typechange':
          return await this.gitOps.getDiff([
            '--cached',
            '--diff-filter=T',
            file.fileName,
          ]);
        case 'deleted':
          return 'DELETED';
        default:
          return '';
      }
    } catch {
      return '';
    }
  }

  private buildFileTree(files: GitFileChange[]): Record<string, GitChangeType> {
    return files.reduce(
      (tree, file) => {
        tree[file.fileName] = file.type;
        return tree;
      },
      {} as Record<string, GitChangeType>
    );
  }

  private buildChangesMap(
    changes: GitDiffContent[]
  ): Record<string, { type: GitChangeType; diff: string }> {
    return changes.reduce(
      (map, change) => {
        map[change.fileName] = { type: change.type, diff: change.diff };
        return map;
      },
      {} as Record<string, { type: GitChangeType; diff: string }>
    );
  }
}

export class GitHistoryService {
  private readonly SEP = '|||SEP|||';
  constructor(private gitOps: GitService) {}

  async getHistory(range?: string): Promise<CommitHistoryEntry[]> {
    const format = `%H${this.SEP}%an${this.SEP}%ad${this.SEP}%s${this.SEP}%b`;
    const args = ['log', `--pretty=format:${format}`, '--date=short'];
    if (range) args.push(range);
    const output = await this.gitOps.executeCommand('git', args);
    return output
      .split('\n')
      .filter(Boolean)
      .map((line: string) => {
        const parts = line.split('|||SEP|||');
        return {
          hash: parts[0] || '',
          author: parts[1] || '',
          date: parts[2] || '',
          subject: parts[3] || '',
          body: parts[4] || '',
        };
      });
  }

  async getLatestTag(): Promise<string | null> {
    try {
      return await this.gitOps.executeCommand('git', [
        'describe',
        '--tags',
        '--abbrev=0',
      ]);
    } catch {
      return null;
    }
  }
}
