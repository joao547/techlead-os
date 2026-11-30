type FieldErrors = Record<string, string>;

interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT';
  body?: unknown;
  signal?: AbortSignal;
}

const DEFAULT_MESSAGES: Record<number, string> = {
  400: 'Revise os campos informados.',
  401: 'Usuário ou senha inválidos.',
  404: 'Registro não encontrado.',
  409: 'Não foi possível concluir a operação.',
};

export class ApiError extends Error {
  readonly status: number;
  readonly fieldErrors: FieldErrors;

  constructor(status: number, message: string, fieldErrors: FieldErrors = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
  }
}

function asPayload(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)
    : {};
}

function extractMessage(payload: Record<string, unknown>, status: number): string {
  const message = payload.message;
  if (typeof message === 'string' && message.trim().length > 0) {
    return message;
  }
  return DEFAULT_MESSAGES[status] ?? 'Não foi possível concluir a operação.';
}

function extractFieldErrors(payload: Record<string, unknown>): FieldErrors {
  const errors = asPayload(payload.fieldErrors);
  return Object.fromEntries(
    Object.entries(errors).filter(
      (entry): entry is [string, string] => typeof entry[1] === 'string',
    ),
  );
}

export async function apiRequest<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<T> {
  const { body, method = 'GET', signal } = options;
  const hasBody = body !== undefined;

  const response = await fetch(`/api${path}`, {
    method,
    signal,
    credentials: 'same-origin',
    headers: {
      Accept: 'application/json',
      ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(hasBody ? { body: JSON.stringify(body) } : {}),
  });

  if (!response.ok) {
    const payload = asPayload(await response.json().catch(() => null));
    throw new ApiError(
      response.status,
      extractMessage(payload, response.status),
      extractFieldErrors(payload),
    );
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
