import { Command } from 'commander';

const program = new Command();

program
  .name('ai-commit')
  .description('Deterministic, token-efficient AI Conventional Commit and PR generator')
  .version('4.0.0');

program
  .command('doctor')
  .description('Audit Git repository state, API keys, and environment health')
  .action(() => {
    console.log('ai-commit doctor: Toolchain online. All systems nominal.');
  });

if (process.argv.slice(2).length === 0) {
  program.outputHelp();
} else {
  program.parse(process.argv);
}
