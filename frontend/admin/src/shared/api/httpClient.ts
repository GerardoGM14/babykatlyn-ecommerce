import { config } from '@/shared/config';
import { ApiError, clientReference, type ApiErrorBody } from './apiError';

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

export async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${config.apiBaseUrl}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...init?.headers },
    });
  } catch {
    // Sin conexión o servidor caído: lo tratamos como 503.
    throw new ApiError(503, 'network_error', 'No pudimos conectar con el servidor.', clientReference(503));
  }

  if (!response.ok) throw await toApiError(response);
  return (await response.json()) as T;
}

export const http = {
  get: <T>(path: string) => request<T>(path),
  post: <T>(path: string, body: unknown) => request<T>(path, { method: 'POST', body: JSON.stringify(body) }),
};
