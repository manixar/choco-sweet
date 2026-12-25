import { useMemo, useState } from 'react';
import { faNumber } from '../../lib/format';
import { currentJalaliYear, JALALI_MONTHS, toFaDigits } from '../../lib/persian';
import s from './AuthFlow.module.css';
import { TEXTS, fill } from '../../data/texts';
import { BIRTHDAY } from '../../lib/delivery';

const note = () =>
  BIRTHDAY.percent ? fill(TEXTS.bd_note, { درصد: `${faNumber(BIRTHDAY.percent)}٪`, روز: faNumber(BIRTHDAY.wait_days) }) : '';

/** Optional birthday. Gives «1378/06/21», '' when empty, or null while only some of the three are chosen. */
export function BirthDate({ value, onChange, error }: { value?: string; onChange: (v: string | null) => void; error?: string }) {
  const [d, setD] = useState(() => {
    const [year = '', month = '', day = ''] = (value ?? '').split('/');
    return { day: day && String(Number(day)), month: month && String(Number(month)), year };
  });
  const thisYear = useMemo(currentJalaliYear, []);
  const maxDay = d.month && Number(d.month) > 6 ? 30 : 31;

  const set = (part: Partial<typeof d>) => {
    const n = { ...d, ...part };
    if (Number(n.month) > 6 && Number(n.day) > 30) n.day = '30';
    setD(n);
    const chosen = [n.day, n.month, n.year].filter(Boolean).length;
    onChange(chosen === 0 ? '' : chosen < 3 ? null : `${n.year}/${n.month.padStart(2, '0')}/${n.day.padStart(2, '0')}`);
  };

  return (
    <fieldset className={s.field}>
      <legend>{TEXTS.bd_field}</legend>
      <div className={s.birth}>
        <select value={d.day} onChange={(e) => set({ day: e.target.value })} aria-label="روز" aria-invalid={Boolean(error && !d.day)}>
          <option value="">روز</option>
          {Array.from({ length: maxDay }, (_, i) => (
            <option key={i} value={String(i + 1)}>
              {toFaDigits(String(i + 1))}
            </option>
          ))}
        </select>
        <select value={d.month} onChange={(e) => set({ month: e.target.value })} aria-label="ماه" aria-invalid={Boolean(error && !d.month)}>
          <option value="">ماه</option>
          {JALALI_MONTHS.map((m, i) => (
            <option key={m} value={String(i + 1)}>
              {m}
            </option>
          ))}
        </select>
        <select value={d.year} onChange={(e) => set({ year: e.target.value })} aria-label="سال" aria-invalid={Boolean(error && !d.year)}>
          <option value="">سال</option>
          {Array.from({ length: 90 }, (_, i) => String(thisYear - 6 - i)).map((y) => (
            <option key={y} value={y}>
              {toFaDigits(y)}
            </option>
          ))}
        </select>
      </div>
      <em className={error ? s.emError : ''}>{error || note()}</em>
    </fieldset>
  );
}
