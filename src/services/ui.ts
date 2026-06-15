import chalk from "chalk";
import colors from "colors";
import inquirer from "inquirer";
import type { CommitResult } from "@/types";

colors.enable();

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
  console.log("");
}

export function printCommitPreview(title: string, description: string): void {
  logNewLine();
  logHighlight("═══════════ Commit Preview ═══════════");
  logNewLine();
  logSuccess(title);
  if (description?.trim()) {
    logNewLine();
    logSuccess(description);
  }
  logNewLine();
  logHighlight("════════════════════════════════════════");
  logNewLine();
}

export async function confirmCommit(): Promise<boolean> {
  const { confirm } = await inquirer.prompt([
    {
      type: "confirm",
      name: "confirm",
      message: "Do you want to commit these changes?",
      default: true,
    },
  ]);
  return confirm;
}

export class RefinementUI {
  async refine(
    initialResult: CommitResult,
  ): Promise<{ action: string; result: CommitResult }> {
    let currentResult = initialResult;
    while (true) {
      this.displayPreview(currentResult);
      const { action } = await inquirer.prompt([
        {
          type: "list",
          name: "action",
          message: "What would you like to do?",
          choices: [
            { name: "✅ Accept and Commit", value: "commit" },
            { name: "📝 Edit Manually", value: "edit" },
            { name: "🔄 Regenerate", value: "regenerate" },
            { name: "❌ Cancel", value: "cancel" },
          ],
        },
      ]);

      if (
        action === "commit" ||
        action === "cancel" ||
        action === "regenerate"
      ) {
        return { action, result: currentResult };
      }

      if (action === "edit") {
        currentResult = await this.editManually(currentResult);
      }
    }
  }

  private displayPreview(result: CommitResult): void {
    console.log(chalk.green("\n═════════════ COMMIT PREVIEW ═════════════"));
    console.log(chalk.cyan("TITLE:"));
    console.log(chalk.white.bold(result.title));
    console.log(chalk.cyan("\nDESCRIPTION:"));
    if (result.description?.trim()) {
      console.log(chalk.white(result.description));
    } else {
      console.log(chalk.red("[No description generated]"));
    }
    console.log(chalk.green("══════════════════════════════════════════\n"));
  }

  private async editManually(result: CommitResult): Promise<CommitResult> {
    const answers = await inquirer.prompt([
      {
        type: "input",
        name: "title",
        message: "Commit Title:",
        default: result.title,
        validate: (input: string) =>
          input.length > 0 || "Title cannot be empty",
      },
      {
        type: "editor",
        name: "description",
        message: "Commit Description:",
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
