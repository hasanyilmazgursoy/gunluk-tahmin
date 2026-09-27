import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

// Reads the "/*" block of public/_headers so `vite preview` serves the same
// security headers as production (one source of truth for the CSP).
function productionHeaders(): Record<string, string> {
  const headers: Record<string, string> = {}
  let inRootBlock = false
  for (const line of readFileSync(new URL('./public/_headers', import.meta.url), 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    if (!/^\s/.test(line)) {
      inRootBlock = trimmed === '/*'
      continue
    }
    if (!inRootBlock) continue
    const colon = trimmed.indexOf(':')
    headers[trimmed.slice(0, colon).trim()] = trimmed.slice(colon + 1).trim()
  }
  return headers
}

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  // On a build host, a missing or local site URL would ship broken share links
  // and link previews, so the deploy fails loudly instead.
  const siteUrl = loadEnv(mode, process.cwd(), 'VITE_').VITE_SITE_URL ?? ''
  const onBuildHost = Boolean(process.env.CI || process.env.CF_PAGES || process.env.NETLIFY)
  if (command === 'build' && onBuildHost && !/^https:\/\/(?!localhost|127\.)/.test(siteUrl)) {
    throw new Error(`VITE_SITE_URL must be the public https URL on the build host (got "${siteUrl}").`)
  }

  return {
    plugins: [react()],
    build: {
      // Never inline assets as data: URIs; the CSP only allows same-origin files.
      assetsInlineLimit: 0,
    },
    preview: {
      headers: productionHeaders(),
    },
  }
})
