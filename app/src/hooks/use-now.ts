import { useEffect, useState } from 'react';

/** Kalan süre gibi zamana bağlı metinler için periyodik yeniden çizim. */
export function useNow(intervalMs = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const i = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(i);
  }, [intervalMs]);
  return now;
}
