export class CiManager {
  static isCi(): boolean {
    return !!(
      process.env.CI ||
      process.env.GITHUB_ACTIONS ||
      process.env.GITLAB_CI ||
      process.env.CIRCLECI
    );
  }

  static getEnvInfo(): string {
    if (process.env.GITHUB_ACTIONS) return 'GitHub Actions';
    if (process.env.GITLAB_CI) return 'GitLab CI';
    return 'Unknown CI';
  }
}

