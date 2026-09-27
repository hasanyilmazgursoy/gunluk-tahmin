import '@fontsource-variable/ibm-plex-sans/wght.css'
import '@fontsource/ibm-plex-mono/latin-400.css'
import '@fontsource/ibm-plex-mono/latin-500.css'
import './styles/tokens.css'
import './styles/app.css'

import { StrictMode, Suspense, lazy } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { initDevClock } from './core/clock'

initDevClock(window.location.search)

// Compiled out of production builds together with its chunk.
const Specimen = import.meta.env.DEV ? lazy(() => import('./dev/Specimen')) : null
const showSpecimen = Specimen !== null && new URLSearchParams(window.location.search).has('specimen')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {showSpecimen && Specimen ? (
      <Suspense>
        <Specimen />
      </Suspense>
    ) : (
      <App />
    )}
  </StrictMode>,
)
