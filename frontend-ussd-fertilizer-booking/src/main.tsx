import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router'
import { ApiError } from './api/client'
import App from './App.tsx'
import { languageStore } from './i18n'
import './index.css'
import { applyTheme, themeStore } from './lib/theme'

applyTheme()
themeStore.subscribe(applyTheme)

// Lets browsers and screen readers know the language of the page.
const applyLanguage = () => {
  document.documentElement.lang = languageStore.get()
}
applyLanguage()
languageStore.subscribe(applyLanguage)

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Retry a lost connection or a server fault, not a refused request.
      retry: (failures, error) =>
        failures < 2 &&
        !(error instanceof ApiError && error.status >= 400 && error.status < 500),
    },
  },
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
)
