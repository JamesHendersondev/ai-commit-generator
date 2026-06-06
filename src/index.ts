#!/usr/bin/env node
import { Command } from 'commander';
import chalk from 'chalk';
import { generateCommand, branchSummaryCommand, changelogCommand, releaseNotesCommand } from '@/commands';
import { CiManager, CommandParserUtil } from '@/utils';

const program = new Command();
const args = CommandParserUtil.parseArguments();

if (CiManager.isCi()) console.log(chalk.dim(`[CI Detected: ${CiManager.getEnvInfo()}]`));

program.name('ai-commit').description('AI-powered commit message generator').version('1.0.0');

program.command('generate').description('Generate a commit message from changes')
  .option('-s, --staged', 'Use only staged changes', false)
  .option('-m, --message <message>', 'Provide extra context')
  .action(async function(options) { await generateCommand({ staged: options.staged, message: options.message || args.message }); });

program.command('summary').description('Generate a summary for Pull Request')
  .option('-t, --target <branch>', 'Target branch to compare against', 'main')
  .action(async function(options) { await branchSummaryCommand(options.target); });

program.command('changelog').description('Generate a CHANGELOG.md from git history')
  .action(async function() { await changelogCommand(); });

program.command('release-notes').description('Generate AI-powered release notes')
  .action(async function() { await releaseNotesCommand(); });

if (!process.argv.slice(2).length) generateCommand({ staged: false, message: args.message });
else program.parse();
