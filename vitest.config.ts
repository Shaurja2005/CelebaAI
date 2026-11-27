import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    include: [
      'tests/unit/**/*.test.ts',
      'tests/components/**/*.test.tsx',
      'tests/integration/**/*.test.ts',
      'tests/api/**/*.test.ts',
    ],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      reportsDirectory: './coverage',
      thresholds: {
        lines: 80,
        functions: 80,
        branches: 75,
        statements: 80,
        'src/lib/domain/**': {
          lines: 90,
          branches: 85,
        },
      },
      include: ['src/**/*'],
      exclude: [
        'src/app/**',
        'src/**/*.d.ts',
        'src/proxy.ts',
        // Server-only files cannot run in jsdom; covered by integration tests via mocks
        'src/lib/server/gemini.ts',
        'src/lib/server/logger.ts',
        'src/lib/server/request-id.ts',
        // Browser-API-only: uses File, Blob, localStorage — not available in Node test env
        'src/lib/storage/plan-storage.ts',
        // Pure type re-export module — no executable statements
        'src/lib/domain/types.ts',
      ],
    },
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});

