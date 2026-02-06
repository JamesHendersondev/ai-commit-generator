export interface AppConfig {
  llm: {
    provider: 'ollama';
    ollama: {
      model: string;
      baseUrl: string;
      temperature: number;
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
