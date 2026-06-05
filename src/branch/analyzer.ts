import { GitRepositoryPort } from '@/ports/outbound/GitRepositoryPort';

export class BranchAnalyzer {
  constructor(private gitOps: GitRepositoryPort) {}

  async getBranchDiff(targetBranch: string): Promise<string> {
    try {
      return await this.gitOps.getDiff([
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
        '--pretty=format:%h - %s',
      ]);
    } catch (error) {
      return '';
    }
  }
}
