import { useCallback, useEffect, useState } from 'react';

/**
 * Runs an async loader and tracks its state. Data is kept during reload().
 * Give the component a `key` when the loaded record changes, so old data never shows.
 */
export function useAsync(load, deps = []) {
  const [state, setState] = useState({ loading: true, data: undefined, error: null });
  const [run, setRun] = useState(0);

  useEffect(() => {
    let active = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    load().then(
      (data) => active && setState({ loading: false, data, error: null }),
      (error) => active && setState({ loading: false, data: undefined, error }),
    );
    return () => {
      active = false;
    };
    // `load` is usually an inline function; callers list what it depends on in `deps`.
  }, [...deps, run]);

  const reload = useCallback(() => setRun((n) => n + 1), []);
  return { ...state, reload };
}
