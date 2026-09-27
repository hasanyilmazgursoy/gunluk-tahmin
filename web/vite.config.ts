import { readFileSync } from 'node:fs'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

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
export default defineConfig({
  plugins: [react()],
  build: {
    // Never inline assets as data: URIs; the CSP only allows same-origin files.
    assetsInlineLimit: 0,
  },
  preview: {
    headers: productionHeaders(),
  },
})
