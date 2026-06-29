import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useTableSort } from './useTableSort';

describe('useTableSort', () => {
  it('starts with no active sort (server default)', () => {
    const { result } = renderHook(() => useTableSort<'name' | 'date'>());
    expect(result.current.sortBy).toBeUndefined();
    expect(result.current.sortDir).toBeUndefined();
  });

  it('cycles a column none → asc → desc → none', () => {
    const { result } = renderHook(() => useTableSort<'name'>());

    act(() => result.current.toggle('name'));
    expect(result.current.sortBy).toBe('name');
    expect(result.current.sortDir).toBe('asc');

    act(() => result.current.toggle('name'));
    expect(result.current.sortBy).toBe('name');
    expect(result.current.sortDir).toBe('desc');

    act(() => result.current.toggle('name'));
    expect(result.current.sortBy).toBeUndefined();
    expect(result.current.sortDir).toBeUndefined();
  });

  it('switching to a different column resets to ascending', () => {
    const { result } = renderHook(() => useTableSort<'name' | 'date'>());

    act(() => result.current.toggle('name'));
    act(() => result.current.toggle('name')); // name desc
    act(() => result.current.toggle('date'));

    expect(result.current.sortBy).toBe('date');
    expect(result.current.sortDir).toBe('asc');
  });
});
