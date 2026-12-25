import { useEffect } from 'react';
import { Route, Routes, useLocation } from 'react-router-dom';
import Collection from './pages/Collection/Collection';
import AllProducts from './pages/AllProducts/AllProducts';
import Product from './pages/Product/Product';
import Cart from './pages/Cart/Cart';
import Shipping from './pages/Shipping/Shipping';
import Review from './pages/Review/Review';
import Confirmation from './pages/Confirmation/Confirmation';
import Tracking from './pages/Tracking/Tracking';
import InfoPage from './pages/Info/InfoPage';
import Account from './pages/Account/Account';
import NotFound from './pages/NotFound/NotFound';
import { INFO_PAGES } from './pages/Info/content';
import { Awning } from './components/layout/Awning';
import { AuthFlow } from './components/auth/AuthFlow';
import { CheckoutGate } from './components/layout/CheckoutGate';
import { PageMeta } from './components/layout/PageMeta';
import { PwaUi } from './pwa/PwaUi';
import { BoxDock } from './components/box/BoxDock';
import { AppBar } from './components/layout/AppBar';
import { ServerNotice } from './components/layout/ServerNotice';
import { useCatalogVersion } from './services/catalog';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  // redraw the pages when prices/options arrive from the server
  useCatalogVersion();
  return (
    <>
      <ScrollToTop />
      <PageMeta />
      <ServerNotice />
      <Awning />
      <PwaUi />
      <BoxDock />
      <AppBar />
      <AuthFlow />
      <Routes>
        <Route path="/" element={<Collection />} />
        <Route path="/collection" element={<AllProducts />} />
        <Route path="/product/:slug" element={<Product />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout/shipping" element={<CheckoutGate><Shipping /></CheckoutGate>} />
        <Route path="/checkout/review" element={<CheckoutGate><Review /></CheckoutGate>} />
        <Route path="/order/confirmed" element={<Confirmation />} />
        <Route path="/order/tracking" element={<Tracking />} />
        <Route path="/t/:number/:code" element={<Tracking />} />
        <Route path="/account" element={<Account />} />
        {INFO_PAGES.map((p) => (
          <Route key={p.id} path={p.path} element={<InfoPage id={p.id} />} />
        ))}
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}
