/** Formato de error que devuelve el backend (ver backend/app/schemas/error.py). */
export type ApiErrorBody = {
  error: {
    status: number;
    code: string;
    message: string;
    reference: string;
    fields?: Record<string, string>;
  };
};

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;
  readonly reference: string;
  readonly fields?: Record<string, string>;

  constructor(status: number, code: string, message: string, reference: string, fields?: Record<string, string>) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.reference = reference;
    this.fields = fields;
  }
}

export function clientReference(status: number): string {
  const hex = Math.floor(Math.random() * 0xffff)
    .toString(16)
    .toUpperCase()
    .padStart(4, '0');
  return `KTL-${status}-${hex}`;
}
