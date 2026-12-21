import { getSession } from '../lib/supabase.js';

const env = import.meta.env;

export const API_BASE = (env.VITE_API_URL || '/api/v1').replace(/\/$/, '');

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
  }
}

const noBackend = (url) => `No backend answered at ${url}. Set VITE_API_URL or API_PROXY_TARGET in .env.local.`;
const GENERIC = 'Something went wrong on our side. Please try again in a moment.';

export async function request(method, path, { body, query, blob = false } = {}) {
  const session = await getSession();
  const params = new URLSearchParams(Object.entries(query ?? {}).filter(([, v]) => v != null));
  const url = `${API_BASE}${path}${params.size ? `?${params}` : ''}`;

  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (session) headers.Authorization = `Bearer ${session.access_token}`;

  let res;
  try {
    res = await fetch(url, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'NETWORK', 'We couldn’t reach the server. Check your connection and try again.');
  }

  if (!res.ok) {
    const err = await res.json().catch(() => null);
    if (env.DEV) console.error(`${method} ${url} answered ${res.status}`, err);
    if (env.DEV && !err && res.status === 404) throw new ApiError(404, 'NO_BACKEND', noBackend(url));
    throw new ApiError(res.status, err?.error?.code ?? 'UNKNOWN', err?.error?.message ?? GENERIC);
  }
  if (res.status === 204) return null;
  if (blob) return res.blob();
  // With no backend behind this address, hosting answers with the site's own HTML page.
  return res.json().catch(() => {
    throw new ApiError(res.status, 'BAD_RESPONSE', env.DEV ? noBackend(url) : GENERIC);
  });
}
