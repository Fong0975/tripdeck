import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { useLoadedData } from './useLoadedData';

describe('useLoadedData', () => {
  it('loads the data on mount', async () => {
    const load = vi.fn().mockResolvedValue('first');

    const { result } = renderHook(() => useLoadedData(load));

    expect(result.current.data).toBeNull();
    await waitFor(() => expect(result.current.data).toBe('first'));
    expect(result.current.loadError).toBe(false);
  });

  it('flags loadError and clears it on a successful retry', async () => {
    const load = vi
      .fn()
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValue('second');
    const { result } = renderHook(() => useLoadedData(load));
    await waitFor(() => expect(result.current.loadError).toBe(true));

    await act(() => result.current.reload());

    expect(result.current.loadError).toBe(false);
    expect(result.current.data).toBe('second');
  });
});
