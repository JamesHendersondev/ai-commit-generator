import { describe, expect, it } from 'vitest';
import { CommitOutputSchema, SummaryOutputSchema } from '../src/core/schemas.js';

describe('Zod Schemas', () => {
  it('validates correct Conventional Commit objects', () => {
    const valid = {
      type: 'feat',
      scope: 'auth',
      subject: 'implement magic link login',
      body: 'Allows passwordless authentication using timed tokens.',
    };
    expect(CommitOutputSchema.parse(valid)).toEqual(valid);
  });

  it('rejects invalid commit types', () => {
    const invalid = {
      type: 'random-type',
      subject: 'do something',
      body: '',
    };
    expect(() => CommitOutputSchema.parse(invalid)).toThrow();
  });

  it('validates PR Summary objects', () => {
    const summary = {
      title: 'feat: add user authentication',
      overview: 'Introduces auth routes and session handling.',
      keyChanges: ['Add login endpoint', 'Add session cookie verification'],
      type: 'feat',
      breaking: false,
      scopes: ['auth', 'api'],
      ticketRefs: ['#102'],
    };
    expect(SummaryOutputSchema.parse(summary)).toEqual(summary);
  });
});
