import { useCallback, useEffect, useRef, useState } from 'react';
import { errorMessage } from '../api/client.js';

// Loads data whenever "key" changes, ignoring responses that arrive out of order.
export function useApi(loader, key = '') {
  const [state, setState] = useState({ data: null, error: '', loading: true, key });
  const latest = useRef(0);
  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  const load = useCallback(async () => {
    const id = ++latest.current;
    setState((s) => ({ ...s, loading: true, error: '' }));
    try {
      const data = await loaderRef.current();
      if (id === latest.current) setState({ data, error: '', loading: false, key });
    } catch (error) {
      if (id === latest.current) setState({ data: null, error: errorMessage(error), loading: false, key });
    }
  }, [key]);

  useEffect(() => { load(); return () => { latest.current += 1; }; }, [load]);

  // Never show data that belongs to a previous key (for example another month).
  const stale = state.key !== key;
  return {
    data: stale ? null : state.data,
    error: stale ? '' : state.error,
    loading: stale || state.loading,
    reload: load,
  };
}
