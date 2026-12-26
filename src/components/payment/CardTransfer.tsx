import { useState, type FormEvent } from 'react';
import { BUSINESS } from '../../data/business';
import { cardGroups, sentReceipt, type SentReceipt } from '../../data/payment';
import type { Order } from '../../data/order';
import { TEXTS, fill } from '../../data/texts';
import { faNumber } from '../../lib/format';
import { toEnDigits } from '../../lib/persian';
import { sendReceipt, shrinkImage } from '../../services/payments';
import { useAuth } from '../../state/auth';
import { Action, ui } from '../ui/ui';
import s from './CardTransfer.module.css';

/** Copy text and say so on the button for a moment. */
function CopyButton({ text }: { text: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      className={s.copy}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setDone(true);
          setTimeout(() => setDone(false), 1600);
        } catch {
          /* no clipboard (old browser / http): the number is still selectable */
        }
      }}
    >
      {done ? TEXTS.card_copied : TEXTS.card_copy}
    </button>
  );
}

/**
 * Card-to-card box for an unpaid order: the card to pay to, then the receipt form.
 * Shown on the confirmation page while the order is «awaiting_payment».
 */
export function CardTransfer({ order }: { order: Order }) {
  const { session } = useAuth();
  const [sent, setSent] = useState<SentReceipt | undefined>(() => sentReceipt(order.number));
  const [ref, setRef] = useState('');
  const [last4, setLast4] = useState('');
  const [image, setImage] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const card = BUSINESS.card;
  const amount = order.amount ?? Number(toEnDigits(order.total).replace(/\D/g, ''));
  const amountText = `${faNumber(amount)} تومان`;

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    const r = toEnDigits(ref).replace(/[\s-]/g, '');
    const l = toEnDigits(last4).replace(/\D/g, '');
    if (!/^\d{4,30}$/.test(r)) return setError(TEXTS.card_bad_ref);
    if (l.length !== 4) return setError(TEXTS.card_bad_last4);
    setError('');
    setBusy(true);
    try {
      setSent(await sendReceipt(order.number, session?.token, { ref: r, last4: l, image: image ? await shrinkImage(image) : null }));
    } catch (err) {
      setError(err instanceof Error ? err.message : TEXTS.net_error);
    } finally {
      setBusy(false);
    }
  }

  const message = sent
    ? fill(TEXTS.card_message, { شماره: order.number, مبلغ: amountText, پیگیری: sent.ref, کارت: sent.last4 })
    : '';
  const smsTo = (BUSINESS.supportMobile || '').replace(/\D/g, '');

  return (
    <section className={`${ui.card} ${s.box}`} aria-label={TEXTS.pay_card}>
      <h2 className={s.title}>{TEXTS.card_title}</h2>

      <div className={s.cardFace}>
        <p className={s.bank}>{card.bank ? `بانک ${card.bank}` : ' '}</p>
        <div className={s.row}>
          <p className={s.number} dir="ltr">
            {cardGroups(card.number)}
          </p>
          <CopyButton text={card.number.replace(/\D/g, '')} />
        </div>
        {card.holder && (
          <p className={s.holder}>
            {TEXTS.card_holder} {card.holder}
          </p>
        )}
      </div>

      <div className={s.amountRow}>
        <span className={s.amountLabel}>{TEXTS.card_amount}</span>
        <span className={s.amount}>{amountText}</span>
        <CopyButton text={String(amount)} />
      </div>

      {!sent ? (
        <form className={s.form} onSubmit={submit} noValidate>
          <h3 className={s.formTitle}>{TEXTS.card_form_title}</h3>
          <label className={s.field}>
            <span className={s.label}>{TEXTS.card_ref}</span>
            <input
              className={s.input}
              inputMode="numeric"
              dir="ltr"
              autoComplete="off"
              value={ref}
              onChange={(e) => setRef(e.target.value)}
            />
            <span className={s.hint}>{TEXTS.card_ref_hint}</span>
          </label>
          <label className={s.field}>
            <span className={s.label}>{TEXTS.card_last4}</span>
            <input
              className={`${s.input} ${s.short}`}
              inputMode="numeric"
              dir="ltr"
              maxLength={4}
              autoComplete="off"
              value={last4}
              onChange={(e) => setLast4(e.target.value)}
            />
          </label>
          <label className={s.field}>
            <span className={s.label}>{TEXTS.card_image}</span>
            <span className={s.fileRow}>
              <span className={s.fileButton}>{image ? TEXTS.card_image_change : TEXTS.card_image_pick}</span>
              {image && <span className={s.fileName}>{image.name}</span>}
            </span>
            <input
              type="file"
              accept="image/*"
              className="visually-hidden"
              onChange={(e) => setImage(e.target.files?.[0] ?? null)}
            />
          </label>
          {error && (
            <p className={s.error} role="alert">
              {error}
            </p>
          )}
          <Action type="submit" className={s.send}>
            {busy ? TEXTS.card_sending : TEXTS.card_send}
          </Action>
        </form>
      ) : (
        <div className={s.sent}>
          <p className={s.sentTitle}>{TEXTS.card_sent_title}</p>
          <p className={s.sentCopy}>{TEXTS.card_sent_copy}</p>
          {sent.via === 'message' && (
            <>
              <p className={s.sentCopy}>{TEXTS.card_by_message}</p>
              <pre className={s.message}>{message}</pre>
              <div className={s.messageActions}>
                {smsTo && (
                  <a className={s.fileButton} href={`sms:${smsTo}?body=${encodeURIComponent(message)}`}>
                    {TEXTS.card_send_sms}
                  </a>
                )}
                <CopyButton text={message} />
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}
