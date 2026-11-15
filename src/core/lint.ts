import type { CommitOutput } from './schemas.js';

export const COMMIT_REGEX =
  /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\([a-z0-9-]+\))?: [a-z]/;

export const lintCommit = (commit: CommitOutput): string[] => {
  const errors: string[] = [];
  const title = commit.scope
    ? `${commit.type}(${commit.scope}): ${commit.subject}`
    : `${commit.type}: ${commit.subject}`;

  if (!COMMIT_REGEX.test(title)) {
    errors.push('Title must match type(scope): lowercase subject format');
  }
  if (title.length > 50) {
    errors.push(`Title exceeds 50 characters (${title.length} chars). Shorten subject or scope.`);
  }
  if (title.endsWith('.')) {
    errors.push('Title must not end with a period.');
  }
  if (commit.body) {
    const lines = commit.body.split('\n');
    const invalidLine = lines.find((l) => l.length > 72);
    if (invalidLine) {
      errors.push(`Description line exceeds 72 characters: "${invalidLine.slice(0, 30)}..."`);
    }
  }

  return errors;
};

export const wrapDescription = (text: string, maxLineLength = 72): string => {
  if (!text.trim()) return '';
  const paragraphs = text.split('\n\n');

  return paragraphs
    .map((para) => {
      const words = para.replace(/\s+/g, ' ').split(' ');
      const lines: string[] = [];
      let currentLine = '';

      for (const word of words) {
        if ((currentLine + (currentLine ? ' ' : '') + word).length <= maxLineLength) {
          currentLine += (currentLine ? ' ' : '') + word;
        } else {
          if (currentLine) lines.push(currentLine);
          currentLine = word;
        }
      }
      if (currentLine) lines.push(currentLine);
      return lines.join('\n');
    })
    .join('\n\n');
};

export const autofixCommit = (commit: CommitOutput): CommitOutput => {
  let subject = commit.subject.trim();
  if (subject.endsWith('.')) subject = subject.slice(0, -1);
  if (subject.length > 0) {
    subject = subject[0]?.toLowerCase() + subject.slice(1);
  }

  const wrappedBody = wrapDescription(commit.body);

  return {
    ...commit,
    subject,
    body: wrappedBody,
  };
};
