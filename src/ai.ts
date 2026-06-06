import { GoogleGenAI } from '@google/genai';
import { Ollama } from 'ollama';
import { SYSTEM_PROMPT_TEMPLATE } from '@/prompts';
import type {
  AIGenerationOptions,
  AIProviderConfig,
  CommitMessageResponse,
  GitChangesContext,
  GoogleAIConfig,
  OllamaAIConfig,
  ProjectOutline,
  PromptContext,
  SemanticAnalysis,
} from '@/types';
import { KeyRotationManager } from '@/utils';

export abstract class BaseAIService {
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
    } catch (_error) {
      throw new Error(
        `Failed to parse AI response as JSON. Response: ${rawResponse.substring(0, 100)}...`
      );
    }
    if (this.validateResponse(parsed)) return parsed;
    throw new Error('AI response does not match expected format.');
  }
}

export class GoogleAIService extends BaseAIService {
  private rotationManager: KeyRotationManager;
  private modelName: string;

  constructor(config: GoogleAIConfig) {
    super();
    this.rotationManager = new KeyRotationManager(config.apiKeys);
    this.modelName = config.model;
  }

  async generateCommitMessage(
    options: AIGenerationOptions
  ): Promise<CommitMessageResponse> {
    const maxAttempts = Math.max(3, this.rotationManager.getKeysLength());
    let attempts = 0;
    while (attempts < maxAttempts) {
      try {
        const client = new GoogleGenAI({
          apiKey: this.rotationManager.getCurrentKey(),
        });
        const result = await client.models.generateContent({
          model: this.modelName,
          contents: [{ role: 'user', parts: [{ text: options.userPrompt }] }],
          config: {
            responseMimeType: 'application/json',
            systemInstruction: { parts: [{ text: options.systemPrompt }] },
          },
        });
        if (!result?.text)
          throw new Error('No response text received from Google AI');
        return this.parseJSONResponse(result.text);
      } catch (error) {
        attempts++;
        const errorMessage =
          error instanceof Error ? error.message : 'Unknown error';
        if (
          errorMessage.includes('429') ||
          errorMessage.includes('quota') ||
          errorMessage.includes('API_KEY_INVALID')
        ) {
          this.rotationManager.markFailed(this.rotationManager.getCurrentKey());
          continue;
        }
        if (attempts >= maxAttempts)
          throw new Error(
            `Google AI Error after ${attempts} attempts: ${errorMessage}`
          );
      }
    }
    throw new Error(
      'Failed to generate commit message: All API keys exhausted or rate limited.'
    );
  }
}

export class OllamaAIService extends BaseAIService {
  private client: Ollama;
  private modelName: string;

  constructor(config: OllamaAIConfig) {
    super();
    this.client = new Ollama({ host: config.baseUrl });
    this.modelName = config.model;
  }

  async generateCommitMessage(
    options: AIGenerationOptions
  ): Promise<CommitMessageResponse> {
    try {
      const response = await this.client.chat({
        model: this.modelName,
        messages: [
          { role: 'system', content: options.systemPrompt },
          { role: 'user', content: options.userPrompt },
        ],
        format: 'json',
        stream: false,
      });
      return this.parseJSONResponse(response.message.content);
    } catch (error) {
      if (error instanceof Error)
        throw new Error(
          `Ollama Error: ${error.message}\nMake sure Ollama is running and model '${this.modelName}' is installed.`
        );
      throw error;
    }
  }
}

export function createAIProvider(config: AIProviderConfig): BaseAIService {
  switch (config.provider) {
    case 'google':
      if (!config.google) throw new Error('Google AI configuration is missing');
      return new GoogleAIService(config.google);
    case 'ollama':
      if (!config.ollama) throw new Error('Ollama configuration is missing');
      return new OllamaAIService(config.ollama);
    default:
      throw new Error(`Unsupported AI provider: ${config.provider}`);
  }
}

export class PromptBuilderService {
  buildPromptContext(
    context: GitChangesContext,
    userMessage: string | null,
    projectOutline: ProjectOutline,
    analysis: SemanticAnalysis,
    recentCommits: string
  ): PromptContext {
    return {
      system: SYSTEM_PROMPT_TEMPLATE,
      user: this.buildUserPrompt(
        context,
        userMessage,
        projectOutline,
        analysis,
        recentCommits
      ),
    };
  }

