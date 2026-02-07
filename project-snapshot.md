# Project Snapshot: C:\Dev\Tools\ai-commit-generator
Generated on: 02/07/2026 06:58:48
Git ignore rules: Applied (including nested .gitignore files)
---

---

## File: .prettierignore

```
node_modules
dist
coverage
*.log
.env
.env.*
```

---

## File: .prettierrc

```
{
  "semi": true,
  "trailingComma": "es5",
  "singleQuote": true,
  "printWidth": 80,
  "tabWidth": 2,
  "useTabs": false,
  "arrowParens": "avoid",
  "endOfLine": "lf"
}
```

---

## File: package.json

```json
{
  "name": "ai-commit-gen",
  "version": "1.0.0",
  "description": "Privacy-focused AI commit message generator",
  "main": "dist/index.js",
  "bin": {
    "ai-commit": "./dist/index.js"
  },
  "scripts": {
    "build": "tsc && tsc-alias",
    "start": "node dist/index.js",
    "dev": "ts-node -r tsconfig-paths/register src/index.ts",
    "typecheck": "tsc --noEmit"
  },
  "dependencies": {
    "@google/genai": "^1.40.0",
    "chalk": "^4.1.2",
    "colors": "^1.4.0",
    "commander": "^11.1.0",
    "dotenv": "^16.4.1",
    "inquirer": "^8.2.6",
    "js-yaml": "^4.1.0",
    "ollama": "^0.5.0",
    "zod": "^3.22.4"
  },
  "devDependencies": {
    "@types/inquirer": "^9.0.7",
    "@types/js-yaml": "^4.0.9",
    "@types/node": "^20.11.5",
    "ts-node": "^10.9.2",
    "tsc-alias": "^1.8.8",
    "tsconfig-paths": "^4.2.0",
    "typescript": "^5.3.3"
  }
}
```

---

## File: pnpm-workspace.yaml

```yaml
onlyBuiltDependencies:
  - esbuild
  - protobufjs
```

---

## File: README.md

```markdown
# AI Commit Generator

An intelligent, privacy-focused commit message generator that leverages local LLMs (Ollama) with optional cloud fallback (Google AI), providing semantic understanding of code changes while maintaining conventional commit standards.

## 🚀 Features

- **Privacy First**: Local processing via Ollama by default.
- **Conventional Commits**: Strict adherence to the Conventional Commits specification.
- **Semantic Analysis**: Automatic detection of scopes, change types, and breaking changes.
- **Multi-LLM Support**: Seamlessly switch between Ollama and Google Gemini with automatic key rotation.
- **Ecosystem Tools**: Generate PR summaries, changelogs, and AI-powered release notes.

## 📦 Installation

```bash
# Clone the repository
git clone <your-repo-url>
cd ai-commit-generator

# Install dependencies
pnpm install

# Build the project
pnpm build

# Link globally
pnpm link --global
```

## ⚙️ Configuration

### Environment Variables (.env)

Create a `.env` file in your project root:

```env
# Provider Selection (google | ollama)
AI_PROVIDER=ollama

# Ollama Settings
OLLAMA_BASE_URL=http://localhost:11434
OLLAMA_MODEL=llama3

# Google AI Settings (Optional)
GOOGLE_MODEL=gemini-2.0-flash
GOOGLE_API_KEY=your_primary_key
GOOGLE_API_KEY_1=fallback_key_1
```

## 🛠 Usage

### Generate Commit Message

Analyze your current changes and generate a professional commit message.

```bash
# Analyze all changes (auto-stages them)
ai-commit generate

# Use only already staged changes
ai-commit generate --staged

# Provide additional context to the AI
ai-commit generate -m "fixing login race condition"
```

### PR/Branch Summary

Generate a structured summary for a Pull Request by comparing your current branch with a target.

```bash
ai-commit summary --target main
```

### Changelog & Release Notes

```bash
# Generate a CHANGELOG.md based on commit history
ai-commit changelog

# Generate AI-powered high-level release notes
ai-commit release-notes
```

## 🧠 Advanced Context

### Project Outline

To give the AI a deeper understanding of your specific project architecture, tech stack, or naming conventions, create a file at:

`.local/projectOutlineGitCommit.md`

The content of this file will be injected into every prompt as project-specific context.

## 🛡 Privacy

- **Ollama**: Your code never leaves your machine.
- **Google AI**: Diffs are sent to Google APIs only if explicitly configured via API keys.

## 📄 License

MIT
```

---

## File: tsconfig.json

```json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "baseUrl": "./",
    "paths": {
      "@/*": ["src/*"]
    }
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

---

## File: src\index.ts

```typescript
#!/usr/bin/env node
import { Command } from 'commander';
import { generateCommand } from '@/cli/commands/generate';
import { branchSummaryCommand } from '@/cli/commands/branch-summary';
import { changelogCommand } from '@/cli/commands/changelog';
import { releaseNotesCommand } from '@/cli/commands/release-notes';
import { CiManager } from '@/ci/ci-manager';
import { CommandParserUtil } from '@/utils/command-parser.util';
import chalk from 'chalk';

const program = new Command();
const args = CommandParserUtil.parseArguments();

if (CiManager.isCi()) {
  console.log(chalk.dim(`[CI Detected: ${CiManager.getEnvInfo()}]`));
}

program
  .name('ai-commit')
  .description('AI-powered commit message generator')
  .version('1.0.0');

program
  .command('generate')
  .description('Generate a commit message from changes')
  .option('-s, --staged', 'Use only staged changes', false)
  .option('-m, --message <message>', 'Provide extra context')
  .action(async options => {
    await generateCommand({
      staged: options.staged,
      message: options.message || args.message,
    });
  });

program
  .command('summary')
  .description('Generate a summary for Pull Request')
  .option('-t, --target <branch>', 'Target branch to compare against', 'main')
  .action(async options => {
    await branchSummaryCommand(options.target);
  });

program
  .command('changelog')
  .description('Generate a CHANGELOG.md from git history')
  .action(async () => {
    await changelogCommand();
  });

program
  .command('release-notes')
  .description('Generate AI-powered release notes')
  .action(async () => {
    await releaseNotesCommand();
  });

if (!process.argv.slice(2).length) {
  generateCommand({ staged: false, message: args.message });
} else {
  program.parse();
}
```

---

## File: src\analysis\analyzer.ts

```typescript
import { GitChangesContext, SemanticAnalysis } from '@/types';
import { BreakingChangeDetector } from './advanced/breaking-change';

export class SemanticAnalyzer {
  private breakingDetector = new BreakingChangeDetector();

