import fs, { existsSync, statSync } from 'node:fs';
import path, { join } from 'node:path';
import chalk from 'chalk';
import colors from 'colors';
import inquirer from 'inquirer';
import type {
  CLIArguments,
  CommitMessageResponse,
  CommitResult,
  GitChangesContext,
  Plugin,
  ProjectOutline,
} from '@/types';

colors.enable();

export function parseArguments(): CLIArguments {
  const args = process.argv;
  let idx = args.indexOf('-location');
  if (idx === -1) idx = args.indexOf('-l');
  if (idx === -1) idx = args.indexOf('--location');
  let workingDirectory = process.cwd();
  if (idx !== -1 && args[idx + 1]) {
    workingDirectory =
      args[idx + 1] === '9' && args[idx + 2] ? args[idx + 2] : args[idx + 1];
  }

  let messageIndex = args.indexOf('-message');
  if (messageIndex === -1) messageIndex = args.indexOf('-m');
  if (messageIndex === -1) messageIndex = args.indexOf('--message');
  const message =
    messageIndex !== -1 && args[messageIndex + 1]
      ? args[messageIndex + 1]
      : null;

  return { workingDirectory, message };
}

export function logInfo(msg: string): void {
  console.log(colors.blue(msg));
}
export function logSuccess(msg: string): void {
  console.log(colors.green(msg));
}
export function logWarning(msg: string): void {
  console.log(colors.yellow(msg));
}
export function logError(msg: string): void {
  console.log(colors.red(msg));
}
export function logHighlight(msg: string): void {
  console.log(colors.cyan(colors.bold(msg)));
}
export function logNewLine(): void {
  console.log('');
}

export function printCommitPreview(title: string, description: string): void {
  logNewLine();
  logHighlight('═══════════ Commit Preview ═══════════');
  logNewLine();
  logSuccess(title);
  if (description?.trim()) {
    logNewLine();
    logSuccess(description);
  }
  logNewLine();
  logHighlight('════════════════════════════════════════');
  logNewLine();
}

export async function confirmCommit(): Promise<boolean> {
  const { confirm } = await inquirer.prompt([
    {
      type: 'confirm',
      name: 'confirm',
      message: 'Do you want to commit these changes?',
      default: true,
    },
  ]);
  return confirm;
}

export function isValidDirectory(p: string): boolean {
  try {
    return statSync(p).isDirectory();
  } catch {
    return false;
  }
}

export function isGitRepository(p: string): boolean {
  try {
    return existsSync(join(p, '.git'));
  } catch {
    return false;
  }
}

export function validateWorkingDirectory(p: string): void {
  if (!isValidDirectory(p)) throw new Error(`Invalid directory: ${p}`);
  if (!isGitRepository(p))
    throw new Error(`Not a git repository: ${p}\nPlease run 'git init' first.`);
}

export class ProjectContextManager {
  async loadProjectOutline(): Promise<ProjectOutline> {
    const localPath = path.join(
      process.cwd(),
      '.local',
      'projectOutlineGitCommit.md'
    );
    try {
      if (fs.existsSync(localPath)) {
        const content = await fs.promises.readFile(localPath, 'utf-8');
        return { content: content.trim(), exists: true };
      }
    } catch (_error) {}
    return { content: '', exists: false };
  }
}

export class RefinementUI {
  async refine(
    initialResult: CommitResult
  ): Promise<{ action: string; result: CommitResult }> {
    let currentResult = initialResult;
    while (true) {
      this.displayPreview(currentResult);
      const { action } = await inquirer.prompt([
        {
          type: 'list',
          name: 'action',
          message: 'What would you like to do?',
          choices: [
            { name: '✅ Accept and Commit', value: 'commit' },
            { name: '📝 Edit Manually', value: 'edit' },
            { name: '🔄 Regenerate', value: 'regenerate' },
            { name: '❌ Cancel', value: 'cancel' },
          ],
        },
      ]);
      if (action === 'commit' || action === 'cancel' || action === 'regenerate')
        return { action, result: currentResult };
      if (action === 'edit')
        currentResult = await this.editManually(currentResult);
    }
  }
  private displayPreview(result: CommitResult): void {
    console.log(chalk.green('\n═════════════ COMMIT PREVIEW ═════════════'));
    console.log(chalk.cyan('TITLE:'));
    console.log(chalk.white.bold(result.title));
    console.log(chalk.cyan('\nDESCRIPTION:'));
    if (result.description?.trim())
      console.log(chalk.white(result.description));
    else console.log(chalk.red('[No description generated]'));
    console.log(chalk.green('══════════════════════════════════════════\n'));
  }
  private async editManually(result: CommitResult): Promise<CommitResult> {
    const answers = await inquirer.prompt([
      {
        type: 'input',
        name: 'title',
        message: 'Commit Title:',
        default: result.title,
        validate: input => input.length > 0 || 'Title cannot be empty',
      },
      {
        type: 'editor',
        name: 'description',
        message: 'Commit Description:',
        default: result.description,
      },
    ]);
    return {
      title: answers.title,
      description: answers.description.trim(),
      fullMessage: answers.description.trim()
        ? `${answers.title}\n\n${answers.description.trim()}`
        : answers.title,
    };
  }
}

