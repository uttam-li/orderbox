import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import { applyRendererColorScheme } from './features/settings/theme-color-scheme'
import './styles/globals.css'

applyRendererColorScheme(window.api.settings.initialTheme)

const container = document.getElementById('root')
if (!container) {
  throw new Error('Root element not found')
}

createRoot(container).render(
  <StrictMode>
    <App />
  </StrictMode>
)
