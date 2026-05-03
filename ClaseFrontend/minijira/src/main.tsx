import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { Toaster } from 'sonner'
import './index.css'
import App from './App.tsx'

// Activa la capa mock cuando VITE_MOCK=true (sin backend)
if (import.meta.env.VITE_MOCK === 'true') {
  const { setupMocks } = await import('./mocks/setup')
  setupMocks()
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
      <Toaster position='top-right' richColors closeButton />
    </BrowserRouter>
  </StrictMode>,
)
