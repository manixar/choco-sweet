import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useLocation } from 'react-router-dom';
import { persianStamp } from '../../data/order';
import { TEXTS, fill } from '../../data/texts';
import { faNumber } from '../../lib/format';
import { hasApi } from '../../services/api';
import { fetchReviews, sendReview, type ProductReviews } from '../../services/reviews';
import { useAuth } from '../../state/auth';
import { Action, ui } from '../ui/ui';
import s from './Reviews.module.css';

const FIVE = [1, 2, 3, 4, 5];

const Stars = ({ n }: { n: number }) => (
  <span className={s.stars} role="img" aria-label={`${faNumber(n)} از ۵ ستاره`}>
    {FIVE.map((i) => <span key={i} className={i <= Math.round(n) ? s.on : ''}>★</span>)}
  </span>
);

/** Approved reviews of a product and the form for a new one. Hidden in demo mode and while the server has no reviews. */
export function Reviews({ slug, name }: { slug: string; name: string }) {
  const { session, requireLogin } = useAuth();
  const token = session?.token;
  const { hash } = useLocation();
  const [data, setData] = useState<ProductReviews | null>(null);
  const [rating, setRating] = useState(0);
  const [body, setBody] = useState('');
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const typed = useRef(false); // what is being written is never replaced by the server's answer
  const box = useRef<HTMLElement>(null);

  const load = useCallback(async () => {
    const d = await fetchReviews(slug);
    setData(d);
    if (d.mine && !typed.current) {
      setRating(d.mine.rating);
      setBody(d.mine.body);
    }
  }, [slug]);

  useEffect(() => {
    if (hasApi) load().catch(() => undefined);
  }, [load, token]);

  // «نظرت را بنویس» on the tracking page leads to …#reviews
  const ready = data !== null;
  useEffect(() => {
    if (ready && hash === '#reviews') box.current?.scrollIntoView({ block: 'start' });
  }, [ready, hash]);

  if (!data) return null;

  const send = async () => {
    setBusy(true);
    setNote(null);
    try {
      await sendReview(slug, rating, body.trim());
      typed.current = false;
      setNote({ text: TEXTS.fb_pending });
      await load().catch(() => undefined);
    } catch (e) {
      setNote({ text: e instanceof Error ? e.message : TEXTS.net_error, bad: true });
    } finally {
      setBusy(false);
    }
  };
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (!rating) return setNote({ text: TEXTS.fb_err_stars, bad: true });
    if (body.trim().length < 3) return setNote({ text: TEXTS.fb_err_text, bad: true });
    requireLogin(() => void send());
  };
  const mine = data.mine;
  const state = mine && { pending: TEXTS.fb_pending, approved: TEXTS.fb_approved, rejected: TEXTS.fb_rejected }[mine.status];

  return (
    <section ref={box} id="reviews" className={s.box} aria-labelledby="reviews-title">
      <div className={s.head}>
        <h2 id="reviews-title">{TEXTS.fb_title}</h2>
        {data.count > 0 && (
          <p className={s.score}>
            <Stars n={data.average} />
            {fill(TEXTS.fb_count, { امتیاز: faNumber(data.average), تعداد: faNumber(data.count) })}
          </p>
        )}
      </div>
      <div className={s.columns}>
        <form className={`${ui.card} ${s.form}`} onSubmit={submit} noValidate>
          <h3>{TEXTS.fb_write}</h3>
          <div className={s.pick} role="radiogroup" aria-label={`امتیاز به ${name}`}>
            {FIVE.map((i) => (
              <label key={i} className={i <= rating ? s.on : ''}>
                <input type="radio" name="rating" className="visually-hidden" checked={rating === i} onChange={() => { typed.current = true; setRating(i); }} aria-label={`${faNumber(i)} ستاره`} />
                ★
              </label>
            ))}
          </div>
          <textarea rows={4} maxLength={1000} value={body} aria-label={TEXTS.fb_write} placeholder={TEXTS.fb_hint} onChange={(e) => { typed.current = true; setBody(e.target.value); }} />
          {(note || state) && (
            <p className={note?.bad ? s.bad : s.note} role={note?.bad ? 'alert' : 'status'}>
              {note?.text ?? state}
            </p>
          )}
          <Action type="submit" block>{busy ? TEXTS.fb_sending : TEXTS.fb_send}</Action>
        </form>
        {data.results.length ? (
          <ul className={s.list}>
            {data.results.map((r) => (
              <li key={r.id} className={`${ui.card} ${s.item}`}>
                <div className={s.itemHead}>
                  <b>{r.name || TEXTS.fb_anonymous}</b>
                  {r.bought && <span className={s.buyer}>{TEXTS.fb_buyer}</span>}
                  <Stars n={r.rating} />
                </div>
                <p>{r.body}</p>
                <small>{persianStamp(new Date(r.submitted_at)).split(' • ')[0]}</small>
              </li>
            ))}
          </ul>
        ) : (
          <p className={`${ui.card} ${s.none}`}>{TEXTS.fb_none}</p>
        )}
      </div>
    </section>
  );
}
