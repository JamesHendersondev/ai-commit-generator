import colors from 'colors';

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
    console.log(colors.bold.cyan(message));
  }

  static newLine(): void {
    console.log('');
  }

  static printCommitPreview(title: string, description: string): void {
    this.newLine();
    this.highlight('Generated Commit Message:');
    this.newLine();
    this.success(`Title: ${title}`);
    this.newLine();

    if (description && description.trim() !== '') {
      const lines = description.split('\n');
      for (const line of lines) {
        if (line.trim()) {
          this.success(line);
        }
      }
      this.newLine();
    }
  }
}
