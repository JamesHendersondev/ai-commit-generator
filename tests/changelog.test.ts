import { describe, expect, it } from 'vitest';

describe('Changelog Categorization', () => {
  it('correctly categorizes commits into standard types', () => {
    const subjects = [
      'feat(auth): add login',
      'fix(ui): resolve layout overflow',
      'docs: update README',
      'chore: bump dependencies',
      'random commit message without convention',
    ];

    const categories: Record<string, string[]> = {
      feat: [],
      fix: [],
      docs: [],
      chore: [],
      other: [],
    };

    for (const s of subjects) {
      const match = s.match(/^([a-z]+)(\([a-z0-9-]+\))?:/);
      const type = match && categories[match[1] ?? ''] ? (match[1] as string) : 'other';
      categories[type]?.push(s);
    }

    expect(categories.feat?.length).toBe(1);
    expect(categories.fix?.length).toBe(1);
    expect(categories.docs?.length).toBe(1);
    expect(categories.chore?.length).toBe(1);
    expect(categories.other?.length).toBe(1);
  });
});
