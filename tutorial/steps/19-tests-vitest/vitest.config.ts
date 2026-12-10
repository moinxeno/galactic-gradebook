import { fileURLToPath } from 'node:url'
import { configDefaults, defineConfig, mergeConfig } from 'vitest/config'
// With "module": "nodenext" (tsconfig.node.json) the file extension is required.
import viteConfig from './vite.config.ts'

// mergeConfig: the tests use the same plugins and the same @/ alias as the
// app. A second, hand-maintained config would drift apart sooner or later.
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      // Runs before every test file - see vitest.setup.ts.
      setupFiles: ['./vitest.setup.ts'],
      exclude: [...configDefaults.exclude, 'e2e/**'],
      root: fileURLToPath(new URL('./', import.meta.url)),
    },
  }),
)
