export interface AppConfig {
  llm: {
    provider: 'ollama' | 'google';
    ollama: {
      model: string;
      baseUrl: string;
      temperature: number;
    };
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