  analyze(context: GitChangesContext): SemanticAnalysis {
    const breaking = this.breakingDetector.detect(context);
    const files = Object.keys(context.fileTree);

    return {
      detectedScopes: this.detectScopes(context),
      primaryType: this.detectPrimaryType(context),
      isBreaking: breaking.isBreaking,
      breakingReason: breaking.reason,
      confidence: 'high',
      changePattern:
        files.length > 3 ? 'Multiple file updates' : 'Focused modification',
      hasTests: files.some(
        f =>
          f.includes('.test.') || f.includes('.spec.') || f.startsWith('test/')
      ),
      hasDocs: files.some(f => f.endsWith('.md') || f.startsWith('docs/')),
      notes: `Analyzed ${files.length} files across ${context.workingBranch} branch.`,
    };
  }

  private detectScopes(context: GitChangesContext): string[] {
    const scopes = new Set<string>();
    const files = Object.keys(context.fileTree);

    for (const file of files) {
      const parts = file.split('/');

      if (parts.length > 1) {
        if (parts[0] === 'src') {
          if (parts.length > 2) {
            scopes.add(parts[1]);
          }
        } else if (parts[0] === 'packages') {
          if (parts.length > 2) {
            scopes.add(parts[1]);
          }
        } else {
          scopes.add(parts[0]);
        }
      }
    }

    return Array.from(scopes);
  }

  private detectPrimaryType(context: GitChangesContext): string {
    const files = Object.keys(context.fileTree);

    const hasTest = files.some(
      f => f.includes('.test.') || f.includes('.spec.') || f.startsWith('test/')
    );
    if (
      hasTest &&
      files.every(
        f =>
          f.includes('.test.') || f.includes('.spec.') || f.startsWith('test/')
      )
    ) {
      return 'test';
    }

    const hasDocs = files.some(f => f.endsWith('.md') || f.startsWith('docs/'));
    if (
      hasDocs &&
      files.every(f => f.endsWith('.md') || f.startsWith('docs/'))
    ) {
      return 'docs';
    }

    const hasConfig = files.some(
      f =>
        f.includes('config') ||
        f.startsWith('.') ||
        f.endsWith('.json') ||
        f.endsWith('.yaml')
    );
    if (
      hasConfig &&
      files.every(
        f =>
          f.includes('config') ||
          f.startsWith('.') ||
          f.endsWith('.json') ||
          f.endsWith('.yaml')
      )
    ) {
      return 'chore';
    }

    return 'feat';
  }
}
```

---

## File: src\analysis\advanced\breaking-change.ts

```typescript
import { GitChangesContext } from '@/types';

export class BreakingChangeDetector {
  detect(context: GitChangesContext): { isBreaking: boolean; reason?: string } {
    const entries = Object.entries(context.changesContent);

    for (const [fileName, change] of entries) {
      if (fileName.includes('package.json')) {
        if (
          change.diff.includes('"version":') ||
          change.diff.includes('dependencies')
        ) {
        }
      }

      if (fileName.match(/\.(ts|js|tsx|jsx)$/)) {
        const removedExports = change.diff.match(/^-.*export /gm);
        if (removedExports && removedExports.length > 0) {
          return {
            isBreaking: true,
            reason: `Removed exports in ${fileName}`,
          };
        }
      }

      if (fileName.includes('api/') || fileName.includes('controllers/')) {
        if (change.type === 'deleted') {
          return {
            isBreaking: true,
            reason: `Deleted API endpoint file: ${fileName}`,
          };
        }
      }
    }

    return { isBreaking: false };
  }
}
```

---

## File: src\branch\analyzer.ts

```typescript
import { GitOperationsService } from '@/services/git/git-operations.service';

export class BranchAnalyzer {
  constructor(private gitOps: GitOperationsService) {}

  async getBranchDiff(targetBranch: string): Promise<string> {
    try {
      return await this.gitOps.executeCommand('git', [
        'diff',
        `${targetBranch}...HEAD`,
      ]);
    } catch (error) {
      throw new Error(`Failed to get diff between ${targetBranch} and HEAD`);
    }
  }

  async getCommitsInBranch(targetBranch: string): Promise<string> {
    try {
      return await this.gitOps.executeCommand('git', [
        'log',
        `${targetBranch}..HEAD`,
        '--pretty=format:%h - %s',
      ]);
    } catch (error) {
      return '';
    }
  }
}
```

---

## File: src\ci\ci-manager.ts

```typescript
export class CiManager {
  static isCi(): boolean {
    return !!(
      process.env.CI ||
      process.env.GITHUB_ACTIONS ||
      process.env.GITLAB_CI ||
      process.env.CIRCLECI
    );
  }

  static getEnvInfo(): string {
    if (process.env.GITHUB_ACTIONS) return 'GitHub Actions';
    if (process.env.GITLAB_CI) return 'GitLab CI';
    return 'Unknown CI';
  }
}
```

---

## File: src\cli\commands\branch-summary.ts

```typescript
import chalk from 'chalk';
import { ConfigManager } from '@/config';
import { GitOperationsService } from '@/services/git/git-operations.service';
import { BranchAnalyzer } from '@/branch/analyzer';
import { AIServiceFactory } from '@/services/ai/ai-factory.service';

export async function branchSummaryCommand(targetBranch: string = 'main') {
  const configManager = new ConfigManager();
  const config = configManager.getConfig();
  const gitOps = new GitOperationsService(process.cwd());
  const analyzer = new BranchAnalyzer(gitOps);

  console.log(chalk.blue(`ℹ Analyzing branch against '${targetBranch}'...`));

  try {
    const diff = await analyzer.getBranchDiff(targetBranch);
    const commits = await analyzer.getCommitsInBranch(targetBranch);

    if (!diff.trim()) {
      console.log(chalk.yellow('No differences found between branches.'));
      return;
    }

    console.log(chalk.blue('ℹ Generating Pull Request summary...'));

    const aiService = AIServiceFactory.create(config.llm);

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
```

---

## File: src\cli\commands\changelog.ts

```typescript
import fs from 'fs';
import path from 'path';
import chalk from 'chalk';
import { GitOperationsService } from '@/services/git/git-operations.service';
import { GitHistoryService } from '@/git/history';

export async function changelogCommand() {
  const gitOps = new GitOperationsService(process.cwd());
  const historyService = new GitHistoryService(gitOps);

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
      if (categories[type]) {
        categories[type].push(entry);
      } else {
        categories.others.push(entry);
      }
    }

    let markdown = `# Changelog\n\nGenerated on ${new Date().toLocaleDateString()}\n\n`;

    for (const [type, entries] of Object.entries(categories)) {
      if (entries.length > 0) {
        markdown += `## ${type.toUpperCase()}\n${entries.join('\n')}\n\n`;
      }
    }

    const outputPath = path.join(process.cwd(), 'CHANGELOG.md');
    fs.writeFileSync(outputPath, markdown);

    console.log(chalk.green(`✔ Changelog generated: ${outputPath}`));
  } catch (error) {
    console.error(chalk.red('Error generating changelog:'), error);
  }
}
```

---

## File: src\cli\commands\generate.ts

```typescript
import chalk from 'chalk';
import { ConfigManager } from '@/config';
import { GitManager } from '@/git';
import { GitDiffService } from '@/services/git/git-diff.service';
import { GitOperationsService } from '@/services/git/git-operations.service';
import { AIServiceFactory } from '@/services/ai/ai-factory.service';
import { PromptBuilderService } from '@/services/prompt/prompt-builder.service';
import { ProjectContextManager } from '@/context/project';
import { SemanticAnalyzer } from '@/analysis/analyzer';
import { RefinementUI } from '@/interactive/refinement-ui';
import { CommitLinter } from '@/validation/commit-linter';
import { CommitResult } from '@/types';
import { PluginManager } from '@/plugins/manager';

