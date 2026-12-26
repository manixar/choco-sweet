import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { BirthDate } from '../../components/auth/BirthDate';
import { PageShell } from '../../components/layout/PageShell';
import { Action, OrderedPastry, PageIntro, ui } from '../../components/ui/ui';
import { getLastOrder, STATUS_FA, type Order } from '../../data/order';
import { formatMobile, isValidMobile, normalizeMobile, toEnDigits, toFaDigits } from '../../lib/persian';
import {
  createAddress,
  deleteAddress,
  fetchAddresses,
  updateAddress,
  type ApiAddress,
} from '../../services/addresses';
import { ApiError, hasApi } from '../../services/api';
import { fullName, saveProfile } from '../../services/auth';
import { fetchOrders } from '../../services/orders';
import { useAuth } from '../../state/auth';
import f from '../Shipping/Shipping.module.css';
import s from './Account.module.css';
import { TEXTS } from '../../data/texts';

const message = (e: unknown) => (e instanceof Error ? e.message : TEXTS.net_error);

/** «حساب من»: profile, orders and saved addresses of the logged-in customer. */
export default function Account() {
  const { session, ready, requireLogin } = useAuth();
  const token = session?.token ?? '';
  return (
    <PageShell>
      <div className={s.intro}>
        <PageIntro eyebrow={TEXTS.acc_eyebrow} title={TEXTS.acc_title} copy={TEXTS.acc_copy} />
      </div>
      {ready ? (
        <div className={s.grid} key={token}>
          <Orders token={token} />
          <div className={s.side}>
            <ProfileCard token={token} />
            {hasApi && <Addresses token={token} />}
          </div>
        </div>
      ) : (
        <section className={`${ui.card} ${s.card}`}>
          <p>{TEXTS.acc_login}</p>
          <Action onClick={() => requireLogin()}>{TEXTS.acc_login_button}</Action>
        </section>
      )}
    </PageShell>
  );
}

