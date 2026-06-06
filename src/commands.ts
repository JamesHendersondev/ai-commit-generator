import fs from 'node:fs';
import path from 'node:path';
import chalk from 'chalk';
import { createAIProvider } from '@/ai';
import { BranchAnalyzer } from '@/analysis';
import { ConfigManager } from '@/config';
import { GenerateCommitUseCase } from '@/GenerateCommitUseCase';
import { GitHistoryService, GitService } from '@/git';
import {
  CommitLinter,
  PluginManager,
  ProjectContextManager,
  RefinementUI,
} from '@/utils';

export async function generateCommand(options: {
  staged: boolean;
  message?: string | null;
}) {
  const gitRepo = new GitService(process.cwd());
  if (!(await gitRepo.isRepo())) {
    console.error(chalk.red('Error: Not a git repository'));
    process.exit(1);
  }
  const configRepo = new ConfigManager();
  const config = configRepo.getConfig();
  const llmProvider = createAIProvider(config.llm);
  const useCase = new GenerateCommitUseCase(gitRepo, llmProvider, configRepo);
  const projectManager = new ProjectContextManager();
  const refinementUI = new RefinementUI();
  const linter = new CommitLinter();
  const pluginManager = new PluginManager();
  const status = await gitRepo.getParsedStatus();

  if (options.staged && status.staged.length === 0) {
    console.log(chalk.yellow('No staged changes found.'));
    return;
  }
  if (
    status.staged.length === 0 &&
    status.unstaged.length === 0 &&
    status.untracked.length === 0
  ) {
    console.log(chalk.yellow('No changes found to commit.'));
    return;
  }
  if (!options.staged && status.staged.length === 0) {
    console.log(chalk.cyan('ℹ Staging all changes...'));
    await gitRepo.stageAllChanges();
  }

  console.log(chalk.blue('ℹ Analyzing changes...'));
  const projectOutline = await projectManager.loadProjectOutline();
  let userInstruction: string | null = null;
  let currentResult: any = null;

  while (true) {
    try {
      if (!currentResult || userInstruction) {
        console.log(chalk.blue('ℹ Generating commit message...'));
        const { changesContext, analysis, response } = await useCase.execute({
          userMessage: userInstruction || options.message || null,
          projectOutline,
        });
        if (analysis.isBreaking) {
          console.log(chalk.red('⚠ BREAKING CHANGE DETECTED'));
          if (analysis.breakingReason)
            console.log(chalk.red(`  Reason: ${analysis.breakingReason}`));
        }
        currentResult = {
          ...response,
          fullMessage: response.description
            ? `${response.title}\n\n${response.description}`
            : response.title,
        };
      }

      currentResult = await pluginManager.runPostGenerate(currentResult);
      const lintErrors = linter.validate(currentResult);
      if (lintErrors.length > 0) {
        console.log(chalk.yellow('\n⚠ Validation Warnings:'));
        lintErrors.forEach(err => {
          console.log(chalk.yellow(`  - ${err}`));
        });
        console.log('');
      }

      const { action, result: finalResult } =
        await refinementUI.refine(currentResult);

      if (action === 'commit') {
        await gitRepo.commit(finalResult.fullMessage);
        console.log(chalk.green('✔ Changes committed successfully!'));
        break;
      } else if (action === 'cancel') {
        console.log(chalk.yellow('Commit cancelled.'));
        break;
      } else if (action === 'regenerate') {
        const { instruction } = await import('inquirer').then(m =>
          m.default.prompt([
            {
              type: 'input',
              name: 'instruction',
              message: 'Enter instructions for regeneration (optional):',
            },
          ])
        );
        userInstruction = instruction;
        currentResult = null;
      } else if (action === 'edit') {
        currentResult = finalResult;
      }
    } catch (error) {
      console.error(
        chalk.red('Error generating commit:'),
        error instanceof Error ? error.message : 'Unknown error'
      );
      break;
    }
  }
}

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
    const aiService = createAIProvider(config.llm);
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

