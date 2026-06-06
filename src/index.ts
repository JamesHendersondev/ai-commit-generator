#!/usr/bin/env node
import { Command } from 'commander';
import { generateCommand } from '@/adapters/inbound/cli/generate';
import { branchSummaryCommand } from '@/adapters/inbound/cli/branch-summary';
import { changelogCommand } from '@/adapters/inbound/cli/changelog';
import { releaseNotesCommand } from '@/adapters/inbound/cli/release-notes';
import { CiManager } from '@/infrastructure/ci/CiManager';
import { CommandParserUtil } from '@/infrastructure/utils/CommandParserUtil';
import chalk from 'chalk';

const program = new Command();
const args = CommandParserUtil.parseArguments();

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
  .option('-m, --message <message>', 'Provide extra context')
  .action(async options => {
    await generateCommand({
      staged: options.staged,
      message: options.message || args.message,
    });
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

if (!process.argv.slice(2).length) {
  generateCommand({ staged: false, message: args.message });
} else {
  program.parse();
}

