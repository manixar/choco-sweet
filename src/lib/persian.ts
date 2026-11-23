/** Persian / Arabic digits → English digits (for validation and sending to the server). */
export const toEnDigits = (s: string) =>
  s.replace(/[۰-۹]/g, (d) => String('۰۱۲۳۴۵۶۷۸۹'.indexOf(d))).replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));

/** English digits → Persian digits (for display). */
export const toFaDigits = (s: string) => s.replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[+d]);

/** «۰۹۱۲ ۳۴۵ ۶۷۸۹» → «09123456789»; also accepts +98 / 0098 / 9xxxxxxxxx. */
export function normalizeMobile(input: string): string {
  let d = toEnDigits(input).replace(/\D/g, '');
  if (d.startsWith('0098')) d = '0' + d.slice(4);
  else if (d.startsWith('98') && d.length === 12) d = '0' + d.slice(2);
  else if (d.length === 10 && d.startsWith('9')) d = '0' + d;
  return d;
}

export const isValidMobile = (input: string) => /^09\d{9}$/.test(normalizeMobile(input));

/** «09123456789» → «۰۹۱۲ ۳۴۵ ۶۷۸۹» */
export const formatMobile = (m: string) => {
  const d = normalizeMobile(m);
  return toFaDigits(d.length === 11 ? `${d.slice(0, 4)} ${d.slice(4, 7)} ${d.slice(7)}` : d);
};

export const JALALI_MONTHS = [
  'فروردین',
  'اردیبهشت',
  'خرداد',
  'تیر',
  'مرداد',
  'شهریور',
  'مهر',
  'آبان',
  'آذر',
  'دی',
  'بهمن',
  'اسفند',
];

/** Current year in the Persian calendar, e.g. 1405. */
export const currentJalaliYear = () =>
  Number(toEnDigits(new Intl.DateTimeFormat('fa-IR-u-ca-persian', { year: 'numeric' }).format(new Date())).replace(/\D/g, ''));
