/**
 * Точка входа приложения
 * Подключает глобальные стили и рендерит корневой компонент App в DOM.
 */
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HelmetProvider } from 'react-helmet-async'
import './index.css'
import App from './App'
import { getLanguage } from './i18n'

// Restore the document language together with persisted UI translations.
document.documentElement.lang = getLanguage()

// Prerendered head nodes are not owned by the new React root. Remove only
// SeoHead-managed snapshots so client navigation cannot retain stale metadata.
document.head.querySelectorAll(
  'title, meta[name="description"], meta[name="robots"], link[rel="canonical"], '
  + 'meta[property="og:title"], meta[property="og:description"], meta[property="og:url"]',
).forEach(element => element.remove())

/* Находим корневой элемент в HTML и рендерим React-приложение */
createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <HelmetProvider>
      <App />
    </HelmetProvider>
  </StrictMode>,
)
