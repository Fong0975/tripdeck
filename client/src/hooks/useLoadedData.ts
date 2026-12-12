import { useCallback, useEffect, useState } from 'react';

/**
 * Loads data on mount and keeps it for editing.
 *
 * @param load - Fetches the data; must be referentially stable, because a new
 *   function triggers a new load.
 * @returns `data` (null until the first load succeeds), `setData` for
 *   optimistic updates, `loadError` (whether the last load failed; `data` is
 *   then left as it was) and `reload`.
 */
export function useLoadedData<T>(load: () => Promise<T>) {
  const [data, setData] = useState<T | null>(null);
  const [loadError, setLoadError] = useState(false);

  const reload = useCallback(async () => {
    try {
      setData(await load());
      setLoadError(false);
    } catch {
      setLoadError(true);
    }
  }, [load]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial data load on mount
    void reload();
  }, [reload]);

  return { data, setData, loadError, reload };
}
