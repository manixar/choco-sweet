/* ─────────────────────────────────────────────
   Login with mobile number + one-time code (OTP).

   With the server (VITE_API_URL set, see services/api.ts):
     POST /api/v1/auth/otp/request/  { mobile }          → { mobile, expires_in }
     POST /api/v1/auth/otp/verify/   { mobile, code }    → { token, user }
     PATCH /api/v1/me/               { first_name, ... } (Authorization: Bearer token)
     POST /api/v1/auth/logout/

   Without it (demo mode) no SMS is sent: the code is always DEMO_CODE and the
   modal shows it, so the flow can be tried end to end.
   ───────────────────────────────────────────── */

import { api, ApiError, hasApi } from './api';

/** digits in the SMS code; set VITE_OTP_LENGTH if the server sends a different length */
export const OTP_LENGTH = Number(import.meta.env.VITE_OTP_LENGTH) || 5;
export const OTP_TTL_SECONDS = 120;
export const DEMO_CODE = '12345';

export const isDemoAuth = !hasApi;

export interface Profile {
  mobile: string; // 09xxxxxxxxx
  firstName: string;
  lastName: string;
  /** Persian calendar, «1375/06/21» */
  birthDate: string;
}

/** The server's user, as /auth/otp/verify/ and /me/ return it. */
export interface ApiUser {
  id: number;
  mobile: string;
  first_name?: string | null;
  last_name?: string | null;
  birth_date?: string | null;
  is_admin: boolean;
}

export class AuthError extends Error {}

/** A user with a name counts as a finished profile; otherwise the "about you" step is shown. */
export const profileFromUser = (u: ApiUser): Profile | undefined =>
  u.first_name && u.last_name
    ? { mobile: u.mobile, firstName: u.first_name, lastName: u.last_name, birthDate: u.birth_date ?? '' }
    : undefined;

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Server errors become AuthError, which the login modal shows as-is. */
async function guard<T>(run: () => Promise<T>, fallback?: string): Promise<T> {
  try {
    return await run();
  } catch (e) {
    if (e instanceof ApiError) {
      const bad = e.status === 400 && fallback;
      throw new AuthError(bad && !/[\u0600-\u06FF]/.test(e.message) ? fallback : e.message);
    }
    throw new AuthError('یه مشکلی پیش اومد؛ دوباره امتحان کن.');
  }
}

export async function requestOtp(mobile: string): Promise<{ ttl: number }> {
  if (isDemoAuth) {
    await wait(600);
    return { ttl: OTP_TTL_SECONDS };
  }
  const r = await guard(
    () => api<{ expires_in?: number }>('/auth/otp/request/', { method: 'POST', body: { mobile } }),
    'این شماره رو قبول نکرد؛ یه بار دیگه چکش کن.',
  );
  return { ttl: r?.expires_in || OTP_TTL_SECONDS };
}

export async function verifyOtp(mobile: string, code: string): Promise<{ token: string; profile?: Profile }> {
  if (isDemoAuth) {
    await wait(700);
    if (code !== DEMO_CODE) throw new AuthError('این کد درست نیست؛ یه بار دیگه نگاش کن 🧐');
    return { token: `demo-${mobile}` };
  }
  const r = await guard(
    () => api<{ token: string; user: ApiUser }>('/auth/otp/verify/', { method: 'POST', body: { mobile, code } }),
    'این کد درست نیست؛ یه بار دیگه نگاش کن 🧐',
  );
  return { token: r.token, profile: profileFromUser(r.user) };
}

export async function saveProfile(token: string, profile: Profile): Promise<void> {
  if (isDemoAuth) {
    await wait(400);
    return;
  }
  await guard(() =>
    api('/me/', {
      method: 'PATCH',
      auth: token,
      body: { first_name: profile.firstName, last_name: profile.lastName, birth_date: profile.birthDate || null },
    }),
  );
}

/** Tell the server to forget the token. Never blocks logging out on this device. */
export async function logoutRemote(token: string): Promise<void> {
  if (isDemoAuth || token.startsWith('demo-')) return;
  await api('/auth/logout/', { method: 'POST', auth: token }).catch(() => undefined);
}
