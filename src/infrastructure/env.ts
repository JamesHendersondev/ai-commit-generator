import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const loadEnvironment = (): void => {
  const candidates = [
    // 1. Tool root directory when bundled in dist/ (e.g. ai-commit-generator/.env)
    path.resolve(__dirname, '..', '.env'),

    // 2. Tool root directory when running via tsx in dev (src/infrastructure/ -> root)
    path.resolve(__dirname, '..', '..', '.env'),

    // 3. User custom dir if set in shell
    ...(process.env.AICOMMIT_DIR ? [path.join(process.env.AICOMMIT_DIR, '.env')] : []),

    // 4. Global home config
    path.join(os.homedir(), '.ai-commit.env'),

    // 5. Current working project directory (only as a fallback)
    path.join(process.cwd(), '.env'),
  ];

  for (const p of candidates) {
    if (fs.existsSync(p)) {
      dotenv.config({ path: p });
    }
  }
};
