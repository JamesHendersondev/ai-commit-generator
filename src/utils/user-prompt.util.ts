import inquirer from 'inquirer';

export class UserPromptUtil {
  static async confirmCommit(): Promise<boolean> {
    const { confirm } = await inquirer.prompt([
      {
        type: 'list',
        name: 'confirm',
        message: 'Do you want to commit these changes?',
        choices: ['Yes', 'No'],
        default: 'Yes',
      },
    ]);

    return confirm === 'Yes';
  }
}
