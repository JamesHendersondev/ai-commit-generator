import chalk from 'chalk';
import { ConfigManagerAdapter } from '@/adapters/outbound/ConfigManagerAdapter';
import { ChildProcessGitAdapter } from '@/adapters/outbound/ChildProcessGitAdapter';
import { GitHistoryService } from '@/application/services/GitHistoryService';
import { AIAdapterFactory } from '@/adapters/outbound/AIAdapterFactory';

export async function releaseNotesCommand() {
  const configRepo = new ConfigManagerAdapter();
  const config = configRepo.getConfig();
  const gitRepo = new ChildProcessGitAdapter(process.cwd());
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

    const aiService = AIAdapterFactory.create(config.llm);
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

