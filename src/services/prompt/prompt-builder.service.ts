import { SYSTEM_PROMPT_TEMPLATE } from '@/prompts/system-prompt.template';
import {
  GitChangesContext,
  PromptContext,
  ProjectOutline,
  CommitMemory,
  SemanticAnalysis,
} from '@/types';

export class PromptBuilderService {
  buildPromptContext(
    context: GitChangesContext,
    userMessage: string | null,
    projectOutline: ProjectOutline,
    memory: CommitMemory,
    analysis: SemanticAnalysis
  ): PromptContext {
    const systemPrompt = SYSTEM_PROMPT_TEMPLATE;
    const userPrompt = this.buildUserPrompt(
      context,
      userMessage,
      projectOutline,
      memory,
      analysis
    );

    return {
      system: systemPrompt,
      user: userPrompt,
    };
  }

  private buildUserPrompt(
    context: GitChangesContext,
    userMessage: string | null,
    projectOutline: ProjectOutline,
    memory: CommitMemory,
    analysis: SemanticAnalysis
  ): string {
    const messagePart = userMessage
      ? `USER INSTRUCTION: "${userMessage}"\n(Prioritize this instruction over auto-analysis)\n\n`
      : '';

    const projectPart = projectOutline.exists
      ? `PROJECT CONTEXT:\n${projectOutline.content}\n\n`
      : '';

    const memoryPart =
      memory.recentCommits.length > 0
        ? `RECENT COMMIT HISTORY (Maintain consistency):\n${memory.recentCommits
            .slice(0, 5)
            .map(c => `- ${c.message}`)
            .join('\n')}\n\n`
        : '';

    const analysisPart = `SEMANTIC ANALYSIS:
- Detected Scopes: ${analysis.detectedScopes.join(', ') || 'None'}
- Suggested Type: ${analysis.primaryType}
\n`;

    return `${messagePart}${projectPart}${memoryPart}${analysisPart}
WORKING BRANCH: ${context.workingBranch}

CHANGES:
${JSON.stringify(context.changesContent, null, 2)}

Generate a conventional commit message.`;
  }
}
