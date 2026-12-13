import { act, renderHook, waitFor } from '@testing-library/react';
import { ApiError } from '../../api';
import { useLoader } from './useLoader';

describe('useLoader', () => {
  it('starts loading and then exposes the data', async () => {
    const { result } = renderHook(() => useLoader(async () => ['a'], []));
    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.data).toEqual(['a']);
    expect(result.current.error).toBe('');
  });

  it('exposes the server error message', async () => {
    const { result } = renderHook(() =>
      useLoader(async () => {
        throw new ApiError(500, 'Server exploded');
      }, []),
    );
    await waitFor(() => expect(result.current.error).toBe('Server exploded'));
    expect(result.current.data).toBeNull();
  });

  it('hides the details of unexpected errors', async () => {
    const { result } = renderHook(() =>
      useLoader(async () => {
        throw new Error('internal secret');
      }, []),
    );
    await waitFor(() => expect(result.current.error).toBe('Something went wrong'));
  });

  it('reload fetches again', async () => {
    const load = vi.fn().mockResolvedValueOnce('first').mockResolvedValueOnce('second');
    const { result } = renderHook(() => useLoader(load, []));
    await waitFor(() => expect(result.current.data).toBe('first'));
    await act(async () => {
      await result.current.reload();
    });
    expect(result.current.data).toBe('second');
  });

  it('fetches again when dependencies change', async () => {
    const load = vi.fn(async () => 'x');
    const { rerender } = renderHook(({ dep }) => useLoader(load, [dep]), { initialProps: { dep: 1 } });
    await waitFor(() => expect(load).toHaveBeenCalledTimes(1));
    rerender({ dep: 2 });
    await waitFor(() => expect(load).toHaveBeenCalledTimes(2));
  });

  it('ignores a slow response that was superseded by a newer request', async () => {
    let resolveFirst!: (value: string) => void;
    const load = vi
      .fn()
      .mockImplementationOnce(() => new Promise<string>((resolve) => (resolveFirst = resolve)))
      .mockResolvedValueOnce('second');
    const { result, rerender } = renderHook(({ dep }) => useLoader(load, [dep]), { initialProps: { dep: 1 } });
    rerender({ dep: 2 });
    await waitFor(() => expect(result.current.data).toBe('second'));
    await act(async () => {
      resolveFirst('first');
    });
    expect(result.current.data).toBe('second');
  });
});
