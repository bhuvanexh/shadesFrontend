import { defineConfig } from 'vitest/config';

// Pure-helper tests only (AGENT_RULES §6). UI is checked manually.
export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.{js,jsx}', 'scripts/**/*.test.mjs'],
  },
});
