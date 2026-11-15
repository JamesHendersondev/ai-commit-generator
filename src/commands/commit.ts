import pc from 'picocolors';
import { assembleDiffContext } from '../core/context.js';
import { autofixCommit, formatCommitTitle } from '../core/lint.js';
import { type CommitOutput, CommitOutputSchema } from '../core/schemas.js';
import { COMMIT_MODEL_CHAIN, generateStructured } from '../infrastructure/ai.js';
import { GitClient } from '../infrastructure/git.js';
import {
  askAcceptOrRefine,
  askManualEdit,
  askRegenerationInstruction,
  createSpinner,
  printCommitPreview,
  printGenerationStats,
} from '../ui/prompts.js';

export interface CommitCommandOptions {
  all?: boolean;
  message?: string;
  dryRun?: boolean;
  json?: boolean;
  provider?: 'google' | 'ollama';
  model?: string;
}

const VALID_TYPES = [
  'feat',
  'fix',
  'docs',
  'style',
  'refactor',
  'perf',
  'test',
  'build',
  'ci',
  'chore',
  'revert',
] as const;

type CommitType = (typeof VALID_TYPES)[number];

const isCommitType = (val: string): val is CommitType => {
  return VALID_TYPES.includes(val as CommitType);
};

export const commitCommand = async (options: CommitCommandOptions): Promise<void> => {
  const git = new GitClient(process.cwd());

  if (!(await git.isRepo())) {
    console.error(pc.red('Error: Not a git repository. Run "git init" first.'));
    process.exit(1);
  }

  if (options.all) await git.stageAll();
  const stagedFiles = await git.getStagedFiles();
  if (stagedFiles.length === 0) {
    console.log(pc.yellow('No staged changes found.'));
    process.exit(0);
  }

  const context = await assembleDiffContext(git);
  const branch = await git.getBranch();
  const recentCommits = await git.getRecentCommits(5);
  const initialTreeHash = await git.getWriteTree();

  let userHint = options.message;
  let commitData: CommitOutput | null = null;
  const modelChain = options.model ? [options.model] : COMMIT_MODEL_CHAIN;

  while (!commitData) {
    const genSpinner = createSpinner();
    genSpinner.start('Generating Conventional Commit...');
    try {
      const response = await generateStructured({
        systemPrompt:
          'You are a deterministic Git Conventional Commit generator. Return a JSON object with "title" (<= 50 chars) and "description" (plain text body).',
        userPrompt: `Branch: ${branch}\nRecent:\n${recentCommits}\nHint: ${userHint ?? 'None'}\n\nDiff:\n${context.diff}`,
        schema: CommitOutputSchema,
        modelChain,
        ...(options.provider ? { provider: options.provider } : {}),
      });
      genSpinner.stop();

      printGenerationStats(response);
      commitData = autofixCommit(response.data);
    } catch (err: unknown) {
      genSpinner.stop();
      throw err;
    }
  }

  if (!commitData) {
    throw new Error('Failed to produce commit message.');
  }

  while (true) {
    const title = formatCommitTitle(commitData);
    const bodyText = commitData.body || commitData.description || '';
    const fullMessage = bodyText ? `${title}\n\n${bodyText}` : title;

    if (options.json) {
      console.log(JSON.stringify({ title, description: bodyText }));
      return;
    }

    printCommitPreview(title, bodyText);

    const action = await askAcceptOrRefine();

    if (action === 'commit') {
      const currentTreeHash = await git.getWriteTree();
      if (currentTreeHash !== initialTreeHash) {
        console.error(
          pc.red('Error: Staged index changed while generating commit. Aborting for safety.'),
        );
        process.exit(1);
      }

      if (options.dryRun) {
        console.log(pc.yellow('Dry run mode: Commit skipped.'));
        return;
      }

      await git.commit(fullMessage);
      console.log(pc.green('✔ Changes committed successfully!'));
      return;
    }

    if (action === 'cancel') {
      console.log(pc.yellow('Commit cancelled.'));
      process.exit(0);
    }

    if (action === 'edit') {
      const edited = await askManualEdit(title, bodyText);
      const parts = edited.title.split(':');
      const prefix = parts[0]?.trim() ?? 'chore';
      const subject = parts.slice(1).join(':').trim() || edited.title;
      const scopeMatch = prefix.match(/^([a-z]+)\(([a-z0-9-]+)\)$/);

      const rawType = scopeMatch ? scopeMatch[1] : prefix;
      const validCommitType: CommitType = isCommitType(rawType ?? '')
        ? (rawType as CommitType)
        : 'chore';
      const scope = scopeMatch?.[2];

      commitData = autofixCommit({
        title: edited.title,
        type: validCommitType,
        ...(scope ? { scope } : {}),
        subject,
        body: edited.body,
      });
      continue;
    }

    if (action === 'regenerate') {
      userHint = await askRegenerationInstruction();
      const genSpinner = createSpinner();
      genSpinner.start('Regenerating commit message...');
      const response = await generateStructured({
        systemPrompt:
          'You are a deterministic Git Conventional Commit generator. Return a JSON object with "title" and "description".',
        userPrompt: `Branch: ${branch}\nHint: ${userHint}\n\nDiff:\n${context.diff}`,
        schema: CommitOutputSchema,
        modelChain,
        ...(options.provider ? { provider: options.provider } : {}),
      });
      genSpinner.stop();

      printGenerationStats(response);
      commitData = autofixCommit(response.data);
    }
  }
};
