import inquirer from 'inquirer';

export class UserPromptUtil {
  static async confirmCommit(): Promise<boolean> {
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
}

