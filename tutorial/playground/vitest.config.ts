import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

/**
 * The tests import from `@target/...`. Normally that points to `exercises/` -
 * your code. With PLAYGROUND_TARGET=solutions the same tests run against the
 * reference solutions, so you can check that a test can be satisfied at all
 * when you are stuck on a task.
 */
const target = process.env.PLAYGROUND_TARGET === 'solutions' ? './solutions' : './exercises'

export default defineConfig({
  resolve: {
    alias: {
      '@target': fileURLToPath(new URL(target, import.meta.url)),
    },
  },
})
