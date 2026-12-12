import { fireEvent, renderHook } from '@testing-library/react';
import { useEscape } from './useEscape';

describe('useEscape', () => {
  it('calls the handler when escape is pressed', () => {
    const handler = vi.fn();
    renderHook(() => useEscape(handler));
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it('ignores other keys', () => {
    const handler = vi.fn();
    renderHook(() => useEscape(handler));
    fireEvent.keyDown(document, { key: 'Enter' });
    expect(handler).not.toHaveBeenCalled();
  });

  it('stops listening after unmount', () => {
    const handler = vi.fn();
    const { unmount } = renderHook(() => useEscape(handler));
    unmount();
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(handler).not.toHaveBeenCalled();
  });
});
