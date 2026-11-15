import { confirm, select, text } from '@clack/prompts';
import { spinner } from '@clack/prompts';
import pc from 'picocolors';

export const createSpinner = () => {
  return spinner();
};

export const printCommitPreview = (title: string, description?: string): void => {
  console.log();
  console.log(pc.cyan(pc.bold('═══════════ Commit Preview ═══════════')));
  console.log(pc.green(title));
  if (description?.trim()) {
    console.log();
    console.log(pc.white(description));
  }
  console.log(pc.cyan(pc.bold('══════════════════════════════════════')));
  console.log();
};

export type RefineAction = 'commit' | 'edit' | 'regenerate' | 'cancel';

export const askAcceptOrRefine = async (): Promise<RefineAction> => {
  const action = await select({
    message: 'What would you like to do?',
    options: [
      { value: 'commit', label: '✅ Accept and Commit' },
      { value: 'edit', label: '📝 Edit Manually' },
      { value: 'regenerate', label: '🔄 Regenerate' },
      { value: 'cancel', label: '❌ Cancel' },
    ],
  });

  if (typeof action === 'symbol' || !action) return 'cancel';
  return action as RefineAction;
};

export const askManualEdit = async (
  initialTitle: string,
  initialBody: string,
): Promise<{ title: string; body: string }> => {
  const title = await text({
    message: 'Commit Title:',
    initialValue: initialTitle,
    validate: (val) => (val.trim() ? undefined : 'Title cannot be empty'),
  });

  const body = await text({
    message: 'Commit Description (body):',
    initialValue: initialBody,
  });

  return {
    title: typeof title === 'string' ? title.trim() : initialTitle,
    body: typeof body === 'string' ? body.trim() : initialBody,
  };
};

export const askRegenerationInstruction = async (): Promise<string> => {
  const instruction = await text({
    message: 'Enter additional instructions for regeneration (optional):',
  });
  return typeof instruction === 'string' ? instruction.trim() : '';
};
