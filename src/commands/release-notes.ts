import pc from 'picocolors';
import { ReleaseNotesOutputSchema } from '../core/schemas.js';
import { GOOGLE_SUMMARY_MODELS, generateStructured } from '../infrastructure/ai.js';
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

  const spinner = createSpinner();
  spinner.start(`Generating release notes (${range ?? 'HEAD'})...`);

  const modelChain = options.model ? [options.model] : GOOGLE_SUMMARY_MODELS;

  const response = await generateStructured({
    systemPrompt:
      'You are a Senior Technical Product Manager writing customer-facing release notes. Focus on user value.',
    userPrompt: `Commits in Release:\n${commitsSummary}`,
    schema: ReleaseNotesOutputSchema,
    modelChain,
    ...(options.provider ? { provider: options.provider } : {}),
  });

  spinner.stop();

  printGenerationStats(response);

  console.log();
  console.log(pc.bold(pc.green(`═══════════ ${response.data.title} ═══════════`)));
  console.log(response.data.executiveSummary);
  console.log();
  if (response.data.features.length > 0) {
    console.log(pc.cyan('🚀 New Features:'));
    for (const f of response.data.features) console.log(`  - ${f}`);
  }
  if (response.data.fixes.length > 0) {
    console.log(pc.yellow('🐛 Bug Fixes:'));
    for (const f of response.data.fixes) console.log(`  - ${f}`);
  }
  console.log(pc.bold(pc.green('═══════════════════════════════════════════════════')));
  console.log();
};
