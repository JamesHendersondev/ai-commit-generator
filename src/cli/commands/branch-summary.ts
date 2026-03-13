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
    const currentBranch = await analyzer.getCurrentBranch();
    const diff = await analyzer.getBranchDiff(targetBranch);
    const commits = await analyzer.getCommitsInBranch(targetBranch);
    const recentMerges = await analyzer.getRecentMerges(targetBranch, 5);

    if (!diff.trim()) {
      console.log(
        chalk.yellow(
          `No differences found between current branch and ${targetBranch}.`
        )
      );
      return;
    }

    console.log(chalk.blue('ℹ Generating Pull Request summary...'));

    const aiService = AIServiceFactory.create(config.llm);

    const systemPrompt = `You are an expert software engineer analyzing git commits and diffs to produce a highly concise, technically accurate PR summary in strict JSON format.

## STRATEGIC PRIORITY: INTENT OVER VOLUME
The "Type" and "Title" must reflect the primary intent of the CURRENT BRANCH name, even if the diff is dominated by merged-in refactors or dependencies.
- If the branch is feat/..., the type should be feat.
- If the diff contains a large refactor that was merged into a feature branch, describe the refactor in "Key Changes", but keep the Title and Type focused on the Feature.

## OUTPUT FORMAT
\`\`\`json
{
  "title": "Concise PR Title (max 80 chars)",
  "description": "Short, punchy PR description with sections (markdown)",
  "type": "feat|fix|refactor|docs|style|perf|test|build|ci|chore",
  "breaking": true|false,
  "scope": ["module1", "module2"],
  "ticket_refs": ["#123", "PROJ-456"]
}
\`\`\`

## TITLE RULES
- Max 80 chars, format: [Type]: Brief description
- The Type must align with the branch intent. If the branch is feat/control-plane, do not title it refactor: just because a refactor was merged in.

## DESCRIPTION STRUCTURE & CONDITIONAL SECTIONS
Create markdown with the following sections.
CRITICAL RULE: IF A SECTION HAS NO RELEVANT DATA, OMIT THE SECTION ENTIRELY. Do NOT write "None". Just leave the heading out.

### 1. Overview (Always included)
- Maximum 2 short sentences.
- State the primary business/technical value.

### 2. Key Changes (Always included)
- 3-5 concise bullet points.
- Group by feature/module, NOT by file.
- DO NOT use long file paths.
- Keep descriptions to a single line per bullet.

### 3. Testing (ONLY if tests are in the diff)
- Mention specific test files/suites added or modified.
- DO NOT hallucinate manual testing. If tests aren't in the diff, omit this section completely.

### 4. Reviewer Notes (ONLY if necessary)
- Security implications, breaking changes, or complex logic requiring careful review.
- Omit if this is a standard, straightforward PR.

### 5. Dependencies & Infra (ONLY if package files/configs changed)
- List new/removed packages, DB migrations, or infra changes.
- Omit completely if no package.json, go.mod, etc. were touched.

## CONCISENESS DIRECTIVES (STRICT)
- Shorter is better.
- Focus on WHAT changed and WHY, not the line-by-line HOW.
- Never repeat yourself.

## TYPE DETERMINATION
Analyze all commits collectively; choose based on primary user impact and branch intent.

## VALIDATION CHECKLIST
✓ Title ≤ 80 chars
✓ Empty sections are COMPLETELY REMOVED
✓ No long file paths in text
✓ Bullet points are 1 line max
✓ Valid JSON, no markdown errors`;

    const userPrompt = `## CONTEXT
- Current Branch: ${currentBranch}
- Target Branch: ${targetBranch}

## TARGET BRANCH CONTEXT
To give you context on what you are merging into, here are the recent merges in the target branch:
${recentMerges ? recentMerges : 'No recent merges found.'}

## COMMIT HISTORY TO SUMMARIZE
Analyze these commits to understand the evolution of changes in the CURRENT branch:
${commits}

## DIFF ANALYSIS
Focus on these key areas of the diff between the current branch and '${targetBranch}':
${diff.substring(0, 8000)}

## ANALYSIS INSTRUCTIONS
1. Look at the Current Branch Name (${currentBranch}) to determine the primary PR type.
2. If the commit history shows a mix of feature work and large refactors, prioritize the feature work for the PR Title and Type.
3. Summarize the merged refactors as a bullet point in "Key Changes", but do not let them define the PR's identity.
4. Synthesize commits into a highly concise narrative.
5. Omit any sections that do not have concrete evidence in the diff.
6. Extract all issue/ticket references.
7. Determine appropriate type based on collective impact and branch intent.

Generate PR summary following ALL formatting rules in strict JSON.`;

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
