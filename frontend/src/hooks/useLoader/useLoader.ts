import { useCallback, useEffect, useRef, useState } from 'react';
import { getErrorMessage } from '../../api';

interface LoaderState<T> {
  data: T | null;
  loading: boolean;
  error: string;
}

export function useLoader<T>(load: () => Promise<T>, deps: readonly unknown[]) {
  const loadRef = useRef(load);
  loadRef.current = load;
  const latest = useRef(0);
  const [state, setState] = useState<LoaderState<T>>({ data: null, loading: true, error: '' });

  const reload = useCallback(async () => {
    const id = ++latest.current;
    setState((current) => ({ ...current, loading: true, error: '' }));
    try {
      const data = await loadRef.current();
      if (id !== latest.current) return null;
      setState({ data, loading: false, error: '' });
      return data;
    } catch (e) {
      if (id === latest.current) setState((current) => ({ ...current, loading: false, error: getErrorMessage(e) }));
      return null;
    }
  }, []);

  useEffect(() => {
    void reload();
  }, [reload, ...deps]);

  return { ...state, reload };
}
