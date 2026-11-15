import fs from 'node:fs';
import path from 'node:path';
import pc from 'picocolors';
import { GitClient } from '../infrastructure/git.js';

export const installHookCommand = async (): Promise<void> => {
  const git = new GitClient(process.cwd());
  if (!(await git.isRepo())) {
    console.error(pc.red('Error: Not a git repository.'));
    process.exit(1);
  }

  const repoRoot = await git.getRepoRoot();
  const hooksDir = path.join(repoRoot, '.git', 'hooks');
  const hookPath = path.join(hooksDir, 'prepare-commit-msg');

  if (!fs.existsSync(hooksDir)) {
    fs.mkdirSync(hooksDir, { recursive: true });
  }

  const scriptContent = `#!/bin/sh
# ai-commit prepare-commit-msg hook
# Avoid re-running on merge, amend, or non-interactive commits
if [ -z "$2" ]; then
  exec < /dev/tty
  node "${path.join(repoRoot, 'dist', 'cli.mjs')}" generate --dry-run > "$1" 2>/dev/null || true
fi
`;

  fs.writeFileSync(hookPath, scriptContent, { mode: 0o755 });
  console.log(pc.green('✔ Git hook installed successfully (.git/hooks/prepare-commit-msg).'));
};

export const uninstallHookCommand = async (): Promise<void> => {
  const git = new GitClient(process.cwd());
  const repoRoot = await git.getRepoRoot();
  const hookPath = path.join(repoRoot, '.git', 'hooks', 'prepare-commit-msg');

  if (fs.existsSync(hookPath)) {
    fs.unlinkSync(hookPath);
    console.log(pc.green('✔ Git hook uninstalled.'));
  } else {
    console.log(pc.yellow('No prepare-commit-msg hook found.'));
  }
};
