import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import dotenv from 'dotenv';

export const loadEnvironment = (): void => {
  const candidates = [path.join(process.cwd(), '.env'), path.join(os.homedir(), '.ai-commit.env')];

  for (const p of candidates) {
    if (fs.existsSync(p)) {
      dotenv.config({ path: p });
    }
  }
};
