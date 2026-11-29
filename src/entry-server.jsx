import { renderToString } from 'react-dom/server'
import { StaticRouter } from 'react-router-dom/server'
import App from './App.jsx'
import { CartProvider } from './context/CartContext.jsx'
import { ToastProvider } from './context/ToastContext.jsx'

// Renders a single route to static HTML. Called by scripts/prerender.mjs for
// each page we want crawlable. No browser APIs run here (effects don't fire
// during renderToString, and the cart starts empty), so it is SSR-safe.
export function render(url) {
  const html = renderToString(
    <StaticRouter location={url}>
      <ToastProvider>
        <CartProvider>
          <App />
        </CartProvider>
      </ToastProvider>
    </StaticRouter>,
  )
  return { html }
}
