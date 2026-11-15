import { describe, expect, it } from 'vitest';
import { redactSecrets } from '../src/core/redact.js';

describe('redactSecrets', () => {
  it('should redact Google API keys', () => {
    const input = 'const key = "AIzaSyD-fakeKey1234567890abcdefABCDEF1";';
    const { redactedText, secretsCount } = redactSecrets(input);
    expect(secretsCount).toBe(1);
    expect(redactedText).toContain('[REDACTED_GOOGLE_API_KEY]');
    expect(redactedText).not.toContain('AIzaSyD');
  });

  it('should redact GitHub Personal Access Tokens', () => {
    const input = 'GITHUB_TOKEN=ghp_0123456789abcdefghijklmnopqrstuvwxyzAB';
    const { redactedText, secretsCount } = redactSecrets(input);
    expect(secretsCount).toBe(1);
    expect(redactedText).toContain('[REDACTED_GITHUB_TOKEN]');
    expect(redactedText).not.toContain('ghp_');
  });

  it('should redact private key blocks', () => {
    const input = [
      '-----BEGIN RSA PRIVATE KEY-----',
      'MIIEowIBAAKCAQEA0fakePrivateKeyBytesHere...',
      '-----END RSA PRIVATE KEY-----',
    ].join('\n');
    const { redactedText, secretsCount } = redactSecrets(input);
    expect(secretsCount).toBe(1);
    expect(redactedText).toBe('[REDACTED_PRIVATE_KEY]');
  });

  it('should leave normal code unmodified', () => {
    const input = 'export function add(a: number, b: number) { return a + b; }';
    const { redactedText, secretsCount } = redactSecrets(input);
    expect(secretsCount).toBe(0);
    expect(redactedText).toBe(input);
  });
});
