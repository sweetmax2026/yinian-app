import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';

export function useLiveData<T>(query: () => Promise<T>) {
  const [data, setData] = useState<T>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const subscription = liveQuery(query).subscribe({
      next: (value) => { setData(value); setFailed(false); },
      error: () => setFailed(true),
    });
    return () => subscription.unsubscribe();
  }, [query]);
  return { data, failed };
}
