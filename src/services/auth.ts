/* ─────────────────────────────────────────────
   Login with mobile number + one-time code (OTP).

   With the server (VITE_API_URL set, see services/api.ts):
     POST /api/v1/auth/otp/request/  { mobile }          → { mobile, expires_in }
     POST /api/v1/auth/otp/verify/   { mobile, code }    → { token, is_new, user }
     GET   /api/v1/me/               → the user, read again on every visit
     PATCH /api/v1/me/               { first_name, ... } (Authorization: Bearer token)
     POST /api/v1/auth/logout/

   Without it (demo mode) no SMS is sent: the code is always DEMO_CODE and the
   modal shows it, so the flow can be tried end to end.
   ───────────────────────────────────────────── */

import { api, ApiError, hasApi } from './api';
import { TEXTS } from '../data/texts';

/** digits in the SMS code: the server sends 6, demo mode uses 5 (VITE_OTP_LENGTH overrides) */
export const OTP_LENGTH = Number(import.meta.env.VITE_OTP_LENGTH) || (hasApi ? 6 : 5);
export const OTP_TTL_SECONDS = 120;
export const DEMO_CODE = '12345';

export const isDemoAuth = !hasApi;

export interface Profile {
  mobile: string; // 09xxxxxxxxx
  firstName: string;
  lastName: string;
  /** Persian calendar, «1375/06/21» */
  birthDate: string;
  /** worked out by the server (days as 2027-01-10) */
  birthday?: Birthday | null;
}

export interface Birthday {
  date: string;
  days_left: number;
  /** delivery on this day gives `percent` off one birthday cake */
  discount_date: string;
  percent: number;
}

/** The server's user, as /auth/otp/verify/ and /me/ return it. */
export interface ApiUser {
  id: number;
  mobile: string;
  first_name?: string | null;
  last_name?: string | null;
  birth_date?: string | null;
  birthday?: Birthday | null;
  is_admin: boolean;
}

export class AuthError extends Error {}

/** Name and birthday are optional, so any of them can be ''. */
export const profileFromUser = (u: ApiUser): Profile => ({
  mobile: u.mobile,
  firstName: u.first_name ?? '',
  lastName: u.last_name ?? '',
  birthDate: u.birth_date ?? '',
  birthday: u.birthday,
});

export const fullName = (p: Profile) => `${p.firstName} ${p.lastName}`.trim();

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Server errors become AuthError, which the login modal shows as-is. */
async function guard<T>(run: () => Promise<T>, fallback?: string): Promise<T> {
  try {
    return await run();
  } catch (e) {
    if (e instanceof ApiError) {
      // 400 = the server refused (e.g. a wrong code); a Persian message from the server itself wins
      if (e.status === 400 && fallback) {
        const serverSaidPersian = /[\u0600-\u06FF]/.test(e.message) && !e.message.startsWith('یه مشکلی');
        throw new AuthError(serverSaidPersian ? e.message : fallback);
      }
      throw new AuthError(e.message);
    }
    throw new AuthError(TEXTS.net_error);
  }
}

export async function requestOtp(mobile: string): Promise<{ ttl: number }> {
  if (isDemoAuth) {
    await wait(600);
    return { ttl: OTP_TTL_SECONDS };
  }
  const r = await guard(
      () => api<{ expires_in?: number }>('/auth/otp/request/', { method: 'POST', body: { mobile } }),
      TEXTS.otp_bad_number,
  );
  return { ttl: r?.expires_in || OTP_TTL_SECONDS };
}

/** `profile` is missing on the first login: the optional "about you" step comes next. */
export async function verifyOtp(mobile: string, code: string): Promise<{ token: string; profile?: Profile }> {
  if (isDemoAuth) {
    await wait(700);
    if (code !== DEMO_CODE) throw new AuthError(TEXTS.otp_bad_code);
    return { token: `demo-${mobile}` };
  }
  const r = await guard(
      () => api<{ token: string; is_new?: boolean; user: ApiUser }>('/auth/otp/verify/', { method: 'POST', body: { mobile, code } }),
      TEXTS.otp_bad_code,
  );
  const profile = profileFromUser(r.user);
  const first = r.is_new ?? !fullName(profile); // a server without is_new: ask while there is no name
  return { token: r.token, profile: first ? undefined : profile };
}

/** The customer as the server knows them now. */
export async function fetchProfile(token: string): Promise<Profile> {
  return profileFromUser(await api<ApiUser>('/me/', { auth: token }));
}

/** Returns the profile as the server keeps it now. */
export async function saveProfile(token: string, profile: Profile): Promise<Profile> {
  if (isDemoAuth) {
    await wait(400);
    return profile;
  }
  const name = { first_name: profile.firstName || null, last_name: profile.lastName || null };
  const patch = async (body: object) => profileFromUser(await api<ApiUser>('/me/', { method: 'PATCH', auth: token, body }));
  return guard(async () => {
    try {
      return await patch({ ...name, birth_date: profile.birthDate || null });
    } catch (e) {
      // An older backend refuses every real birthday (core/api/serializers.py).
      // A customer must still be able to sign up, so the name is saved without it.
      if (!(e instanceof ApiError && e.fields.birth_date)) throw e;
      return patch(name);
    }
  });
}

/* A birthday written on the home page before logging in; saved as soon as the login is done. */
const WISH = 'chocobar-birth-wish';
export const birthWish = () => {
  try {
    return localStorage.getItem(WISH);
  } catch {
    return null;
  }
};
export const keepBirthWish = (v: string | null) => {
  try {
    if (v) localStorage.setItem(WISH, v);
    else localStorage.removeItem(WISH);
  } catch {
    /* private mode */
  }
};

/** Tell the server to forget the token. Never blocks logging out on this device. */
export async function logoutRemote(token: string): Promise<void> {
  if (isDemoAuth || token.startsWith('demo-')) return;
  await api('/auth/logout/', { method: 'POST', auth: token }).catch(() => undefined);
}