export async function changelogCommand() {
  const gitRepo = new GitService(process.cwd());
  const historyService = new GitHistoryService(gitRepo);
  console.log(chalk.blue('ℹ Generating changelog...'));
  try {
    const latestTag = await historyService.getLatestTag();
    const range = latestTag ? `${latestTag}..HEAD` : undefined;
    const commits = await historyService.getHistory(range);
    const categories: Record<string, string[]> = {
      feat: [],
      fix: [],
      refactor: [],
      docs: [],
      chore: [],
      others: [],
    };
    for (const commit of commits) {
      if (!commit.subject) continue;
      const match = commit.subject.match(/^(\w+)(\(.*\))?:/);
      const type = match ? match[1] : 'others';
      const entry = `- ${commit.subject} (${commit.hash.substring(0, 7)})`;
      if (categories[type]) categories[type].push(entry);
      else categories.others.push(entry);
    }
    let markdown = `# Changelog\n\nGenerated on ${new Date().toLocaleDateString()}\n\n`;
    for (const [type, entries] of Object.entries(categories)) {
      if (entries.length > 0)
        markdown += `## ${type.toUpperCase()}\n${entries.join('\n')}\n\n`;
    }
    const outputPath = path.join(process.cwd(), 'CHANGELOG.md');
    fs.writeFileSync(outputPath, markdown);
    console.log(chalk.green(`✔ Changelog generated: ${outputPath}`));
  } catch (error) {
    console.error(chalk.red('Error generating changelog:'), error);
  }
}

