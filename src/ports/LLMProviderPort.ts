import { AIGenerationOptions, CommitMessageResponse } from '@/domain/types';

export interface LLMProviderPort {
  generateCommitMessage(options: AIGenerationOptions): Promise<CommitMessageResponse>;
}

