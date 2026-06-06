import chalk from 'chalk';
import { ChildProcessGitAdapter } from '@/adapters/outbound/ChildProcessGitAdapter';
import { ConfigManagerAdapter } from '@/adapters/outbound/ConfigManagerAdapter';
import { AIAdapterFactory } from '@/adapters/outbound/AIAdapterFactory';
import { GenerateCommitUseCase } from '@/application/use-cases/GenerateCommitUseCase';
import { ProjectContextManager } from '@/infrastructure/utils/ProjectContextManager';
import { RefinementUI } from '@/infrastructure/utils/RefinementUI';
import { CommitLinter } from '@/infrastructure/validation/CommitLinter';
import { CommitResult } from '@/domain/types';
import { PluginManager } from '@/infrastructure/plugins/PluginManager';

export async function generateCommand(options: {
  staged: boolean;
  message?: string | null;
}) {
  const gitRepo = new ChildProcessGitAdapter(process.cwd());
  const configRepo = new ConfigManagerAdapter();
  const config = configRepo.getConfig();
  const llmProvider = AIAdapterFactory.create(config.llm);

  const useCase = new GenerateCommitUseCase(gitRepo, llmProvider, configRepo);
  const projectManager = new ProjectContextManager();
  const refinementUI = new RefinementUI();
  const linter = new CommitLinter();
  const pluginManager = new PluginManager();

  const statusRaw = await gitRepo.getStatus();
  const lines = statusRaw.split('\n').filter(Boolean);
  const hasStaged = lines.some(
    line =>
      line.startsWith('A ') || line.startsWith('M ') || line.startsWith('D ')
  );
  const hasUnstaged = lines.some(
    line =>
      line.startsWith(' M') || line.startsWith(' D') || line.startsWith('??')
  );

  if (options.staged && !hasStaged) {
    console.log(chalk.yellow('No staged changes found.'));
    return;
  }

  if (!hasStaged && !hasUnstaged) {
    console.log(chalk.yellow('No changes found to commit.'));
    return;
  }

  if (!options.staged && !hasStaged) {
    console.log(chalk.cyan('ℹ Staging all changes...'));
    await gitRepo.stageAllChanges();
  }

  console.log(chalk.blue('ℹ Analyzing changes...'));

  const projectOutline = await projectManager.loadProjectOutline();

  let userInstruction: string | null = null;
  let currentResult: CommitResult | null = null;

  while (true) {
    try {
      if (!currentResult || userInstruction) {
        console.log(chalk.blue('ℹ Generating commit message...'));

        const { changesContext, analysis, response } = await useCase.execute({
          userMessage: userInstruction || options.message || null,
          projectOutline,
        });

        if (analysis.isBreaking) {
          console.log(chalk.red('⚠ BREAKING CHANGE DETECTED'));
          if (analysis.breakingReason) {
            console.log(chalk.red(`  Reason: ${analysis.breakingReason}`));
          }
        }

        currentResult = {
          ...response,
          fullMessage: response.description
            ? `${response.title}\n\n${response.description}`
            : response.title,
        };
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
        await gitRepo.commit(finalResult.fullMessage);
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

