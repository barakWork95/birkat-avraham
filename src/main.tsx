import { StrictMode, useLayoutEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route, useLocation, useNavigationType } from 'react-router-dom'
import App from './App'
import AdminApp from './admin/AdminApp'
import ShiurimPage from './pages/ShiurimPage'
import ShiurPage from './pages/ShiurPage'
import ErrorBoundary from './components/ErrorBoundary'
import './index.css'

// React Router basename = the Vite base ('/' on the custom domain).
const basename = import.meta.env.BASE_URL.replace(/\/$/, '')

/** A new page opens at its top; "back" keeps the browser's own position. */
function ScrollToTop() {
  const { pathname, hash } = useLocation()
  const type = useNavigationType()
  useLayoutEffect(() => {
    if (type !== 'POP' && !hash) window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])
  return null
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter basename={basename}>
        <ScrollToTop />
        <Routes>
          <Route path="/" element={<App />} />
          <Route path="/shiurim" element={<ShiurimPage />} />
          <Route path="/shiurim/:id" element={<ShiurPage />} />
          <Route path="/admin/*" element={<AdminApp />} />
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>,
)
