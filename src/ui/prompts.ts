import { select, spinner, text } from '@clack/prompts';
import pc from 'picocolors';
import type { TokenUsage } from '../infrastructure/ai.js';

export const createSpinner = () => {
  if (!process.stdout.isTTY) {
    return {
      start: (msg?: string) => {
        if (msg) console.error(pc.cyan(`⏳ ${msg}`));
      },
      message: (_msg?: string) => {},
      stop: (msg?: string) => {
        if (msg) console.error(pc.green(`✔ ${msg}`));
      },
    };
  }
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

export const printGenerationStats = (result: {
  model: string;
  keyIndex: number;
  totalKeys: number;
  tokens?: TokenUsage;
  contextLength: number;
}): void => {
  const keyInfo =
    result.totalKeys > 1 ? ` (key #${result.keyIndex + 1} of ${result.totalKeys})` : '';
  console.log(pc.dim(`  Generated via ${pc.bold(result.model)}${keyInfo}`));

  if (result.tokens) {
    const p = result.tokens.promptTokens.toLocaleString();
    const c = result.tokens.completionTokens.toLocaleString();
    const t = result.tokens.totalTokens.toLocaleString();
    const chars = result.contextLength.toLocaleString();
    console.log(
      pc.dim(
        `  Context: ${p} tokens (${chars} chars) | Completion: ${c} tokens | Total: ${t} tokens`,
      ),
    );
  } else {
    const chars = result.contextLength.toLocaleString();
    const estTokens = Math.round(result.contextLength / 4).toLocaleString();
    console.log(pc.dim(`  Context length: ${chars} chars (~${estTokens} tokens estimated)`));
  }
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
    validate: (val) => (val?.trim() ? undefined : 'Title cannot be empty'),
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
