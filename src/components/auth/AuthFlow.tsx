import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { useAuth } from '../../state/auth';
import {
  AuthError,
  DEMO_CODE,
  isDemoAuth,
  OTP_LENGTH,
  OTP_TTL_SECONDS,
  requestOtp,
  saveProfile,
  verifyOtp,
  type Profile,
} from '../../services/auth';
import {
  currentJalaliYear,
  formatMobile,
  isValidMobile,
  JALALI_MONTHS,
  normalizeMobile,
  toEnDigits,
  toFaDigits,
} from '../../lib/persian';
import { DonutTimer } from './DonutTimer';
import s from './AuthFlow.module.css';

type Step = 'phone' | 'otp' | 'profile';

const errText = (e: unknown, fallback = 'یه مشکلی پیش اومد؛ دوباره امتحان کن.') =>
  e instanceof AuthError ? e.message : fallback;

/**
 * Three cute steps before the first purchase:
 * 1) "thanks for shopping with us" + mobile number
 * 2) one-time code, with the donut-baking timer
 * 3) about you: first name, last name, mobile, birthday
 */
export function AuthFlow() {
  const { flowOpen, cancelFlow, finishFlow } = useAuth();
  const [step, setStep] = useState<Step>('phone');
  const [mobile, setMobile] = useState('');
  const [token, setToken] = useState('');

  useEffect(() => {
    if (flowOpen) setStep('phone');
  }, [flowOpen]);

  // Escape closes; lock page scroll while open
  useEffect(() => {
    if (!flowOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && cancelFlow();
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [flowOpen, cancelFlow]);

  if (!flowOpen) return null;

  return (
    <div className={s.overlay} onMouseDown={(e) => e.target === e.currentTarget && cancelFlow()}>
      <section className={s.sheet} role="dialog" aria-modal="true" aria-labelledby="auth-title" key={step}>
        <span className={s.grip} aria-hidden />
        <button className={s.close} onClick={cancelFlow} aria-label="بستن">
          ×
        </button>

        {step === 'phone' && (
          <PhoneStep
            initial={mobile}
            onSent={(m) => {
              setMobile(m);
              setStep('otp');
            }}
          />
        )}

        {step === 'otp' && (
          <OtpStep
            mobile={mobile}
            onEdit={() => setStep('phone')}
            onVerified={(t, profile) => {
              setToken(t);
              if (profile) finishFlow({ token: t, profile });
              else setStep('profile');
            }}
          />
        )}

        {step === 'profile' && (
          <ProfileStep
            mobile={mobile}
            onDone={async (profile) => {
              await saveProfile(token, profile);
              finishFlow({ token, profile });
            }}
          />
        )}

        <ol className={s.dots} aria-hidden>
          {(['phone', 'otp', 'profile'] as Step[]).map((st) => (
            <li key={st} className={st === step ? s.dotOn : ''} />
          ))}
        </ol>
      </section>
    </div>
  );
}

/* ---------- 1) mobile number ---------- */
function PhoneStep({ initial, onSent }: { initial: string; onSent: (mobile: string) => void }) {
  const [value, setValue] = useState(initial ? formatMobile(initial) : '');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => input.current?.focus(), []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!isValidMobile(value)) {
      setError('شماره باید ۱۱ رقمی باشه و با ۰۹ شروع بشه 📱');
      input.current?.focus();
      return;
    }
    setBusy(true);
    setError('');
    try {
      const m = normalizeMobile(value);
      await requestOtp(m);
      onSent(m);
    } catch (err) {
      setError(errText(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className={s.body} onSubmit={submit} noValidate>
      <BakeryFriend />
      <h2 id="auth-title" className={s.title}>
        وای، ممنون که می‌خوای از ما بخری! 🥰
      </h2>
      <p className={s.copy}>شماره موبایلت رو بده تا جعبه‌ت رو به اسم خودت ببندیم.</p>

      <label className={`${s.phoneField} ${error ? s.invalid : ''}`}>
        <span className="visually-hidden">شماره موبایل</span>
        <span className={s.flag} aria-hidden>
          📱
        </span>
        <input
          ref={input}
          dir="ltr"
          inputMode="numeric"
          autoComplete="tel"
          placeholder="۰۹۱۲ ۳۴۵ ۶۷۸۹"
          value={value}
          maxLength={16}
          onChange={(e) => {
            setValue(toFaDigits(toEnDigits(e.target.value).replace(/[^\d+ ]/g, '')));
            setError('');
          }}
          aria-invalid={Boolean(error)}
          aria-describedby="phone-error"
        />
      </label>
      <p id="phone-error" className={s.error} role="alert">
        {error}
      </p>

      <button className={s.primary} disabled={busy}>
        {busy ? <span className={s.spinner} aria-label="در حال ارسال" /> : 'کد تأیید رو بفرست 🍩'}
      </button>
      <p className={s.fine}>قول می‌دیم فقط برای خبرهای خوشمزه بهت پیام بدیم.</p>
    </form>
  );
}

/* ---------- 2) one-time code ---------- */
function OtpStep({
  mobile,
  onEdit,
  onVerified,
}: {
  mobile: string;
  onEdit: () => void;
  onVerified: (token: string, profile?: Profile) => void;
}) {
  const [digits, setDigits] = useState<string[]>(() => Array(OTP_LENGTH).fill(''));
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [ttl, setTtl] = useState(OTP_TTL_SECONDS);
  const [endsAt, setEndsAt] = useState(() => Date.now() + OTP_TTL_SECONDS * 1000);
  const [now, setNow] = useState(Date.now());
  const [shake, setShake] = useState(0);
  const boxes = useRef<(HTMLInputElement | null)[]>([]);

  const remaining = Math.max(0, Math.ceil((endsAt - now) / 1000));

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 250);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => boxes.current[0]?.focus(), []);

  const submit = async (code: string) => {
    if (code.length !== OTP_LENGTH || busy) return;
    if (Date.now() > endsAt) {
      setError('این کد منقضی شده؛ یه کد تازه بگیر.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      const r = await verifyOtp(mobile, code);
      onVerified(r.token, r.profile);
    } catch (err) {
      setError(errText(err));
      setShake((n) => n + 1);
      setDigits(Array(OTP_LENGTH).fill(''));
      window.setTimeout(() => boxes.current[0]?.focus(), 0);
    } finally {
      setBusy(false);
    }
  };

  const fill = (raw: string) => {
    const clean = toEnDigits(raw).replace(/\D/g, '').slice(0, OTP_LENGTH);
    const next = Array.from({ length: OTP_LENGTH }, (_, i) => clean[i] ?? '');
    setDigits(next);
    boxes.current[Math.min(clean.length, OTP_LENGTH - 1)]?.focus();
    if (clean.length === OTP_LENGTH) submit(clean);
  };

  // Android Chrome can read the SMS code by itself (needs the SMS to end with «@domain #code»)
  useEffect(() => {
    if (!('OTPCredential' in window)) return;
    const ac = new AbortController();
    navigator.credentials
      .get({ otp: { transport: ['sms'] }, signal: ac.signal } as CredentialRequestOptions)
      .then((c) => {
        const code = (c as unknown as { code?: string } | null)?.code;
        if (code) fill(code);
      })
      .catch(() => {});
    return () => ac.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const resend = async () => {
    setBusy(true);
    setError('');
    try {
      const r = await requestOtp(mobile);
      setTtl(r.ttl);
      setEndsAt(Date.now() + r.ttl * 1000);
      setNow(Date.now());
      setDigits(Array(OTP_LENGTH).fill(''));
      window.setTimeout(() => boxes.current[0]?.focus(), 0);
    } catch (err) {
      setError(errText(err, 'ارسال دوباره نشد؛ چند لحظه دیگه امتحان کن.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={s.body}>
      <h2 id="auth-title" className={s.title}>
        کد رو برات فرستادیم 💌
      </h2>
      <p className={s.copy}>
        به شمارهٔ{' '}
        <bdi dir="ltr" className={s.mobile}>
          {formatMobile(mobile)}
        </bdi>{' '}
        •{' '}
        <button type="button" className={s.link} onClick={onEdit}>
          ویرایش شماره
        </button>
      </p>

      <div className={`${s.otp} ${shake ? s.shake : ''}`} key={shake} dir="ltr" role="group" aria-label="کد تأیید">
        {digits.map((d, i) => (
          <input
            key={i}
            ref={(el) => {
              boxes.current[i] = el;
            }}
            className={`${s.box} ${d ? s.boxFilled : ''}`}
            inputMode="numeric"
            autoComplete={i === 0 ? 'one-time-code' : 'off'}
            maxLength={OTP_LENGTH}
            value={d ? toFaDigits(d) : ''}
            aria-label={`رقم ${toFaDigits(String(i + 1))}`}
            disabled={busy}
            onChange={(e) => {
              const v = toEnDigits(e.target.value).replace(/\D/g, '');
              if (v.length > 1) return fill(digits.slice(0, i).join('') + v); // pasted or auto-filled
              const next = [...digits];
              next[i] = v;
              setDigits(next);
              setError('');
              if (v && i < OTP_LENGTH - 1) boxes.current[i + 1]?.focus();
              if (next.every(Boolean)) submit(next.join(''));
            }}
            onKeyDown={(e) => {
              if (e.key === 'Backspace' && !digits[i] && i > 0) boxes.current[i - 1]?.focus();
              if (e.key === 'ArrowLeft' && i > 0) boxes.current[i - 1]?.focus();
              if (e.key === 'ArrowRight' && i < OTP_LENGTH - 1) boxes.current[i + 1]?.focus();
            }}
            onPaste={(e) => {
              e.preventDefault();
              fill(e.clipboardData.getData('text'));
            }}
          />
        ))}
      </div>
      <p className={s.error} role="alert">
        {busy ? 'دارم چکش می‌کنم…' : error}
      </p>

      <DonutTimer remaining={remaining} total={ttl} />

      {remaining <= 0 ? (
        <button className={s.primary} onClick={resend} disabled={busy}>
          ارسال مجدد کد 🔁
        </button>
      ) : (
        <button className={s.primary} onClick={() => submit(digits.join(''))} disabled={busy || digits.some((d) => !d)}>
          تأیید کد
        </button>
      )}

      {isDemoAuth && (
        <p className={s.demo}>
          حالت آزمایشی، پیامکی ارسال نمی‌شه • کد: <bdi dir="ltr">{toFaDigits(DEMO_CODE)}</bdi>
        </p>
      )}
    </div>
  );
}

/* ---------- 3) about you ---------- */
function ProfileStep({ mobile, onDone }: { mobile: string; onDone: (p: Profile) => Promise<void> }) {
  const [first, setFirst] = useState('');
  const [last, setLast] = useState('');
  const [day, setDay] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const firstInput = useRef<HTMLInputElement>(null);

  const thisYear = useMemo(currentJalaliYear, []);
  const years = useMemo(() => Array.from({ length: 90 }, (_, i) => thisYear - 6 - i), [thisYear]);
  const maxDay = month && Number(month) > 6 ? 30 : 31;

  useEffect(() => firstInput.current?.focus(), []);
  useEffect(() => {
    if (Number(day) > maxDay) setDay(String(maxDay));
  }, [day, maxDay]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const err: Record<string, string> = {};
    const name = /^[؀-ۿ‌\s]{2,}$/;
    if (!name.test(first.trim())) err.first = 'نامت رو فارسی بنویس';
    if (!name.test(last.trim())) err.last = 'نام خانوادگی رو فارسی بنویس';
    if (!day || !month || !year) err.birth = 'روز، ماه و سال تولدت رو انتخاب کن';
    setErrors(err);
    if (Object.keys(err).length) return;
    setBusy(true);
    try {
      await onDone({
        mobile,
        firstName: first.trim(),
        lastName: last.trim(),
        birthDate: `${year}/${month.padStart(2, '0')}/${day.padStart(2, '0')}`,
      });
    } catch (e2) {
      setErrors({ form: errText(e2, 'ذخیره نشد؛ دوباره امتحان کن.') });
      setBusy(false);
    }
  };

  return (
    <form className={s.body} onSubmit={submit} noValidate>
      <div className={s.welcomeBadge} aria-hidden>
        🎀
      </div>
      <h2 id="auth-title" className={s.title}>
        خوش اومدی به خانوادهٔ چوکوبار!
      </h2>
      <p className={s.copy}>یه کم خودت رو معرفی کن تا جعبه‌هات رو به اسم خودت بپیچیم.</p>

      <div className={s.grid2}>
        <label className={s.field}>
          <span>نام</span>
          <input
            ref={firstInput}
            value={first}
            onChange={(e) => setFirst(e.target.value)}
            autoComplete="given-name"
            aria-invalid={Boolean(errors.first)}
          />
          <em>{errors.first}</em>
        </label>
        <label className={s.field}>
          <span>نام خانوادگی</span>
          <input
            value={last}
            onChange={(e) => setLast(e.target.value)}
            autoComplete="family-name"
            aria-invalid={Boolean(errors.last)}
          />
          <em>{errors.last}</em>
        </label>
      </div>

      <label className={s.field}>
        <span>شماره موبایل</span>
        <div className={s.verified}>
          <input value={formatMobile(mobile)} readOnly dir="ltr" />
          <b>تأیید شد ✓</b>
        </div>
      </label>

      <fieldset className={s.field}>
        <legend>تاریخ تولد</legend>
        <div className={s.birth}>
          <select value={day} onChange={(e) => setDay(e.target.value)} aria-label="روز" aria-invalid={Boolean(errors.birth && !day)}>
            <option value="">روز</option>
            {Array.from({ length: maxDay }, (_, i) => (
              <option key={i} value={String(i + 1)}>
                {toFaDigits(String(i + 1))}
              </option>
            ))}
          </select>
          <select value={month} onChange={(e) => setMonth(e.target.value)} aria-label="ماه" aria-invalid={Boolean(errors.birth && !month)}>
            <option value="">ماه</option>
            {JALALI_MONTHS.map((m, i) => (
              <option key={m} value={String(i + 1)}>
                {m}
              </option>
            ))}
          </select>
          <select value={year} onChange={(e) => setYear(e.target.value)} aria-label="سال" aria-invalid={Boolean(errors.birth && !year)}>
            <option value="">سال</option>
            {years.map((y) => (
              <option key={y} value={String(y)}>
                {toFaDigits(String(y))}
              </option>
            ))}
          </select>
        </div>
        <em className={errors.birth ? s.emError : ''}>{errors.birth || 'روز تولدت یه شیرینی مهمون مایی 🎂'}</em>
      </fieldset>

      <p className={s.error} role="alert">
        {errors.form}
      </p>
      <button className={s.primary} disabled={busy}>
        {busy ? <span className={s.spinner} aria-label="در حال ذخیره" /> : 'بزن بریم سراغ شیرینی‌ها 🧁'}
      </button>
    </form>
  );
}

/* a smiling pastry box that waves */
function BakeryFriend() {
  return (
    <svg viewBox="0 0 160 120" className={s.friend} aria-hidden>
      <ellipse cx="80" cy="112" rx="46" ry="6" fill="rgba(59,31,26,.12)" />
      <g className={s.friendBody}>
        <path d="M58 40 Q80 16 102 40 Z" fill="#d9964c" />
        <path d="M66 38 Q80 24 94 38" fill="none" stroke="#b5732f" strokeWidth="2" />
        <path d="M34 50 L126 50 L120 108 Q119 112 115 112 L45 112 Q41 112 40 108 Z" fill="#fffdf9" stroke="#e6dacb" strokeWidth="2" />
        <rect x="30" y="40" width="100" height="14" rx="5" fill="#a3243b" />
        <path d="M34 47 h92" stroke="#fcefdc" strokeWidth="3" strokeDasharray="8 8" />
        <circle cx="64" cy="78" r="5" fill="#3b1f1a" />
        <circle cx="96" cy="78" r="5" fill="#3b1f1a" />
        <circle cx="66" cy="76" r="1.6" fill="#fff" />
        <circle cx="98" cy="76" r="1.6" fill="#fff" />
        <ellipse cx="54" cy="90" rx="7" ry="4" fill="#f4a3a8" opacity=".7" />
        <ellipse cx="106" cy="90" rx="7" ry="4" fill="#f4a3a8" opacity=".7" />
        <path d="M72 90 Q80 98 88 90" fill="none" stroke="#3b1f1a" strokeWidth="3" strokeLinecap="round" />
      </g>
      <g className={s.friendHand} style={{ transformOrigin: '128px 74px' }}>
        <path d="M126 74 q14 -6 18 -20" fill="none" stroke="#a3243b" strokeWidth="5" strokeLinecap="round" />
        <circle cx="145" cy="52" r="6" fill="#fcefdc" stroke="#a3243b" strokeWidth="2.5" />
      </g>
      <path d="M22 30 l3 6 6 2 -6 2 -3 6 -3 -6 -6 -2 6 -2 z" fill="#f6c42f" className={s.twinkle} />
      <path d="M140 22 c0 -4 6 -4 6 0 c0 -4 6 -4 6 0 c0 5 -6 8 -6 8 s-6 -3 -6 -8z" fill="#e8485a" className={s.heart} />
    </svg>
  );
}
