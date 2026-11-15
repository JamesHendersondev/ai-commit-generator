import { cancel, intro, note, outro } from '@clack/prompts';
import pc from 'picocolors';
import { assembleDiffContext } from '../core/context.js';
import { autofixCommit, lintCommit } from '../core/lint.js';
import { CommitOutputSchema } from '../core/schemas.js';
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
}

export const commitCommand = async (options: CommitCommandOptions): Promise<void> => {
  const git = new GitClient(process.cwd());

  if (!(await git.isRepo())) {
    console.error(pc.red('Error: Not a git repository. Run "git init" first.'));
    process.exit(1);
  }

  if (options.all) {
    await git.stageAll();
  }

  const stagedFiles = await git.getStagedFiles();
  if (stagedFiles.length === 0) {
    console.log(pc.yellow('No staged changes found. Stage files with "git add" or use --all.'));
    process.exit(0);
  }
};
