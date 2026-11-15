import type { CommitOutput } from './schemas.js';

export const COMMIT_REGEX =
  /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\([a-z0-9-]+\))?: [a-z]/;

const VALID_TYPES = [
  'feat',
  'fix',
  'docs',
  'style',
  'refactor',
  'perf',
  'test',
  'build',
  'ci',
  'chore',
  'revert',
] as const;

type CommitType = (typeof VALID_TYPES)[number];

const isCommitType = (val: string): val is CommitType => {
  return VALID_TYPES.includes(val as CommitType);
};

export const formatCommitTitle = (commit: CommitOutput): string => {
  if (commit.title?.trim()) {
    return commit.title.trim();
  }
  return commit.scope
    ? `${commit.type}(${commit.scope}): ${commit.subject}`
    : `${commit.type}: ${commit.subject}`;
};

export const lintCommit = (commit: CommitOutput): string[] => {
  const errors: string[] = [];
  const title = formatCommitTitle(commit);

  if (!COMMIT_REGEX.test(title)) {
    errors.push('Title must match type(scope): lowercase subject format');
  }
  if (title.length > 50) {
    errors.push(`Title exceeds 50 characters (${title.length} chars). Shorten subject or scope.`);
  }
  if (title.endsWith('.')) {
    errors.push('Title must not end with a period.');
  }

  const bodyText = commit.body ?? commit.description ?? '';
  if (bodyText) {
    const lines = bodyText.split('\n');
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
  const title = commit.title?.trim();
  let type = commit.type;
  let scope = commit.scope;
  let subject = commit.subject?.trim();

  if (title) {
    const match = title.match(/^([a-z]+)(?:\(([a-z0-9-]+)\))?:\s*(.+)$/i);
    if (match) {
      const rawType = match[1]?.toLowerCase() ?? '';
      type = isCommitType(rawType) ? rawType : type;
      scope = match[2] ?? scope;
      subject = match[3]?.trim();
    }
  }

  if (subject) {
    if (subject.endsWith('.')) subject = subject.slice(0, -1);
    subject = subject[0]?.toLowerCase() + subject.slice(1);
  }

  const rawBody = commit.body || commit.description || '';
  const wrappedBody = wrapDescription(rawBody);

  const formattedTitle =
    type && subject ? (scope ? `${type}(${scope}): ${subject}` : `${type}: ${subject}`) : title;

  return {
    ...commit,
    title: formattedTitle,
    type,
    scope,
    subject,
    body: wrappedBody,
  };
};
