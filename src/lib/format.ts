const nf = new Intl.NumberFormat('fa-IR', { useGrouping: true });

/** 240000 → «۲۴۰٬۰۰۰» */
export const faNumber = (n: number) => nf.format(n);

/** 240000 → «۲۴۰٬۰۰۰ تومان» */
export const toman = (n: number) => `${faNumber(n)} تومان`;

/** 5 → «۰۵» */
export const faIndex = (n: number) =>
  new Intl.NumberFormat('fa-IR', { minimumIntegerDigits: 2, useGrouping: false }).format(n);

/** Public asset path (files downloaded by `npm run assets`). */
/** A file in public/assets, or a full address (server images) as-is. */
export const asset = (path: string) =>
  /^(https?:)?\/\//.test(path) || path.startsWith('data:') ? path : `${import.meta.env.BASE_URL}assets/${path}`;

/** «یکشنبه ۲۰ دی» from 2027-01-10 */
export const birthdayText = (iso: string) => {
  const d = new Date(`${iso}T12:00:00+03:30`);
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('fa-IR-u-ca-persian', { timeZone: 'Asia/Tehran', ...o }).format(d);
  return `${f({ weekday: 'long' })} ${f({ day: 'numeric' })} ${f({ month: 'long' })}`;
};
