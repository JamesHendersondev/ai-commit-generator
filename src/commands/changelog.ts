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

  const categories: Record<string, string[]> = {
    feat: [],
    fix: [],
    perf: [],
    refactor: [],
    docs: [],
    test: [],
    build: [],
    chore: [],
    other: [],
  };

  for (const item of history) {
    const match = item.subject.match(/^([a-z]+)(\([a-z0-9-]+\))?:/);
    const type = match && categories[match[1] ?? ''] ? (match[1] as string) : 'other';
    const shortHash = item.hash.slice(0, 7);
    categories[type]?.push(`- ${item.subject} (${shortHash})`);
  }

  let markdown = `# Changelog\n\nGenerated on ${new Date().toISOString().split('T')[0]}\n\n`;
  for (const [type, entries] of Object.entries(categories)) {
    if (entries.length > 0) {
      markdown += `## ${type.toUpperCase()}\n${entries.join('\n')}\n\n`;
    }
  }

  if (options.write) {
    const outputPath = path.join(process.cwd(), 'CHANGELOG.md');
    fs.writeFileSync(outputPath, `${markdown.trim()}\n`, 'utf-8');
    console.log(pc.green(`✔ Wrote changelog to ${outputPath}`));
  } else {
    console.log(markdown);
  }
};
