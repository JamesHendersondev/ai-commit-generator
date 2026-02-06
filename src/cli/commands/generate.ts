import inquirer from 'inquirer';
import chalk from 'chalk';
import { ConfigManager } from '@/config';
import { GitManager } from '@/git';
import { OllamaProvider } from '@/llm/providers/ollama';

export async function generateCommand(options: { staged: boolean }) {
  const configManager = new ConfigManager();
  const config = configManager.getConfig();
  const git = new GitManager();

  // 1. Validate Repo
  if (!(await git.isRepo())) {
    console.error(chalk.red('Error: Not a git repository'));
    process.exit(1);
  }

  // 2. Check Status
  const status = await git.getStatus();

  if (options.staged && status.staged.length === 0) {
    console.log(chalk.yellow('No staged changes found.'));
    return;
  }

  if (
    !options.staged &&
    status.staged.length === 0 &&
    status.unstaged.length === 0
  ) {
    console.log(chalk.yellow('No changes found to commit.'));
    return;
  }

  // 3. Auto-stage if needed
  if (!options.staged && status.staged.length === 0) {
    console.log(chalk.cyan('ℹ Staging all changes...'));
    await git.addAll();
  }

  // 4. Get Diff
  console.log(chalk.blue('ℹ Analyzing changes...'));
  const diff = await git.getDiff(true); // Get staged diff

  if (!diff.trim()) {
    console.log(chalk.yellow('Diff is empty.'));
    return;
  }

  // 5. Generate
  console.log(chalk.blue('ℹ Generating commit message...'));

  try {
    // For Phase 1, we only support Ollama
    const provider = new OllamaProvider(config.llm.ollama);
    const result = await provider.generateCommit(diff);

    // 6. Preview & Confirm
    console.log(chalk.green('\n══════════════════════════════════════'));
    console.log(chalk.bold(result.title));
    if (result.description) {
      console.log(chalk.dim('──────────────────────────────────────'));
      console.log(result.description);
    }
    console.log(chalk.green('══════════════════════════════════════\n'));

    const { action } = await inquirer.prompt([
      {
        type: 'list',
        name: 'action',
        message: 'What would you like to do?',
        choices: [
          { name: 'Commit', value: 'commit' },
          { name: 'Cancel', value: 'cancel' },
        ],
      },
    ]);

    if (action === 'commit') {
      await git.commit(result.fullMessage);
      console.log(chalk.green('✔ Changes committed successfully!'));
    } else {
      console.log(chalk.yellow('Commit cancelled.'));
    }
  } catch (error) {
    console.error(
      chalk.red('Error generating commit:'),
      error instanceof Error ? error.message : 'Unknown error'
    );
    if (error instanceof Error && error.message.includes('fetch')) {
      console.log(chalk.yellow('Hint: Is Ollama running? (ollama serve)'));
      console.log(chalk.yellow(`Model configured: ${config.llm.ollama.model}`));
    }
  }
}
