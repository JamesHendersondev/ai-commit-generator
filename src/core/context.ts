import type { GitClient } from '../infrastructure/git.js';
import { redactSecrets } from './redact.js';
import type {
  AssembledContext,
  ChangeSetSummary,
  DiffBudgetOptions,
  PrimaryCommitType,
} from './types.js';

export const OMIT_CONTENT_EXTENSIONS: readonly string[] = [
  '.svg',
  '.png',
  '.jpg',
  '.jpeg',
  '.gif',
  '.webp',
  '.ico',
  '.ttf',
  '.woff',
  '.woff2',
  '.eot',
  '.mp4',
  '.mp3',
  '.wav',
  '.pdf',
  '.zip',
  '.tar',
  '.gz',
  '.br',
];

export const LOCK_FILES: readonly string[] = [
  'package-lock.json',
  'pnpm-lock.yaml',
  'yarn.lock',
  'bun.lockb',
];

export const isAssetFile = (filePath: string): boolean => {
  const norm = filePath.replace(/\\/g, '/').toLowerCase();
  const base = norm.split('/').pop() ?? '';
  return OMIT_CONTENT_EXTENSIONS.some((ext) => base.endsWith(ext));
};

export const isLockFile = (filePath: string): boolean => {
  const norm = filePath.replace(/\\/g, '/').toLowerCase();
  const base = norm.split('/').pop() ?? '';
  if (LOCK_FILES.includes(base)) return true;
  return base.endsWith('.lock') || base.includes('lock.yaml');
};

export const buildAssetOmittedEntry = (filePath: string, status: string): string => {
  const ext = filePath.split('.').pop() ?? 'binary';
  return [
    `diff --git a/${filePath} b/${filePath}`,
    `--- a/${filePath}`,
    `+++ b/${filePath}`,
    `@@ [ASSET/BINARY: ${filePath} (${status}, .${ext}) - content omitted to preserve context tokens] @@`,
  ].join('\n');
};

