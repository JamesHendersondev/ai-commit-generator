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
  modelChain?: readonly string[] | undefined;
  provider?: 'google' | 'ollama' | undefined;
  ollamaBaseUrl?: string | undefined;
  onProgress?: ((update: ModelAttemptUpdate) => void) | undefined;
}

export interface TokenUsage {
  promptTokens: number;
  completionTokens: number;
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

  for (let i = 1; i < 100; i += 1) {
    const k = process.env[`GOOGLE_API_KEY_${i}`];
    if (k) keys.add(k);
  }

  return [...keys];
};

export const COMMIT_MODEL_CHAIN: readonly string[] = [
  'gemini-flash-lite-latest',
  'gemini-2.5-flash-lite',
  'gemini-3.1-flash-lite-preview',
  'gemini-3.1-flash-lite',
  'gemini-3.5-flash-lite',
];

export const SUMMARY_MODEL_CHAIN: readonly string[] = [
  'gemini-2.5-flash',
  'gemini-3.5-flash',
  'gemini-3.6-flash',
];

export const GOOGLE_COMMIT_MODELS = COMMIT_MODEL_CHAIN;
export const GOOGLE_SUMMARY_MODELS = SUMMARY_MODEL_CHAIN;

export const checkOllamaStatus = async (
  baseUrl = process.env.OLLAMA_BASE_URL ?? 'http://localhost:11434',
): Promise<{ online: boolean; models: string[] }> => {
  try {
    const res = await fetch(`${baseUrl}/api/tags`, { method: 'GET' });
    if (!res.ok) return { online: false, models: [] };
    const data = (await res.json()) as { models?: Array<{ name: string }> };
    const models = data.models?.map((m) => m.name) ?? [];
    return { online: true, models };
  } catch {
    return { online: false, models: [] };
  }
};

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
    } catch {}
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

export const generateOllamaStructured = async <T extends z.ZodType>(
  options: GenerateStructuredOptions<T>,
): Promise<StructuredResult<T>> => {
  const baseUrl = options.ollamaBaseUrl ?? process.env.OLLAMA_BASE_URL ?? 'http://localhost:11434';
  const modelName =
    options.modelChain?.[0] ??
    process.env.OLLAMA_MODEL ??
    process.env.OLLAMA_COMMIT_MODEL ??
    'llama3';
  const contextLength = (options.systemPrompt || '').length + (options.userPrompt || '').length;

  options.onProgress?.({
    model: modelName,
    keyIndex: 0,
    totalKeys: 1,
    status: 'trying',
  });

  try {
    const res = await fetch(`${baseUrl}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: modelName,
        messages: [
          { role: 'system', content: options.systemPrompt },
          { role: 'user', content: options.userPrompt },
        ],
        stream: false,
        format: 'json',
      }),
    });

    if (!res.ok) {
      throw new Error(`Ollama request failed with HTTP ${res.status}: ${res.statusText}`);
    }

    const json = (await res.json()) as { message?: { content?: string } };
    const rawText = json.message?.content ?? '';

    const validatedData = tryParseAndValidateJson(rawText, options.schema);
    if (!validatedData) {
      throw new Error(`Ollama model '${modelName}' returned non-conforming JSON.`);
    }

    return {
      data: validatedData,
      raw: rawText,
      model: `ollama:${modelName}`,
      keyIndex: 0,
      totalKeys: 1,
      contextLength,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    options.onProgress?.({
      model: modelName,
      keyIndex: 0,
      totalKeys: 1,
      status: 'failed',
      error: message,
    });
    throw new Error(`Ollama generation failed: ${message}`);
  }
};

export const generateStructured = async <T extends z.ZodType>(
  options: GenerateStructuredOptions<T>,
): Promise<StructuredResult<T>> => {
  const configuredProvider = process.env.AI_PROVIDER?.toLowerCase();
  const provider = options.provider ?? (configuredProvider === 'google' ? 'google' : 'ollama');

  if (provider === 'ollama') {
    return generateOllamaStructured(options);
  }

  const keys = getGoogleApiKeys();
  if (keys.length === 0) {
    throw new Error('Google Gemini selected, but no GOOGLE_API_KEY was found in .env.');
  }

  const contextLength = (options.systemPrompt || '').length + (options.userPrompt || '').length;
  let lastError = '';
  const chain = options.modelChain ?? COMMIT_MODEL_CHAIN;

  for (const model of chain) {
    for (let i = 0; i < keys.length; i += 1) {
      const apiKey = keys[i] ?? '';

      options.onProgress?.({
        model,
        keyIndex: i,
        totalKeys: keys.length,
        status: 'trying',
      });

      const client = new GoogleGenAI({
        apiKey,
        apiVersion: 'v1beta',
      });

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
          throw new Error('Model returned output that failed schema validation');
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
            completionTokens: meta.candidatesTokenCount ?? 0,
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

        if (
          lastError.includes('404') ||
          lastError.includes('NOT_FOUND') ||
          lastError.includes('400') ||
          lastError.includes('INVALID_ARGUMENT') ||
          lastError.includes('schema validation')
        ) {
          break;
        }
      }
    }
  }

  throw new Error(
    `All models + keys failed in chain [${chain.join(', ')}]. Last error: ${lastError}`,
  );
};
