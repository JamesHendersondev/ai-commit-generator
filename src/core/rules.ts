import fs from 'node:fs';
import path from 'node:path';

const RULE_FILES: readonly string[] = [
  'commitlint.config.mjs',
  'commitlint.config.js',
  'commitlint.config.cjs',
  'commitlint.config.ts',
  '.commitlintrc',
  '.commitlintrc.json',
  '.commitlintrc.yml',
  '.commitlintrc.yaml',
  'lefthook.yml',
  'lefthook.yaml',
  '.lefthook.yml',
  '.lefthook.yaml',
  '.versionrc',
  '.versionrc.json',
  'release.config.js',
  'release.config.cjs',
  'release.config.mjs',
];

export const loadProjectRules = (cwd: string = process.cwd()): string => {
  const found: string[] = [];

  for (const name of RULE_FILES) {
    const targetPath = path.join(cwd, name);
    if (!fs.existsSync(targetPath)) continue;

    try {
      const content = fs.readFileSync(targetPath, 'utf-8').trim();
      if (content) {
        found.push(`### ${name}\n\`\`\`\n${content}\n\`\`\``);
      }
    } catch {}
  }

  if (found.length === 0) return '';

  return [
    '## PROJECT COMMIT RULES (Auto-detected from repository config)',
    'Obey these rules above general defaults. Never violate Conventional Commits.',
    '',
    found.join('\n\n'),
    '',
  ].join('\n');
};