export async function releaseNotesCommand() {
  const configRepo = new ConfigManager();
  const config = configRepo.getConfig();
  const gitRepo = new GitService(process.cwd());
  const historyService = new GitHistoryService(gitRepo);
  console.log(chalk.blue('ℹ Analyzing commit history for release notes...'));
  try {
    const latestTag = await historyService.getLatestTag();
    const range = latestTag ? `${latestTag}..HEAD` : undefined;
    const commits = await historyService.getHistory(range);
    if (commits.length === 0) {
      console.log(chalk.yellow('No new commits found since last tag.'));
      return;
    }
    const aiService = createAIProvider(config.llm);
    const commitSummary = commits
      .map(c => `${c.subject}\n${c.body}`)
      .join('\n---\n');
    const systemPrompt = `You are a technical product manager creating customer-facing release notes from git commit history. Your output must balance technical accuracy with user-friendly communication suitable for both technical and non-technical audiences.\n\n## OUTPUT SPECIFICATION (STRICT JSON)\n\`\`\`json\n{\n  "title": "Release Name/Version (e.g., 'v2.1.0 — Aurora')",\n  "description": "Markdown-formatted release notes with clear sections"\n}\n\`\`\`\n\n## RELEASE NOTE STRUCTURE (MANDATORY)\n\n### 1. Title Format\n- Include version number (vX.Y.Z)\n- Optional release codename\n- Examples: "v2.1.0", "v1.3.5 — Performance Release"\n\n### 2. Executive Summary (2-3 sentences)\n- High-level theme of release\n- Primary value proposition\n- Target user impact\n\n### 3. Change Categories (USE THESE EXACT HEADINGS)\n\n#### 🚀 New Features\n- User-visible functionality additions\n- New APIs, endpoints, or capabilities\n- Major UI/UX additions\n- **Format**: Brief description + user benefit\n\n#### ⚡ Improvements\n- Enhancements to existing functionality\n- Performance optimizations\n- UX refinements\n- **Format**: What improved + measurable impact\n\n#### 🐛 Bug Fixes\n- User-facing bug resolutions\n- Stability/security fixes\n- **Format**: Issue + resolution (avoid technical details)\n\n#### 🔧 Technical Updates\n- Developer-facing changes\n- API modifications\n- Infrastructure updates\n- **Format**: Technical description + migration notes if needed\n\n#### 📚 Documentation\n- Documentation improvements\n- Example updates\n- Tutorial additions\n\n### 4. Upgrade Instructions (if needed)\n- Breaking changes requiring action\n- Migration steps\n- Deprecation notices\n\n### 5. Contributors/Thank You (optional)\n- Recognize significant contributors\n- Team acknowledgments\n\n## CONTENT TRANSFORMATION RULES\n\n### From Technical to User-Friendly\n**Technical Commit**: "feat(auth): add JWT token refresh endpoint"\n**Release Note**: "Added automatic session renewal for better user experience"\n\n**Technical Commit**: "perf(db): add composite index on user_activity"\n**Release Note**: "Improved dashboard loading speed by 40% through database optimizations"\n\n### Categorization Logic\n- **New Features**: \`feat\` commits with user impact\n- **Improvements**: \`perf\`, \`refactor\`, \`style\` with user-noticeable changes\n- **Bug Fixes**: \`fix\` commits addressing reported issues\n- **Technical Updates**: \`build\`, \`ci\`, \`chore\`, \`test\`, internal refactors\n- **Documentation**: \`docs\` commits\n\n### Grouping Strategy\n1. **By Feature Area**: Group related changes\n2. **By User Persona**: Separate admin/user/developer changes\n3. **By Impact Level**: Major/minor/patch grouping\n\n### Language Guidelines\n- **Use active voice**: "We added" not "Addition was made"\n- **Focus on benefits**: "Save time with..." not "Implemented X algorithm"\n- **Avoid jargon**: "Faster loading" not "Reduced latency"\n- **Include metrics**: "3x faster", "50% reduction"\n- **Be specific but concise**: 1-2 lines per item\n\n### Breaking Change Communication\n**REQUIRED ELEMENTS:**\n1. Clear "Breaking Changes" section\n2. What changed (briefly)\n3. Why it changed (rationale)\n4. How to migrate (steps)\n5. Timeline for support\n\n### Omission Criteria\n**EXCLUDE FROM RELEASE NOTES:**\n- Internal refactoring with no user impact\n- Test-only changes\n- Minor documentation fixes\n- Build system tweaks without functional effect\n\n### Formatting Rules\n- Use markdown for readability\n- Include emoji prefixes for visual scanning\n- Keep bullet points to 1-2 lines maximum\n- Use **bold** for key terms\n- Use \`code\` for technical references\n- Include links to documentation where helpful\n\n## VALIDATION CHECKLIST\n✓ Title includes version number\n✓ Executive summary present (2-3 sentences)\n✓ All changes categorized correctly\n✓ Technical commits translated to user benefits\n✓ Breaking changes clearly communicated\n✓ Language is active, benefit-focused\n✓ No internal/technical details in user sections\n✓ Markdown formatting correct\n✓ JSON structure perfect with no extra fields\n\n## EXAMPLE OUTPUT\n\`\`\`json\n{\n  "title": "v2.3.0 — Performance & Security Release",\n  "description": "## Executive Summary\\nThis release focuses on performance improvements across the dashboard and enhances security with new authentication options. Users will notice significantly faster page loads and more secure account management.\\n\\n## 🚀 New Features\\n- **Biometric authentication**: Use fingerprint or face ID on supported devices for quicker logins\\n- **Dark mode scheduling**: Automatically switch themes based on time of day\\n\\n## ⚡ Improvements\\n- **Dashboard performance**: 60% faster loading through optimized data fetching\\n- **Export functionality**: CSV exports now process 3x faster for large datasets\\n\\n## 🐛 Bug Fixes\\n- Fixed issue where notifications sometimes appeared twice\\n- Resolved timezone display problem in audit logs\\n\\n## 🔧 Technical Updates\\n- Upgraded React to v18 for better performance\\n- **BREAKING**: API endpoint \`/v1/users\` moved to \`/v2/users\` with improved pagination\\n\\n## Upgrade Instructions\\nIf using the API, update your client to use \`/v2/users\` endpoint. The v1 endpoint will be deprecated in v2.4.0."\n}\n\`\`\``;
    const userPrompt = `## COMMITS TO SUMMARIZE\n${commitSummary.substring(0, 10000)}\n\n## ANALYSIS INSTRUCTIONS\n1. **Identify** the release theme from commit patterns\n2. **Categorize** each significant commit into appropriate section\n3. **Detect** any breaking changes requiring migration steps\n4. **Translate** technical commits into user benefits\n5. **Group** related changes by feature area\n6. **Prioritize** user-impacting changes over internal updates\n7. **Extract** version number from commit patterns or context\n\nGenerate release notes that:\n- Are celebration-worthy for new features\n- Are reassuring for bug fixes\n- Are clear for breaking changes\n- Are skimmable for busy users\n- Are detailed enough for technical users`;

    console.log(chalk.blue('ℹ Summarizing with AI...'));
    const response = await aiService.generateCommitMessage({
      systemPrompt,
      userPrompt,
    });
    console.log(chalk.green('\n═══════════ AI Release Notes ═══════════'));
    console.log(chalk.white.bold(response.title));
    console.log(chalk.dim('────────────────────────────────────────'));
    console.log(chalk.white(response.description));
    console.log(chalk.green('════════════════════════════════════════\n'));
  } catch (error) {
    console.error(chalk.red('Error generating release notes:'), error);
  }
}
