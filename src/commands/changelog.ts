import fs from 'node:fs';
import path from 'node:path';
import pc from 'picocolors';
import { GitClient } from '../infrastructure/git.js';

export interface ChangelogCommandOptions {
  from?: string;
  to?: string;
  write?: boolean;
}

export const changelogCommand = async (options: ChangelogCommandOptions): Promise<void> => {
  const git = new GitClient(process.cwd());
  if (!(await git.isRepo())) {
    console.error(pc.red('Error: Not a git repository.'));
    process.exit(1);
  }

  const fromTag = options.from ?? (await git.getLatestTag());
  const toRef = options.to ?? 'HEAD';
  const range = fromTag ? `${fromTag}..${toRef}` : undefined;

  console.log(pc.cyan(`Analyzing commits in range: ${range ?? 'entire history'}...`));
  const history = await git.getHistory(range);

  if (history.length === 0) {
    console.log(pc.yellow('No commits found in the specified range.'));
    return;
  }
};
