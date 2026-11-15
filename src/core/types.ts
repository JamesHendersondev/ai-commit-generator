export type GitFileStatusCode = 'A' | 'M' | 'D' | 'R' | 'C' | 'U' | '??';

export interface GitFileStatus {
  path: string;
  statusCode: GitFileStatusCode;
  oldPath?: string;
}

export interface DiffBudgetOptions {
  maxChars?: number;
  maxLockfileLines?: number;
}

export type PrimaryCommitType =
  | 'feat'
  | 'fix'
  | 'docs'
  | 'style'
  | 'refactor'
  | 'perf'
  | 'test'
  | 'build'
  | 'ci'
  | 'chore'
  | 'revert';

export interface ChangeSetSummary {
  filesChanged: number;
  scopes: string[];
  primaryTypeGuess: PrimaryCommitType;
  hasTests: boolean;
  hasDocs: boolean;
  hasAssets: boolean;
  hasLockfiles: boolean;
  omittedAssets: string[];
}

export interface AssembledContext {
  diff: string;
  summary: ChangeSetSummary;
  characterCount: number;
  truncated: boolean;
  omittedFileCount: number;
  rawStagedCount: number;
}

export interface CommitHistoryItem {
  hash: string;
  subject: string;
  body: string;
  authorDate?: string;
}
