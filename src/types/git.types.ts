export type GitChangeType =
  | 'new file'
  | 'modified'
  | 'deleted'
  | 'renamed'
  | 'copied'
  | 'typechange';

export interface GitFileChange {
  type: GitChangeType;
  fileName: string;
}

export interface GitDiffContent {
  type: GitChangeType;
  fileName: string;
  diff: string;
}

export interface GitChangesContext {
  fileTree: Record<string, GitChangeType>;
  changesContent: Record<string, { type: GitChangeType; diff: string }>;
  workingBranch: string;
}

export interface PromptContext {
  system: string;
  user: string;
}

export interface CLIArguments {
  workingDirectory: string;
  message: string | null;
}
