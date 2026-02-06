import chalk from 'chalk';
import { ConfigManager } from '@/config';
import { GitOperationsService } from '@/services/git/git-operations.service';
import { BranchAnalyzer } from '@/branch/analyzer';
import { AIServiceFactory } from '@/services/ai/ai-factory.service';

export async function branchSummaryCommand(targetBranch: string = 'main') {
  const configManager = new ConfigManager();
  const config = configManager.getConfig();
  const gitOps = new GitOperationsService(process.cwd());
  const analyzer = new BranchAnalyzer(gitOps);

  console.log(chalk.blue(`ℹ Analyzing branch against '${targetBranch}'...`));

  try {
    const diff = await analyzer.getBranchDiff(targetBranch);
    const commits = await analyzer.getCommitsInBranch(targetBranch);

    if (!diff.trim()) {
      console.log(chalk.yellow('No differences found between branches.'));
      return;
    }

    console.log(chalk.blue('ℹ Generating Pull Request summary...'));

    const aiService = AIServiceFactory.create(config.llm);

    const systemPrompt = `
      You are an expert developer assistant.
      Generate a Pull Request summary based on the provided git diff and commit history.

      Output Format (JSON):
      {
        "title": "Concise PR Title",
        "description": "Detailed description of changes",
        "type": "feat|fix|refactor|...",
        "breaking": boolean
      }
    `;

    const userPrompt = `
      Commits:
      ${commits}

      Diff Summary (truncated):
      ${diff.substring(0, 8000)}

      Generate a PR summary.
    `;

    const result = await aiService.generateCommitMessage({
      systemPrompt,
      userPrompt,
    });

    console.log(chalk.green('\n═══════════ PR Summary ═══════════'));
    console.log(chalk.bold(`Title: ${result.title}`));
    console.log(chalk.dim('──────────────────────────────────'));
    console.log(result.description);
    console.log(chalk.green('══════════════════════════════════\n'));
  } catch (error) {
    console.error(
      chalk.red('Error generating summary:'),
      error instanceof Error ? error.message : 'Unknown error'
    );
  }
}
