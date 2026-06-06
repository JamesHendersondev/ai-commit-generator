import fs from 'fs';
import path from 'path';
import chalk from 'chalk';
import { ChildProcessGitAdapter } from '@/adapters/outbound/ChildProcessGitAdapter';
import { GitHistoryService } from '@/application/services/GitHistoryService';

export async function changelogCommand() {
  const gitRepo = new ChildProcessGitAdapter(process.cwd());
  const historyService = new GitHistoryService(gitRepo);

  console.log(chalk.blue('ℹ Generating changelog...'));

  try {
    const latestTag = await historyService.getLatestTag();
    const range = latestTag ? `${latestTag}..HEAD` : undefined;
    const commits = await historyService.getHistory(range);

    const categories: Record<string, string[]> = {
      feat: [],
      fix: [],
      refactor: [],
      docs: [],
      chore: [],
      others: [],
    };

    for (const commit of commits) {
      if (!commit.subject) continue;

      const match = commit.subject.match(/^(\w+)(\(.*\))?:/);
      const type = match ? match[1] : 'others';

      const entry = `- ${commit.subject} (${commit.hash.substring(0, 7)})`;
      if (categories[type]) {
        categories[type].push(entry);
      } else {
        categories.others.push(entry);
      }
    }

    let markdown = `# Changelog\n\nGenerated on ${new Date().toLocaleDateString()}\n\n`;

    for (const [type, entries] of Object.entries(categories)) {
      if (entries.length > 0) {
        markdown += `## ${type.toUpperCase()}\n${entries.join('\n')}\n\n`;
      }
    }

    const outputPath = path.join(process.cwd(), 'CHANGELOG.md');
    fs.writeFileSync(outputPath, markdown);

    console.log(chalk.green(`✔ Changelog generated: ${outputPath}`));
  } catch (error) {
    console.error(chalk.red('Error generating changelog:'), error);
  }
}

