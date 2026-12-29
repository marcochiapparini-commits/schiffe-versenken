import js from '@eslint/js'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import tseslint from 'typescript-eslint'

export default tseslint.config(
  {
    ignores: [
      'dist',
      'dist-online',
      'playwright-report',
      'test-results',
      'src/services/database.types.ts',
    ],
  },
  js.configs.recommended,
  tseslint.configs.strict,
  { languageOptions: { globals: { ...globals.browser, ...globals.node } } },
  { files: ['src/**/*.{ts,tsx}'], ...reactHooks.configs.flat.recommended },
  {
    // Architekturregel: Externe Anbieter nur über src/services ansprechen.
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/services/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: ['@supabase/supabase-js', '@sentry/react'].map((name) => ({
            name,
            message: 'Externe Anbieter nur über src/services einbinden (siehe CLAUDE.md).',
          })),
          patterns: [
            { group: ['@anthropic-ai/*', 'openai'], message: 'KI-Aufrufe nur in Edge Functions.' },
          ],
        },
      ],
    },
  },
)
