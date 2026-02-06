import { GitOperationsService } from '@/services/git/git-operations.service';
import { CommitHistoryEntry } from '@/types';

export class GitHistoryService {
  constructor(private gitOps: GitOperationsService) {}

  async getHistory(range?: string): Promise<CommitHistoryEntry[]> {
    const args = [
      'log',
      '--pretty=format:%H||%an||%ad||%s||%b',
      '--date=short',
    ];
    if (range) {
      args.push(range);
    }

    const output = await this.gitOps.executeCommand('git', args);
    const lines = output.split('\n').filter(Boolean);

    return lines.map(line => {
      const [hash, author, date, subject, body] = line.split('||');
      return { hash, author, date, subject, body: body || '' };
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
