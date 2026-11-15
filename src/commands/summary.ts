import pc from 'picocolors';
import { SummaryOutputSchema } from '../core/schemas.js';
import { GOOGLE_SUMMARY_MODELS, generateStructured } from '../infrastructure/ai.js';
import { GitClient } from '../infrastructure/git.js';
import { createSpinner, printGenerationStats } from '../ui/prompts.js';

export interface SummaryCommandOptions {
  target?: string;
  json?: boolean;
  provider?: 'google' | 'ollama';
  model?: string;
}

export const summaryCommand = async (options: SummaryCommandOptions): Promise<void> => {
  const git = new GitClient(process.cwd());
  if (!(await git.isRepo())) {
    console.error(pc.red('Error: Not a git repository.'));
    process.exit(1);
  }

  const target = options.target ?? 'main';
  const branch = await git.getBranch();
  const diff = await git.diffAgainst(target);
  const commits = await git.commitsAgainst(target);

  if (!diff.trim()) {
    console.log(pc.yellow(`No differences found between ${branch} and ${target}.`));
    return;
  }

  const spinner = createSpinner();
  spinner.start(`Generating PR summary comparing ${branch} -> ${target}...`);

  const modelChain = options.model ? [options.model] : GOOGLE_SUMMARY_MODELS;

  const response = await generateStructured({
    systemPrompt:
      'You are an Expert Staff Software Engineer writing concise, evidence-based Pull Request summaries.',
    userPrompt: `Source Branch: ${branch}\nTarget Branch: ${target}\nCommits:\n${commits}\n\nDiff:\n${diff}`,
    schema: SummaryOutputSchema,
    modelChain,
    ...(options.provider ? { provider: options.provider } : {}),
    onProgress: (u) =>
      spinner.message(`[${u.model} | Key #${u.keyIndex + 1}/${u.totalKeys}] Analyzing...`),
  });

  spinner.stop();

  printGenerationStats(response);

  if (options.json) {
    console.log(JSON.stringify(response.data));
    return;
  }

  console.log();
  console.log(pc.green(pc.bold(`## ${response.data.title}`)));
  console.log();
  console.log(pc.bold('### Overview'));
  console.log(response.data.overview);
  console.log();
  console.log(pc.bold('### Key Changes'));
  for (const change of response.data.keyChanges) {
    console.log(`- ${change}`);
  }
  if (response.data.breaking) {
    console.log();
    console.log(pc.red(pc.bold('⚠ BREAKING CHANGES DETECTED')));
  }
  console.log();
};
