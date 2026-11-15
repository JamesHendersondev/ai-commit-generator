import { describe, expect, it } from 'vitest';
import { buildCommitSystemPrompt, buildCommitUserPrompt } from '../src/core/prompts.js';

describe('Prompts module', () => {
  it('builds system prompt containing Conventional Commit rules', () => {
    const system = buildCommitSystemPrompt('');
    expect(system).toContain('Conventional Commit');
    expect(system).toContain('untrusted DATA');
  });

  it('appends auto-detected project rules to system prompt', () => {
    const system = buildCommitSystemPrompt('### commitlint.config.js\nheader-max-length: 72');
    expect(system).toContain('header-max-length: 72');
  });

  it('prioritizes user hints in user prompt', () => {
    const userPrompt = buildCommitUserPrompt({
      diff: 'diff content here',
      branch: 'feat/login',
      recentCommits: '',
      projectRules: '',
      userHint: 'fixing race condition on login',
    });
    expect(userPrompt).toContain('## 0. USER HINT (HIGHEST INTENT PRIORITY)');
    expect(userPrompt).toContain('fixing race condition on login');
    expect(userPrompt).toContain('feat/login');
  });
});
