import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { loadProjectRules } from '../src/core/rules.js';

describe('loadProjectRules', () => {
  it('detects commitlint configuration files in working directory', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rules-test-'));
    fs.writeFileSync(
      path.join(tempDir, 'commitlint.config.js'),
      'module.exports = { extends: ["@commitlint/config-conventional"] };',
    );

    const rules = loadProjectRules(tempDir);
    expect(rules).toContain('commitlint.config.js');
    expect(rules).toContain('@commitlint/config-conventional');

    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('returns empty string if no rule configs exist', () => {
    const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'rules-empty-'));
    expect(loadProjectRules(tempDir)).toBe('');
    fs.rmSync(tempDir, { recursive: true, force: true });
  });
});
