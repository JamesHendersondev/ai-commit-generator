import { CommitMessageResponse } from '@/types';

export class CommitLinter {
  validate(commit: CommitMessageResponse): string[] {
    const errors: string[] = [];

    const conventionRegex =
      /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\([a-z0-9-]+\))?: .+/;

    if (!conventionRegex.test(commit.title)) {
      errors.push(
        'Title does not follow Conventional Commits format (type(scope): description)'
      );
    }

    if (commit.title.length > 72) {
      errors.push(`Title is too long (${commit.title.length} chars). Max 72.`);
    }

    if (commit.title.endsWith('.')) {
      errors.push('Title should not end with a period.');
    }

    if (
      commit.title.length > 0 &&
      commit.title[0] !== commit.title[0].toLowerCase()
    ) {
      errors.push('Title should start with lowercase.');
    }

    return errors;
  }
}
