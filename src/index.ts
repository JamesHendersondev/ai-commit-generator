import { appConfig } from '@/config/app.config';
import { AIServiceFactory } from '@/services/ai/ai-factory.service';
import { GitDiffService } from '@/services/git/git-diff.service';
import { GitOperationsService } from '@/services/git/git-operations.service';
import { PromptBuilderService } from '@/services/prompt/prompt-builder.service';
import { CommandParserUtil } from '@/utils/command-parser.util';
import { LoggerUtil } from '@/utils/logger.util';
import { UserPromptUtil } from '@/utils/user-prompt.util';
import { ValidationUtil } from '@/utils/validation.util';

class AICommitGenerator {
  private aiService;
  private gitOpsService;
  private gitDiffService;
  private promptBuilder;

  constructor(workingDirectory: string) {
    ValidationUtil.validateWorkingDirectory(workingDirectory);

    this.aiService = AIServiceFactory.create(appConfig.aiProvider);
    this.gitOpsService = new GitOperationsService(workingDirectory);
    this.gitDiffService = new GitDiffService(this.gitOpsService);
    this.promptBuilder = new PromptBuilderService();
  }

  async generateAndCommit(userMessage: string | null): Promise<void> {
    try {
      LoggerUtil.info('Analyzing git changes...');
      const changesContext = await this.gitDiffService.getChangesContext();

      if (Object.keys(changesContext.fileTree).length === 0) {
        LoggerUtil.warning('No changes detected. Nothing to commit.');
        LoggerUtil.newLine();
        LoggerUtil.info(
          'Tip: Make some changes and try again, or ensure files are staged.'
        );
        return;
      }

      LoggerUtil.success(
        `Found ${Object.keys(changesContext.fileTree).length} changed file(s)`
      );

      const projectContext = await this.gitOpsService.getProjectContext();
      if (projectContext) {
        LoggerUtil.info('Found project context file (.local/projectCommit.md)');
      }

      LoggerUtil.newLine();

      const promptContext = this.promptBuilder.buildPromptContext(
        changesContext,
        userMessage,
        projectContext
      );

      LoggerUtil.warning('🤖 Generating commit message with AI...');
      LoggerUtil.info('This may take a few seconds...');
      LoggerUtil.newLine();

      const commitMessage = await this.aiService.generateCommitMessage({
        systemPrompt: promptContext.system,
        userPrompt: promptContext.user,
      });

      LoggerUtil.printCommitPreview(
        commitMessage.title,
        commitMessage.description
      );

      const confirmed = await UserPromptUtil.confirmCommit();

      if (!confirmed) {
        LoggerUtil.error('❌ Commit cancelled by user.');
        return;
      }

      LoggerUtil.newLine();
      LoggerUtil.info('Committing changes...');

      const fullMessage = commitMessage.description?.trim()
        ? `${commitMessage.title}\n\n${commitMessage.description}`
        : commitMessage.title;

      await this.gitOpsService.commit(fullMessage);

      LoggerUtil.newLine();
      LoggerUtil.success('✓ Successfully committed changes!');
      LoggerUtil.newLine();
      LoggerUtil.highlight('Commit Details:');
      LoggerUtil.info(`  Branch: ${changesContext.workingBranch}`);
      LoggerUtil.info(
        `  Files changed: ${Object.keys(changesContext.fileTree).length}`
      );
      LoggerUtil.info(`  Commit title: ${commitMessage.title}`);
      LoggerUtil.newLine();
    } catch (error) {
      LoggerUtil.newLine();
      LoggerUtil.error('❌ Error generating commit:');
      if (error instanceof Error) {
        LoggerUtil.error(error.message);
      } else {
        LoggerUtil.error('An unknown error occurred');
      }
      LoggerUtil.newLine();
      process.exit(1);
    }
  }
}

(async () => {
  try {
    LoggerUtil.newLine();
    LoggerUtil.highlight('═══════════════════════════════════════════');
    LoggerUtil.highlight('   AI-Powered Commit Message Generator    ');
    LoggerUtil.highlight('═══════════════════════════════════════════');
    LoggerUtil.newLine();

    const args = CommandParserUtil.parseArguments();

    LoggerUtil.info(
      `AI Provider: ${appConfig.aiProvider.provider.toUpperCase()}`
    );
    if (appConfig.aiProvider.provider === 'google') {
      LoggerUtil.info(`Model: ${appConfig.aiProvider.google?.model}`);
    } else {
      LoggerUtil.info(`Model: ${appConfig.aiProvider.ollama?.model}`);
    }
    LoggerUtil.info(`Working Directory: ${args.workingDirectory}`);
    if (args.message) {
      LoggerUtil.info(`User Message: "${args.message}"`);
    }
    LoggerUtil.newLine();

    const generator = new AICommitGenerator(args.workingDirectory);
    await generator.generateAndCommit(args.message);
  } catch (error) {
    LoggerUtil.newLine();
    LoggerUtil.error('❌ Fatal error:');
    if (error instanceof Error) {
      LoggerUtil.error(error.message);
    } else {
      LoggerUtil.error('An unknown error occurred');
    }
    LoggerUtil.newLine();
    LoggerUtil.info('Need help? Check the README.md or run with --help');
    LoggerUtil.newLine();
    process.exit(1);
  }
})();
