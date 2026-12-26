import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { hydrateCatalog } from './services/catalog';
import { hydrateContent } from './services/content';
import { isStandalone, registerServiceWorker } from './pwa/pwa';
import './styles/theme.css';
import './styles/global.css';

/*
 * Products come from the server when VITE_API_URL is set, so the site waits a moment
 * for them (at most a few seconds) and only then loads the pages, which read the
 * catalogue when they start. Without a server this is instant.
 */
async function start() {
  await Promise.all([hydrateContent(), hydrateCatalog()]);
  const [{ default: App }, { CartProvider }, { AuthProvider }, { LocationProvider }] = await Promise.all([
    import('./App'),
    import('./state/cart'),
    import('./state/auth'),
    import('./state/location'),
  ]);
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <BrowserRouter>
        <AuthProvider>
          <CartProvider>
            <LocationProvider>
              <App />
            </LocationProvider>
          </CartProvider>
        </AuthProvider>
      </BrowserRouter>
    </StrictMode>,
  );
}
void start();

registerServiceWorker();

// Installed app (home screen): no browser toolbar, so the app shows its own bottom bar.
const markStandalone = () => document.documentElement.classList.toggle('standalone', isStandalone());
markStandalone();
window.matchMedia('(display-mode: standalone)').addEventListener?.('change', markStandalone);
