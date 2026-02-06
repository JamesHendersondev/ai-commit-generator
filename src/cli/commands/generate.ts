import inquirer from 'inquirer';
import chalk from 'chalk';
import { ConfigManager } from '@/config';
import { GitManager } from '@/git';
import { GitDiffService } from '@/services/git/git-diff.service';
import { GitOperationsService } from '@/services/git/git-operations.service';
import { AIServiceFactory } from '@/services/ai/ai-factory.service';
import { PromptBuilderService } from '@/services/prompt/prompt-builder.service';
import { ProjectContextManager } from '@/context/project';
import { MemoryManager } from '@/context/memory';
import { SemanticAnalyzer } from '@/analysis/analyzer';

export async function generateCommand(options: { staged: boolean }) {
  const configManager = new ConfigManager();
  const config = configManager.getConfig();

  const gitOps = new GitOperationsService(process.cwd());
  const gitManager = new GitManager();
  const gitDiffService = new GitDiffService(gitOps);

  const projectManager = new ProjectContextManager();
  const memoryManager = new MemoryManager();
  const semanticAnalyzer = new SemanticAnalyzer();
  const promptBuilder = new PromptBuilderService();

  if (!(await gitManager.isRepo())) {
    console.error(chalk.red('Error: Not a git repository'));
    process.exit(1);
  }

  const status = await gitManager.getStatus();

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

  if (!options.staged && status.staged.length === 0) {
    console.log(chalk.cyan('ℹ Staging all changes...'));
    await gitManager.addAll();
  }

  console.log(chalk.blue('ℹ Analyzing changes...'));

  const changesContext = await gitDiffService.getChangesContext();

  if (Object.keys(changesContext.fileTree).length === 0) {
    console.log(chalk.yellow('No changes detected in diff.'));
    return;
  }

  const projectOutline = await projectManager.loadProjectOutline();
  const memory = await memoryManager.loadMemory();
  const analysis = semanticAnalyzer.analyze(changesContext);

  if (projectOutline.exists) {
    console.log(chalk.cyan('ℹ Loaded project context'));
  }
  if (memory.recentCommits.length > 0) {
    console.log(
      chalk.cyan(`ℹ Loaded ${memory.recentCommits.length} previous commits`)
    );
  }

  console.log(chalk.blue('ℹ Generating commit message...'));

  try {
    const promptContext = promptBuilder.buildPromptContext(
      changesContext,
      null,
      projectOutline,
      memory,
      analysis
    );

    const aiService = AIServiceFactory.create(config.llm);
    const result = await aiService.generateCommitMessage({
      systemPrompt: promptContext.system,
      userPrompt: promptContext.user,
    });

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
      const fullMessage = result.description
        ? `${result.title}\n\n${result.description}`
        : result.title;

      await gitManager.commit(fullMessage);
      await memoryManager.addCommit(fullMessage);
      console.log(chalk.green('✔ Changes committed successfully!'));
    } else {
      console.log(chalk.yellow('Commit cancelled.'));
    }
  } catch (error) {
    console.error(
      chalk.red('Error generating commit:'),
      error instanceof Error ? error.message : 'Unknown error'
    );
  }
}
