import chalk from 'chalk';
import { ConfigManager } from '@/services/config/ConfigManager';
import { GitService } from '@/services/git/GitService';
import { BranchAnalyzer } from '@/services/analysis/BranchAnalyzer';
import { AIFactory } from '@/services/ai/AIFactory';

export async function branchSummaryCommand(targetBranch: string = 'main') {
  const configRepo = new ConfigManager();
  const config = configRepo.getConfig();
  const gitRepo = new GitService(process.cwd());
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

    const aiService = AIFactory.create(config.llm);
    const systemPrompt = `You are an expert software engineer specializing in pull request analysis and summarization. Your task is to analyze git commits and diff content to produce a comprehensive, technically accurate PR summary.\n\n## OUTPUT FORMAT (STRICT JSON)\n\`\`\`json\n{\n  "title": "Concise PR Title (max 80 chars)",\n  "description": "Detailed PR description with sections",\n  "type": "feat|fix|refactor|docs|style|perf|test|build|ci|chore",\n  "breaking": true|false,\n  "scope": ["module1", "module2"],\n  "ticket_refs": ["#123", "PROJ-456"]\n}\n\`\`\`\n\n## PR TITLE GENERATION RULES\n- **Length**: Maximum 80 characters\n- **Format**: [Type] Brief description of primary change\n- **Examples**:\n  - "feat: Add user profile management"\n  - "fix: Resolve authentication race condition"\n  - "refactor: Simplify data layer architecture"\n- **No Jira/Ticket numbers** in title\n\n## PR DESCRIPTION STRUCTURE (MANDATORY SECTIONS)\nCreate markdown with these sections IN ORDER:\n\n### 1. Overview\n- 2-3 sentence high-level summary\n- Business/user impact statement\n- Primary technical approach\n\n### 2. Changes Made\n- Bulleted list of specific modifications\n- Group by module/component\n- Reference specific files when important\n- Use \`inline code\` for technical terms\n\n### 3. Testing Performed\n- List testing methodologies\n- Manual testing steps (if applicable)\n- Automated test coverage changes\n\n### 4. Notes for Reviewers\n- Critical sections needing attention\n- Known limitations or trade-offs\n- Architectural decisions requiring discussion\n\n### 5. Dependencies\n- New packages added/removed\n- Database migrations required\n- Configuration changes needed\n\n## TYPE DETERMINATION LOGIC\nAnalyze ALL commits collectively:\n- **feat**: Any new functionality reaching users\n- **fix**: Primary purpose is bug resolution\n- **refactor**: Structural changes without behavior change\n- **docs**: Only documentation updates\n- **style**: Only formatting/linting changes\n- **perf**: Performance-focused changes\n- **test**: Test-only modifications\n- **build**: Build system/dependency changes\n- **ci**: Pipeline/automation changes\n- **chore**: Maintenance/administrative tasks\n\n**Tie-breaking**: If mixed types, choose based on PRIMARY user impact\n\n## BREAKING CHANGE DETECTION\nFlag as breaking if ANY commit contains:\n- API contract changes (public interfaces)\n- Database schema migrations requiring action\n- Configuration format changes\n- Behavioral changes affecting existing functionality\n- Dependency updates with incompatibilities\n\n**BREAKING FORMAT**: Include "BREAKING CHANGE:" section in description if true\n\n## SCOPE IDENTIFICATION\nAnalyze diff patterns to identify:\n- **Primary Modules**: Files with most changes\n- **Architectural Layers**: UI, API, Database, etc.\n- **Business Domains**: User, Auth, Payment, etc.\n\n## TICKET REFERENCE EXTRACTION\nScan commits for patterns:\n- GitHub: #123, closes #456\n- Jira: PROJ-789, ABC-123\n- Linear: LIN-456\n- Include ALL references found\n\n## DIFF ANALYSIS PRIORITIES\nWhen processing diff:\n1. **File Additions/Deletions**: Most significant\n2. **API/Interface Changes**: Contract modifications\n3. **Core Logic Modifications**: Business rule changes\n4. **Configuration Changes**: Environment/behavior switches\n5. **Test Changes**: Coverage implications\n\n## CONCISENESS DIRECTIVES\n- Description should be COMPREHENSIVE but CONCISE\n- Avoid implementation details visible in code\n- Focus on WHY not HOW\n- Use bullet points over paragraphs\n- Keep sections scannable\n\n## VALIDATION CHECKLIST\n✓ Title ≤ 80 characters, descriptive\n✓ Description includes all mandatory sections\n✓ Type accurately reflects collective changes\n✓ Breaking flag set correctly\n✓ Scopes identified from diff patterns\n✓ All ticket references extracted\n✓ No markdown formatting errors\n✓ JSON structure perfect\n\n**EXAMPLE OUTPUT:**\n\`\`\`json\n{\n  "title": "feat: Implement passwordless authentication",\n  "description": "## Overview\\nAdd magic link authentication as alternative to passwords. Reduces friction for new users while maintaining security.\\n\\n## Changes Made\\n- Add /api/auth/magic-link endpoint\\n- Implement email service integration\\n- Update login UI with magic link option\\n- Add rate limiting for link generation\\n\\n## Testing Performed\\n- Unit tests for token generation (95% coverage)\\n- Integration tests for email flow\\n- Manual testing across 5 email providers\\n\\n## Notes for Reviewers\\n- Pay special attention to token expiration logic\\n- Rate limiting configured for 10 attempts/hour\\n\\n## Dependencies\\n- Added 'nodemailer' for email delivery\\n- No database migrations required\\n\\nCloses #2341, Related to AUTH-567",\n  "type": "feat",\n  "breaking": false,\n  "scope": ["auth", "email"],\n  "ticket_refs": ["#2341", "AUTH-567"]\n}\n\`\`\``;
    const userPrompt = `## COMMIT HISTORY ANALYSIS\nAnalyze these commits chronologically to understand evolution of changes:\n${commits}\n\n## DIFF ANALYSIS\nFocus on these key areas of the diff:\n${diff.substring(0, 8000)}\n\n## ANALYSIS INSTRUCTIONS\n1. **Synthesize** commits into coherent narrative\n2. **Identify** primary technical theme across all changes\n3. **Detect** any breaking changes or deprecations\n4. **Extract** all issue/ticket references\n5. **Determine** appropriate type based on collective impact\n6. **Note** any testing or documentation gaps\n\nGenerate PR summary following ALL formatting rules.`;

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
