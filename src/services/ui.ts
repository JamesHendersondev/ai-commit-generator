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
