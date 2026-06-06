import inquirer from 'inquirer';
import chalk from 'chalk';
import { CommitResult } from '@/domain/types';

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

      if (
        action === 'commit' ||
        action === 'cancel' ||
        action === 'regenerate'
      ) {
        return { action, result: currentResult };
      }

      if (action === 'edit') {
        const edited = await this.editManually(currentResult);
        currentResult = edited;
      }
    }
  }

  private displayPreview(result: CommitResult): void {
    console.log(chalk.green('\n═════════════ COMMIT PREVIEW ═════════════'));
    console.log(chalk.cyan('TITLE:'));
    console.log(chalk.white.bold(result.title));

    console.log(chalk.cyan('\nDESCRIPTION:'));
    if (result.description && result.description.trim()) {
      console.log(chalk.white(result.description));
    } else {
      console.log(chalk.red('[No description generated]'));
    }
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

