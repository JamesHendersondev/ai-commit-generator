import {
  AIGenerationOptions,
  AIServiceInterface,
  CommitMessageResponse,
} from '@/types/ai.types';

export abstract class BaseAIService implements AIServiceInterface {
  abstract generateCommitMessage(
    options: AIGenerationOptions
  ): Promise<CommitMessageResponse>;

  protected validateResponse(data: unknown): data is CommitMessageResponse {
    return (
      typeof data === 'object' &&
      data !== null &&
      'title' in data &&
      'description' in data &&
      typeof (data as Record<string, unknown>).title === 'string' &&
      typeof (data as Record<string, unknown>).description === 'string'
    );
  }

  protected parseJSONResponse(rawResponse: string): CommitMessageResponse {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawResponse);
    } catch (error) {
      throw new Error(
        `Failed to parse AI response as JSON. Response: ${rawResponse.substring(
          0,
          100
        )}...`
      );
    }

    if (this.validateResponse(parsed)) {
      return parsed;
    }

    throw new Error(
      'AI response does not match expected CommitMessageResponse format. ' +
        'Expected: { title: string, description: string }'
    );
  }
}
