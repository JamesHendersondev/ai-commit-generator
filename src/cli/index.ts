import { Command } from 'commander';
import { generateCommand } from './commands/generate';
import { branchSummaryCommand } from './commands/branch-summary';
import { changelogCommand } from './commands/changelog';
import { releaseNotesCommand } from './commands/release-notes';
import { HookInstaller } from '@/hooks/install-hook';
import { CiManager } from '@/ci/ci-manager';
import chalk from 'chalk';

const program = new Command();

if (CiManager.isCi()) {
  console.log(chalk.dim(`[CI Detected: ${CiManager.getEnvInfo()}]`));
}

program
  .name('ai-commit')
  .description('AI-powered commit message generator')
  .version('1.0.0');

program
  .command('generate')
  .description('Generate a commit message from changes')
  .option('-s, --staged', 'Use only staged changes', false)
  .option('--hook-mode', 'Run in git hook mode', false)
  .action(async options => {
    await generateCommand(options);
  });

program
  .command('summary')
  .description('Generate a summary for Pull Request')
  .option('-t, --target <branch>', 'Target branch to compare against', 'main')
  .action(async options => {
    await branchSummaryCommand(options.target);
  });

program
  .command('changelog')
  .description('Generate a CHANGELOG.md from git history')
  .action(async () => {
    await changelogCommand();
  });

program
  .command('release-notes')
  .description('Generate AI-powered release notes')
  .action(async () => {
    await releaseNotesCommand();
  });

program
  .command('install-hook')
  .description('Install git hook for auto-generation')
  .action(() => {
    new HookInstaller().install();
  });

if (!process.argv.slice(2).length) {
  generateCommand({ staged: false });
} else {
  program.parse();
}
