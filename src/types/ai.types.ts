export interface AppConfig {
  llm: {
    provider: 'ollama' | 'google';
    ollama: {
      model: string;
      baseUrl: string;
      temperature: number;
    };
    // Placeholder for Phase 3
    google?: {
      apiKey?: string;
      model?: string;
    };
  };
  commit: {
    convention: 'conventional';
  };
}

export interface CommitResult {
  title: string;
  description: string;
  fullMessage: string;
}

export interface GitStatus {
  staged: string[];
  unstaged: string[];
  untracked: string[];
}
