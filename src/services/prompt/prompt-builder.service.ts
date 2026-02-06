import { SYSTEM_PROMPT_TEMPLATE } from '@/prompts/system-prompt.template';
import { GitChangesContext, PromptContext } from '@/types/git.types';

export class PromptBuilderService {
  buildPromptContext(
    context: GitChangesContext,
    userMessage: string | null,
    projectContext: string | null
  ): PromptContext {
    const systemPrompt = SYSTEM_PROMPT_TEMPLATE;
    const userPrompt = this.buildUserPrompt(
      context,
      userMessage,
      projectContext
    );

    return {
      system: systemPrompt,
      user: userPrompt,
    };
  }

  private buildUserPrompt(
    context: GitChangesContext,
    userMessage: string | null,
    projectContext: string | null
  ): string {
    const messagePart = userMessage
      ? `User Context: "${userMessage}"\nUse this as reference only. Analyze the full changes below to generate the commit message.\n\n`
      : '';

    const projectContextPart = projectContext
      ? `PROJECT_SPECIFIC_CONTEXT_START
The following is project-specific context, history, or rules found in .local/projectCommit.md. Use this to guide the commit message generation:
${projectContext}
PROJECT_SPECIFIC_CONTEXT_END\n\n`
      : '';

    return `${messagePart}${projectContextPart}WORKING_BRANCH_START
${context.workingBranch}
WORKING_BRANCH_END

FILES_TREE_START
${JSON.stringify(context.fileTree, null, 2)}
FILES_TREE_END

CODE_CHANGES_START
${JSON.stringify(context.changesContent, null, 2)}
CODE_CHANGES_END

Generate a conventional commit message based on the above context.`;
  }
}