export const analyzeChangeSet = (files: string[]): ChangeSetSummary => {
  const scopes = new Set<string>();
  for (const f of files) {
    const parts = f.replace(/\\/g, '/').split('/');
    if (parts[0] === 'src' || parts[0] === 'packages' || parts[0] === 'apps') {
      if (parts[1]) scopes.add(parts[1]);
    } else if (parts.length > 1 && parts[0]) {
      scopes.add(parts[0]);
    }
  }

  const hasTests = files.some((f) => /\.test\.|\.spec\.|^tests?\//.test(f));
  const hasDocs = files.some((f) => f.endsWith('.md') || f.startsWith('docs/'));
  const hasLockfiles = files.some((f) => isLockFile(f));
  const hasAssets = files.some((f) => isAssetFile(f));

  const primaryTypeGuess: PrimaryCommitType =
    files.length === 0
      ? 'chore'
      : hasTests && files.every((f) => /\.test\.|\.spec\.|^tests?\//.test(f))
        ? 'test'
        : hasDocs && files.every((f) => f.endsWith('.md') || f.startsWith('docs/'))
          ? 'docs'
          : hasLockfiles && files.every((f) => isLockFile(f))
            ? 'build'
            : 'feat';

  return {
    filesChanged: files.length,
    scopes: [...scopes].sort(),
    primaryTypeGuess,
    hasTests,
    hasDocs,
    hasAssets,
    hasLockfiles,
    omittedAssets: files.filter((f) => isAssetFile(f)),
  };
};

export const assembleDiffContext = async (
  git: GitClient,
  options: DiffBudgetOptions = {},
): Promise<AssembledContext> => {
  const maxChars = options.maxChars ?? 60_000;
  const maxLockLines = options.maxLockfileLines ?? 100;

  const stagedFiles = await git.getStagedFiles();
  const summary = analyzeChangeSet(stagedFiles.map((f) => f.path));

  const excludePatterns = [
    ...LOCK_FILES,
    '*.lock',
    ...OMIT_CONTENT_EXTENSIONS.map((ext) => `*${ext}`),
  ];
  const rawTextDiff = await git.getStagedDiff(excludePatterns);

  const lockfileEntries: string[] = [];
  for (const lock of LOCK_FILES) {
    if (!stagedFiles.some((f) => f.path.endsWith(lock))) continue;
    const lockDiff = await git.getLockfileDiff(lock, true);
    if (!lockDiff) continue;

    const lines = lockDiff.split('\n');
    if (lines.length <= maxLockLines) {
      lockfileEntries.push(lockDiff);
    } else {
      const head = lines.slice(0, maxLockLines).join('\n');
      const omitted = lines.length - maxLockLines;
      lockfileEntries.push(
        `${head}\n\n... [${lock} diff truncated: ${maxLockLines} of ${lines.length} lines shown (${omitted} lines omitted to save tokens). Staged for commit]`,
      );
    }
  }

  const assetEntries: string[] = [];
  for (const status of stagedFiles) {
    if (isAssetFile(status.path)) {
      const code = status.statusCode;
      const desc =
        code === 'A' ? 'added' : code === 'D' ? 'deleted' : code === 'R' ? 'renamed' : 'modified';
      assetEntries.push(buildAssetOmittedEntry(status.path, desc));
    }
  }

  const combined = [rawTextDiff, lockfileEntries.join('\n\n'), assetEntries.join('\n\n')]
    .filter(Boolean)
    .join('\n\n');
  const { redactedText } = redactSecrets(combined);

  let finalDiff = redactedText;
  let truncated = false;
  if (finalDiff.length > maxChars) {
    finalDiff = `${finalDiff.slice(0, maxChars)}\n\n... [DIFF TRUNCATED: Exceeded character budget of ${maxChars.toLocaleString()} chars. Remaining diff omitted.]`;
    truncated = true;
  }

  return {
    diff: finalDiff,
    summary,
    characterCount: finalDiff.length,
    truncated,
    omittedFileCount: assetEntries.length,
    rawStagedCount: stagedFiles.length,
  };
};

export const assembleBranchDiffContext = async (
  git: GitClient,
  target: string,
  options: DiffBudgetOptions = {},
): Promise<{ diff: string; characterCount: number; truncated: boolean }> => {
  const maxChars = options.maxChars ?? 200_000;
  const maxLockLines = options.maxLockfileLines ?? 100;

  const excludePatterns = [
    ...LOCK_FILES,
    '*.lock',
    ...OMIT_CONTENT_EXTENSIONS.map((ext) => `*${ext}`),
  ];

  const rawTextDiff = await git.diffAgainst(target, excludePatterns);

  const lockfileEntries: string[] = [];
  for (const lock of LOCK_FILES) {
    const lockDiff = await git.getLockfileDiff(lock, false, target);
    if (!lockDiff) continue;

    const lines = lockDiff.split('\n');
    if (lines.length <= maxLockLines) {
      lockfileEntries.push(lockDiff);
    } else {
      const head = lines.slice(0, maxLockLines).join('\n');
      const omitted = lines.length - maxLockLines;
      lockfileEntries.push(
        `${head}\n\n... [${lock} diff truncated: ${maxLockLines} of ${lines.length} lines shown (${omitted} lines omitted to save tokens).]`,
      );
    }
  }

  const combined = [rawTextDiff, lockfileEntries.join('\n\n')].filter(Boolean).join('\n\n');
  const { redactedText } = redactSecrets(combined);

  let finalDiff = redactedText;
  let truncated = false;
  if (finalDiff.length > maxChars) {
    finalDiff = `${finalDiff.slice(0, maxChars)}\n\n... [BRANCH DIFF TRUNCATED: Exceeded character budget of ${maxChars.toLocaleString()} chars. Remaining diff omitted.]`;
    truncated = true;
  }

  return {
    diff: finalDiff,
    characterCount: finalDiff.length,
    truncated,
  };
};
