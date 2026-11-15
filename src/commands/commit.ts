import pc from 'picocolors';
import { assembleDiffContext } from '../core/context.js';
import { autofixCommit } from '../core/lint.js';
import { type CommitOutput, CommitOutputSchema } from '../core/schemas.js';
import { generateStructured } from '../infrastructure/ai.js';
import { GitClient } from '../infrastructure/git.js';
import {
  askAcceptOrRefine,
  askManualEdit,
  askRegenerationInstruction,
  createSpinner,
  printCommitPreview,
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
  const modelChain = options.model ? [options.model] : undefined;

  while (!commitData) {
    const genSpinner = createSpinner();
    genSpinner.start('Generating Conventional Commit...');
    try {
      const response = await generateStructured({
        systemPrompt:
          'You are a deterministic Conventional Commit generator. Output valid JSON matching the schema.',
        userPrompt: `Branch: ${branch}\nRecent: ${recentCommits}\nHint: ${userHint ?? 'None'}\n\nDiff:\n${context.diff}`,
        schema: CommitOutputSchema,
        ...(options.provider ? { provider: options.provider } : {}),
        ...(modelChain ? { modelChain } : {}),
      });
      genSpinner.stop();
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
    const title = commitData.scope
      ? `${commitData.type}(${commitData.scope}): ${commitData.subject}`
      : `${commitData.type}: ${commitData.subject}`;
    const fullMessage = commitData.body ? `${title}\n\n${commitData.body}` : title;

    if (options.json) {
      console.log(JSON.stringify({ title, description: commitData.body }));
      return;
    }

    printCommitPreview(title, commitData.body);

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
      const edited = await askManualEdit(title, commitData.body);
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
        systemPrompt: 'You are a deterministic Conventional Commit generator.',
        userPrompt: `Branch: ${branch}\nHint: ${userHint}\n\nDiff:\n${context.diff}`,
        schema: CommitOutputSchema,
        ...(options.provider ? { provider: options.provider } : {}),
        ...(modelChain ? { modelChain } : {}),
      });
      genSpinner.stop();
      commitData = autofixCommit(response.data);
    }
  }
};
