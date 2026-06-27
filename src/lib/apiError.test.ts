import { describe, expect, it } from 'vitest';
import { getErrorMessage, getFieldErrors } from './apiError';

describe('getErrorMessage', () => {
  it('returns a friendly message for network failures', () => {
    expect(getErrorMessage({ status: 'FETCH_ERROR', error: 'x' })).toMatch(/reach the server/i);
  });

  it('prefers the first Zod field error', () => {
    const err = {
      status: 400,
      data: { message: 'Validation failed', errors: [{ path: ['name'], message: 'Required' }] },
    };
    expect(getErrorMessage(err)).toBe('Required');
  });

  it('falls back to the server message', () => {
    expect(getErrorMessage({ status: 409, data: { message: 'Already exists' } })).toBe(
      'Already exists',
    );
  });

  it('uses the provided fallback when nothing matches', () => {
    expect(getErrorMessage(undefined, 'nope')).toBe('nope');
  });
});

describe('getFieldErrors', () => {
  it('maps top-level Zod paths to field messages', () => {
    const err = {
      status: 400,
      data: {
        errors: [
          { path: ['phone'], message: 'Too short' },
          { path: ['password'], message: 'Required' },
        ],
      },
    };
    expect(getFieldErrors(err)).toEqual({ phone: 'Too short', password: 'Required' });
  });
});
