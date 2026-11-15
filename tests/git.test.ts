import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execa } from 'execa';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { GitClient } from '../src/infrastructure/git.js';

describe('GitClient integration', () => {
  let tempDir: string;
  let git: GitClient;

  beforeEach(async () => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ai-commit-test-'));
    await execa('git', ['init'], { cwd: tempDir });
    await execa('git', ['config', 'user.name', 'Test User'], { cwd: tempDir });
    await execa('git', ['config', 'user.email', 'test@example.com'], { cwd: tempDir });
    git = new GitClient(tempDir);
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('verifies Git repository presence', async () => {
    expect(await git.isRepo()).toBe(true);
  });

  it('detects staged files and returns structured status objects', async () => {
    const testFile = path.join(tempDir, 'sample.ts');
    fs.writeFileSync(testFile, 'export const value = 42;\n');

    const untracked = await git.getUntrackedFiles();
    expect(untracked).toContain('sample.ts');

    await git.stageFiles(['sample.ts']);
    const staged = await git.getStagedFiles();
    expect(staged.length).toBe(1);
    expect(staged[0]?.path).toBe('sample.ts');
    expect(staged[0]?.statusCode).toBe('A');

    const diff = await git.getStagedDiff();
    expect(diff).toContain('+export const value = 42;');
  });

  it('commits staged files successfully using standard input', async () => {
    const testFile = path.join(tempDir, 'feature.ts');
    fs.writeFileSync(testFile, 'export function run() {}\n');
    await git.stageFiles(['feature.ts']);

    await git.commit('feat(core): add feature module\n\nInitial implementation for testing.');

    const history = await git.getHistory();
    expect(history.length).toBe(1);
    expect(history[0]?.subject).toBe('feat(core): add feature module');
    expect(history[0]?.body).toBe('Initial implementation for testing.');
  });
});
