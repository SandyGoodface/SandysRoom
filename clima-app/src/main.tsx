import { createRoot } from 'react-dom/client'
import { App } from './App'
import './estilo.css'

// Solo Chromium refracta el fondo con un filtro SVG; Safari usa el canto brillante de estilo.css.
if ('userAgentData' in navigator) document.documentElement.classList.add('refracta')
// Sin un oyente táctil, Safari no aplica :active.
document.addEventListener('touchstart', () => {}, { passive: true })

if (import.meta.env.PROD && 'serviceWorker' in navigator)
  navigator.serviceWorker.register('./sw.js').catch(() => {})

createRoot(document.getElementById('root')!).render(<App />)
