import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// Bundles the function together with the sync code it shares with the site.
// Vite (rather than plain tsc) so `import.meta.env.VITE_*` is filled in from the
// repo's `.env` here exactly as it is in the site build.
const root = fileURLToPath(new URL('.', import.meta.url))

export default defineConfig({
  root,
  envDir: fileURLToPath(new URL('..', import.meta.url)),
  publicDir: false,
  build: { ssr: 'src/index.ts', outDir: 'dist', target: 'node22', emptyOutDir: true },
})