  private buildUserPrompt(
    context: GitChangesContext,
    userMessage: string | null,
    projectOutline: ProjectOutline,
    analysis: SemanticAnalysis,
    recentCommits: string
  ): string {
    const messagePart = userMessage
      ? `## USER OVERRIDE INSTRUCTION (HIGHEST PRIORITY)\n"${userMessage}"\n\n**INSTRUCTION INTERPRETATION:**\n1. If user specifies type/scope/subject, USE IT EXACTLY\n2. If user provides rationale, incorporate into description\n3. If user contradicts auto-analysis, TRUST USER\n4. Still apply all formatting rules to user-provided content\n\n**OVERRIDE VALIDATION:**\n- Ensure user-specified type is valid Conventional Commit type\n- Ensure user-specified scope is lowercase, concise\n- Ensure user-specified subject follows all rules\n- If user input violates rules, apply minimal correction while preserving intent\n\n`
      : '';
    const projectPart = projectOutline.exists
      ? `## PROJECT ARCHITECTURAL CONTEXT\n${projectOutline.content}\n\n**CONTEXT INTEGRATION RULES:**\n1. Align scope names with project module structure\n2. Use terminology consistent with project domain\n3. Reference existing patterns when applicable\n4. Consider project conventions for commit granularity\n\n`
      : '';
    const historyPart = recentCommits
      ? `## RECENT COMMIT HISTORY (STYLE REFERENCE)\n${recentCommits}\n\n**HISTORY USAGE RULES:**\n1. Mimic the existing style and tone\n2. Use similar scope naming conventions\n3. Maintain consistency in description detail level\n`
      : '';
    const analysisPart = `## AUTOMATED CHANGE ANALYSIS\n**Primary Change Detection:**\n- Dominant Type: ${analysis.primaryType} (confidence: ${analysis.confidence || 'high'})\n- Detected Scopes: ${analysis.detectedScopes.join(', ') || 'None identified'}\n- Change Pattern: ${analysis.changePattern || 'Mixed modifications'}\n\n**Secondary Indicators:**\n- Test Modifications: ${analysis.hasTests ? 'Yes' : 'No'}\n- Documentation Updates: ${analysis.hasDocs ? 'Yes' : 'No'}\n\n**ANALYSIS NOTES:**\n${analysis.notes || 'No additional analysis notes'}\n\n**ANALYSIS USAGE RULES:**\n1. Use suggested type UNLESS user override exists\n2. Use detected scopes ONLY if logically appropriate\n3. Consider change patterns for description content\n4. Weight confidence scores in final determination\n\n`;
    const branchPart = `## BRANCH & WORKFLOW CONTEXT\nCurrent Branch: ${context.workingBranch}\nBranch Pattern: ${context.branchType || 'Not categorized'}\n\n**BRANCH INTERPRETATION:**\n- feature/*, feat/* → Expect \`feat\` type\n- fix/*, bugfix/* → Expect \`fix\` type\n- hotfix/* → Expect urgent \`fix\` with minimal scope\n- release/* → Expect versioning/tagging commits\n- chore/*, refactor/* → Expect corresponding types\n\n`;
    const changesPart = `## DETAILED CHANGES ANALYSIS\n\`\`\`diff\n${this.formatFullDiff(context.changesContent)}\n\`\`\`\n\n**CHANGE INTERPRETATION GUIDELINES:**\n1. **File Additions**: New functionality or major features\n2. **File Deletions**: Cleanup, deprecation, or removal\n3. **Modification Patterns**:   - API signatures → Potential breaking changes   - Core logic → Feature/fix determination   - Configuration → Environment/behavior changes   - Tests only → \`test\` type consideration   - Documentation only → \`docs\` type consideration\n2. **Diff Statistics Relevance**:   - High addition/deletion ratio → Major changes   - Mostly modifications → Refactors/improvements   - Single file focus → Specific scope likely\n3. **Content Analysis**:   - Search for "TODO", "FIXME", "HACK" comments   - Note any error handling additions   - Identify performance-related changes   - Detect security-related modifications\n`;
    return `${messagePart}${projectPart}${historyPart}${analysisPart}${branchPart}${changesPart}\n## GENERATION INSTRUCTIONS (FINAL)\n\n1. **Type Selection Priority**:\n   a) User-specified type (if provided)\n   b) Analysis primary type (if confidence > medium)\n   c) Branch-implied type\n   d) Default to \`chore\` for uncertain cases\n\n2. **Scope Determination**:\n   a) User-specified scope (if provided)\n   b) Detected scopes from analysis (if singular/clear)\n   c) Branch-implied scope (if appropriate)\n   d) Omit scope if ambiguous or cross-cutting\n\n3. **Subject Construction**:\n   - Use imperative present tense\n   - Reference primary file/component changed\n   - Be specific but within 50-character limit\n   - NO implementation details in subject\n\n4. **Description Creation**:\n   - Start with WHY (rationale from changes)\n   - Include WHAT changed (brief summary)\n   - Reference related files if important\n   - Add breaking change notice if detected\n   - Include issue references if present\n   - Keep concise (2-5 lines MAXIMUM)\n\n5. **Final Validation**:\n   ✓ Title ≤ 50 characters (count precisely)\n   ✓ Type valid and appropriate\n   ✓ Scope relevant or omitted\n   ✓ Description concise and informative\n   ✓ No markdown in JSON output\n   ✓ Line wrapping at 72 characters\n\n**OUTPUT FORMAT (JSON ONLY):**\n\`\`\`json\n{\n  "title": "",\n  "description": ""\n}\n\`\`\`\n\n**REMEMBER**: You are generating programmatic output, not creative writing. Precision over eloquence. Conciseness over completeness within description limits.`;
  }

  private formatFullDiff(
    changes: Record<string, { type: string; diff: string }>
  ): string {
    return Object.entries(changes)
      .map(entry => `File: ${entry[0]} (${entry[1].type})\n${entry[1].diff}`)
      .join('\n\n');
  }
}
