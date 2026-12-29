import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { playwright } from '@vitest/browser-playwright'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) } },
  // Der Build enthält nie Quelltext-Karten für Aussenstehende.
  build: { sourcemap: false },
  test: {
    // Tests laufen immer ohne Backend, auch wenn lokal eine .env.local existiert.
    env: { VITE_SUPABASE_URL: '', VITE_SUPABASE_PUBLISHABLE_KEY: '', VITE_SENTRY_DSN: '' },
    projects: [
      {
        extends: true,
        test: {
          name: 'logik',
          environment: 'node',
          include: ['{src,scripts,evals,supabase}/**/*.test.ts'],
        },
      },
      {
        extends: true,
        test: {
          name: 'komponenten',
          testTimeout: 8000,
          include: ['src/**/*.test.tsx'],
          setupFiles: './src/test/setup.ts',
          browser: {
            enabled: true,
            headless: true,
            screenshotFailures: false,
            provider: playwright(),
            instances: [{ browser: 'chromium' }],
          },
        },
      },
    ],
  },
})