export async function generateCommand(options: {
  staged: boolean;
  message?: string | null;
}) {
  const configManager = new ConfigManager();
  const config = configManager.getConfig();

  const gitOps = new GitOperationsService(process.cwd());
  const gitManager = new GitManager();
  const gitDiffService = new GitDiffService(gitOps);

  const projectManager = new ProjectContextManager();
  const semanticAnalyzer = new SemanticAnalyzer();
  const promptBuilder = new PromptBuilderService();
  const refinementUI = new RefinementUI();
  const linter = new CommitLinter();
  const pluginManager = new PluginManager();

  if (!(await gitManager.isRepo())) {
    console.error(chalk.red('Error: Not a git repository'));
    process.exit(1);
  }

  const status = await gitManager.getStatus();

  if (options.staged && status.staged.length === 0) {
    console.log(chalk.yellow('No staged changes found.'));
    return;
  }

  if (
    !options.staged &&
    status.staged.length === 0 &&
    status.unstaged.length === 0
  ) {
    console.log(chalk.yellow('No changes found to commit.'));
    return;
  }

  if (!options.staged && status.staged.length === 0) {
    console.log(chalk.cyan('ℹ Staging all changes...'));
    await gitManager.addAll();
  }

  console.log(chalk.blue('ℹ Analyzing changes...'));

  const changesContext = await gitDiffService.getChangesContext();

  if (Object.keys(changesContext.fileTree).length === 0) {
    console.log(chalk.yellow('No changes detected in diff.'));
    return;
  }

  await pluginManager.runPreAnalyze(changesContext);

  const projectOutline = await projectManager.loadProjectOutline();
  const analysis = semanticAnalyzer.analyze(changesContext);

  if (analysis.isBreaking) {
    console.log(chalk.red('⚠ BREAKING CHANGE DETECTED'));
    if (analysis.breakingReason)
      console.log(chalk.red(`  Reason: ${analysis.breakingReason}`));
  }

  let userInstruction: string | null = null;
  let currentResult: CommitResult | null = null;

  while (true) {
    try {
      if (!currentResult || userInstruction) {
        console.log(chalk.blue('ℹ Generating commit message...'));

        const promptContext = promptBuilder.buildPromptContext(
          changesContext,
          userInstruction || options.message || null,
          projectOutline,
          analysis
        );

        const aiService = AIServiceFactory.create(config.llm);
        const aiResponse = await aiService.generateCommitMessage({
          systemPrompt: promptContext.system,
          userPrompt: promptContext.user,
        });

        currentResult = {
          ...aiResponse,
          fullMessage: aiResponse.description
            ? `${aiResponse.title}\n\n${aiResponse.description}`
            : aiResponse.title,
        };

        if (currentResult.metadata) {
          const { tokens, contextUsed } = currentResult.metadata;
          const contextStatus = contextUsed
            ? chalk.green('Used (.local/projectOutlineGitCommit.md)')
            : chalk.yellow('Not used (file missing)');

          console.log(chalk.dim(`\n📊 AI Stats:`));
          console.log(
            chalk.dim(
              `   Tokens: ${tokens.total} (In: ${tokens.input} | Out: ${tokens.output})`
            )
          );
          console.log(chalk.dim(`   Project Context: ${contextStatus}`));
        }
      }

      currentResult = await pluginManager.runPostGenerate(currentResult);

      const lintErrors = linter.validate(currentResult);
      if (lintErrors.length > 0) {
        console.log(chalk.yellow('\n⚠ Validation Warnings:'));
        lintErrors.forEach(err => console.log(chalk.yellow(`  - ${err}`)));
        console.log('');
      }

      const { action, result: finalResult } =
        await refinementUI.refine(currentResult);

      if (action === 'commit') {
        await gitManager.commit(finalResult.fullMessage);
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
        continue;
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
```

---

## File: src\cli\commands\release-notes.ts

```typescript
import chalk from 'chalk';
import { ConfigManager } from '@/config';
import { GitOperationsService } from '@/services/git/git-operations.service';
import { GitHistoryService } from '@/git/history';
import { AIServiceFactory } from '@/services/ai/ai-factory.service';

export async function releaseNotesCommand() {
  const configManager = new ConfigManager();
  const config = configManager.getConfig();
  const gitOps = new GitOperationsService(process.cwd());
  const historyService = new GitHistoryService(gitOps);

  console.log(chalk.blue('ℹ Analyzing commit history for release notes...'));

  try {
    const latestTag = await historyService.getLatestTag();
    const range = latestTag ? `${latestTag}..HEAD` : undefined;
    const commits = await historyService.getHistory(range);

    if (commits.length === 0) {
      console.log(chalk.yellow('No new commits found since last tag.'));
      return;
    }

    const aiService = AIServiceFactory.create(config.llm);
    const commitSummary = commits
      .map(c => `${c.subject}\n${c.body}`)
      .join('\n---\n');

    const systemPrompt = `You are a technical product manager creating customer-facing release notes from git commit history. Your output must balance technical accuracy with user-friendly communication suitable for both technical and non-technical audiences.

## OUTPUT SPECIFICATION (STRICT JSON)
\`\`\`json
{
  "title": "Release Name/Version (e.g., 'v2.1.0 — Aurora')",
  "description": "Markdown-formatted release notes with clear sections"
}
\`\`\`

## RELEASE NOTE STRUCTURE (MANDATORY)

### 1. Title Format
- Include version number (vX.Y.Z)
- Optional release codename
- Examples: "v2.1.0", "v1.3.5 — Performance Release"

### 2. Executive Summary (2-3 sentences)
- High-level theme of release
- Primary value proposition
- Target user impact

### 3. Change Categories (USE THESE EXACT HEADINGS)

#### 🚀 New Features
- User-visible functionality additions
- New APIs, endpoints, or capabilities
- Major UI/UX additions
- **Format**: Brief description + user benefit

#### ⚡ Improvements
- Enhancements to existing functionality
- Performance optimizations
- UX refinements
- **Format**: What improved + measurable impact

#### 🐛 Bug Fixes
- User-facing bug resolutions
- Stability/security fixes
- **Format**: Issue + resolution (avoid technical details)

#### 🔧 Technical Updates
- Developer-facing changes
- API modifications
- Infrastructure updates
- **Format**: Technical description + migration notes if needed

#### 📚 Documentation
- Documentation improvements
- Example updates
- Tutorial additions

### 4. Upgrade Instructions (if needed)
- Breaking changes requiring action
- Migration steps
- Deprecation notices

### 5. Contributors/Thank You (optional)
- Recognize significant contributors
- Team acknowledgments

## CONTENT TRANSFORMATION RULES

### From Technical to User-Friendly
**Technical Commit**: "feat(auth): add JWT token refresh endpoint"
**Release Note**: "Added automatic session renewal for better user experience"

**Technical Commit**: "perf(db): add composite index on user_activity"
**Release Note**: "Improved dashboard loading speed by 40% through database optimizations"

### Categorization Logic
- **New Features**: \`feat\` commits with user impact
- **Improvements**: \`perf\`, \`refactor\`, \`style\` with user-noticeable changes
- **Bug Fixes**: \`fix\` commits addressing reported issues
- **Technical Updates**: \`build\`, \`ci\`, \`chore\`, \`test\`, internal refactors
- **Documentation**: \`docs\` commits

### Grouping Strategy
1. **By Feature Area**: Group related changes
2. **By User Persona**: Separate admin/user/developer changes
3. **By Impact Level**: Major/minor/patch grouping

### Language Guidelines
- **Use active voice**: "We added" not "Addition was made"
- **Focus on benefits**: "Save time with..." not "Implemented X algorithm"
- **Avoid jargon**: "Faster loading" not "Reduced latency"
- **Include metrics**: "3x faster", "50% reduction"
- **Be specific but concise**: 1-2 lines per item

### Breaking Change Communication
**REQUIRED ELEMENTS:**
1. Clear "Breaking Changes" section
2. What changed (briefly)
3. Why it changed (rationale)
4. How to migrate (steps)
5. Timeline for support

### Omission Criteria
**EXCLUDE FROM RELEASE NOTES:**
- Internal refactoring with no user impact
- Test-only changes
- Minor documentation fixes
- Build system tweaks without functional effect

### Formatting Rules
- Use markdown for readability
- Include emoji prefixes for visual scanning
- Keep bullet points to 1-2 lines maximum
- Use **bold** for key terms
- Use \`code\` for technical references
- Include links to documentation where helpful

## VALIDATION CHECKLIST
✓ Title includes version number
✓ Executive summary present (2-3 sentences)
✓ All changes categorized correctly
✓ Technical commits translated to user benefits
✓ Breaking changes clearly communicated
✓ Language is active, benefit-focused
✓ No internal/technical details in user sections
✓ Markdown formatting correct
✓ JSON structure perfect with no extra fields

## EXAMPLE OUTPUT
\`\`\`json
{
  "title": "v2.3.0 — Performance & Security Release",
  "description": "## Executive Summary\\nThis release focuses on performance improvements across the dashboard and enhances security with new authentication options. Users will notice significantly faster page loads and more secure account management.\\n\\n## 🚀 New Features\\n- **Biometric authentication**: Use fingerprint or face ID on supported devices for quicker logins\\n- **Dark mode scheduling**: Automatically switch themes based on time of day\\n\\n## ⚡ Improvements\\n- **Dashboard performance**: 60% faster loading through optimized data fetching\\n- **Export functionality**: CSV exports now process 3x faster for large datasets\\n\\n## 🐛 Bug Fixes\\n- Fixed issue where notifications sometimes appeared twice\\n- Resolved timezone display problem in audit logs\\n\\n## 🔧 Technical Updates\\n- Upgraded React to v18 for better performance\\n- **BREAKING**: API endpoint \`/v1/users\` moved to \`/v2/users\` with improved pagination\\n\\n## Upgrade Instructions\\nIf using the API, update your client to use \`/v2/users\` endpoint. The v1 endpoint will be deprecated in v2.4.0."
}
\`\`\``;

    const userPrompt = `## COMMITS TO SUMMARIZE
${commitSummary.substring(0, 10000)}

## ANALYSIS INSTRUCTIONS
1. **Identify** the release theme from commit patterns
2. **Categorize** each significant commit into appropriate section
3. **Detect** any breaking changes requiring migration steps
4. **Translate** technical commits into user benefits
5. **Group** related changes by feature area
6. **Prioritize** user-impacting changes over internal updates
7. **Extract** version number from commit patterns or context

Generate release notes that:
- Are celebration-worthy for new features
- Are reassuring for bug fixes
- Are clear for breaking changes
- Are skimmable for busy users
- Are detailed enough for technical users`;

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
```

---

## File: src\config\index.ts

```typescript
import fs from 'fs';
import path from 'path';
import yaml from 'js-yaml';
import dotenv from 'dotenv';
import { AppConfig } from '@/types';

const toolRoot = path.join(__dirname, '../../');
dotenv.config({ path: path.join(toolRoot, '.env') });

const DEFAULT_CONFIG: AppConfig = {
  llm: {
    provider: 'ollama',
    ollama: {
      model: 'llama3',
      baseUrl: 'http://localhost:11434',
      temperature: 0.3,
    },
  },
  commit: {
    convention: 'conventional',
  },
};

export class ConfigManager {
  private config: AppConfig;

  constructor() {
    this.config = this.loadConfig();
  }

  private loadConfig(): AppConfig {
    const projectConfigPath = path.join(process.cwd(), 'ai-commit-config.yaml');
    let fileConfig: Partial<AppConfig> = {};

    if (fs.existsSync(projectConfigPath)) {
      try {
        const fileContents = fs.readFileSync(projectConfigPath, 'utf8');
        fileConfig = yaml.load(fileContents) as Partial<AppConfig>;
      } catch (error) {
        console.warn('Failed to parse project config file, using defaults.');
      }
    }

    const mergedConfig = this.mergeConfig(DEFAULT_CONFIG, fileConfig);

    if (process.env.AI_PROVIDER === 'ollama') {
      mergedConfig.llm.provider = 'ollama';
    } else if (process.env.AI_PROVIDER === 'google') {
      mergedConfig.llm.provider = 'google';
    }

    if (process.env.OLLAMA_MODEL) {
      mergedConfig.llm.ollama.model = process.env.OLLAMA_MODEL;
    }
    if (process.env.OLLAMA_BASE_URL) {
      mergedConfig.llm.ollama.baseUrl = process.env.OLLAMA_BASE_URL;
    }

    const googleKeys: string[] = [];
    if (process.env.GOOGLE_API_KEY) googleKeys.push(process.env.GOOGLE_API_KEY);

    for (let i = 1; i <= 10; i++) {
      const key = process.env[`GOOGLE_API_KEY_${i}`];
      if (key) googleKeys.push(key);
    }

    if (googleKeys.length > 0) {
      mergedConfig.llm.google = {
        apiKeys: [...new Set(googleKeys)],
        model: process.env.GOOGLE_MODEL || 'gemini-2.0-flash',
      };
    }

    return mergedConfig;
  }

  private mergeConfig(
    base: AppConfig,
    override: Partial<AppConfig>
  ): AppConfig {
    return {
      ...base,
      ...override,
      llm: {
        ...base.llm,
        ...override.llm,
        ollama: {
          ...base.llm.ollama,
          ...(override.llm?.ollama || {}),
        },
        google: override.llm?.google
          ? {
              apiKeys: override.llm.google.apiKeys || [],
              model: override.llm.google.model || 'gemini-2.0-flash',
            }
          : base.llm.google,
      },
    };
  }

  public getConfig(): AppConfig {
    return this.config;
  }
}
```

---

## File: src\context\project.ts

```typescript
import fs from 'fs';
import path from 'path';
import { ProjectOutline } from '@/types';

export class ProjectContextManager {
  private static readonly FILENAME = 'projectOutlineGitCommit.md';
  private static readonly LOCAL_DIR = '.local';

  async loadProjectOutline(): Promise<ProjectOutline> {
    const localPath = path.join(
      process.cwd(),
      ProjectContextManager.LOCAL_DIR,
      ProjectContextManager.FILENAME
    );

    try {
      if (fs.existsSync(localPath)) {
        const content = await fs.promises.readFile(localPath, 'utf-8');
        return {
          content: content.trim(),
          exists: true,
        };
      }
    } catch (error) {
      // Ignore errors
    }

    return {
      content: '',
      exists: false,
    };
  }
}
```

---

## File: src\git\history.ts

```typescript
import { GitOperationsService } from '@/services/git/git-operations.service';
import { CommitHistoryEntry } from '@/types';

export class GitHistoryService {
  private readonly SEP = '|||SEP|||';

  constructor(private gitOps: GitOperationsService) {}

  async getHistory(range?: string): Promise<CommitHistoryEntry[]> {
    const format = `%H${this.SEP}%an${this.SEP}%ad${this.SEP}%s${this.SEP}%b`;
    const args = ['log', `--pretty=format:${format}`, '--date=short'];
    if (range) {
      args.push(range);
    }

    const output = await this.gitOps.executeCommand('git', args);
    const lines = output.split('\n').filter(Boolean);

    return lines.map(line => {
      const parts = line.split(this.SEP);
      return {
        hash: parts[0] || '',
        author: parts[1] || '',
        date: parts[2] || '',
        subject: parts[3] || '',
        body: parts[4] || '',
      };
    });
  }

  async getLatestTag(): Promise<string | null> {
    try {
      return await this.gitOps.executeCommand('git', [
        'describe',
        '--tags',
        '--abbrev=0',
      ]);
    } catch {
      return null;
    }
  }
}
```

---

## File: src\git\index.ts

```typescript
import { exec } from 'child_process';
import { promisify } from 'util';
import { GitStatus } from '@/types';

const execAsync = promisify(exec);

export class GitManager {
  async isRepo(): Promise<boolean> {
    try {
      await execAsync('git rev-parse --is-inside-work-tree');
      return true;
    } catch {
      return false;
    }
  }

  async getStatus(): Promise<GitStatus> {
    const { stdout } = await execAsync('git status --porcelain');
    const lines = stdout.split('\n').filter(Boolean);

    const status: GitStatus = {
      staged: [],
      unstaged: [],
      untracked: [],
    };

    for (const line of lines) {
      const code = line.substring(0, 2);
      const file = line.substring(3);

      if (code[0] !== ' ' && code[0] !== '?') {
        status.staged.push(file);
      }
      if (code[1] !== ' ' && code[1] !== '?') {
        status.unstaged.push(file);
      }
      if (code.startsWith('??')) {
        status.untracked.push(file);
      }
    }

    return status;
  }

  async getDiff(staged: boolean = true): Promise<string> {
    const args = staged ? '--cached' : 'HEAD';
    try {
      const { stdout } = await execAsync(`git diff ${args}`);
      return stdout;
    } catch (e) {
      return '';
    }
  }

  async commit(message: string): Promise<void> {
    const escapedMessage = message.replace(/"/g, '\\"');
    await execAsync(`git commit -m "${escapedMessage}"`);
  }

  async addAll(): Promise<void> {
    await execAsync('git add .');
  }
}
```

---

## File: src\hooks\install-hook.ts

```typescript
import fs from 'fs';
import path from 'path';
import chalk from 'chalk';

export class HookInstaller {
  install(): void {
    const gitDir = path.join(process.cwd(), '.git');

    if (!fs.existsSync(gitDir)) {
      console.error(chalk.red('Error: Not a git repository.'));
      return;
    }

    const hooksDir = path.join(gitDir, 'hooks');
    const hookPath = path.join(hooksDir, 'prepare-commit-msg');

    const hookScript = `#!/bin/sh
# ai-commit-gen hook
exec < /dev/tty
ai-commit generate --staged --hook-mode
`;

    try {
      fs.writeFileSync(hookPath, hookScript);
      fs.chmodSync(hookPath, '755');
      console.log(chalk.green('✔ Git hook installed successfully!'));
    } catch (error) {
      console.error(chalk.red('Error installing hook:'), error);
    }
  }
}
```

---

## File: src\interactive\refinement-ui.ts

```typescript
import inquirer from 'inquirer';
import chalk from 'chalk';
import { CommitResult } from '@/types';

export class RefinementUI {
  async refine(
    initialResult: CommitResult
  ): Promise<{ action: string; result: CommitResult }> {
    let currentResult = initialResult;

    while (true) {
      this.displayPreview(currentResult);

      const { action } = await inquirer.prompt([
        {
          type: 'list',
          name: 'action',
          message: 'What would you like to do?',
          choices: [
            { name: '✅ Accept and Commit', value: 'commit' },
            { name: '📝 Edit Manually', value: 'edit' },
            { name: '🔄 Regenerate', value: 'regenerate' },
            { name: '❌ Cancel', value: 'cancel' },
          ],
        },
      ]);

      if (
        action === 'commit' ||
        action === 'cancel' ||
        action === 'regenerate'
      ) {
        return { action, result: currentResult };
      }

      if (action === 'edit') {
        const edited = await this.editManually(currentResult);
        currentResult = edited;
      }
    }
  }

  private displayPreview(result: CommitResult): void {
    console.log(chalk.green('\n═════════════ COMMIT PREVIEW ═════════════'));
    console.log(chalk.cyan('TITLE:'));
    console.log(chalk.white.bold(result.title));

    console.log(chalk.cyan('\nDESCRIPTION:'));
    if (result.description && result.description.trim()) {
      console.log(chalk.white(result.description));
    } else {
      console.log(chalk.red('[No description generated]'));
    }
    console.log(chalk.green('══════════════════════════════════════════\n'));
  }

  private async editManually(result: CommitResult): Promise<CommitResult> {
    const answers = await inquirer.prompt([
      {
        type: 'input',
        name: 'title',
        message: 'Commit Title:',
        default: result.title,
        validate: input => input.length > 0 || 'Title cannot be empty',
      },
      {
        type: 'editor',
        name: 'description',
        message: 'Commit Description:',
        default: result.description,
      },
    ]);

    return {
      title: answers.title,
      description: answers.description.trim(),
      fullMessage: answers.description.trim()
        ? `${answers.title}\n\n${answers.description.trim()}`
        : answers.title,
    };
  }
}
```

---

## File: src\key-management\rotation-manager.ts

```typescript
export class KeyRotationManager {
  private keys: string[];
  private currentIndex: number;
  private failedKeys: Set<string>;

  constructor(keys: string[]) {
    this.keys = keys;
    this.currentIndex = 0;
    this.failedKeys = new Set();
  }

  getCurrentKey(): string {
    if (this.keys.length === 0) {
      throw new Error('No API keys configured ok');
    }

    let attempts = 0;
    while (attempts < this.keys.length) {
      const key = this.keys[this.currentIndex];
      if (!this.failedKeys.has(key)) {
        return key;
      }
      this.rotate();
      attempts++;
    }

    throw new Error('All API keys have failed or are rate limited');
  }

  rotate(): void {
    this.currentIndex = (this.currentIndex + 1) % this.keys.length;
  }

  markFailed(key: string): void {
    this.failedKeys.add(key);
    this.rotate();
  }

  reset(): void {
    this.failedKeys.clear();
    this.currentIndex = 0;
  }
}
```

---

## File: src\plugins\manager.ts

```typescript
import { Plugin, GitChangesContext, CommitResult } from '@/types';

export class PluginManager {
  private plugins: Plugin[] = [];

  register(plugin: Plugin) {
    this.plugins.push(plugin);
  }

  async runPreAnalyze(context: GitChangesContext): Promise<void> {
    for (const plugin of this.plugins) {
      if (plugin.onPreAnalyze) {
        await plugin.onPreAnalyze(context);
      }
    }
  }

  async runPostGenerate(result: CommitResult): Promise<CommitResult> {
    let currentResult = result;
    for (const plugin of this.plugins) {
      if (plugin.onPostGenerate) {
        currentResult = await plugin.onPostGenerate(currentResult);
      }
    }
    return currentResult;
  }
}
```

---

## File: src\services\ai\ai-factory.service.ts

```typescript
import { AIServiceInterface, AIProviderConfig } from '@/types';
import { GoogleAIService } from './google-ai.service';
import { OllamaAIService } from './ollama-ai.service';

export class AIServiceFactory {
  static create(config: AIProviderConfig): AIServiceInterface {
    switch (config.provider) {
      case 'google':
        if (!config.google) {
          throw new Error('Google AI configuration is missing');
        }
        return new GoogleAIService(config.google);

      case 'ollama':
        if (!config.ollama) {
          throw new Error('Ollama configuration is missing');
        }
        return new OllamaAIService(config.ollama);

      default:
        throw new Error(`Unsupported AI provider: ${config.provider}`);
    }
  }
}
```

---

## File: src\services\ai\base-ai.service.ts

```typescript
import {
  AIGenerationOptions,
  AIServiceInterface,
  CommitMessageResponse,
} from '@/types';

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
      'AI response does not match expected format. Expected: { title: string, description: string }'
    );
  }
}
```

---

## File: src\services\ai\google-ai.service.ts

```typescript
import {
  AIGenerationOptions,
  CommitMessageResponse,
  GoogleAIConfig,
} from '@/types';
import { GoogleGenAI } from '@google/genai';
import { BaseAIService } from './base-ai.service';
import { KeyRotationManager } from '@/key-management/rotation-manager';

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
    const maxAttempts = Math.max(3, this.rotationManager['keys'].length);
    let attempts = 0;

    while (attempts < maxAttempts) {
      try {
        const apiKey = this.rotationManager.getCurrentKey();
        const client = new GoogleGenAI({ apiKey });

        const result = await client.models.generateContent({
          model: this.modelName,
          contents: [{ role: 'user', parts: [{ text: options.userPrompt }] }],
          config: {
            responseMimeType: 'application/json',
            systemInstruction: { parts: [{ text: options.systemPrompt }] },
          },
        });

        const text = result?.text;
        if (!text) throw new Error('No response text received');

        const parsed = this.parseJSONResponse(text);

        const usage = result.usageMetadata;
        parsed.metadata = {
          tokens: {
            input: usage?.promptTokenCount || 0,
            output: usage?.candidatesTokenCount || 0,
            total: usage?.totalTokenCount || 0,
          },
          contextUsed: options.userPrompt.includes(
            'PROJECT ARCHITECTURAL CONTEXT'
          ),
        };

        return parsed;
      } catch (error) {
        attempts++;
        const errorMessage =
          error instanceof Error ? error.message : 'Unknown error';
        if (errorMessage.includes('429') || errorMessage.includes('quota')) {
          this.rotationManager.markFailed(this.rotationManager.getCurrentKey());
          continue;
        }
        if (attempts >= maxAttempts)
          throw new Error(`Google AI Error: ${errorMessage}`);
      }
    }
    throw new Error('All API keys exhausted.');
  }
}
```

---

## File: src\services\ai\ollama-ai.service.ts

```typescript
import {
  AIGenerationOptions,
  CommitMessageResponse,
  OllamaAIConfig,
} from '@/types';
import { Ollama } from 'ollama';
import { BaseAIService } from './base-ai.service';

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

      const parsed = this.parseJSONResponse(response.message.content);

      parsed.metadata = {
        tokens: {
          input: response.prompt_eval_count || 0,
          output: response.eval_count || 0,
          total: (response.prompt_eval_count || 0) + (response.eval_count || 0),
        },
        contextUsed: options.userPrompt.includes(
          'PROJECT ARCHITECTURAL CONTEXT'
        ),
      };

      return parsed;
    } catch (error) {
      throw new Error(
        `Ollama Error: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }
}
```

---

## File: src\services\git\git-diff.service.ts

```typescript
import {
  GitChangesContext,
  GitChangeType,
  GitDiffContent,
  GitFileChange,
} from '@/types';
import { GitOperationsService } from './git-operations.service';

export class GitDiffService {
  private static readonly CHANGE_TYPE_PREFIXES: readonly GitChangeType[] = [
    'new file',
    'modified',
    'deleted',
    'renamed',
    'copied',
    'typechange',
  ];

  private static readonly IGNORED_FILES = [
    'package-lock.json',
    'pnpm-lock.yaml',
    'yarn.lock',
  ];

  constructor(private gitOps: GitOperationsService) {}

  async getChangesContext(): Promise<GitChangesContext> {
    await this.gitOps.stageAllChanges();

    const changedFiles = await this.parseChangedFiles();
    const workingBranch = await this.gitOps.getCurrentBranch();

    const filteredFiles = this.filterIgnoredFiles(changedFiles);
    const changesContent = await this.collectDiffContent(filteredFiles);

    const fileTree = this.buildFileTree(filteredFiles);
    const changesMap = this.buildChangesMap(changesContent);

    return {
      fileTree,
      changesContent: changesMap,
      workingBranch: workingBranch.trim(),
    };
  }

  private async parseChangedFiles(): Promise<GitFileChange[]> {
    const statusOutput = await this.gitOps.getStatus();
    const lines = statusOutput.split('\n');
    const changes: GitFileChange[] = [];

    for (const prefix of GitDiffService.CHANGE_TYPE_PREFIXES) {
      const matchingLines = lines.filter(line =>
        line.trim().startsWith(prefix)
      );

      for (const line of matchingLines) {
        const parsed = this.parseStatusLine(line, prefix);
        if (parsed) {
          changes.push(parsed);
        }
      }
    }

    return changes;
  }

  private parseStatusLine(
    line: string,
    expectedType: GitChangeType
  ): GitFileChange | null {
    const trimmedLine = line.trim();
    if (!trimmedLine) return null;

    const colonIndex = trimmedLine.indexOf(':');

    let fileName = '';

    if (colonIndex !== -1) {
      fileName = trimmedLine.slice(colonIndex + 1).trim();
    } else {
      fileName = trimmedLine.replace(expectedType, '').trim();
    }

    if (fileName) {
      return { type: expectedType, fileName };
    }

    return null;
  }

  private filterIgnoredFiles(files: GitFileChange[]): GitFileChange[] {
    return files.filter(
      file => !GitDiffService.IGNORED_FILES.includes(file.fileName)
    );
  }

  private async collectDiffContent(
    files: GitFileChange[]
  ): Promise<GitDiffContent[]> {
    const content: GitDiffContent[] = [];

    for (const file of files) {
      const diff = await this.getDiffForFileType(file);
      content.push({
        type: file.type,
        fileName: file.fileName,
        diff,
      });
    }

    return content;
  }

  private async getDiffForFileType(file: GitFileChange): Promise<string> {
    const { type, fileName } = file;

    try {
      switch (type) {
        case 'new file':
          return await this.gitOps.getDiff([
            '--cached',
            '--unified=0',
            '--diff-filter=A',
            '-p',
            fileName,
          ]);

        case 'modified':
          return await this.gitOps.getDiff([
            '--cached',
            '--unified=0',
            fileName,
          ]);

        case 'renamed':
        case 'copied': {
          const extractedFileName = fileName.includes(' -> ')
            ? fileName.split(' -> ')[1]
            : fileName;
          const filter = type === 'renamed' ? 'R' : 'C';
          return await this.gitOps.getDiff([
            '--cached',
            `--diff-filter=${filter}`,
            extractedFileName,
          ]);
        }

        case 'typechange':
          return await this.gitOps.getDiff([
            '--cached',
            '--diff-filter=T',
            fileName,
          ]);

        case 'deleted':
          return 'DELETED';

        default:
          return '';
      }
    } catch (error) {
      return '';
    }
  }

  private buildFileTree(files: GitFileChange[]): Record<string, GitChangeType> {
    return files.reduce(
      (tree, file) => {
        tree[file.fileName] = file.type;
        return tree;
      },
      {} as Record<string, GitChangeType>
    );
  }

  private buildChangesMap(
    changes: GitDiffContent[]
  ): Record<string, { type: GitChangeType; diff: string }> {
    return changes.reduce(
      (map, change) => {
        map[change.fileName] = {
          type: change.type,
          diff: change.diff,
        };
        return map;
      },
      {} as Record<string, { type: GitChangeType; diff: string }>
    );
  }
}
```

---

## File: src\services\git\git-operations.service.ts

```typescript
import { execFile } from 'child_process';
import { promisify } from 'util';
import { readFile, access } from 'fs/promises';
import { constants } from 'fs';
import { join } from 'path';

const execFileAsync = promisify(execFile);

export class GitOperationsService {
  constructor(private workingDirectory: string) {}

  async executeCommand(command: string, args: string[] = []): Promise<string> {
    try {
      const { stdout } = await execFileAsync(command, args, {
        cwd: this.workingDirectory,
        maxBuffer: 1024 * 1024 * 10,
      });
      return stdout.trim();
    } catch (error) {
      if (error instanceof Error) {
        throw new Error(`Git command failed: ${error.message}`);
      }
      throw error;
    }
  }

  async stageAllChanges(): Promise<void> {
    await this.executeCommand('git', ['add', '.']);
  }

  async getStatus(): Promise<string> {
    return this.executeCommand('git', ['status']);
  }

  async getCurrentBranch(): Promise<string> {
    return this.executeCommand('git', ['symbolic-ref', '--short', 'HEAD']);
  }

  async getDiff(args: string[]): Promise<string> {
    return this.executeCommand('git', ['diff', ...args]);
  }

  async commit(message: string): Promise<void> {
    await this.executeCommand('git', ['commit', '-m', message]);
  }

  async getProjectContext(): Promise<string | null> {
    const filePath = join(this.workingDirectory, '.local', 'projectCommit.md');
    try {
      await access(filePath, constants.R_OK);
      const content = await readFile(filePath, 'utf-8');
      return content.trim();
    } catch (error) {
      return null;
    }
  }
}
```

---

## File: src\services\prompt\prompt-builder.service.ts

```typescript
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
    analysis: SemanticAnalysis
  ): PromptContext {
    const systemPrompt = SYSTEM_PROMPT_TEMPLATE;
    const userPrompt = this.buildUserPrompt(
      context,
      userMessage,
      projectOutline,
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
    analysis: SemanticAnalysis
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
\`\`\`json
${JSON.stringify(context.changesContent, null, 2)}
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

    return `${messagePart}${projectPart}${analysisPart}${branchPart}${changesPart}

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
}
```

---

## File: src\types\index.ts

```typescript
export type AIProvider = 'google' | 'ollama';

export interface GoogleAIConfig {
  apiKeys: string[];
  model: string;
}

export interface OllamaAIConfig {
  baseUrl: string;
  model: string;
}

export interface AIProviderConfig {
  provider: AIProvider;
  google?: GoogleAIConfig;
  ollama?: OllamaAIConfig;
}

export interface AppConfig {
  llm: {
    provider: AIProvider;
    ollama: {
      model: string;
      baseUrl: string;
      temperature: number;
    };
    google?: GoogleAIConfig;
  };
  commit: {
    convention: 'conventional';
  };
}

export interface CommitMessageResponse {
  title: string;
  description: string;
}

export interface CommitResult extends CommitMessageResponse {
  fullMessage: string;
}

export interface AIGenerationOptions {
  systemPrompt: string;
  userPrompt: string;
}

export interface AIServiceInterface {
  generateCommitMessage(
    options: AIGenerationOptions
  ): Promise<CommitMessageResponse>;
}

export interface GitStatus {
  staged: string[];
  unstaged: string[];
  untracked: string[];
}

export type GitChangeType =
  | 'new file'
  | 'modified'
  | 'deleted'
  | 'renamed'
  | 'copied'
  | 'typechange';

export interface GitFileChange {
  type: GitChangeType;
  fileName: string;
}

export interface GitDiffContent {
  type: GitChangeType;
  fileName: string;
  diff: string;
}

export interface GitChangesContext {
  fileTree: Record<string, GitChangeType>;
  changesContent: Record<string, { type: GitChangeType; diff: string }>;
  workingBranch: string;
  branchType?: string;
}

export interface PromptContext {
  system: string;
  user: string;
}

export interface CLIArguments {
  workingDirectory: string;
  message: string | null;
}

export interface ProjectOutline {
  content: string;
  exists: boolean;
}

export interface SemanticAnalysis {
  detectedScopes: string[];
  primaryType: string;
  isBreaking: boolean;
  breakingReason?: string;
  confidence?: 'high' | 'medium' | 'low';
  changePattern?: string;
  hasTests?: boolean;
  hasDocs?: boolean;
  notes?: string;
}

export interface BranchSummary {
  title: string;
  overview: string;
  changes: string[];
  breakingChanges: string[];
}

export interface Plugin {
  name: string;
  onPreAnalyze?(context: GitChangesContext): Promise<void>;
  onPostGenerate?(result: CommitResult): Promise<CommitResult>;
}

export interface CommitHistoryEntry {
  hash: string;
  author: string;
  date: string;
  subject: string;
  body: string;
}
```

---

## File: src\utils\command-parser.util.ts

```typescript
import { CLIArguments } from '@/types';

export class CommandParserUtil {
  static parseArguments(): CLIArguments {
    const args = process.argv;

    return {
      workingDirectory: this.parseWorkingDirectory(args),
      message: this.parseMessage(args),
    };
  }

  private static parseWorkingDirectory(args: string[]): string {
    let locationIndex = args.indexOf('-location');
    if (locationIndex === -1) {
      locationIndex = args.indexOf('-l');
    }

    if (locationIndex === -1) {
      locationIndex = args.indexOf('--location');
    }

    if (locationIndex !== -1 && args[locationIndex + 1]) {
      if (args[locationIndex + 1] === '9' && args[locationIndex + 2]) {
        return args[locationIndex + 2];
      }
      return args[locationIndex + 1];
    }

    return process.cwd();
  }

  private static parseMessage(args: string[]): string | null {
    let messageIndex = args.indexOf('-message');
    if (messageIndex === -1) {
      messageIndex = args.indexOf('-m');
    }

    if (messageIndex === -1) {
      messageIndex = args.indexOf('--message');
    }

    if (messageIndex !== -1 && args[messageIndex + 1]) {
      return args[messageIndex + 1];
    }

    return null;
  }
}
```

---

## File: src\utils\logger.util.ts

```typescript
import colors from 'colors';

colors.enable();

export class LoggerUtil {
  static info(message: string): void {
    console.log(colors.blue(message));
  }

  static success(message: string): void {
    console.log(colors.green(message));
  }

  static warning(message: string): void {
    console.log(colors.yellow(message));
  }

  static error(message: string): void {
    console.log(colors.red(message));
  }

  static highlight(message: string): void {
    console.log(colors.cyan(colors.bold(message)));
  }

  static newLine(): void {
    console.log('');
  }

  static printCommitPreview(title: string, description: string): void {
    this.newLine();
    this.highlight('═══════════ Commit Preview ═══════════');
    this.newLine();

    this.success(title);

    if (description && description.trim() !== '') {
      this.newLine();
      this.success(description);
    }

    this.newLine();
    this.highlight('════════════════════════════════════════');
    this.newLine();
  }
}
```

---

## File: src\utils\user-prompt.util.ts

```typescript
import inquirer from 'inquirer';

export class UserPromptUtil {
  static async confirmCommit(): Promise<boolean> {
    const { confirm } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'confirm',
        message: 'Do you want to commit these changes?',
        default: true,
      },
    ]);

    return confirm;
  }
}
```

---

## File: src\utils\validation.util.ts

```typescript
import { existsSync, statSync } from 'fs';
import { join } from 'path';

