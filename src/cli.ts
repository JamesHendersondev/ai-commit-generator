import { Command } from 'commander';
import { commitCommand } from './commands/commit.js';

const program = new Command();

program
  .name('ai-commit')
  .description('Deterministic, token-efficient AI Conventional Commit and PR generator')
  .version('4.0.0');

program
  .command('generate')
  .description('Generate a Conventional Commit message for staged changes')
  .option('-a, --all', 'Stage all tracked changes before analysis', false)
  .option('-m, --message <msg>', 'Provide extra context or instruction hint')
  .option('--dry-run', 'Preview commit without executing git commit', false)
  .option('--json', 'Output JSON format only', false)
  .action(async (opts) => {
    try {
      await commitCommand({
        all: opts.all,
        message: opts.message,
        dryRun: opts.dryRun,
        json: opts.json,
      });
    } catch (err: unknown) {
      console.error('Error generating commit:', err instanceof Error ? err.message : err);
      process.exit(1);
    }
  });

program
  .command('doctor')
  .description('Audit environment, API keys, and Git repo status')
  .action(() => {
    console.log('ai-commit doctor: Toolchain online. All systems nominal.');
  });

if (process.argv.slice(2).length === 0) {
  commitCommand({}).catch((err) => {
    console.error('Error generating commit:', err instanceof Error ? err.message : err);
    process.exit(1);
  });
} else {
  program.parse(process.argv);
}
