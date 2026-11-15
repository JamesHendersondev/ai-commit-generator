import pc from 'picocolors';
import { ReleaseNotesOutputSchema } from '../core/schemas.js';
import { generateStructured, SUMMARY_MODEL_CHAIN } from '../infrastructure/ai.js';
import { GitClient } from '../infrastructure/git.js';
import { createSpinner, printGenerationStats } from '../ui/prompts.js';

export interface ReleaseNotesOptions {
  from?: string;
  to?: string;
  provider?: 'google' | 'ollama';
  model?: string;
}

export const releaseNotesCommand = async (options: ReleaseNotesOptions): Promise<void> => {
  const git = new GitClient(process.cwd());
  if (!(await git.isRepo())) {
    console.error(pc.red('Error: Not a git repository.'));
    process.exit(1);
  }

  const fromTag = options.from ?? (await git.getLatestTag());
  const toRef = options.to ?? 'HEAD';
  const range = fromTag ? `${fromTag}..${toRef}` : undefined;

  const history = await git.getHistory(range);
  if (history.length === 0) {
    console.log(pc.yellow('No commits found in range for release notes.'));
    return;
  }

  const commitsSummary = history.map((h) => `${h.subject}\n${h.body}`).join('\n---\n');

  const systemPrompt = [
    'You are a Senior Technical Product Manager writing customer-facing release notes. Focus on user value.',
    'Return exactly one valid JSON object matching this exact schema:',
    '{',
    '  "title": "vX.Y.Z - Short Theme Title",',
    '  "executiveSummary": "2-3 sentences summarizing the release impact",',
    '  "features": ["User-facing new feature 1"],',
    '  "improvements": ["Performance or UX improvement 1"],',
    '  "fixes": ["Bug fix 1"],',
    '  "technicalUpdates": ["Internal or tooling update 1"]',
    '}',
  ].join('\n');

  const userPrompt = `Release Range: ${range ?? 'HEAD'}\n\nCommits in Release:\n${commitsSummary}`;
  const totalChars = systemPrompt.length + userPrompt.length;

  const spinner = createSpinner();
  spinner.start(
    `Generating release notes (${range ?? 'HEAD'}, context: ${totalChars.toLocaleString()} chars)...`,
  );

  const modelChain = options.model ? [options.model] : SUMMARY_MODEL_CHAIN;

  const response = await generateStructured({
    systemPrompt,
    userPrompt,
    schema: ReleaseNotesOutputSchema,
    modelChain,
    ...(options.provider ? { provider: options.provider } : {}),
    onProgress: (u) => {
      if (u.status === 'trying') {
        spinner.message(
          `[${u.model} | Key #${u.keyIndex + 1}/${u.totalKeys}] Generating release notes (${totalChars.toLocaleString()} chars)...`,
        );
      } else if (u.status === 'failed') {
        spinner.message(
          `[${u.model} | Key #${u.keyIndex + 1}/${u.totalKeys}] failed. Switching...`,
        );
      }
    },
  });

  spinner.stop();

  printGenerationStats(response);

  console.log();
  console.log(pc.bold(pc.green(`═══════════ ${response.data.title} ═══════════`)));
  console.log(response.data.executiveSummary);

  if (response.data.features.length > 0) {
    console.log();
    console.log(pc.cyan('## 🚀 New Features'));
    for (const f of response.data.features) console.log(`- ${f}`);
  }
  if (response.data.improvements.length > 0) {
    console.log();
    console.log(pc.blue('## ⚡ Improvements'));
    for (const i of response.data.improvements) console.log(`- ${i}`);
  }
  if (response.data.fixes.length > 0) {
    console.log();
    console.log(pc.yellow('## 🐛 Bug Fixes'));
    for (const f of response.data.fixes) console.log(`- ${f}`);
  }
  if (response.data.technicalUpdates.length > 0) {
    console.log();
    console.log(pc.dim('## 🔧 Technical Updates'));
    for (const t of response.data.technicalUpdates) console.log(`- ${t}`);
  }

  console.log(pc.bold(pc.green('═══════════════════════════════════════════════════')));
  console.log();
};
