import { useEffect, type ReactNode } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../state/auth';
import { optionsLoading } from '../../services/catalog';
import { useCart } from '../../state/cart';

/** Checkout pages need a non-empty box and a logged-in customer. */
export function CheckoutGate({ children }: { children: ReactNode }) {
  const { ready, requireLogin } = useAuth();
  const { lines } = useCart();
  const navigate = useNavigate();

  useEffect(() => {
    if (!ready && lines.length) requireLogin(undefined, () => navigate('/cart', { replace: true }));
  }, [ready, lines.length, requireLogin, navigate]);

  if (!lines.length && optionsLoading) return null; // after a refresh the options in the box are still on their way
  if (!lines.length) return <Navigate to="/cart" replace />;
  return <>{children}</>;
}
