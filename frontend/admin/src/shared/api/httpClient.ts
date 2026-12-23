import { config } from '@/shared/config';
import { ApiError, clientReference, type ApiErrorBody } from './apiError';

/** Se emite cuando la API responde 401 (sesión vencida o cerrada en otro lado). */
export const UNAUTHORIZED_EVENT = 'bk-admin:unauthorized';

async function toApiError(response: Response): Promise<ApiError> {
  try {
    const body = (await response.json()) as ApiErrorBody;
    const e = body.error;
    return new ApiError(e.status, e.code, e.message, e.reference, e.fields);
  } catch {
    const reference = response.headers.get('X-Error-Reference') ?? clientReference(response.status);
    return new ApiError(response.status, 'http_error', response.statusText, reference);
  }
}

async function send(path: string, init?: RequestInit): Promise<Response> {
  // Con FormData el navegador pone el Content-Type (multipart con su boundary).
  const isForm = init?.body instanceof FormData;
  let response: Response;
  try {
    response = await fetch(`${config.apiBaseUrl}${path}`, {
      ...init,
      // La sesión viaja en una cookie httpOnly del mismo dominio.
      credentials: 'same-origin',
      headers: isForm ? init?.headers : { 'Content-Type': 'application/json', ...init?.headers },
    });
  } catch {
    // Sin conexión o servidor caído: lo tratamos como 503.
    throw new ApiError(503, 'network_error', 'No pudimos conectar con el servidor.', clientReference(503));
  }

  if (!response.ok) {
    const error = await toApiError(response);
    if (error.status === 401) globalThis.dispatchEvent?.(new Event(UNAUTHORIZED_EVENT));
    throw error;
  }
  return response;
}

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await send(path, init);
  if (response.status === 204) return undefined as T;
  return (await response.json()) as T;
}

/** Descarga un archivo (p. ej. el Excel) y devuelve su contenido y nombre. */
export async function download(path: string): Promise<{ blob: Blob; filename: string }> {
  const response = await send(path);
  const disposition = response.headers.get('Content-Disposition') ?? '';
  const filename = /filename="([^"]+)"/.exec(disposition)?.[1] ?? 'archivo';
  return { blob: await response.blob(), filename };
}

const withBody = (method: string) => (body: unknown) => ({ method, body: JSON.stringify(body) });

export const http = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body?: unknown) => request<T>(path, body === undefined ? { method: 'POST' } : withBody('POST')(body)),
  put: <T>(path: string, body: unknown) => request<T>(path, withBody('PUT')(body)),
  patch: <T>(path: string, body: unknown) => request<T>(path, withBody('PATCH')(body)),
  delete: <T>(path: string) => request<T>(path, { method: 'DELETE' }),
  upload: <T>(path: string, form: FormData) => request<T>(path, { method: 'POST', body: form }),
};
