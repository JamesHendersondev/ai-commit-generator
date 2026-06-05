import { GitRepositoryPort } from '@/ports/outbound/GitRepositoryPort';
import { CommitHistoryEntry } from '@/types';

export class GitHistoryService {
  private readonly SEP = '|||SEP|||';

  constructor(private gitOps: GitRepositoryPort) {}

  async getHistory(range?: string): Promise<CommitHistoryEntry[]> {
    const format = `%H${this.SEP}%an${this.SEP}%ad${this.SEP}%s${this.SEP}%b`;
    const args = ['log', `--pretty=format:${format}`, '--date=short'];
    if (range) {
      args.push(range);
    }

    const output = await this.gitOps.executeCommand('git', args);
    const lines = output.split('\n').filter(Boolean);

    return lines.map((line: string) => {
      const parts = line.split(this.SEP);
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
