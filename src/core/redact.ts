interface SecretPattern {
  name: string;
  regex: RegExp;
}

const SECRET_PATTERNS: readonly SecretPattern[] = [
  {
    name: 'PRIVATE_KEY',
    regex: /-----BEGIN [A-Z ]+PRIVATE KEY-----[\s\S]*?-----END [A-Z ]+PRIVATE KEY-----/g,
  },
  {
    name: 'GITHUB_TOKEN',
    regex: /\b(gh[pousr]_[A-Za-z0-9_]{36,255})\b/g,
  },
  {
    name: 'GOOGLE_API_KEY',
    regex: /\b(AIza[0-9A-Za-z_-]{30,40})\b/g,
  },
  {
    name: 'AWS_ACCESS_KEY',
    regex: /\b(AKIA[0-9A-Z]{16})\b/g,
  },
  {
    name: 'SLACK_TOKEN',
    regex: /\b(xox[baprs]-[0-9a-zA-Z-]{10,72})\b/g,
  },
  {
    name: 'GENERIC_SECRET_ASSIGNMENT',
    regex:
      /(?<=\b(?:password|passwd|secret|api[_-]?key|access[_-]?token|auth[_-]?token)\s*[:=]\s*["'])(?:(?!\$\{)[^"'\r\n]){8,}(?=["'])/gi,
  },
];

export const redactSecrets = (text: string): { redactedText: string; secretsCount: number } => {
  let result = text;
  let secretsCount = 0;

  for (const { name, regex } of SECRET_PATTERNS) {
    result = result.replace(regex, () => {
      secretsCount += 1;
      return `[REDACTED_${name}]`;
    });
  }

  return { redactedText: result, secretsCount };
};
