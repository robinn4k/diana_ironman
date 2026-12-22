import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import '@fontsource-variable/comfortaa'
import '@fontsource-variable/quicksand'
import './index.css'
import { restoreFonts } from './state/font'
import { loadRecorder } from './state/recorder'
import { App } from './App'

void restoreFonts()
void loadRecorder()

createRoot(document.getElementById('root')!).render(
  <StrictMode><HashRouter><App /></HashRouter></StrictMode>,
)
