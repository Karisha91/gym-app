import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './preview.css'
import { PreviewPage } from './PreviewPage.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <PreviewPage />
  </StrictMode>,
)
