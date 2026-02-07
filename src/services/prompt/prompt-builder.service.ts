import { SYSTEM_PROMPT_TEMPLATE } from '@/prompts/system-prompt.template';
import {
  GitChangesContext,
  PromptContext,
  ProjectOutline,
  SemanticAnalysis,
} from '@/types';

export class PromptBuilderService {
  buildPromptContext(
    context: GitChangesContext,
    userMessage: string | null,
    projectOutline: ProjectOutline,
    analysis: SemanticAnalysis,
    recentCommits: string
  ): PromptContext {
    const systemPrompt = SYSTEM_PROMPT_TEMPLATE;
    const userPrompt = this.buildUserPrompt(
      context,
      userMessage,
      projectOutline,
      analysis,
      recentCommits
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
    analysis: SemanticAnalysis,
    recentCommits: string
  ): string {
    const messagePart = userMessage
      ? `## USER OVERRIDE INSTRUCTION (HIGHEST PRIORITY)
"${userMessage}"

**INSTRUCTION INTERPRETATION:**
1. If user specifies type/scope/subject, USE IT EXACTLY
2. If user provides rationale, incorporate into description
3. If user contradicts auto-analysis, TRUST USER
4. Still apply all formatting rules to user-provided content

**OVERRIDE VALIDATION:**
- Ensure user-specified type is valid Conventional Commit type
- Ensure user-specified scope is lowercase, concise
- Ensure user-specified subject follows all rules
- If user input violates rules, apply minimal correction while preserving intent

`
      : '';

    const projectPart = projectOutline.exists
      ? `## PROJECT ARCHITECTURAL CONTEXT
${projectOutline.content}

**CONTEXT INTEGRATION RULES:**
1. Align scope names with project module structure
2. Use terminology consistent with project domain
3. Reference existing patterns when applicable
4. Consider project conventions for commit granularity

`
      : '';

    const historyPart = recentCommits
      ? `## RECENT COMMIT HISTORY (STYLE REFERENCE)
${recentCommits}

**HISTORY USAGE RULES:**
1. Mimic the existing style and tone
2. Use similar scope naming conventions
3. Maintain consistency in description detail level
`
      : '';

    const analysisPart = `## AUTOMATED CHANGE ANALYSIS
**Primary Change Detection:**
- Dominant Type: ${analysis.primaryType} (confidence: ${analysis.confidence || 'high'})
- Detected Scopes: ${analysis.detectedScopes.join(', ') || 'None identified'}
- Change Pattern: ${analysis.changePattern || 'Mixed modifications'}

**Secondary Indicators:**
- Breaking Changes Detected: ${analysis.isBreaking ? 'Yes' : 'No'}
- Test Modifications: ${analysis.hasTests ? 'Yes' : 'No'}
- Documentation Updates: ${analysis.hasDocs ? 'Yes' : 'No'}

**ANALYSIS NOTES:**
${analysis.notes || 'No additional analysis notes'}

**ANALYSIS USAGE RULES:**
1. Use suggested type UNLESS user override exists
2. Use detected scopes ONLY if logically appropriate
3. Consider change patterns for description content
4. Weight confidence scores in final determination

`;

    const branchPart = `## BRANCH & WORKFLOW CONTEXT
Current Branch: ${context.workingBranch}
Branch Pattern: ${context.branchType || 'Not categorized'}

**BRANCH INTERPRETATION:**
- feature/*, feat/* → Expect \`feat\` type
- fix/*, bugfix/* → Expect \`fix\` type
- hotfix/* → Expect urgent \`fix\` with minimal scope
- release/* → Expect versioning/tagging commits
- chore/*, refactor/* → Expect corresponding types

`;

    const changesPart = `## DETAILED CHANGES ANALYSIS
\`\`\`diff
${this.formatFullDiff(context.changesContent)}
\`\`\`

**CHANGE INTERPRETATION GUIDELINES:**
1. **File Additions**: New functionality or major features
2. **File Deletions**: Cleanup, deprecation, or removal
3. **Modification Patterns**:
   - API signatures → Potential breaking changes
   - Core logic → Feature/fix determination
   - Configuration → Environment/behavior changes
   - Tests only → \`test\` type consideration
   - Documentation only → \`docs\` type consideration

2. **Diff Statistics Relevance**:
   - High addition/deletion ratio → Major changes
   - Mostly modifications → Refactors/improvements
   - Single file focus → Specific scope likely

3. **Content Analysis**:
   - Search for "TODO", "FIXME", "HACK" comments
   - Note any error handling additions
   - Identify performance-related changes
   - Detect security-related modifications
`;

    return `${messagePart}${projectPart}${historyPart}${analysisPart}${branchPart}${changesPart}

## GENERATION INSTRUCTIONS (FINAL)

1. **Type Selection Priority**:
   a) User-specified type (if provided)
   b) Analysis primary type (if confidence > medium)
   c) Branch-implied type
   d) Default to \`chore\` for uncertain cases

2. **Scope Determination**:
   a) User-specified scope (if provided)
   b) Detected scopes from analysis (if singular/clear)
   c) Branch-implied scope (if appropriate)
   d) Omit scope if ambiguous or cross-cutting

3. **Subject Construction**:
   - Use imperative present tense
   - Reference primary file/component changed
   - Be specific but within 50-character limit
   - NO implementation details in subject

4. **Description Creation**:
   - Start with WHY (rationale from changes)
   - Include WHAT changed (brief summary)
   - Reference related files if important
   - Add breaking change notice if detected
   - Include issue references if present
   - Keep concise (2-5 lines MAXIMUM)

5. **Final Validation**:
   ✓ Title ≤ 50 characters (count precisely)
   ✓ Type valid and appropriate
   ✓ Scope relevant or omitted
   ✓ Description concise and informative
   ✓ No markdown in JSON output
   ✓ Line wrapping at 72 characters

**OUTPUT FORMAT (JSON ONLY):**
\`\`\`json
{
  "title": "",
  "description": ""
}
\`\`\`

**REMEMBER**: You are generating programmatic output, not creative writing. Precision over eloquence. Conciseness over completeness within description limits.`;
  }

  private formatFullDiff(
    changes: Record<string, { type: string; diff: string }>
  ): string {
    return Object.entries(changes)
      .map(([file, change]) => `File: ${file} (${change.type})\n${change.diff}`)
      .join('\n\n');
  }
}
