import '@fontsource-variable/ibm-plex-sans/wght.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './styles/tokens.css'
import './styles/app.css'

import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { initDevClock } from './core/clock'
import { LocaleProvider } from './i18n/LocaleProvider'

initDevClock(window.location.search)

// Development-only pages, compiled out of production builds with their chunks.
const params = new URLSearchParams(window.location.search)
const DevPage = import.meta.env.DEV
  ? params.has('specimen')
    ? lazy(() => import('./dev/Specimen'))
    : params.has('og')
      ? lazy(() => import('./dev/OgCard'))
      : null
  : null

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LocaleProvider>
      {DevPage ? (
        <Suspense>
          <DevPage />
        </Suspense>
      ) : (
        <App />
      )}
    </LocaleProvider>
  </StrictMode>,
)
