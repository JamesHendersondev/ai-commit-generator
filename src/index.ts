#!/usr/bin/env node
import { Command } from 'commander';
import { generateCommand } from '@/cli/commands/generate';

// This file is the entry point for the CLI
const program = new Command();

program
  .name('ai-commit')
  .description('AI-powered commit message generator')
  .version('1.0.0');

program
  .command('generate')
  .description('Generate a commit message from changes')
  .option('-s, --staged', 'Use only staged changes', false)
  .action(async options => {
    await generateCommand(options);
  });

// Default action if no command provided
if (!process.argv.slice(2).length) {
  generateCommand({ staged: false });
} else {
  program.parse();
}
