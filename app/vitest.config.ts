import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    // Component tests (*.test.tsx) run in happy-dom; everything else stays in node.
    environmentMatchGlobs: [['src/**/*.test.tsx', 'happy-dom']],
    include: ['src/**/*.test.{ts,tsx}'],
    setupFiles: ['./src/test/setup.ts'],
  },
})
