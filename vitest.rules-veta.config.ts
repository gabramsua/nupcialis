import { defineConfig } from 'vitest/config';

/**
 * Batería de reglas de Veta contra su propio emulador (puerto 8081). Se lanza
 * con `npm run test:rules:veta`, que lo arranca y lo para.
 */
export default defineConfig({
  test: {
    name: 'rules-veta',
    include: ['tests/veta-rules/**/*.spec.ts'],
    environment: 'node',
    globals: true,
    testTimeout: 20_000,
    hookTimeout: 60_000,
    fileParallelism: false,
  },
});
