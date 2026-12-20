import { useEffect, useMemo, useRef, useState, type InputHTMLAttributes, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageShell } from '../../components/layout/PageShell';
import { Icon } from '../../components/ui/Icon';
import { CheckoutProgress, OptionTile, OrderSummary, PageIntro, ui } from '../../components/ui/ui';
import { useAuth } from '../../state/auth';
import { useCart } from '../../state/cart';
import { deliverySlots, loadShipping, saveShipping, type ShippingInfo } from '../../state/checkout';
import { formatMobile, isValidMobile, normalizeMobile, toEnDigits, toFaDigits } from '../../lib/persian';
import { faNumber } from '../../lib/format';
import { SHIPPING_FEE } from '../../data/products';
import { hasApi } from '../../services/api';
import { fetchSlots, type DeliverySlot } from '../../services/delivery';
import l from '../../styles/checkout-layout.module.css';
import s from './Shipping.module.css';

type Errors = Partial<Record<keyof ShippingInfo, string>>;

export default function Shipping() {
  const navigate = useNavigate();
  const { session } = useAuth();
  const { method, setMethod } = useCart();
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

  useEffect(() => {
    if (!hasApi) return;
    fetchSlots()
      .then((list) => {
        setSlots(list);
        setSlotsState('ready');
        // keep the window picked last time if it still has room
        setInfo((i) => {
          const pick = list.find((x) => x.id === i.slotId) ?? list[0];
          return { ...i, slot: pick?.label ?? '', slotId: pick?.id };
        });
      })
      .catch(() => setSlotsState('error'));
  }, []);

  // Fill in what we know from the customer's account.
  const profile = session?.profile;
  useEffect(() => {
    if (!profile) return;
    setInfo((i) => ({
      ...i,
      recipient: i.recipient || `${profile.firstName} ${profile.lastName}`,
      mobile: i.mobile || formatMobile(profile.mobile),
    }));
  }, [profile]);

  const set = <K extends keyof ShippingInfo>(k: K, v: ShippingInfo[K]) => {
    setInfo((i) => ({ ...i, [k]: v }));
    setErrors((e) => ({ ...e, [k]: undefined }));
  };

  const pickup = method === 'pickup';

  const submit = () => {
    const e: Errors = {};
    if (info.recipient.trim().length < 3) e.recipient = 'نام و نام خانوادگی گیرنده رو بنویس';
    if (!isValidMobile(info.mobile)) e.mobile = 'شماره موبایل ۱۱ رقمی که با ۰۹ شروع بشه';
    if (!pickup) {
      if (info.city.trim().length < 2) e.city = 'شهر رو بنویس';
      if (info.address.trim().length < 10) e.address = 'نشانی کامل با پلاک و واحد';
      const pc = toEnDigits(info.postalCode).replace(/\D/g, '');
      if (pc && pc.length !== 10) e.postalCode = 'کد پستی ۱۰ رقمیه';
    }
    if (!info.slot) e.slot = 'یه بازهٔ تحویل انتخاب کن';
    if (hasApi && !info.slotId)
      e.slot =
        slotsState === 'loading'
          ? 'بازه‌های تحویل هنوز در راهه؛ یه لحظه صبر کن.'
          : slotsState === 'error'
            ? 'بازه‌های تحویل از سرور نیومد؛ صفحه رو دوباره باز کن.'
            : 'فعلاً بازهٔ خالی برای تحویل نداریم.';
    setErrors(e);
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
            eyebrow="جزئیات یک تحویل بی‌نقص"
            title="تازگی را کجا تحویل بدهیم؟"
            copy="مشخصات گیرنده و زمان دلخواهتان را وارد کنید؛ شیرینی‌ها همان روز پخته می‌شوند."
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
              گیرنده و نشانی تحویل
            </h2>
            <p className={s.required}>فیلدهای ستاره‌دار الزامی‌اند</p>
          </div>

          <fieldset className={s.field} style={{ border: 0, margin: 0, padding: 0 }}>
            <legend className={s.label} style={{ padding: 0, marginBottom: 7 }}>
              روش دریافت *
            </legend>
            <div className={s.options}>
              <OptionTile name="delivery" selected={!pickup} onSelect={() => setMethod('courier')} className={s.option}>
                پیک محافظ تازگی • {faNumber(SHIPPING_FEE)} تومان
              </OptionTile>
              <OptionTile name="delivery" selected={pickup} onSelect={() => setMethod('pickup')} className={s.option}>
                دریافت حضوری • رایگان
              </OptionTile>
            </div>
          </fieldset>

          <div className={s.row}>
            <Field
              label="نام و نام خانوادگی گیرنده *"
              value={info.recipient}
              onChange={(e) => set('recipient', e.target.value)}
              error={errors.recipient}
              autoComplete="name"
            />
            <Field
              label="شمارهٔ همراه *"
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
                label="شهر *"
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
                label="نشانی کامل، پلاک و واحد *"
                value={info.address}
                onChange={(e) => set('address', e.target.value)}
                error={errors.address}
                autoComplete="street-address"
                placeholder="خیابان، کوچه، پلاک، واحد"
              />
              <Field
                label="کد پستی"
                value={info.postalCode}
                onChange={(e) => set('postalCode', toFaDigits(toEnDigits(e.target.value).replace(/\D/g, '').slice(0, 10)))}
                error={errors.postalCode}
                fixed
                dir="ltr"
                inputMode="numeric"
                autoComplete="postal-code"
                placeholder="۱۰ رقم (اختیاری)"
              />
            </div>
          )}

          <div className={s.row}>
            <label className={s.field}>
              <span className={s.label}>{pickup ? 'روز و ساعت دریافت *' : 'روز و بازهٔ تحویل *'}</span>
              <select
                className={s.input}
                value={hasApi ? (info.slotId ?? '') : info.slot}
                onChange={(e) => {
                  const pick = slots.find((x) => (hasApi ? x.id : x.label) === e.target.value);
                  set('slot', pick?.label ?? '');
                  set('slotId', pick?.id || undefined);
                }}
                aria-invalid={Boolean(errors.slot)}
                disabled={!slots.length}
              >
                {!slots.length && (
                  <option value="">
                    {slotsState === 'loading'
                      ? 'در حال گرفتن بازه‌های تحویل…'
                      : slotsState === 'error'
                        ? 'بازه‌ها از سرور نیومد'
                        : 'فعلاً بازهٔ خالی نیست'}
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
              label="یادداشت سفارش (اختیاری)"
              value={info.note}
              onChange={(e) => set('note', e.target.value)}
              placeholder="مثلاً: پیش از رسیدن تماس بگیرید"
            />
          </div>

          <p className={s.guidance}>
            {pickup
              ? 'سفارش‌تان در بازهٔ انتخابی، تازه و بسته‌بندی‌شده در کارگاه چوکوبار آماده است.'
              : 'شیرینی‌ها در روز تحویل پخت و با بسته‌بندی محافظ ارسال می‌شوند.'}
          </p>
          <button type="submit" hidden />
        </form>

        <div className={l.asideCol}>
          <OrderSummary actionLabel="ادامه و بازبینی سفارش" onAction={submit} />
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
