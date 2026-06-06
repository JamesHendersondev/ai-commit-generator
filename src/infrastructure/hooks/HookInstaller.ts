import fs from 'fs';
import path from 'path';
import chalk from 'chalk';

export class HookInstaller {
  install(): void {
    const gitDir = path.join(process.cwd(), '.git');

    if (!fs.existsSync(gitDir)) {
      console.error(chalk.red('Error: Not a git repository.'));
      return;
    }

    const hooksDir = path.join(gitDir, 'hooks');
    const hookPath = path.join(hooksDir, 'prepare-commit-msg');

    const hookScript = `#!/bin/sh
# ai-commit-gen hook
exec < /dev/tty
ai-commit generate --staged --hook-mode
`;

    try {
      fs.writeFileSync(hookPath, hookScript);
      fs.chmodSync(hookPath, '755');
      console.log(chalk.green('✔ Git hook installed successfully!'));
    } catch (error) {
      console.error(chalk.red('Error installing hook:'), error);
    }
  }
}

