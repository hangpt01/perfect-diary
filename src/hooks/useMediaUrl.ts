import { useEffect, useState } from 'react';
import { storage } from '../storage/provider';

export function useMediaUrl(date: string, filename: string): string | null {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    storage.resolveMediaUrl(date, filename).then((resolved) => {
      if (!cancelled) setUrl(resolved);
    });
    return () => {
      cancelled = true;
    };
  }, [date, filename]);

  return url;
}
