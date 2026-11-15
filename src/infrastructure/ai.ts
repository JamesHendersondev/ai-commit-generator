import { GoogleGenAI } from '@google/genai';
import type { z } from 'zod';

export interface ModelAttemptUpdate {
  model: string;
  keyIndex: number;
  totalKeys: number;
  status: 'trying' | 'failed';
  error?: string;
}

export interface GenerateStructuredOptions<T extends z.ZodType> {
  systemPrompt: string;
  userPrompt: string;
  schema: T;
  modelChain?: readonly string[];
  onProgress?: (update: ModelAttemptUpdate) => void;
}

export interface TokenUsage {
  promptTokens: number;
  candidatesTokens: number;
  totalTokens: number;
}

export interface StructuredResult<T> {
  data: z.infer<T>;
  raw: string;
  model: string;
  keyIndex: number;
  totalKeys: number;
  tokens?: TokenUsage;
  contextLength: number;
}

export const getGoogleApiKeys = (): string[] => {
  const keys = new Set<string>();
  const primary = process.env.GOOGLE_API_KEY;
  if (primary) keys.add(primary);

  for (let i = 1; i <= 20; i += 1) {
    const k = process.env[`GOOGLE_API_KEY_${i}`];
    if (k) keys.add(k);
  }

  return [...keys];
};

export const DEFAULT_MODEL_CHAIN: readonly string[] = [
  'gemini-2.5-flash',
  'gemini-flash-latest',
  'gemini-flash-lite-latest',
];

export const tryParseAndValidateJson = <T extends z.ZodType>(
  text: string,
  schema: T,
): z.infer<T> | null => {
  const clean = text
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/, '')
    .replace(/```\s*$/, '');

  const parseAndCheck = (rawStr: string): z.infer<T> | null => {
    try {
      const obj = JSON.parse(rawStr);
      const parsed = schema.safeParse(obj);
      if (parsed.success) return parsed.data;
    } catch {
      // JSON parse failed
    }
    return null;
  };

  const direct = parseAndCheck(clean);
  if (direct) return direct;

  const m = clean.match(/\{[\s\S]*\}/);
  if (m?.[0]) {
    const nested = parseAndCheck(m[0]);
    if (nested) return nested;
  }

  return null;
};

export const generateStructured = async <T extends z.ZodType>(
  options: GenerateStructuredOptions<T>,
): Promise<StructuredResult<T>> => {
  const keys = getGoogleApiKeys();
  if (keys.length === 0) {
    throw new Error('No GOOGLE_API_KEY configured in environment (.env).');
  }

  const contextLength = (options.systemPrompt || '').length + (options.userPrompt || '').length;
  let lastError = '';
  const chain = options.modelChain ?? DEFAULT_MODEL_CHAIN;

  for (const model of chain) {
    for (let i = 0; i < keys.length; i += 1) {
      const apiKey = keys[i] ?? '';

      options.onProgress?.({
        model,
        keyIndex: i,
        totalKeys: keys.length,
        status: 'trying',
      });

      const client = new GoogleGenAI({ apiKey });

      try {
        const res = await client.models.generateContent({
          model,
          contents: options.userPrompt,
          config: {
            systemInstruction: options.systemPrompt,
            responseMimeType: 'application/json',
            temperature: 0.2,
          },
        });

        const text = (res as { text?: string }).text ?? '';
        const validatedData = tryParseAndValidateJson(text, options.schema);
        if (!validatedData) {
          throw new Error('Model returned output that failed Zod schema validation');
        }

        let tokens: TokenUsage | undefined;
        const meta = (
          res as {
            usageMetadata?: {
              promptTokenCount?: number;
              candidatesTokenCount?: number;
              totalTokenCount?: number;
            };
          }
        ).usageMetadata;

        if (meta) {
          tokens = {
            promptTokens: meta.promptTokenCount ?? 0,
            candidatesTokens: meta.candidatesTokenCount ?? 0,
            totalTokens: meta.totalTokenCount ?? 0,
          };
        }

        return {
          data: validatedData,
          raw: text,
          model,
          keyIndex: i,
          totalKeys: keys.length,
          ...(tokens ? { tokens } : {}),
          contextLength,
        };
      } catch (err: unknown) {
        lastError = err instanceof Error ? err.message : String(err);
        options.onProgress?.({
          model,
          keyIndex: i,
          totalKeys: keys.length,
          status: 'failed',
          error: lastError,
        });
      }
    }
  }

  throw new Error(
    `All models + keys failed in chain [${chain.join(', ')}]. Last error: ${lastError}`,
  );
};
