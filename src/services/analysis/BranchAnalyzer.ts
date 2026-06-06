import { GitService } from '@/services/git/GitService';

export class BranchAnalyzer {
  constructor(private gitOps: GitService) {}
  async getBranchDiff(targetBranch: string): Promise<string> {
    try { return await this.gitOps.getDiff([`${targetBranch}...HEAD`]); } catch { throw new Error(`Failed to get diff between ${targetBranch} and HEAD`); }
  }
  async getCommitsInBranch(targetBranch: string): Promise<string> {
    try { return await this.gitOps.executeCommand('git', ['log', `${targetBranch}..HEAD`, '--pretty=format:%h - %s']); } catch { return ''; }
  }
}
