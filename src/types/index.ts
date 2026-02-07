export type AIProvider = 'google' | 'ollama';

export interface GoogleAIConfig {
  apiKeys: string[];
  model: string;
}

export interface OllamaAIConfig {
  baseUrl: string;
  model: string;
}

export interface AIProviderConfig {
  provider: AIProvider;
  google?: GoogleAIConfig;
  ollama?: OllamaAIConfig;
}

export interface AppConfig {
  llm: {
    provider: AIProvider;
    ollama: {
      model: string;
      baseUrl: string;
      temperature: number;
    };
    google?: GoogleAIConfig;
  };
  commit: {
    convention: 'conventional';
  };
}

export interface CommitMessageResponse {
  title: string;
  description: string;
  metadata?: {
    tokens: {
      input: number;
      output: number;
      total: number;
    };
    contextUsed: boolean;
  };
}

export interface CommitResult extends CommitMessageResponse {
  fullMessage: string;
}

export interface AIGenerationOptions {
  systemPrompt: string;
  userPrompt: string;
}

export interface AIServiceInterface {
  generateCommitMessage(
    options: AIGenerationOptions
  ): Promise<CommitMessageResponse>;
}

export interface GitStatus {
  staged: string[];
  unstaged: string[];
  untracked: string[];
}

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
  branchType?: string;
}

export interface PromptContext {
  system: string;
  user: string;
}

export interface CLIArguments {
  workingDirectory: string;
  message: string | null;
}

export interface ProjectOutline {
  content: string;
  exists: boolean;
}

export interface SemanticAnalysis {
  detectedScopes: string[];
  primaryType: string;
  isBreaking: boolean;
  breakingReason?: string;
  confidence?: 'high' | 'medium' | 'low';
  changePattern?: string;
  hasTests?: boolean;
  hasDocs?: boolean;
  notes?: string;
}

export interface BranchSummary {
  title: string;
  overview: string;
  changes: string[];
  breakingChanges: string[];
}

export interface Plugin {
  name: string;
  onPreAnalyze?(context: GitChangesContext): Promise<void>;
  onPostGenerate?(result: CommitResult): Promise<CommitResult>;
}

export interface CommitHistoryEntry {
  hash: string;
  author: string;
  date: string;
  subject: string;
  body: string;
}