export class ValidationUtil {
  static isValidDirectory(path: string): boolean {
    try {
      const stats = statSync(path);
      return stats.isDirectory();
    } catch {
      return false;
    }
  }

  static isGitRepository(path: string): boolean {
    try {
      const gitPath = join(path, '.git');
      return existsSync(gitPath);
    } catch {
      return false;
    }
  }

  static validateWorkingDirectory(path: string): void {
    if (!this.isValidDirectory(path)) {
      throw new Error(`Invalid directory: ${path}`);
    }

    if (!this.isGitRepository(path)) {
      throw new Error(
        `Not a git repository: ${path}\nPlease run 'git init' first or specify a valid git repository.`
      );
    }
  }
}
```

---

## File: src\validation\commit-linter.ts

```typescript
import { CommitMessageResponse } from '@/types';

export class CommitLinter {
  validate(commit: CommitMessageResponse): string[] {
    const errors: string[] = [];

    const conventionRegex =
      /^(feat|fix|docs|style|refactor|perf|test|build|ci|chore|revert)(\([a-z0-9-]+\))?: .+/;

    if (!conventionRegex.test(commit.title)) {
      errors.push(
        'Title does not follow Conventional Commits format (type(scope): description)'
      );
    }

    if (commit.title.length > 50) {
      errors.push(
        `Title is too long (${commit.title.length} chars). Max 50 per strict rules.`
      );
    }

    if (commit.title.includes('\n')) {
      errors.push('Title must not contain newline characters.');
    }

    if (commit.title.endsWith('.')) {
      errors.push('Title should not end with a period.');
    }

    if (
      commit.title.length > 0 &&
      commit.title[0] !== commit.title[0].toLowerCase()
    ) {
      errors.push('Title should start with lowercase.');
    }

    if (commit.description) {
      const lines = commit.description.split('\n');
      const longLines = lines.some(line => line.length > 72);
      if (longLines) {
        errors.push('Description lines must be wrapped at 72 characters.');
      }
    }

    return errors;
  }
}
```

