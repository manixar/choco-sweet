import { useEffect, useMemo, useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageShell } from '../../components/layout/PageShell';
import { Icon } from '../../components/ui/Icon';
import { CheckoutProgress, OptionTile, OrderSummary, PageIntro, ui } from '../../components/ui/ui';
import { fullName } from '../../services/auth';
import { useAuth } from '../../state/auth';
import { useCart } from '../../state/cart';
import { useDeliveryLocation } from '../../state/location';
import { deliverySlots, loadShipping, saveShipping, type ShippingInfo } from '../../state/checkout';
import { formatMobile, isValidMobile, normalizeMobile, toEnDigits, toFaDigits } from '../../lib/persian';
import { faNumber } from '../../lib/format';
import { hasApi } from '../../services/api';
import { fetchAddresses, type ApiAddress } from '../../services/addresses';
import { fetchSlots, type DeliverySlot } from '../../services/delivery';
import l from '../../styles/checkout-layout.module.css';
import s from './Shipping.module.css';
import { TEXTS, fill } from '../../data/texts';

type Errors = Partial<Record<keyof ShippingInfo, string>>;

export default function Shipping() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const { method, setMethod, shipping, location, setWindow, requote, hasCake } = useCart();
  const { change } = useDeliveryLocation();
  const birthdayDay = session?.profile?.birthday?.discount_date;
  /* Demo mode: windows made up in the browser. Real mode: windows from the server, with ids. */
  const localSlots = useMemo<DeliverySlot[]>(() => deliverySlots().map((label) => ({ id: '', label, remaining: 1 })), []);
  const [slots, setSlots] = useState<DeliverySlot[]>(hasApi ? [] : localSlots);
  const [slotsState, setSlotsState] = useState<'loading' | 'ready' | 'error'>(hasApi ? 'loading' : 'ready');
  const formRef = useRef<HTMLFormElement>(null);

  const [info, setInfo] = useState<ShippingInfo>(() => {
    const saved = loadShipping();
    return {
      recipient: saved?.recipient ?? '',
      mobile: saved?.mobile ? formatMobile(saved.mobile) : '',
      city: saved?.city ?? 'تهران',
      address: saved?.address ?? '',
      postalCode: saved?.postalCode ?? '',
      method,
      slot: hasApi ? '' : saved && localSlots.some((x) => x.label === saved.slot) ? saved.slot : localSlots[0]?.label ?? '',
      slotId: hasApi ? saved?.slotId : undefined,
      note: saved?.note ?? '',
    };
  });
  const [errors, setErrors] = useState<Errors>({});
  /** the customer already chose a window (now or last time) → never change it for them */
  const slotChosen = useRef(Boolean(info.slotId));

  useEffect(() => {
    if (!hasApi) return;
    fetchSlots()
      .then((list) => {
        setSlots(list);
        setSlotsState('ready');
        // keep the window picked last time if it still has room
        setInfo((i) => {
          const pick = list.find((x) => x.id === i.slotId) ?? list[0];
          return { ...i, slot: pick?.label ?? '', slotId: pick?.id, day: pick?.day };
        });
      })
      .catch(() => setSlotsState('error'));
  }, []);

  // a birthday cake starts on the birthday's window; the cake and the birthday can be known later than the windows
  useEffect(() => {
    if (!hasApi || !hasCake || slotChosen.current) return;
    const pick = slots.find((x) => x.day && x.day === birthdayDay);
    if (pick) setInfo((i) => ({ ...i, slot: pick.label, slotId: pick.id, day: pick.day }));
  }, [slots, hasCake, birthdayDay]);

  // Addresses the customer saved before, to pick from.
  const token = session?.token;
  const [book, setBook] = useState<ApiAddress[]>([]);
  useEffect(() => {
    if (!hasApi || !token) return;
    let alive = true;
    fetchAddresses(token)
      .then((list) => alive && setBook(list))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [token]);
  const useAddress = (a: ApiAddress) => {
    setInfo((i) => ({
      ...i,
      recipient: a.recipient,
      mobile: formatMobile(a.mobile),
      city: a.city,
      address: a.line,
      postalCode: toFaDigits(a.postal_code ?? ''),
    }));
    setErrors({});
  };
  const picked = book.find((a) => a.line === info.address && a.city === info.city && a.recipient === info.recipient);

  // Fill in what we know from the customer's account.
  const profile = session?.profile;
  useEffect(() => {
    if (!profile) return;
    setInfo((i) => ({
      ...i,
      recipient: i.recipient || fullName(profile),
      mobile: i.mobile || formatMobile(profile.mobile),
    }));
  }, [profile]);

  const set = <K extends keyof ShippingInfo>(k: K, v: ShippingInfo[K]) => {
    setInfo((i) => ({ ...i, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const pickup = method === 'pickup';

  // the birthday discount and the courier fee depend on the delivery window
  useEffect(() => setWindow(info.day, info.slotId), [info.day, info.slotId, setWindow]);
  useEffect(requote, [requote]); // windows made since the last visit need a price too

  // the place picked on the map starts the address
  useEffect(() => {
    if (location) setInfo((i) => (i.address.trim() ? i : { ...i, address: location.address }));
  }, [location]);

  const submit = () => {
    const e: Errors = {};
    if (info.recipient.trim().length < 3) e.recipient = TEXTS.err_name;
    if (!isValidMobile(info.mobile)) e.mobile = TEXTS.err_mobile;
    if (!pickup) {
      if (info.city.trim().length < 2) e.city = TEXTS.err_city;
      if (info.address.trim().length < 10) e.address = TEXTS.err_address;
      else if (info.address.trim() === location?.address.trim()) e.address = TEXTS.err_unit;
      const pc = toEnDigits(info.postalCode).replace(/\D/g, '');
      if (pc && pc.length !== 10) e.postalCode = TEXTS.err_postal;
    }
    if (!info.slot) e.slot = TEXTS.err_slot;
    if (hasApi && !info.slotId)
      e.slot =
        slotsState === 'loading'
          ? TEXTS.err_slots_loading
          : slotsState === 'error'
            ? TEXTS.err_slots
            : TEXTS.err_slots_none;
    setErrors(e);
    if (!pickup && !location) return change();
    if (Object.keys(e).length) {
      window.setTimeout(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus(), 0);
      return;
    }
    saveShipping({ ...info, method, mobile: normalizeMobile(info.mobile) });
    navigate('/checkout/review');
  };

  return (
    <PageShell>
      <div className={l.grid}>
        <div className={l.intro}>
          <PageIntro
            eyebrow={TEXTS.ship_eyebrow}
            title={TEXTS.ship_title}
            copy={TEXTS.ship_copy}
          />
        </div>
        <div className={l.fullRow}>
          <CheckoutProgress current={2} />
        </div>

        <form
          ref={formRef}
          id="shipping-form"
          className={`${l.mainCol} ${ui.card} ${s.form}`}
          noValidate
          onSubmit={(e) => {
            e.preventDefault();
            submit();
          }}
        >
          <div className={s.heading}>
            <h2 className={s.headingTitle}>
              <Icon src="icons/map-pin.svg" size={20} />
              {TEXTS.ship_form}
            </h2>
            <p className={s.required}>{TEXTS.ship_required}</p>
          </div>

          <fieldset className={s.field} style={{ border: 0, margin: 0, padding: 0 }}>
            <legend className={s.label} style={{ padding: 0, marginBottom: 7 }}>
              {TEXTS.ship_method}
            </legend>
            <div className={s.options}>
              <OptionTile name="delivery" selected={!pickup} onSelect={() => setMethod('courier')} className={s.option}>
                {TEXTS.ship_courier} • {!pickup && location ? `${faNumber(shipping)} تومان` : TEXTS.ship_courier_later}
              </OptionTile>
              <OptionTile name="delivery" selected={pickup} onSelect={() => setMethod('pickup')} className={s.option}>
                {TEXTS.ship_pickup}
              </OptionTile>
            </div>
          </fieldset>

          {!pickup && (
            <p className={s.guidance}>
              📍 {location ? fill(TEXTS.ship_place, { جا: location.address }) : TEXTS.ship_place_missing} {TEXTS.ship_fee_note}{' '}
              <button type="button" className={s.mapLink} onClick={change}>
                {location ? TEXTS.ship_map_change : TEXTS.ship_map_open}
              </button>
            </p>
          )}

          {!pickup && book.length > 0 && (
            <label className={s.field}>
              <span className={s.label}>{TEXTS.ship_saved}</span>
              <select
                className={s.input}
                value={picked?.id ?? ''}
                onChange={(e) => {
                  const a = book.find((x) => String(x.id) === e.target.value);
                  if (a) useAddress(a);
                }}
              >
                <option value="">{TEXTS.ship_new}</option>
                {book.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.title ? `${a.title} • ` : ''}
                    {a.recipient} • {a.city}، {a.line}
                  </option>
                ))}
              </select>
            </label>
          )}

          <div className={s.row}>
            <Field
              label={TEXTS.ship_name}
              value={info.recipient}
              onChange={(e) => set('recipient', e.target.value)}
              error={errors.recipient}
              autoComplete="name"
            />
            <Field
              label={TEXTS.ship_mobile}
              value={info.mobile}
              onChange={(e) => set('mobile', toFaDigits(toEnDigits(e.target.value).replace(/[^\d ]/g, '')))}
              error={errors.mobile}
              dir="ltr"
              inputMode="numeric"
              autoComplete="tel"
              placeholder="۰۹۱۲ ۳۴۵ ۶۷۸۹"
            />
            {!pickup && (
              <Field
                label={TEXTS.ship_city}
                value={info.city}
                onChange={(e) => set('city', e.target.value)}
                error={errors.city}
                autoComplete="address-level2"
              />
            )}
          </div>

          {!pickup && (
            <div className={s.row}>
              <Field
                label={TEXTS.ship_address}
                value={info.address}
                onChange={(e) => set('address', e.target.value)}
                error={errors.address}
                autoComplete="street-address"
                placeholder={TEXTS.ship_address_hint}
              />
              <Field
                label={TEXTS.ship_postal}
                value={info.postalCode}
                onChange={(e) => set('postalCode', toFaDigits(toEnDigits(e.target.value).replace(/\D/g, '').slice(0, 10)))}
                error={errors.postalCode}
                fixed
                dir="ltr"
                inputMode="numeric"
                autoComplete="postal-code"
                placeholder={TEXTS.ship_postal_hint}
              />
            </div>
          )}

          <div className={s.row}>
            <label className={s.field}>
              <span className={s.label}>{pickup ? TEXTS.ship_slot_pickup : TEXTS.ship_slot}</span>
              <select
                className={s.input}
                value={hasApi ? (info.slotId ?? '') : info.slot}
                onChange={(e) => {
                  const pick = slots.find((x) => (hasApi ? x.id : x.label) === e.target.value);
                  slotChosen.current = true;
                  set('slot', pick?.label ?? '');
                  set('slotId', pick?.id || undefined);
                  set('day', pick?.day);
                }}
                aria-invalid={Boolean(errors.slot)}
                disabled={!slots.length}
              >
                {!slots.length && (
                  <option value="">
                    {slotsState === 'loading'
                      ? TEXTS.ship_slots_loading
                      : slotsState === 'error'
                        ? TEXTS.ship_slots_error
                        : TEXTS.ship_slots_none}
                  </option>
                )}
                {slots.map((slot) => (
                  <option key={slot.id || slot.label} value={hasApi ? slot.id : slot.label}>
                    {slot.label}
                  </option>
                ))}
              </select>
              {errors.slot && <span className={s.errorText}>{errors.slot}</span>}
            </label>
            <Field
              label={TEXTS.ship_note}
              value={info.note}
              onChange={(e) => set('note', e.target.value)}
              placeholder={TEXTS.ship_note_hint}
            />
          </div>

          <p className={s.guidance}>
            {pickup
              ? TEXTS.ship_after_pickup
              : TEXTS.ship_after}
          </p>
          <button type="submit" hidden />
        </form>

        <div className={l.asideCol}>
          <OrderSummary actionLabel={TEXTS.ship_next} onAction={submit} />
        </div>
      </div>
    </PageShell>
  );
}

function Field({
  label,
  fixed,
  error,
  ...input
}: {
  label: ReactNode;
  fixed?: boolean;
  error?: string;
} & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className={`${s.field} ${fixed ? s.fieldFixed : ''}`}>
      <span className={s.label}>{label}</span>
      <input className={s.input} aria-invalid={Boolean(error)} {...input} />
      {error && <span className={s.errorText}>{error}</span>}
    </label>
  );
}
