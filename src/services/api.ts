/* ─────────────────────────────────────────────
   One door to the Chocobar API (Django, /api/v1).

   VITE_API_URL decides how the site runs:
     (empty)                 → demo mode: everything stays in the browser, login code is 12345
     http://87.107.193.52:4083 → the real server (it must allow this site in CORS)
     /                       → same address as the site (dev proxy in vite.config.ts,
                               or a reverse proxy in production) — no CORS needed
   ───────────────────────────────────────────── */

const RAW = (import.meta.env.VITE_API_URL as string | undefined)?.trim() ?? '';

/** true when the site talks to the real server */
export const hasApi = RAW !== '';

/** origin of the server; '' means "same address as the site" */
export const API_ORIGIN = RAW === '/' ? '' : RAW.replace(/\/+$/, '');
const BASE = `${API_ORIGIN}/api/v1`;

const SESSION_KEY = 'chocobar-session';
const TIMEOUT_MS = 12_000;

export class ApiError extends Error {
  constructor(
    message: string,
    public status = 0,
    /** field → first message, for forms */
    public fields: Record<string, string> = {},
  ) {
    super(message);
  }
}

/** The saved login token (written by state/auth.tsx). */
export function savedToken(): string | undefined {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    const token = raw ? (JSON.parse(raw) as { token?: string }).token : undefined;
    return token && !token.startsWith('demo-') ? token : undefined;
  } catch {
    return undefined;
  }
}

/* The auth state listens for this and logs the customer out when the token is no longer valid. */
type Listener = () => void;
const unauthorizedListeners = new Set<Listener>();
export const onUnauthorized = (fn: Listener) => {
  unauthorizedListeners.add(fn);
  return () => {
    unauthorizedListeners.delete(fn);
  };
};

/** Server image paths («/media/…») become full addresses. */
export const media = (url?: string | null): string | undefined => {
  if (!url) return undefined;
  if (/^(https?:)?\/\//.test(url) || url.startsWith('data:')) return url;
  return `${API_ORIGIN}${url.startsWith('/') ? '' : '/'}${url}`;
};

interface Options {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  /** send the saved token (or this one) */
  auth?: boolean | string;
  signal?: AbortSignal;
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** DRF errors: {detail}, {field: ["msg"]}, {non_field_errors: [...]} → one readable message. */
function readError(status: number, body: unknown): ApiError {
  const fields: Record<string, string> = {};
  let message = '';
  if (body && typeof body === 'object') {
    const b = body as Record<string, unknown>;
    if (typeof b.detail === 'string') message = b.detail;
    for (const [k, v] of Object.entries(b)) {
      if (k === 'detail') continue;
      const first = Array.isArray(v) ? v[0] : v;
      if (typeof first === 'string') fields[k] = first;
    }
    message ||= fields.non_field_errors || Object.values(fields)[0] || '';
  }
  if (!message) {
    message =
      status === 429
        ? 'زیادی تلاش کردی؛ چند دقیقه دیگه دوباره امتحان کن.'
        : status === 401 || status === 403
          ? 'باید دوباره وارد بشی.'
          : status === 404
            ? 'پیدا نشد.'
            : status >= 500
              ? 'سرور چوکوبار الان جواب نمی‌ده؛ چند لحظه دیگه دوباره امتحان کن.'
              : 'یه مشکلی پیش اومد؛ دوباره امتحان کن.';
  }
  return new ApiError(message, status, fields);
}

/**
 * Call the API. `path` is relative to /api/v1 («/products/») or a full URL (DRF «next» links).
 * GET requests are tried twice, because the server sometimes answers 503 for a moment.
 */
export async function api<T>(path: string, opts: Options = {}): Promise<T> {
  if (!hasApi) throw new ApiError('سرور تنظیم نشده (VITE_API_URL خالیه).');
  const method = opts.method ?? 'GET';
  const url = /^https?:\/\//.test(path) ? path : `${BASE}${path}`;
  const token = typeof opts.auth === 'string' ? opts.auth : opts.auth ? savedToken() : undefined;
  const tries = method === 'GET' ? 2 : 1;

  for (let attempt = 1; ; attempt++) {
    const timeout = new AbortController();
    const timer = setTimeout(() => timeout.abort(), TIMEOUT_MS);
    opts.signal?.addEventListener('abort', () => timeout.abort(), { once: true });
    let res: Response;
    try {
      res = await fetch(url, {
        method,
        signal: timeout.signal,
        headers: {
          Accept: 'application/json',
          ...(opts.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      });
    } catch {
      clearTimeout(timer);
      if (opts.signal?.aborted) throw new ApiError('لغو شد.');
      if (attempt < tries) {
        await wait(700);
        continue;
      }
      throw new ApiError('اتصال به سرور برقرار نشد؛ اینترنتت رو چک کن.');
    }
    clearTimeout(timer);

    if ([502, 503, 504].includes(res.status) && attempt < tries) {
      await wait(700);
      continue;
    }
    if (res.status === 401 && token) unauthorizedListeners.forEach((fn) => fn());
    if (!res.ok) throw readError(res.status, await res.json().catch(() => null));
    if (res.status === 204) return undefined as T;
    return (await res.json()) as T;
  }
}

/** Follow DRF pagination («next») and return every row. */
export async function apiAll<T>(path: string, opts: Options = {}): Promise<T[]> {
  const rows: T[] = [];
  let next: string | null = path;
  for (let guard = 0; next && guard < 50; guard++) {
    const page: { results?: T[]; next?: string | null } | T[] = await api(next, opts);
    if (Array.isArray(page)) return page; // endpoint without pagination
    rows.push(...(page.results ?? []));
    next = page.next ?? null;
  }
  return rows;
}
