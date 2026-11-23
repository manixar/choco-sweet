import { useEffect } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Collection from './pages/Collection/Collection';
import AllProducts from './pages/AllProducts/AllProducts';
import Product from './pages/Product/Product';
import Cart from './pages/Cart/Cart';
import Shipping from './pages/Shipping/Shipping';
import Review from './pages/Review/Review';
import Confirmation from './pages/Confirmation/Confirmation';
import Tracking from './pages/Tracking/Tracking';
import { Awning } from './components/layout/Awning';
import { AuthFlow } from './components/auth/AuthFlow';
import { CheckoutGate } from './components/layout/CheckoutGate';
import { PageMeta } from './components/layout/PageMeta';
import { PwaUi } from './pwa/PwaUi';
import { BoxDock } from './components/box/BoxDock';
import { AppBar } from './components/layout/AppBar';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <PageMeta />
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
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}
