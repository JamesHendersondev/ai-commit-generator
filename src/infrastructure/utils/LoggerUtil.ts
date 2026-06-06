import colors from 'colors';

colors.enable();

export class LoggerUtil {
  static info(message: string): void {
    console.log(colors.blue(message));
  }

  static success(message: string): void {
    console.log(colors.green(message));
  }

  static warning(message: string): void {
    console.log(colors.yellow(message));
  }

  static error(message: string): void {
    console.log(colors.red(message));
  }

  static highlight(message: string): void {
    console.log(colors.cyan(colors.bold(message)));
  }

  static newLine(): void {
    console.log('');
  }

  static printCommitPreview(title: string, description: string): void {
    this.newLine();
    this.highlight('═══════════ Commit Preview ═══════════');
    this.newLine();

    this.success(title);

    if (description && description.trim() !== '') {
      this.newLine();
      this.success(description);
    }

    this.newLine();
    this.highlight('════════════════════════════════════════');
    this.newLine();
  }
}

