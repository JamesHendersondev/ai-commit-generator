import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: ['src/cli.ts'],
  format: 'esm',
  target: 'node22',
  clean: true,
  outputOptions: {
    banner: '#!/usr/bin/env node',
  },
});
