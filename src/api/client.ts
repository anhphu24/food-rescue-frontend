export const sessionCheckEvent = 'food-rescue:verify-session';

export class ApiError extends Error {
  constructor(public readonly status: number, public readonly code: string, message: string,
    public readonly fields?: Record<string, unknown>) {
    super(message);
    this.name = 'ApiError';
  }
}

const base = (import.meta.env.VITE_API_BASE_URL || '/api/v1').replace(/\/$/, '');
const csrfCookie = () => document.cookie.split('; ').find((part) => part.startsWith('csrftoken='))?.slice(10) || null;
let csrfRequest: Promise<void> | null = null;

export async function ensureCsrf(): Promise<void> {
  if (csrfCookie()) return;
  if (!csrfRequest) {
    csrfRequest = fetch(`${base}/auth/csrf`, { credentials: 'include', cache: 'no-store' })
      .then((response) => {
        if (!response.ok || !csrfCookie()) throw new ApiError(response.status, 'CSRF_UNAVAILABLE', '安全な接続を準備できませんでした。');
      }).finally(() => { csrfRequest = null; });
  }
  return csrfRequest;
}

export interface ApiOptions { method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'; body?: unknown; signal?: AbortSignal }

export async function requestApi<T>(path: string, options: ApiOptions = {}): Promise<T> {
  const method = options.method || 'GET';
  if (method !== 'GET') await ensureCsrf();
  let response: Response;
  try {
    response = await fetch(`${base}${path}`, {
      method, credentials: 'include', cache: 'no-store', signal: options.signal,
      headers: { Accept: 'application/json',
        ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(method !== 'GET' && csrfCookie() ? { 'X-CSRFToken': decodeURIComponent(csrfCookie()!) } : {}),
      },
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error;
    throw new ApiError(0, 'NETWORK_ERROR', 'サーバーに接続できません。接続を確認して再試行してください。');
  }
  if (response.status === 204) return undefined as T;
  let data: unknown;
  try { data = await response.json(); } catch { data = null; }
  if (!response.ok) {
    const detail = data && typeof data === 'object' && 'error' in data
      ? (data as { error?: { code?: string; message?: string; fields?: Record<string, unknown> } }).error : undefined;
    if (response.status === 401 && !path.startsWith('/auth/') && typeof window !== 'undefined') {
      window.dispatchEvent(new Event(sessionCheckEvent));
    }
    throw new ApiError(response.status, detail?.code || 'HTTP_ERROR',
      detail?.message || `処理できませんでした（${response.status}）。`, detail?.fields);
  }
  return data as T;
}

export function queryString(values: Record<string, string | number | boolean | undefined | null>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined && value !== null && value !== '') params.set(key, String(value));
  }
  const value = params.toString();
  return value ? `?${value}` : '';
}
