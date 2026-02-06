import chalk from 'chalk';
import { ConfigManager } from '@/config';
import { GitOperationsService } from '@/services/git/git-operations.service';
import { GitHistoryService } from '@/git/history';
import { AIServiceFactory } from '@/services/ai/ai-factory.service';

export async function releaseNotesCommand() {
  const configManager = new ConfigManager();
  const config = configManager.getConfig();
  const gitOps = new GitOperationsService(process.cwd());
  const historyService = new GitHistoryService(gitOps);

  console.log(chalk.blue('ℹ Analyzing commit history for release notes...'));

  try {
    const latestTag = await historyService.getLatestTag();
    const range = latestTag ? `${latestTag}..HEAD` : undefined;
    const commits = await historyService.getHistory(range);

    if (commits.length === 0) {
      console.log(chalk.yellow('No new commits found since last tag.'));
      return;
    }

    const aiService = AIServiceFactory.create(config.llm);
    const commitSummary = commits
      .map(c => `${c.subject}\n${c.body}`)
      .join('\n---\n');

    const systemPrompt = `
      You are a product manager.
      Create high-level, user-friendly release notes from a list of technical git commits.
      Group changes into "New Features", "Improvements", and "Bug Fixes".

      Output MUST be valid JSON. Do not include markdown fences.
      {
        "title": "Release Name/Version",
        "description": "Markdown formatted content"
      }
    `;

    const userPrompt = `
      Commits to summarize:
      ${commitSummary.substring(0, 10000)}
    `;

    console.log(chalk.blue('ℹ Summarizing with AI...'));

    const response = await aiService.generateCommitMessage({
      systemPrompt,
      userPrompt,
    });

    console.log(chalk.green('\n═══════════ AI Release Notes ═══════════'));
    console.log(chalk.white.bold(response.title));
    console.log(chalk.dim('────────────────────────────────────────'));
    console.log(chalk.white(response.description));
    console.log(chalk.green('════════════════════════════════════════\n'));
  } catch (error) {
    console.error(chalk.red('Error generating release notes:'), error);
  }
}
