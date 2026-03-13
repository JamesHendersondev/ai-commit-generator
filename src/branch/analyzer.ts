import { GitOperationsService } from '@/services/git/git-operations.service';

export class BranchAnalyzer {
  constructor(private gitOps: GitOperationsService) {}

  async getCurrentBranch(): Promise<string> {
    return await this.gitOps.getCurrentBranch();
  }

  async getBranchDiff(targetBranch: string): Promise<string> {
    try {
      return await this.gitOps.executeCommand('git', [
        'diff',
        `${targetBranch}...HEAD`,
      ]);
    } catch (error) {
      throw new Error(`Failed to get diff between ${targetBranch} and HEAD`);
    }
  }

  async getCommitsInBranch(targetBranch: string): Promise<string> {
    try {
      return await this.gitOps.executeCommand('git', [
        'log',
        `${targetBranch}..HEAD`,
        '--pretty=format:%h - %s%n%b',
      ]);
    } catch (error) {
      return '';
    }
  }

  async getRecentMerges(
    targetBranch: string,
    limit: number = 5
  ): Promise<string> {
    try {
      return await this.gitOps.executeCommand('git', [
        'log',
        targetBranch,
        '--merges',
        `-n`,
        `${limit}`,
        '--pretty=fuller',
      ]);
    } catch (error) {
      return '';
    }
  }
}