/* ---------- orders ---------- */
function Orders({ token }: { token: string }) {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    setError('');
    if (!hasApi) {
      const last = getLastOrder(); // demo mode keeps only the last order, in this browser
      setOrders(last.sample ? [] : [last]);
      return;
    }
    fetchOrders(token)
      .then(setOrders)
      .catch((e) => setError(message(e)));
  }, [token]);
  useEffect(load, [load]);

  return (
    <section className={`${ui.card} ${s.card}`} aria-labelledby="my-orders">
      <h2 id="my-orders" className={s.title}>
        {TEXTS.acc_orders}
      </h2>
      {error ? (
        <p className={s.error} role="alert">
          {error}{' '}
          <button className={s.link} onClick={load}>
            {TEXTS.acc_retry}
          </button>
        </p>
      ) : !orders ? (
        <p className={s.muted}>{TEXTS.acc_orders_loading}</p>
      ) : orders.length === 0 ? (
        <p className={s.muted}>{TEXTS.acc_orders_none}</p>
      ) : (
        <ul className={s.list}>
          {orders.map((o) => (
            <li key={o.number} className={s.order}>
              <div className={s.orderHead}>
                <b dir="ltr">{o.number}</b>
                <span className={s.status}>{o.status ? STATUS_FA[o.status] : 'ثبت شد'}</span>
              </div>
              <p className={s.muted}>
                {o.paidAt} • تحویل: {o.deliveryWindow}
              </p>
              <div className={ui.pastryRow}>
                {o.items.map((it) => (
                  <OrderedPastry key={it.name} name={it.name} meta={it.meta} image={it.image} />
                ))}
              </div>
              <div className={s.orderHead}>
                <b>{o.total}</b>
                <Link className={s.link} to={`/order/tracking?order=${encodeURIComponent(o.number)}`}>
                  {TEXTS.acc_track}
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/* ---------- profile ---------- */
function ProfileCard({ token }: { token: string }) {
  const { session, updateProfile } = useAuth();
  const profile = session!.profile!;
  const [first, setFirst] = useState(profile.firstName);
  const [last, setLast] = useState(profile.lastName);
  const [birth, setBirth] = useState<string | null>(profile.birthDate);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  // the server's answer can arrive after this card is drawn
  useEffect(() => {
    setFirst(profile.firstName);
    setLast(profile.lastName);
    setBirth(profile.birthDate);
  }, [profile.firstName, profile.lastName, profile.birthDate]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (busy) return;
    if (first.trim().length === 1 || last.trim().length === 1) {
      return setNote({ text: TEXTS.acc_err_name, bad: true });
    }
    if (birth === null) return setNote({ text: TEXTS.acc_err_birth, bad: true });
    setBusy(true);
    try {
      const next = { ...profile, firstName: first.trim(), lastName: last.trim(), birthDate: birth };
      updateProfile(await saveProfile(token, next));
      setNote({ text: TEXTS.acc_saved });
    } catch (e2) {
      setNote({ text: message(e2), bad: true });
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className={`${ui.card} ${s.card}`} onSubmit={submit} noValidate>
      <h2 className={s.title}>{TEXTS.acc_profile}</h2>
      <p className={s.muted}>
        <bdi dir="ltr">{formatMobile(profile.mobile)}</bdi>
        {profile.birthDate && <> • تولد: {toFaDigits(profile.birthDate)}</>}
      </p>
      <Input label={TEXTS.acc_first} value={first} onChange={setFirst} maxLength={40} />
      <Input label={TEXTS.acc_last} value={last} onChange={setLast} maxLength={60} />
      <BirthDate key={profile.birthDate} value={profile.birthDate} onChange={setBirth} />
      <Note note={note} />
      <Action type="submit" variant="secondary">
        {busy ? TEXTS.acc_saving : TEXTS.acc_save}
      </Action>
    </form>
  );
}

/* ---------- addresses ---------- */
type Draft = { id?: number; title: string; recipient: string; mobile: string; city: string; line: string; postal: string };

function Addresses({ token }: { token: string }) {
  const { session } = useAuth();
  const [list, setList] = useState<ApiAddress[] | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    () =>
      fetchAddresses(token)
        .then(setList)
        .catch((e) => setNote({ text: message(e), bad: true })),
    [token],
  );
  useEffect(() => void load(), [load]);

  /** Do one change on the server, then read the book again. */
  const run = async (job: () => Promise<unknown>, done: string) => {
    if (busy) return;
    setBusy(true);
    setNote(null);
    try {
      await job();
      setDraft(null);
      setNote({ text: done });
      await load();
    } catch (e) {
      const field = e instanceof ApiError ? Object.values(e.fields)[0] : undefined;
      setNote({ text: field ?? message(e), bad: true });
    } finally {
      setBusy(false);
    }
  };

  const edit = (a?: ApiAddress) => {
    const p = session?.profile;
    setNote(null);
    setDraft({
      id: a?.id,
      title: a?.title ?? '',
      recipient: a?.recipient ?? (p ? fullName(p) : ''),
      mobile: formatMobile(a?.mobile ?? p?.mobile ?? ''),
      city: a?.city ?? 'تهران',
      line: a?.line ?? '',
      postal: toFaDigits(a?.postal_code ?? ''),
    });
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!draft) return;
    const postal = toEnDigits(draft.postal).replace(/\D/g, '');
    const problem =
      draft.recipient.trim().length < 3
        ? TEXTS.acc_a_err_name
        : !isValidMobile(draft.mobile)
          ? TEXTS.acc_a_err_mobile
          : draft.city.trim().length < 2
            ? TEXTS.acc_a_err_city
            : draft.line.trim().length < 10
              ? TEXTS.acc_a_err_line
              : postal && postal.length !== 10
                ? TEXTS.acc_a_err_postal
                : '';
    if (problem) return setNote({ text: problem, bad: true });
    const body = {
      title: draft.title.trim() || null,
      recipient: draft.recipient.trim(),
      mobile: normalizeMobile(draft.mobile),
      city: draft.city.trim(),
      line: draft.line.trim(),
      postal_code: postal || null,
    };
    void run(
      () => (draft.id ? updateAddress(token, draft.id, body) : createAddress(token, body)),
      TEXTS.acc_a_saved,
    );
  };

  const set = (k: keyof Draft) => (v: string) => setDraft((d) => d && { ...d, [k]: v });

  return (
    <section className={`${ui.card} ${s.card}`} aria-labelledby="my-addresses">
      <h2 id="my-addresses" className={s.title}>
        {TEXTS.acc_addresses}
      </h2>
      {!list && !note && <p className={s.muted}>{TEXTS.acc_addresses_loading}</p>}
      {list?.length === 0 && !draft && <p className={s.muted}>{TEXTS.acc_addresses_none}</p>}
      <ul className={s.list}>
        {list?.map((a) => (
          <li key={a.id} className={s.address}>
            <p>
              <b>{a.title || a.recipient}</b>
              {a.is_default && <span className={s.status}>{TEXTS.acc_default}</span>}
            </p>
            <p className={s.muted}>
              {a.city}، {a.line}
            </p>
            <div className={s.actions}>
              <button className={s.link} disabled={busy} onClick={() => edit(a)}>
                {TEXTS.acc_edit}
              </button>
              {!a.is_default && (
                <button
                  className={s.link}
                  disabled={busy}
                  onClick={() => void run(() => updateAddress(token, a.id, { is_default: true }), TEXTS.acc_default_done)}
                >
                  {TEXTS.acc_make_default}
                </button>
              )}
              <button
                className={s.link}
                disabled={busy}
                onClick={() => void run(() => deleteAddress(token, a.id), TEXTS.acc_deleted)}
              >
                {TEXTS.acc_delete}
              </button>
            </div>
          </li>
        ))}
      </ul>

      {draft && (
        <form className={s.form} onSubmit={submit} noValidate>
          <Input label={TEXTS.acc_a_title} value={draft.title} onChange={set('title')} maxLength={30} />
          <Input label={TEXTS.acc_a_recipient} value={draft.recipient} onChange={set('recipient')} maxLength={100} />
          <Input label={TEXTS.acc_a_mobile} value={draft.mobile} onChange={set('mobile')} ltr />
          <Input label={TEXTS.acc_a_city} value={draft.city} onChange={set('city')} maxLength={50} />
          <Input label={TEXTS.acc_a_line} value={draft.line} onChange={set('line')} maxLength={500} />
          <Input label={TEXTS.acc_a_postal} value={draft.postal} onChange={set('postal')} ltr />
          <Action type="submit">{busy ? TEXTS.acc_saving : TEXTS.acc_a_save}</Action>
        </form>
      )}
      <Note note={note} />
      <Action variant="secondary" onClick={() => (draft ? setDraft(null) : edit())}>
        {draft ? TEXTS.acc_a_cancel : TEXTS.acc_a_add}
      </Action>
    </section>
  );
}

/* ---------- small parts ---------- */
const Note = ({ note }: { note: { text: string; bad?: boolean } | null }) =>
  note && (
    <p className={note.bad ? s.error : s.good} role={note.bad ? 'alert' : 'status'}>
      {note.text}
    </p>
  );

function Input({
  label,
  value,
  onChange,
  maxLength,
  ltr,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  maxLength?: number;
  ltr?: boolean;
}) {
  return (
    <label className={f.field}>
      <span className={f.label}>{label}</span>
      <input
        className={f.input}
        value={value}
        maxLength={maxLength}
        dir={ltr ? 'ltr' : undefined}
        inputMode={ltr ? 'numeric' : undefined}
        onChange={(e) => onChange(e.target.value)}
      />
    </label>
  );
}
