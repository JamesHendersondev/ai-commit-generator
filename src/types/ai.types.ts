export interface CommitMessageResponse {
  title: string;
  description: string;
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
