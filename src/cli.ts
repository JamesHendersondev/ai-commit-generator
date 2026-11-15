import { Command } from 'commander';
import { changelogCommand } from './commands/changelog.js';
import { commitCommand } from './commands/commit.js';
import { doctorCommand } from './commands/doctor.js';
import { installHookCommand, uninstallHookCommand } from './commands/hook.js';
import { releaseNotesCommand } from './commands/release-notes.js';
import { summaryCommand } from './commands/summary.js';
import { loadEnvironment } from './infrastructure/env.js';

loadEnvironment();

const program = new Command();

program
  .name('ai-commit')
  .description('Deterministic, token-efficient AI Conventional Commit and PR generator')
  .version('4.0.0')
  .option('-a, --all', 'Stage all tracked changes before analysis', false)
  .option('-m, --message <msg>', 'Provide extra context or instruction hint')
  .option('-p, --provider <provider>', 'AI provider (google | ollama)')
  .option('--model <model>', 'Explicit model override (e.g. llama3, gemini-flash-lite-latest)')
  .option('--dry-run', 'Preview commit without executing git commit', false)
  .option('--json', 'Output JSON format only', false)
  .action(async (opts) => {
    try {
      await commitCommand({
        all: opts.all,
        message: opts.message,
        provider: opts.provider,
        model: opts.model,
        dryRun: opts.dryRun,
        json: opts.json,
      });
    } catch (err: unknown) {
      console.error('Error generating commit:', err instanceof Error ? err.message : err);
      process.exit(1);
    }
  });

program
  .command('generate')
  .description('Generate a Conventional Commit message for staged changes')
  .option('-a, --all', 'Stage all tracked changes before analysis', false)
  .option('-m, --message <msg>', 'Provide extra context or instruction hint')
  .option('-p, --provider <provider>', 'AI provider (google | ollama)')
  .option('--model <model>', 'Explicit model override')
  .option('--dry-run', 'Preview commit without executing git commit', false)
  .option('--json', 'Output JSON format only', false)
  .action(async (opts) => {
    try {
      await commitCommand({
        all: opts.all,
        message: opts.message,
        provider: opts.provider,
        model: opts.model,
        dryRun: opts.dryRun,
        json: opts.json,
      });
    } catch (err: unknown) {
      console.error('Error generating commit:', err instanceof Error ? err.message : err);
      process.exit(1);
    }
  });

program
  .command('summary')
  .description('Generate PR summary comparing current branch against target')
  .option('-t, --target <branch>', 'Target branch', 'main')
  .option('--json', 'Output JSON format only', false)
  .action(async (opts) => {
    try {
      await summaryCommand({ target: opts.target, json: opts.json });
    } catch (err: unknown) {
      console.error('Error generating summary:', err instanceof Error ? err.message : err);
      process.exit(1);
    }
  });

program
  .command('changelog')
  .description('Generate structured CHANGELOG.md from git history range')
  .option('--from <tag>', 'Starting tag/ref')
  .option('--to <ref>', 'Ending ref (default HEAD)')
  .option('-w, --write', 'Write to CHANGELOG.md directly', false)
  .action(async (opts) => {
    try {
      await changelogCommand({
        from: opts.from,
        to: opts.to,
        write: opts.write,
      });
    } catch (err: unknown) {
      console.error('Error generating changelog:', err instanceof Error ? err.message : err);
      process.exit(1);
    }
  });

program
  .command('release-notes')
  .description('Generate customer-facing release notes from commit history range')
  .option('--from <tag>', 'Starting tag/ref')
  .option('--to <ref>', 'Ending ref (default HEAD)')
  .action(async (opts) => {
    try {
      await releaseNotesCommand({ from: opts.from, to: opts.to });
    } catch (err: unknown) {
      console.error('Error generating release notes:', err instanceof Error ? err.message : err);
      process.exit(1);
    }
  });

const hook = program.command('hook').description('Manage git hook integration');
hook
  .command('install')
  .description('Install non-recursive prepare-commit-msg hook')
  .action(installHookCommand);
hook
  .command('uninstall')
  .description('Uninstall prepare-commit-msg hook')
  .action(uninstallHookCommand);

program
  .command('doctor')
  .description('Audit environment, API keys, Ollama status, and Git repo')
  .action(doctorCommand);

program.parse(process.argv);
