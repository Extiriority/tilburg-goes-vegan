import { defineConfig } from 'vitest/config';
import { fileURLToPath } from 'node:url';
export default defineConfig({ resolve: { alias: { '$app/environment': fileURLToPath(new URL('./tests/app-environment.ts', import.meta.url)), $lib: fileURLToPath(new URL('./src/lib', import.meta.url)) } }, test: { include: ['tests/**/*.test.ts'], maxWorkers: 2, testTimeout: 30000, hookTimeout: 30000 } });
