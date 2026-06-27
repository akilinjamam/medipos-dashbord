import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import type { SerializedError } from '@reduxjs/toolkit';

type UnknownError = FetchBaseQueryError | SerializedError;

interface ServerErrorBody {
  message?: string;
  errors?: Array<{ path?: (string | number)[]; message: string }>;
}

/** Narrow an `unknown` (e.g. a `catch` binding) to an RTK Query error object. */
function asError(error: unknown): UnknownError | null {
  if (error && typeof error === 'object' && ('status' in error || 'message' in error)) {
    return error as UnknownError;
  }
  return null;
}

/**
 * Extract a human-readable message from an RTK Query error, mapping the server's
 * `ApiError`/Zod error shape (`{ message, errors[] }`) produced by errorHandler.
 */
export function getErrorMessage(raw: unknown, fallback = 'Something went wrong'): string {
  const error = asError(raw);
  if (!error) return fallback;

  if ('status' in error) {
    if (error.status === 'FETCH_ERROR') return 'Cannot reach the server. Check your connection.';
    const body = error.data as ServerErrorBody | string | undefined;
    if (typeof body === 'string') return body || fallback;
    if (body?.errors?.length) return body.errors[0].message;
    if (body?.message) return body.message;
    return `Request failed (${error.status})`;
  }

  return error.message ?? fallback;
}

/**
 * Numeric HTTP status of an RTK Query error, or `undefined` for transport/
 * serialized errors (FETCH_ERROR, PARSING_ERROR, etc.). Lets callers branch on
 * specific codes (e.g. 503 = gateway not configured).
 */
export function getApiErrorStatus(raw: unknown): number | undefined {
  const error = asError(raw);
  if (error && 'status' in error && typeof error.status === 'number') return error.status;
  return undefined;
}

/**
 * Map a server Zod error array to a `{ field: message }` object for react-hook-form
 * `setError`. Only top-level fields are mapped (path[0]).
 */
export function getFieldErrors(raw: unknown): Record<string, string> {
  const out: Record<string, string> = {};
  const error = asError(raw);
  if (error && 'status' in error) {
    const body = error.data as ServerErrorBody | undefined;
    body?.errors?.forEach((e) => {
      const field = e.path?.[0];
      if (typeof field === 'string' && !(field in out)) out[field] = e.message;
    });
  }
  return out;
}
