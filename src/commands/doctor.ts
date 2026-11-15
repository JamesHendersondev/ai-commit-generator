import fs from 'node:fs';
import path from 'node:path';
import pc from 'picocolors';
import { checkOllamaStatus, getGoogleApiKeys } from '../infrastructure/ai.js';
import { GitClient } from '../infrastructure/git.js';

export const doctorCommand = async (): Promise<void> => {
  console.log(pc.bold(pc.cyan('\n🔍 ai-commit System Diagnostic\n')));

  const git = new GitClient(process.cwd());
  const isRepo = await git.isRepo();

  if (isRepo) {
    const root = await git.getRepoRoot();
    const branch = await git.getBranch();
    const staged = await git.getStagedFiles();
    console.log(pc.green(`✔ Git Repository: Online (${root})`));
    console.log(pc.green(`  - Active branch: ${branch}`));
    console.log(pc.green(`  - Staged files count: ${staged.length}`));

    const hookPath = path.join(root, '.git', 'hooks', 'prepare-commit-msg');
    if (fs.existsSync(hookPath)) {
      console.log(pc.green('✔ Git Hook: prepare-commit-msg is installed'));
    } else {
      console.log(
        pc.dim(
          'ℹ Git Hook: prepare-commit-msg is not installed (run "ai-commit hook install" to enable)',
        ),
      );
    }
  } else {
    console.log(pc.red('✖ Git Repository: Not inside a git work tree'));
  }

  console.log();

  const googleKeys = getGoogleApiKeys();
  if (googleKeys.length > 0) {
    console.log(pc.green(`✔ Google Gemini: ${googleKeys.length} API key(s) configured`));
  } else {
    console.log(pc.yellow('⚠ Google Gemini: No GOOGLE_API_KEY detected in environment'));
  }

  const ollama = await checkOllamaStatus();
  if (ollama.online) {
    console.log(pc.green('✔ Ollama (Local): Service online at http://localhost:11434'));
    if (ollama.models.length > 0) {
      console.log(pc.green(`  - Installed models: ${ollama.models.join(', ')}`));
    } else {
      console.log(
        pc.yellow(
          '  - No models installed (run "ollama run llama3" or "ollama pull qwen2.5-coder")',
        ),
      );
    }
  } else {
    console.log(
      pc.dim('ℹ Ollama (Local): Service not detected at http://localhost:11434 (offline)'),
    );
  }

  console.log(pc.cyan('\nSystem diagnostic complete.\n'));
};
