import { CLIArguments } from "@/types/git.types";

export class CommandParserUtil {
  static parseArguments(): CLIArguments {
    const args = process.argv;

    return {
      workingDirectory: this.parseWorkingDirectory(args),
      message: this.parseMessage(args),
    };
  }

  private static parseWorkingDirectory(args: string[]): string {
    let locationIndex = args.indexOf("-location");
    if (locationIndex === -1) {
      locationIndex = args.indexOf("-l");
    }

    if (locationIndex === -1) {
      locationIndex = args.indexOf("--location");
    }

    if (locationIndex !== -1 && args[locationIndex + 1]) {
      // Handle special case for backwards compatibility
      if (args[locationIndex + 1] === "9" && args[locationIndex + 2]) {
        return args[locationIndex + 2];
      }
      return args[locationIndex + 1];
    }

    // Default to current directory
    return process.cwd();
  }

  private static parseMessage(args: string[]): string | null {
    let messageIndex = args.indexOf("-message");
    if (messageIndex === -1) {
      messageIndex = args.indexOf("-m");
    }

    if (messageIndex === -1) {
      messageIndex = args.indexOf("--message");
    }

    if (messageIndex !== -1 && args[messageIndex + 1]) {
      return args[messageIndex + 1];
    }

    return null;
  }
}
