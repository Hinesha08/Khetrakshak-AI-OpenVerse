const AUTH_TOKEN_KEY = 'khetrakshak_auth_token';

function readStoredToken(): string | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const saved = localStorage.getItem(AUTH_TOKEN_KEY);
    return saved && saved.trim().length > 0 ? saved.trim() : null;
  } catch {
    return null;
  }
}

// Keep token synced between JS memory and localStorage so valid sessions survive page reloads.
let memoryToken: string | null = readStoredToken();

export function setAuthToken(token: string | null): void {
  const clean = token && token.trim().length > 0 ? token.trim() : null;
  memoryToken = clean;
  try {
    if (typeof localStorage !== 'undefined') {
      if (clean) {
        localStorage.setItem(AUTH_TOKEN_KEY, clean);
      } else {
        localStorage.removeItem(AUTH_TOKEN_KEY);
      }
    }
  } catch {
    // Non-fatal: in-memory token remains active for this tab.
  }
}

export function getAuthToken(): string | null {
  if (memoryToken) return memoryToken;
  const stored = readStoredToken();
  if (stored) memoryToken = stored;
  return memoryToken;
}

export class ApiError extends Error {
  status: number;
  code?: string;
  payload?: unknown;

  constructor(message: string, status: number, code?: string, payload?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.payload = payload;
  }
}

export function isAuthUnauthorizedError(err: unknown): boolean {
  return err instanceof ApiError && err.status === 401;
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  const activeToken = getAuthToken();
  if (activeToken) {
    headers.set('Authorization', `Bearer ${activeToken}`);
  }
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const response = await fetch(`/api${path}`, {
    ...options,
    headers,
  });

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json') ? await response.json() : null;

  if (!response.ok) {
    const message =
      (data && typeof data.error === 'string' && data.error) ||
      `Request failed with status ${response.status}`;
    throw new ApiError(message, response.status, data?.code, data);
  }

  return data as T;
}
