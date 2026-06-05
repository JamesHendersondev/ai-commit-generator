import { AIGenerationOptions, CommitMessageResponse } from '@/types';

export interface LLMProviderPort {
  generateCommitMessage(options: AIGenerationOptions): Promise<CommitMessageResponse>;
}
