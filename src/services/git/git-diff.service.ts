import {
  GitChangesContext,
  GitChangeType,
  GitDiffContent,
  GitFileChange,
} from '@/types/git.types';
import { GitOperationsService } from './git-operations.service';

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

  constructor(private gitOps: GitOperationsService) {}

  async getChangesContext(): Promise<GitChangesContext> {
    await this.gitOps.stageAllChanges();

    const changedFiles = await this.parseChangedFiles();
    const workingBranch = await this.gitOps.getCurrentBranch();

    const filteredFiles = this.filterIgnoredFiles(changedFiles);
    const changesContent = await this.collectDiffContent(filteredFiles);

    const fileTree = this.buildFileTree(filteredFiles);
    const changesMap = this.buildChangesMap(changesContent);

    return {
      fileTree,
      changesContent: changesMap,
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
        if (parsed) {
          changes.push(parsed);
        }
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

    let fileName = '';

    if (colonIndex !== -1) {
      fileName = trimmedLine.slice(colonIndex + 1).trim();
    } else {
      fileName = trimmedLine.replace(expectedType, '').trim();
    }

    if (fileName) {
      return { type: expectedType, fileName };
    }

    return null;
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
      const diff = await this.getDiffForFileType(file);
      content.push({
        type: file.type,
        fileName: file.fileName,
        diff,
      });
    }

    return content;
  }

  private async getDiffForFileType(file: GitFileChange): Promise<string> {
    const { type, fileName } = file;

    try {
      switch (type) {
        case 'new file':
          return await this.gitOps.getDiff([
            '--cached',
            '--unified=0',
            '--diff-filter=A',
            '-p',
            fileName,
          ]);

        case 'modified':
          return await this.gitOps.getDiff([
            '--cached',
            '--unified=0',
            fileName,
          ]);

        case 'renamed':
        case 'copied': {
          const extractedFileName = fileName.includes(' -> ')
            ? fileName.split(' -> ')[1]
            : fileName;
          const filter = type === 'renamed' ? 'R' : 'C';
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
            fileName,
          ]);

        case 'deleted':
          return 'DELETED';

        default:
          return '';
      }
    } catch (error) {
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
        map[change.fileName] = {
          type: change.type,
          diff: change.diff,
        };
        return map;
      },
      {} as Record<string, { type: GitChangeType; diff: string }>
    );
  }
}
