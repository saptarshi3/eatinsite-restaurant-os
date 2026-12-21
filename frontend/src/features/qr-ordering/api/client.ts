/**
 * Guest QR ordering HTTP client attaching the memory-only `X-Session-Token` header.
 *
 * Enforces an explicit allowlist of live endpoints when mock mode is disabled, retries safe GET
 * requests with backoff, and guards 401 session clears with token matching so a late response from
 * a prior session cannot clear a newer active credential.
 */
import { apiErrorPayloadSchema } from '@/features/qr-ordering/api/schemas';
import { API_BASE_URL as ENV_API_BASE_URL, isMockModeEnabled } from '@/features/qr-ordering/lib/env';
import { useSessionStore } from '@/features/qr-ordering/store/sessionStore';
import { isIssuedGuestCredential } from './liveContract';
import type { ApiErrorModel } from '@/features/qr-ordering/types/api';

export const API_BASE_URL = ENV_API_BASE_URL;

const MAX_GET_RETRIES = 2;
const BASE_RETRY_DELAY_MS = 350;

export class ApiError extends Error {
  readonly model: ApiErrorModel;

  constructor(model: ApiErrorModel) {
    super(model.message);
    this.name = 'ApiError';
    this.model = model;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
  idempotencyKey?: string;
  signal?: AbortSignal;
  skipAuth?: boolean;
  /** Disable GET retry when explicitly probing or polling */
  disableRetry?: boolean;
}

function buildUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE_URL}${normalized}`;
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function parseErrorResponse(response: Response): Promise<ApiErrorModel> {
  let rawText = '';
  try {
    rawText = await response.text();
  } catch {
    rawText = '';
  }

  let parsedJson: unknown = null;
  if (rawText) {
    try {
      parsedJson = JSON.parse(rawText);
    } catch {
      parsedJson = null;
    }
  }

  const parsed = apiErrorPayloadSchema.safeParse(parsedJson);
  const status = response.status;

  if (parsed.success) {
    const data = parsed.data;
    return {
      status,
      code: data.code ?? `HTTP_${status}`,
      message: (parsedJson as { detail?: string } | null)?.detail ?? data.message ?? data.error ?? response.statusText ?? 'Request failed',
      fieldErrors: data.fieldErrors ?? data.errors,
      retryable: status >= 500 || status === 429,
    };
  }

  return {
    status,
    code: `HTTP_${status}`,
    message: response.statusText || 'Unexpected server error',
    retryable: status >= 500 || status === 429,
  };
}

function handleAuthAndIsolationSideEffects(status: number, skipAuth?: boolean, expectedToken?: string | null): void {
  if (skipAuth) return;
  const store = useSessionStore.getState();
  if (expectedToken !== undefined && expectedToken !== store.token) return;
  if (status === 401) {
    store.clearSession();
    store.openExpiredModal();
  } else if (status === 403) {
    store.openIsolationError();
  }
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const method = options.method ?? 'GET';
  const requestToken = options.skipAuth ? null : useSessionStore.getState().token;
  if (!isMockModeEnabled()) {
    const pathname = path.split('?')[0];
    const supported = (method === 'GET' && (/^\/api\/public\/t\/[^/]+$/.test(pathname) || /^\/api\/public\/receipts\/[^/]+$/.test(pathname) || ['/api/session', '/api/session/menu', '/api/session/join-code', '/api/session/cart', '/api/session/orders', '/api/session/service-requests', '/api/session/bill', '/api/session/shares', '/api/session/payments'].includes(pathname))) ||
      (method === 'POST' && (/^\/api\/public\/t\/[^/]+\/join$/.test(pathname) || ['/api/session/heartbeat','/api/session/orders/quote','/api/session/orders','/api/session/service-requests','/api/session/bill/request','/api/session/payments/start'].includes(pathname))) ||
      (['PUT','DELETE'].includes(method) && /^\/api\/session\/cart\/items\/[^/]+$/.test(pathname)) ||
      (method === 'DELETE' && pathname === '/api/session/cart');
    const developmentCheckout=import.meta.env.DEV && ((method==='POST' && /^\/api\/session\/payments\/[^/]+\/simulate$/.test(pathname)) || (method==='GET' && pathname==='/api/public/t/dev-demo-target'));
    if (!supported && !developmentCheckout) throw new ApiError({ status: 409, code: 'FEATURE_NOT_AVAILABLE', message: 'This feature will be available in a later update.', retryable: false });
    if (pathname.startsWith('/api/session') && !isIssuedGuestCredential(requestToken)) {
      if (requestToken) handleAuthAndIsolationSideEffects(401, false, requestToken);
      throw new ApiError({ status: 401, code: 'GUEST_SESSION_REQUIRED', message: 'Scan your table QR to continue.', retryable: false });
    }
  }

  if (import.meta.env.DEV && isMockModeEnabled()) {
    try {
      const { handleMockRequest } = await import('@/features/qr-ordering/api/mockServer');
      return await handleMockRequest<T>(path, {
        method,
        body: options.body,
        idempotencyKey: options.idempotencyKey,
        signal: options.signal,
        skipAuth: options.skipAuth,
        authToken: options.skipAuth ? null : useSessionStore.getState().token,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        throw err;
      }
      if (isApiError(err)) {
        throw err;
      }
      if (
        typeof err === 'object' &&
        err !== null &&
        'status' in err &&
        'code' in err &&
        'message' in err
      ) {
        const mockErr = err as {
          status: number;
          code: string;
          message: string;
          fieldErrors?: Record<string, string>;
        };
        handleAuthAndIsolationSideEffects(mockErr.status, options.skipAuth, requestToken);
        throw new ApiError({
          status: mockErr.status,
          code: mockErr.code,
          message: mockErr.message,
          fieldErrors: mockErr.fieldErrors,
          retryable: mockErr.status >= 500 || mockErr.status === 429,
        });
      }
      throw err;
    }
  }

  const canRetry = method === 'GET' && !options.disableRetry;
  const maxAttempts = canRetry ? MAX_GET_RETRIES + 1 : 1;

  let lastError: ApiError | null = null;

  for (let attempt = 0; attempt < maxAttempts; attempt++) {
    const headers: Record<string, string> = {
      Accept: 'application/json',
      ...options.headers,
    };

    if (options.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    if (!options.skipAuth) {
      const token = requestToken;
      if (token) {
        headers['X-Session-Token'] = token;
      }
    }

    if (options.idempotencyKey) {
      headers['Idempotency-Key'] = options.idempotencyKey;
    }

    try {
      const response = await fetch(buildUrl(path), {
        method,
        headers,
        body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
        signal: options.signal,
      });

      if (!options.skipAuth && requestToken !== useSessionStore.getState().token) {
        throw new DOMException('Guest session changed', 'AbortError');
      }

      if (!response.ok) {
        const model = await parseErrorResponse(response);
        handleAuthAndIsolationSideEffects(response.status, options.skipAuth, requestToken);

        const apiErr = new ApiError(model);
        if (canRetry && model.retryable && attempt < maxAttempts - 1) {
          lastError = apiErr;
          const jitter = Math.floor(Math.random() * 120);
          await sleep(BASE_RETRY_DELAY_MS * Math.pow(2, attempt) + jitter, options.signal);
          continue;
        }
        throw apiErr;
      }


      if (response.status === 204) {
        return undefined as T;
      }

      const contentType = response.headers.get('content-type') ?? '';
      if (!contentType.includes('application/json')) {
        const text = await response.text();
        return (text ? JSON.parse(text) : undefined) as T;
      }

      return (await response.json()) as T;
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        throw error;
      }

      if (isApiError(error)) {
        throw error;
      }

      const networkError = new ApiError({
        status: 0,
        code: 'NETWORK_ERROR',
        message: 'Unable to reach the restaurant server. Please check your connection.',
        retryable: true,
      });

      if (canRetry && attempt < maxAttempts - 1) {
        lastError = networkError;
        const jitter = Math.floor(Math.random() * 120);
        await sleep(BASE_RETRY_DELAY_MS * Math.pow(2, attempt) + jitter, options.signal);
        continue;
      }

      throw networkError;
    }
  }

  throw (
    lastError ??
    new ApiError({
      status: 0,
      code: 'UNKNOWN_ERROR',
      message: 'Request failed after retries.',
      retryable: false,
    })
  );
}
