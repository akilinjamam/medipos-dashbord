import { describe, expect, it } from 'vitest';
import { getErrorMessage, getFieldErrors, getApiErrorCode, getApiErrorStatus } from './apiError';

describe('getErrorMessage', () => {
  it('returns a friendly message for network failures', () => {
    expect(getErrorMessage({ status: 'FETCH_ERROR', error: 'x' })).toMatch(/reach the server/i);
  });

  it('reads the server envelope message', () => {
    const err = { status: 409, data: { error: { message: 'Already exists' } } };
    expect(getErrorMessage(err)).toBe('Already exists');
  });

  it('falls back to a flat message shape (non-API gateways)', () => {
    expect(getErrorMessage({ status: 502, data: { message: 'Bad gateway' } })).toBe('Bad gateway');
  });

  it('uses the provided fallback when nothing matches', () => {
    expect(getErrorMessage(undefined, 'nope')).toBe('nope');
  });
});

describe('getApiErrorStatus / getApiErrorCode', () => {
  const expired = {
    status: 402,
    data: { error: { message: 'Your subscription has expired.', code: 'SUBSCRIPTION_EXPIRED' } },
  };

  it('extracts the numeric status', () => {
    expect(getApiErrorStatus(expired)).toBe(402);
    expect(getApiErrorStatus({ status: 'FETCH_ERROR', error: 'x' })).toBeUndefined();
  });

  it('extracts the machine-readable code', () => {
    expect(getApiErrorCode(expired)).toBe('SUBSCRIPTION_EXPIRED');
    expect(getApiErrorCode({ status: 403, data: { error: { message: 'Forbidden' } } })).toBeUndefined();
    expect(getApiErrorCode(undefined)).toBeUndefined();
  });
});

describe('getFieldErrors', () => {
  it('maps zod flatten().fieldErrors from error.details to field messages', () => {
    const err = {
      status: 400,
      data: {
        error: {
          message: 'Validation failed',
          details: { phone: ['Too short'], password: ['Required'] },
        },
      },
    };
    expect(getFieldErrors(err)).toEqual({ phone: 'Too short', password: 'Required' });
  });

  it('returns an empty object for non-validation errors', () => {
    expect(getFieldErrors({ status: 409, data: { error: { message: 'Conflict' } } })).toEqual({});
    expect(getFieldErrors(undefined)).toEqual({});
  });
});
