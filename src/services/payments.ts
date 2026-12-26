/* ─────────────────────────────────────────────
   Card-to-card receipts.
     POST /api/v1/orders/{order_number}/receipt/   multipart: reference, card_last4, image (optional)
       → 201; the shop sees it in the panel and sets the order to «paid» (or rejects it)
   Until the server has this endpoint (404/405), the customer sends the same text as a message.
   ───────────────────────────────────────────── */

import { api, ApiError, hasApi } from './api';
import { rememberReceipt, type SentReceipt } from '../data/payment';

export interface ReceiptInput {
  ref: string;
  last4: string;
  image?: Blob | null;
}

/** Make a photo small enough to upload quickly (longest side 1600 px, JPEG). */
export async function shrinkImage(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/jpeg', 0.82));
    return blob ?? file;
  } catch {
    return file; // an image the browser cannot read: send it as it is
  }
}

/**
 * Send the receipt. Returns where it went: «server» (the shop has it) or «message»
 * (the server cannot take receipts yet: the page shows the text to send).
 */
export async function sendReceipt(orderNumber: string, token: string | undefined, r: ReceiptInput): Promise<SentReceipt> {
  let via: SentReceipt['via'] = 'message';
  if (hasApi && token) {
    const form = new FormData();
    form.append('reference', r.ref);
    form.append('card_last4', r.last4);
    if (r.image) form.append('image', r.image, 'receipt.jpg');
    try {
      await api(`/orders/${encodeURIComponent(orderNumber)}/receipt/`, { method: 'POST', auth: token, body: form });
      via = 'server';
    } catch (e) {
      // 404/405: this server has no receipt endpoint yet → fall back to a message
      if (!(e instanceof ApiError) || ![404, 405].includes(e.status)) throw e;
    }
  }
  const sent: SentReceipt = { ref: r.ref, last4: r.last4, at: new Date().toISOString(), via };
  rememberReceipt(orderNumber, sent);
  return sent;
}
