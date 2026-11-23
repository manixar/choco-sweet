/* ─────────────────────────────────────────────
   Login with mobile number + one-time code (OTP).

   With a backend: set VITE_API_URL (e.g. https://api.chocobar.ir) at build time.
   The app then calls:
     POST {API}/auth/otp/request   { mobile }              → { ttl?: number }
     POST {API}/auth/otp/verify    { mobile, code }        → { token, profile? }
     PUT  {API}/me                 { firstName, ... }      (Authorization: Bearer token)

   Without it (demo mode) no SMS is sent: the code is always DEMO_CODE and the
   modal shows it, so the flow can be tried end to end.
   ───────────────────────────────────────────── */

export const OTP_LENGTH = 5;
export const OTP_TTL_SECONDS = 120;
export const DEMO_CODE = '12345';

const API = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '');
export const isDemoAuth = !API;

export interface Profile {
  mobile: string; // 09xxxxxxxxx
  firstName: string;
  lastName: string;
  /** Persian calendar, «1375/06/21» */
  birthDate: string;
}

export class AuthError extends Error {}

async function call<T>(path: string, init: RequestInit & { token?: string } = {}): Promise<T> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init.token ? { Authorization: `Bearer ${init.token}` } : {}),
      ...init.headers,
    },
  }).catch(() => {
    throw new AuthError('اتصال به سرور برقرار نشد؛ اینترنتت رو چک کن.');
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new AuthError(
      body.message ||
        (res.status === 429 ? 'زیادی تلاش کردی؛ چند دقیقه دیگه دوباره امتحان کن.' : 'یه مشکلی پیش اومد؛ دوباره امتحان کن.'),
    );
  }
  return res.status === 204 ? (undefined as T) : res.json();
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

export async function requestOtp(mobile: string): Promise<{ ttl: number }> {
  if (isDemoAuth) {
    await wait(600);
    return { ttl: OTP_TTL_SECONDS };
  }
  const r = await call<{ ttl?: number }>('/auth/otp/request', { method: 'POST', body: JSON.stringify({ mobile }) });
  return { ttl: r?.ttl ?? OTP_TTL_SECONDS };
}

export async function verifyOtp(mobile: string, code: string): Promise<{ token: string; profile?: Profile }> {
  if (isDemoAuth) {
    await wait(700);
    if (code !== DEMO_CODE) throw new AuthError('این کد درست نیست؛ یه بار دیگه نگاش کن 🧐');
    return { token: `demo-${mobile}` };
  }
  return call('/auth/otp/verify', { method: 'POST', body: JSON.stringify({ mobile, code }) });
}

export async function saveProfile(token: string, profile: Profile): Promise<void> {
  if (isDemoAuth) {
    await wait(400);
    return;
  }
  await call('/me', { method: 'PUT', token, body: JSON.stringify(profile) });
}
