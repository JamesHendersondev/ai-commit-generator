import chalk from 'chalk';
import { ConfigManager } from '@/config';
import { GitManager } from '@/git';
import { GitDiffService } from '@/services/git/git-diff.service';
import { GitOperationsService } from '@/services/git/git-operations.service';
import { AIServiceFactory } from '@/services/ai/ai-factory.service';
import { PromptBuilderService } from '@/services/prompt/prompt-builder.service';
import { ProjectContextManager } from '@/context/project';
import { SemanticAnalyzer } from '@/analysis/analyzer';
import { RefinementUI } from '@/interactive/refinement-ui';
import { CommitLinter } from '@/validation/commit-linter';
import { CommitResult } from '@/types';
import { PluginManager } from '@/plugins/manager';

export async function generateCommand(options: {
  staged: boolean;
  message?: string | null;
}) {
  const configManager = new ConfigManager();
  const config = configManager.getConfig();

  const gitOps = new GitOperationsService(process.cwd());
  const gitManager = new GitManager();
  const gitDiffService = new GitDiffService(gitOps);

  const projectManager = new ProjectContextManager();
  const semanticAnalyzer = new SemanticAnalyzer();
  const promptBuilder = new PromptBuilderService();
  const refinementUI = new RefinementUI();
  const linter = new CommitLinter();
  const pluginManager = new PluginManager();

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

  await pluginManager.runPreAnalyze(changesContext);

  const projectOutline = await projectManager.loadProjectOutline();
  const analysis = semanticAnalyzer.analyze(changesContext);
  const recentCommits = await gitOps.getRecentCommits(10);

  if (analysis.isBreaking) {
    console.log(chalk.red('⚠ BREAKING CHANGE DETECTED'));
    if (analysis.breakingReason)
      console.log(chalk.red(`  Reason: ${analysis.breakingReason}`));
  }

  let userInstruction: string | null = null;
  let currentResult: CommitResult | null = null;

  while (true) {
    try {
      if (!currentResult || userInstruction) {
        console.log(chalk.blue('ℹ Generating commit message...'));

        const promptContext = promptBuilder.buildPromptContext(
          changesContext,
          userInstruction || options.message || null,
          projectOutline,
          analysis,
          recentCommits
        );

        const aiService = AIServiceFactory.create(config.llm);
        const aiResponse = await aiService.generateCommitMessage({
          systemPrompt: promptContext.system,
          userPrompt: promptContext.user,
        });

        currentResult = {
          ...aiResponse,
          fullMessage: aiResponse.description
            ? `${aiResponse.title}\n\n${aiResponse.description}`
            : aiResponse.title,
        };

        if (currentResult.metadata) {
          const { tokens, contextUsed } = currentResult.metadata;
          const contextStatus = contextUsed
            ? chalk.green('Used (.local/projectOutlineGitCommit.md)')
            : chalk.yellow('Not used (file missing)');

          console.log(chalk.dim(`\n📊 AI Stats:`));
          console.log(
            chalk.dim(
              `   Tokens: ${tokens.total} (In: ${tokens.input} | Out: ${tokens.output})`
            )
          );
          console.log(chalk.dim(`   Project Context: ${contextStatus}`));
        }
      }

      currentResult = await pluginManager.runPostGenerate(currentResult);

      const lintErrors = linter.validate(currentResult);
      if (lintErrors.length > 0) {
        console.log(chalk.yellow('\n⚠ Validation Warnings:'));
        lintErrors.forEach(err => console.log(chalk.yellow(`  - ${err}`)));
        console.log('');
      }

      const { action, result: finalResult } =
        await refinementUI.refine(currentResult);

      if (action === 'commit') {
        await gitManager.commit(finalResult.fullMessage);
        console.log(chalk.green('✔ Changes committed successfully!'));
        break;
      } else if (action === 'cancel') {
        console.log(chalk.yellow('Commit cancelled.'));
        break;
      } else if (action === 'regenerate') {
        const { instruction } = await import('inquirer').then(m =>
          m.default.prompt([
            {
              type: 'input',
              name: 'instruction',
              message: 'Enter instructions for regeneration (optional):',
            },
          ])
        );
        userInstruction = instruction;
        currentResult = null;
        continue;
      } else if (action === 'edit') {
        currentResult = finalResult;
      }
    } catch (error) {
      console.error(
        chalk.red('Error generating commit:'),
        error instanceof Error ? error.message : 'Unknown error'
      );
      break;
    }
  }
}
