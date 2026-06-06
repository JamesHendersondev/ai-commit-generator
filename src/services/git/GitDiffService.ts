import { GitChangesContext, GitChangeType, GitDiffContent, GitFileChange } from '@/types';
import { GitService } from './GitService';

export class GitDiffService {
  private static readonly CHANGE_TYPE_PREFIXES: readonly GitChangeType[] = ['new file', 'modified', 'deleted', 'renamed', 'copied', 'typechange'];
  private static readonly IGNORED_FILES = ['package-lock.json', 'pnpm-lock.yaml', 'yarn.lock'];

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
      const matchingLines = lines.filter(line => line.trim().startsWith(prefix));
      for (const line of matchingLines) {
        const parsed = this.parseStatusLine(line, prefix);
        if (parsed) changes.push(parsed);
      }
    }
    return changes;
  }

  private parseStatusLine(line: string, expectedType: GitChangeType): GitFileChange | null {
    const trimmedLine = line.trim();
    if (!trimmedLine) return null;
    const colonIndex = trimmedLine.indexOf(':');
    const fileName = colonIndex !== -1 ? trimmedLine.slice(colonIndex + 1).trim() : trimmedLine.replace(expectedType, '').trim();
    return fileName ? { type: expectedType, fileName } : null;
  }

  private filterIgnoredFiles(files: GitFileChange[]): GitFileChange[] {
    return files.filter(file => !GitDiffService.IGNORED_FILES.includes(file.fileName));
  }

  private async collectDiffContent(files: GitFileChange[]): Promise<GitDiffContent[]> {
    const content: GitDiffContent[] = [];
    for (const file of files) {
      content.push({ type: file.type, fileName: file.fileName, diff: await this.getDiffForFileType(file) });
    }
    return content;
  }

  private async getDiffForFileType(file: GitFileChange): Promise<string> {
    try {
      switch (file.type) {
        case 'new file': return await this.gitOps.getDiff(['--cached', '--unified=0', '--diff-filter=A', '-p', file.fileName]);
        case 'modified': return await this.gitOps.getDiff(['--cached', '--unified=0', file.fileName]);
        case 'renamed':
        case 'copied':
          const extractedFileName = file.fileName.includes(' -> ') ? file.fileName.split(' -> ')[1] : file.fileName;
          const filter = file.type === 'renamed' ? 'R' : 'C';
          return await this.gitOps.getDiff(['--cached', `--diff-filter=${filter}`, extractedFileName]);
        case 'typechange': return await this.gitOps.getDiff(['--cached', '--diff-filter=T', file.fileName]);
        case 'deleted': return 'DELETED';
        default: return '';
      }
    } catch { return ''; }
  }

  private buildFileTree(files: GitFileChange[]): Record<string, GitChangeType> {
    return files.reduce((tree, file) => { tree[file.fileName] = file.type; return tree; }, {} as Record<string, GitChangeType>);
  }

  private buildChangesMap(changes: GitDiffContent[]): Record<string, { type: GitChangeType; diff: string }> {
    return changes.reduce((map, change) => { map[change.fileName] = { type: change.type, diff: change.diff }; return map; }, {} as Record<string, { type: GitChangeType; diff: string }>);
  }
}
