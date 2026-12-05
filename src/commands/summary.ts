import pc from 'picocolors';
import { assembleBranchDiffContext } from '../core/context.js';
import { SummaryOutputSchema } from '../core/schemas.js';
import { generateStructured, SUMMARY_MODEL_CHAIN } from '../infrastructure/ai.js';
import { GitClient } from '../infrastructure/git.js';
import { createSpinner, printGenerationStats } from '../ui/prompts.js';

export interface SummaryCommandOptions {
  target?: string;
  json?: boolean;
  provider?: 'google' | 'ollama';
  model?: string;
  prompt?: boolean; // <--- ADD THIS
}

export const summaryCommand = async (options: SummaryCommandOptions): Promise<void> => {
  const git = new GitClient(process.cwd());
  if (!(await git.isRepo())) {
    console.error(pc.red('Error: Not a git repository.'));
    process.exit(1);
  }

  const target = options.target ?? 'main';
  const branch = await git.getBranch();

  const { diff, truncated } = await assembleBranchDiffContext(git, target);
  const commits = await git.commitsAgainst(target);

  if (!diff.trim()) {
    console.log(pc.yellow(`No differences found between ${branch} and ${target}.`));
    return;
  }

  // Self-contained schema example so web AI models know exact JSON format:
  const schemaExample = JSON.stringify(
    {
      title: 'string (max 80 chars)',
      overview: 'string',
      keyChanges: ['string'],
      testing: 'string (optional)',
      reviewerNotes: 'string (optional)',
      type: 'feat | fix | docs | style | refactor | perf | test | build | ci | chore | revert',
      breaking: false,
      scopes: ['string'],
      ticketRefs: ['string'],
    },
    null,
    2,
  );

  const systemPrompt = [
    'You are an Expert Staff Software Engineer writing concise, evidence-based Pull Request summaries.',
    'Output valid JSON matching this schema:',
    schemaExample,
  ].join('\n');

  const userPrompt = `Source Branch: ${branch}\nTarget Branch: ${target}\nCommits:\n${commits}\n\nDiff:\n${diff}`;

  // If prompt flag is active, print and exit without making an API call:
  if (options.prompt) {
    console.log('=== SYSTEM PROMPT ===');
    console.log(systemPrompt);
    console.log('\n==================================================\n');
    console.log('=== USER PROMPT ===');
    console.log(userPrompt);
    return;
  }

  const totalChars = systemPrompt.length + userPrompt.length;
  const spinner = createSpinner();
  spinner.start(
    `Summarizing ${branch} -> ${target} (context: ${totalChars.toLocaleString()} chars${truncated ? ', truncated' : ''})...`,
  );

  const modelChain = options.model ? [options.model] : SUMMARY_MODEL_CHAIN;

  const response = await generateStructured({
    systemPrompt,
    userPrompt,
    schema: SummaryOutputSchema,
    modelChain,
    ...(options.provider ? { provider: options.provider } : {}),
    onProgress: (u) => {
      if (u.status === 'trying') {
        spinner.message(
          `[${u.model} | Key #${u.keyIndex + 1}/${u.totalKeys}] Summarizing ${branch} -> ${target} (${totalChars.toLocaleString()} chars)...`,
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

  if (options.json) {
    console.log(JSON.stringify(response.data));
    return;
  }

  console.log();
  console.log(pc.green(pc.bold('═══════════ PR Summary ═══════════')));
  console.log(pc.bold(response.data.title));
  console.log();
  console.log(pc.bold('## Overview'));
  console.log(response.data.overview);
  console.log();
  console.log(pc.bold('## Key Changes'));
  for (const change of response.data.keyChanges) {
    console.log(`- ${change}`);
  }
  if (response.data.testing) {
    console.log();
    console.log(pc.bold('## Testing'));
    console.log(response.data.testing);
  }
  if (response.data.reviewerNotes) {
    console.log();
    console.log(pc.bold('## Reviewer Notes'));
    console.log(response.data.reviewerNotes);
  }
  if (response.data.breaking) {
    console.log();
    console.log(pc.red(pc.bold('⚠ BREAKING CHANGES DETECTED')));
  }
  console.log(pc.green(pc.bold('══════════════════════════════════')));
  console.log();
};
