import { useEffect, type ReactNode } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../state/auth';
import { useCart } from '../../state/cart';

/** Checkout pages need a non-empty box and a logged-in customer. */
export function CheckoutGate({ children }: { children: ReactNode }) {
  const { ready, requireLogin } = useAuth();
  const { lines } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    if (!ready && lines.length) requireLogin(undefined, () => navigate('/cart', { replace: true }));
  }, [ready, lines.length, requireLogin, navigate]);

  if (!lines.length) return <Navigate to="/cart" replace />;
  return <>{children}</>;
}