export class KeyRotationManager {
  private keys: string[];
  private currentIndex: number;
  private failedKeys: Set<string>;
  constructor(keys: string[]) {
    this.keys = keys;
    this.currentIndex = 0;
    this.failedKeys = new Set();
  }
  getKeysLength(): number {
    return this.keys.length;
  }
  getCurrentKey(): string {
    if (this.keys.length === 0) throw new Error('No API keys configured');
    let attempts = 0;
    while (attempts < this.keys.length) {
      const key = this.keys[this.currentIndex];
      if (!this.failedKeys.has(key)) return key;
      this.rotate();
      attempts++;
    }
    throw new Error('All API keys have failed or are rate limited');
  }
  rotate(): void {
    this.currentIndex = (this.currentIndex + 1) % this.keys.length;
  }
  markFailed(key: string): void {
    this.failedKeys.add(key);
    this.rotate();
  }
  reset(): void {
    this.failedKeys.clear();
    this.currentIndex = 0;
  }
}

export function isCi(): boolean {
  return !!(
    process.env.CI ||
    process.env.GITHUB_ACTIONS ||
    process.env.GITLAB_CI ||
    process.env.CIRCLECI
  );
}
export function getEnvInfo(): string {
  if (process.env.GITHUB_ACTIONS) return 'GitHub Actions';
  if (process.env.GITLAB_CI) return 'GitLab CI';
  return 'Unknown CI';
}

export class HookInstaller {
  install(): void {
    const gitDir = path.join(process.cwd(), '.git');
    if (!fs.existsSync(gitDir)) {
      console.error(chalk.red('Error: Not a git repository.'));
      return;
    }
    const hookPath = path.join(gitDir, 'hooks', 'prepare-commit-msg');
    const hookScript = `#!/bin/sh\nexec < /dev/tty\nai-commit generate --staged --hook-mode\n`;
    try {
      fs.writeFileSync(hookPath, hookScript);
      fs.chmodSync(hookPath, '755');
      console.log(chalk.green('✔ Git hook installed successfully!'));
    } catch (error) {
      console.error(chalk.red('Error installing hook:'), error);
    }
  }
}

export class PluginManager {
  private plugins: Plugin[] = [];
  register(plugin: Plugin) {
    this.plugins.push(plugin);
  }
  async runPreAnalyze(context: GitChangesContext): Promise<void> {
    for (const plugin of this.plugins) {
      if (plugin.onPreAnalyze) await plugin.onPreAnalyze(context);
    }
  }
  async runPostGenerate(result: CommitResult): Promise<CommitResult> {
    let currentResult = result;
    for (const plugin of this.plugins) {
      if (plugin.onPostGenerate)
        currentResult = await plugin.onPostGenerate(currentResult);
    }
    return currentResult;
  }
}

export class CommitLinter {
  validate(commit: CommitMessageResponse): string[] {
    const errors: string[] = [];
    const conventionRegex =
      /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\([a-z0-9-]+\))?: .+/;
    if (!conventionRegex.test(commit.title))
      errors.push('Title does not follow Conventional Commits format');
    if (commit.title.length > 50)
      errors.push(`Title is too long (${commit.title.length} chars). Max 50.`);
    if (commit.title.includes('\n'))
      errors.push('Title must not contain newline characters.');
    if (commit.title.endsWith('.'))
      errors.push('Title should not end with a period.');
    if (
      commit.title.length > 0 &&
      commit.title[0] !== commit.title[0].toLowerCase()
    )
      errors.push('Title should start with lowercase.');
    if (commit.description) {
      const lines = commit.description.split('\n');
      if (lines.some(line => line.length > 72))
        errors.push('Description lines must be wrapped at 72 characters.');
    }
    return errors;
  }
}
