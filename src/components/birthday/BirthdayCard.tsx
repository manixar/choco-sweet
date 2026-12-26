import { useState } from 'react';
import { products } from '../../data/products';
import { fill, TEXTS } from '../../data/site';
import { asset, birthdayText, faNumber } from '../../lib/format';
import { hasApi } from '../../services/api';
import { keepBirthWish, saveProfile } from '../../services/auth';
import { useAuth } from '../../state/auth';
import { BirthDate } from '../auth/BirthDate';
import s from './BirthdayCard.module.css';
import { BIRTHDAY } from '../../lib/delivery';

export const BIRTHDAY_CATEGORY = 'birthday';
/** The home page starts reminding this many days ahead (the admin panel does the same). */
const REMIND_DAYS = 10;

/** Home page: asks for the birthday, and reminds the customer some days before it. */
export function BirthdayCard({ onShowCakes }: { onShowCakes: () => void }) {
  const { session, ready, requireLogin, updateProfile } = useAuth();
  const [birth, setBirth] = useState<string | null>('');
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  if (!hasApi || !BIRTHDAY.percent) return null;

  const profile = ready ? session!.profile! : null;
  const info = profile?.birthday;
  const hasCakes = products.some((p) => p.category === BIRTHDAY_CATEGORY);

  const save = async () => {
    if (!birth) return setError(TEXTS.bd_err_date);
    setError('');
    if (!profile) {
      keepBirthWish(birth); // saved right after the login, see state/auth.tsx
      return requireLogin(undefined, () => keepBirthWish(null));
    }
    setBusy(true);
    try {
      updateProfile(await saveProfile(session!.token, { ...profile, birthDate: birth }));
      setEditing(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : TEXTS.bd_err_save);
    } finally {
      setBusy(false);
    }
  };

  const asking = editing || !profile?.birthDate;
  const soon = Boolean(info && info.days_left <= REMIND_DAYS);
  const open = info?.discount_date === info?.date;
  const percent = `${faNumber(info?.percent ?? BIRTHDAY.percent)}٪`;

  return (
    <section className={s.card} aria-label="تولد شما">
      <img src={asset('products/birthday-cake.svg')} alt="کیک تولد" className={s.cake} />
      <div className={s.body}>
        {asking ? (
          <>
            <h2 className={s.title}>{TEXTS.birthday_title}</h2>
            <p className={s.copy}>{fill(TEXTS.birthday_copy, { درصد: percent })}</p>
            <div className={s.form}>
              <BirthDate value={profile?.birthDate} onChange={setBirth} error={error} />
              <button type="button" className={s.button} onClick={() => void save()} disabled={busy}>
                {busy ? TEXTS.bd_saving : TEXTS.bd_save}
              </button>
            </div>
          </>
        ) : (
          <>
            <h2 className={s.title}>
              {!soon ? TEXTS.bd_known : info!.days_left === 0 ? TEXTS.bd_today : fill(TEXTS.bd_soon, { تعداد: faNumber(info!.days_left) })}
            </h2>
            <p className={s.copy}>
              {!info
                ? TEXTS.bd_saved
                : open
                  ? fill(TEXTS.bd_open, { روز: birthdayText(info.discount_date), درصد: percent })
                  : fill(TEXTS.bd_next, { درصد: percent })}
            </p>
            <div className={s.actions}>
              {hasCakes && (
                <button type="button" className={s.button} onClick={onShowCakes}>
                  {TEXTS.bd_cakes}
                </button>
              )}
              <button type="button" className={s.link} onClick={() => { setBirth(profile!.birthDate); setEditing(true); }}>
                {TEXTS.bd_change}
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
