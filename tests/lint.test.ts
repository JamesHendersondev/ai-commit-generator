import { describe, expect, it } from 'vitest';
import { autofixCommit, lintCommit, wrapDescription } from '../src/core/lint.js';

describe('Commit Linter & Formatter', () => {
  it('validates correct commit titles', () => {
    const errors = lintCommit({
      type: 'feat',
      scope: 'auth',
      subject: 'add login endpoint',
      body: 'Implement secure login.',
    });
    expect(errors).toEqual([]);
  });

  it('flags titles exceeding 50 characters', () => {
    const errors = lintCommit({
      type: 'feat',
      scope: 'authentication',
      subject: 'implement extremely long password reset verification flow',
      body: '',
    });
    expect(errors.some((e) => e.includes('50 characters'))).toBe(true);
  });

  it('flags titles ending with a period', () => {
    const errors = lintCommit({
      type: 'fix',
      subject: 'resolve crash.',
      body: '',
    });
    expect(errors.some((e) => e.includes('period'))).toBe(true);
  });

  it('wraps long description paragraphs at 72 characters', () => {
    const longText =
      'This is an extremely long sentence that should be automatically word-wrapped by our description formatter when it exceeds seventy-two characters in length.';
    const wrapped = wrapDescription(longText, 72);
    const lines = wrapped.split('\n');
    for (const line of lines) {
      expect(line.length).toBeLessThanOrEqual(72);
    }
  });

  it('autofixes casing and punctuation', () => {
    const fixed = autofixCommit({
      type: 'feat',
      subject: 'Add Feature.',
      body: 'Some description.',
    });
    expect(fixed.subject).toBe('add Feature');
  });
});
