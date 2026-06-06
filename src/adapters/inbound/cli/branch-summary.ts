import chalk from 'chalk';
import { ConfigManagerAdapter } from '@/adapters/outbound/ConfigManagerAdapter';
import { ChildProcessGitAdapter } from '@/adapters/outbound/ChildProcessGitAdapter';
import { BranchAnalyzer } from '@/application/services/BranchAnalyzer';
import { AIAdapterFactory } from '@/adapters/outbound/AIAdapterFactory';

export async function branchSummaryCommand(targetBranch: string = 'main') {
  const configRepo = new ConfigManagerAdapter();
  const config = configRepo.getConfig();
  const gitRepo = new ChildProcessGitAdapter(process.cwd());
  const analyzer = new BranchAnalyzer(gitRepo);

  console.log(chalk.blue(`ℹ Analyzing branch against '${targetBranch}'...`));

  try {
    const diff = await analyzer.getBranchDiff(targetBranch);
    const commits = await analyzer.getCommitsInBranch(targetBranch);

    if (!diff.trim()) {
      console.log(chalk.yellow('No differences found between branches.'));
      return;
    }

    console.log(chalk.blue('ℹ Generating Pull Request summary...'));

    const aiService = AIAdapterFactory.create(config.llm);

    const systemPrompt = `You are an expert software engineer specializing in pull request analysis and summarization. Your task is to analyze git commits and diff content to produce a comprehensive, technically accurate PR summary.

## OUTPUT FORMAT (STRICT JSON)
\`\`\`json
{
  "title": "Concise PR Title (max 80 chars)",
  "description": "Detailed PR description with sections",
  "type": "feat|fix|refactor|docs|style|perf|test|build|ci|chore",
  "breaking": true|false,
  "scope": ["module1", "module2"],
  "ticket_refs": ["#123", "PROJ-456"]
}
\`\`\`

## PR TITLE GENERATION RULES
- **Length**: Maximum 80 characters
- **Format**: [Type] Brief description of primary change
- **Examples**:
  - "feat: Add user profile management"
  - "fix: Resolve authentication race condition"
  - "refactor: Simplify data layer architecture"
- **No Jira/Ticket numbers** in title

## PR DESCRIPTION STRUCTURE (MANDATORY SECTIONS)
Create markdown with these sections IN ORDER:

### 1. Overview
- 2-3 sentence high-level summary
- Business/user impact statement
- Primary technical approach

### 2. Changes Made
- Bulleted list of specific modifications
- Group by module/component
- Reference specific files when important
- Use \`inline code\` for technical terms

### 3. Testing Performed
- List testing methodologies
- Manual testing steps (if applicable)
- Automated test coverage changes

### 4. Notes for Reviewers
- Critical sections needing attention
- Known limitations or trade-offs
- Architectural decisions requiring discussion

### 5. Dependencies
- New packages added/removed
- Database migrations required
- Configuration changes needed

## TYPE DETERMINATION LOGIC
Analyze ALL commits collectively:
- **feat**: Any new functionality reaching users
- **fix**: Primary purpose is bug resolution
- **refactor**: Structural changes without behavior change
- **docs**: Only documentation updates
- **style**: Only formatting/linting changes
- **perf**: Performance-focused changes
- **test**: Test-only modifications
- **build**: Build system/dependency changes
- **ci**: Pipeline/automation changes
- **chore**: Maintenance/administrative tasks

**Tie-breaking**: If mixed types, choose based on PRIMARY user impact

## BREAKING CHANGE DETECTION
Flag as breaking if ANY commit contains:
- API contract changes (public interfaces)
- Database schema migrations requiring action
- Configuration format changes
- Behavioral changes affecting existing functionality
- Dependency updates with incompatibilities

**BREAKING FORMAT**: Include "BREAKING CHANGE:" section in description if true

## SCOPE IDENTIFICATION
Analyze diff patterns to identify:
- **Primary Modules**: Files with most changes
- **Architectural Layers**: UI, API, Database, etc.
- **Business Domains**: User, Auth, Payment, etc.

## TICKET REFERENCE EXTRACTION
Scan commits for patterns:
- GitHub: #123, closes #456
- Jira: PROJ-789, ABC-123
- Linear: LIN-456
- Include ALL references found

## DIFF ANALYSIS PRIORITIES
When processing diff:
1. **File Additions/Deletions**: Most significant
2. **API/Interface Changes**: Contract modifications
3. **Core Logic Modifications**: Business rule changes
4. **Configuration Changes**: Environment/behavior switches
5. **Test Changes**: Coverage implications

## CONCISENESS DIRECTIVES
- Description should be COMPREHENSIVE but CONCISE
- Avoid implementation details visible in code
- Focus on WHY not HOW
- Use bullet points over paragraphs
- Keep sections scannable

## VALIDATION CHECKLIST
✓ Title ≤ 80 characters, descriptive
✓ Description includes all mandatory sections
✓ Type accurately reflects collective changes
✓ Breaking flag set correctly
✓ Scopes identified from diff patterns
✓ All ticket references extracted
✓ No markdown formatting errors
✓ JSON structure perfect

**EXAMPLE OUTPUT:**
\`\`\`json
{
  "title": "feat: Implement passwordless authentication",
  "description": "## Overview\\nAdd magic link authentication as alternative to passwords. Reduces friction for new users while maintaining security.\\n\\n## Changes Made\\n- Add /api/auth/magic-link endpoint\\n- Implement email service integration\\n- Update login UI with magic link option\\n- Add rate limiting for link generation\\n\\n## Testing Performed\\n- Unit tests for token generation (95% coverage)\\n- Integration tests for email flow\\n- Manual testing across 5 email providers\\n\\n## Notes for Reviewers\\n- Pay special attention to token expiration logic\\n- Rate limiting configured for 10 attempts/hour\\n\\n## Dependencies\\n- Added 'nodemailer' for email delivery\\n- No database migrations required\\n\\nCloses #2341, Related to AUTH-567",
  "type": "feat",
  "breaking": false,
  "scope": ["auth", "email"],
  "ticket_refs": ["#2341", "AUTH-567"]
}
\`\`\``;

    const userPrompt = `## COMMIT HISTORY ANALYSIS
Analyze these commits chronologically to understand evolution of changes:
${commits}

## DIFF ANALYSIS
Focus on these key areas of the diff:
${diff.substring(0, 8000)}

## ANALYSIS INSTRUCTIONS
1. **Synthesize** commits into coherent narrative
2. **Identify** primary technical theme across all changes
3. **Detect** any breaking changes or deprecations
4. **Extract** all issue/ticket references
5. **Determine** appropriate type based on collective impact
6. **Note** any testing or documentation gaps

Generate PR summary following ALL formatting rules.`;

    const result = await aiService.generateCommitMessage({
      systemPrompt,
      userPrompt,
    });

    console.log(chalk.green('\n═══════════ PR Summary ═══════════'));
    console.log(chalk.bold(`Title: ${result.title}`));
    console.log(chalk.dim('──────────────────────────────────'));
    console.log(result.description);
    console.log(chalk.green('══════════════════════════════════\n'));
  } catch (error) {
    console.error(
      chalk.red('Error generating summary:'),
      error instanceof Error ? error.message : 'Unknown error'
    );
  }
}

