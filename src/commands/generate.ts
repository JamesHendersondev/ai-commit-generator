import chalk from 'chalk';
import { GitService } from '@/services/git/GitService';
import { ConfigManager } from '@/services/config/ConfigManager';
import { AIFactory } from '@/services/ai/AIFactory';
import { GenerateCommitUseCase } from '@/core/GenerateCommitUseCase';
import { ProjectContextManager } from '@/utils/ProjectContextManager';
import { RefinementUI } from '@/utils/RefinementUI';
import { CommitLinter } from '@/utils/CommitLinter';
import { CommitResult } from '@/types';
import { PluginManager } from '@/utils/PluginManager';

export async function generateCommand(options: { staged: boolean; message?: string | null; }) {
  const gitRepo = new GitService(process.cwd());

  if (!(await gitRepo.isRepo())) {
    console.error(chalk.red('Error: Not a git repository'));
    process.exit(1);
  }

  const configRepo = new ConfigManager();
  const config = configRepo.getConfig();
  const llmProvider = AIFactory.create(config.llm);

  const useCase = new GenerateCommitUseCase(gitRepo, llmProvider, configRepo);
  const projectManager = new ProjectContextManager();
  const refinementUI = new RefinementUI();
  const linter = new CommitLinter();
  const pluginManager = new PluginManager();

  const status = await gitRepo.getParsedStatus();

  if (options.staged && status.staged.length === 0) {
    console.log(chalk.yellow('No staged changes found.'));
    return;
  }

  if (status.staged.length === 0 && status.unstaged.length === 0 && status.untracked.length === 0) {
    console.log(chalk.yellow('No changes found to commit.'));
    return;
  }

  if (!options.staged && status.staged.length === 0) {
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
        const { changesContext, analysis, response } = await useCase.execute({ userMessage: userInstruction || options.message || null, projectOutline });

        if (analysis.isBreaking) {
          console.log(chalk.red('⚠ BREAKING CHANGE DETECTED'));
          if (analysis.breakingReason) console.log(chalk.red(`  Reason: ${analysis.breakingReason}`));
        }

        currentResult = { ...response, fullMessage: response.description ? `${response.title}\n\n${response.description}` : response.title };
      }

      currentResult = await pluginManager.runPostGenerate(currentResult);
      const lintErrors = linter.validate(currentResult);
      if (lintErrors.length > 0) {
        console.log(chalk.yellow('\n⚠ Validation Warnings:'));
        lintErrors.forEach(err => console.log(chalk.yellow(`  - ${err}`)));
        console.log('');
      }

      const { action, result: finalResult } = await refinementUI.refine(currentResult);

      if (action === 'commit') {
        await gitRepo.commit(finalResult.fullMessage);
        console.log(chalk.green('✔ Changes committed successfully!'));
        break;
      } else if (action === 'cancel') {
        console.log(chalk.yellow('Commit cancelled.'));
        break;
      } else if (action === 'regenerate') {
        const { instruction } = await import('inquirer').then(m => m.default.prompt([{ type: 'input', name: 'instruction', message: 'Enter instructions for regeneration (optional):' }]));
        userInstruction = instruction;
        currentResult = null;
        continue;
      } else if (action === 'edit') {
        currentResult = finalResult;
      }
    } catch (error) {
      console.error(chalk.red('Error generating commit:'), error instanceof Error ? error.message : 'Unknown error');
      break;
    }
  }
}
