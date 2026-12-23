import '@fontsource-variable/inter'
import './styles/base.css'
import './styles/screens.css'
import './styles/draft.css'
import './styles/battle.css'
import './styles/guide.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
