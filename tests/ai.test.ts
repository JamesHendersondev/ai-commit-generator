import { describe, expect, it } from 'vitest';
import { CommitOutputSchema } from '../src/core/schemas.js';
import { tryParseAndValidateJson } from '../src/infrastructure/ai.js';

describe('AI Output Parsing and Validation', () => {
  it('parses raw JSON strings matching Zod schemas', () => {
    const raw = JSON.stringify({
      type: 'feat',
      scope: 'cli',
      subject: 'add ollama provider support',
      body: 'Integrate native local Ollama client via standard HTTP endpoint.',
    });
    const parsed = tryParseAndValidateJson(raw, CommitOutputSchema);
    expect(parsed?.type).toBe('feat');
    expect(parsed?.scope).toBe('cli');
    expect(parsed?.subject).toBe('add ollama provider support');
  });

  it('strips markdown code blocks before parsing', () => {
    const raw = '```json\n{"type":"fix","subject":"resolve race condition in auth","body":""}\n```';
    const parsed = tryParseAndValidateJson(raw, CommitOutputSchema);
    expect(parsed?.type).toBe('fix');
    expect(parsed?.subject).toBe('resolve race condition in auth');
  });

  it('rejects payloads that violate schema rules', () => {
    const raw = '{"type":"invalid_type_name","subject":"broken"}';
    const parsed = tryParseAndValidateJson(raw, CommitOutputSchema);
    expect(parsed).toBeNull();
  });
});
