import { describe, expect, it } from 'vitest';
import {
  analyzeChangeSet,
  buildAssetOmittedEntry,
  isAssetFile,
  isLockFile,
} from '../src/core/context.js';

describe('context utilities', () => {
  it('correctly identifies asset and binary file extensions', () => {
    expect(isAssetFile('public/logo.png')).toBe(true);
    expect(isAssetFile('src/icons/arrow.svg')).toBe(true);
    expect(isAssetFile('fonts/clash.woff2')).toBe(true);
    expect(isAssetFile('src/index.ts')).toBe(false);
  });

  it('correctly identifies dependency lockfiles', () => {
    expect(isLockFile('pnpm-lock.yaml')).toBe(true);
    expect(isLockFile('package-lock.json')).toBe(true);
    expect(isLockFile('src/package.json')).toBe(false);
  });

  it('builds clear asset omission headers without emitting file contents', () => {
    const entry = buildAssetOmittedEntry('public/banner.png', 'modified');
    expect(entry).toContain('diff --git a/public/banner.png b/public/banner.png');
    expect(entry).toContain('[ASSET/BINARY: public/banner.png (modified, .png)');
  });

  it('analyzes module scopes and infers dominant commit types', () => {
    const files = ['src/auth/login.ts', 'src/auth/session.ts', 'src/auth/login.test.ts'];
    const summary = analyzeChangeSet(files);
    expect(summary.filesChanged).toBe(3);
    expect(summary.scopes).toEqual(['auth']);
    expect(summary.hasTests).toBe(true);
    expect(summary.hasDocs).toBe(false);
  });

  it('defaults to test type when only test files are touched', () => {
    const files = ['tests/unit/login.test.ts', 'src/auth/login.spec.ts'];
    const summary = analyzeChangeSet(files);
    expect(summary.primaryTypeGuess).toBe('test');
  });
});
