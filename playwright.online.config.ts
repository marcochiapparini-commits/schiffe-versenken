import { defineConfig, devices } from '@playwright/test'

// Spiel zu zweit gegen die lokale Datenbank. Vorher: npm run db:start
// und VITE_SUPABASE_URL sowie VITE_SUPABASE_PUBLISHABLE_KEY setzen (siehe docs/einrichtung.md).
const { VITE_SUPABASE_URL = '', VITE_SUPABASE_PUBLISHABLE_KEY = '' } = process.env
if (!VITE_SUPABASE_URL) throw new Error('VITE_SUPABASE_URL fehlt')

export default defineConfig({
  testDir: './tests/online',
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: 'list',
  use: { baseURL: 'http://localhost:4174', trace: 'retain-on-failure' },
  projects: [{ name: 'android', use: { ...devices['Pixel 7'] } }],
  webServer: {
    command:
      'npx vite build --outDir dist-online && npx vite preview --outDir dist-online --port 4174',
    url: 'http://localhost:4174',
    env: { VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY, VITE_SENTRY_DSN: '' },
  },
})
