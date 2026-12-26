/* ─────────────────────────────────────────────
   What customers say about a product.
     GET  /api/v1/products/{slug}/reviews/ → the approved ones, and the reader's own
     POST the same address                 → write or change one; it shows after the admin approves it
   ───────────────────────────────────────────── */
import { api } from './api';

export interface Review {
  id: number;
  /** first name only; may be empty */
  name: string;
  rating: number;
  body: string;
  /** this customer has received the product */
  bought: boolean;
  submitted_at: string;
}
export interface MyReview {
  rating: number;
  body: string;
  status: 'pending' | 'approved' | 'rejected';
}
export interface ProductReviews {
  count: number;
  average: number;
  results: Review[];
  mine: MyReview | null;
}

const path = (slug: string) => `/products/${encodeURIComponent(slug)}/reviews/`;
export const fetchReviews = (slug: string) => api<ProductReviews>(path(slug), { auth: true });
export const sendReview = (slug: string, rating: number, body: string) =>
  api<MyReview>(path(slug), { method: 'POST', auth: true, body: { rating, body } });
