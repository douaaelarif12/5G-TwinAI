import { useEffect, useState } from 'react';

// Re-renders every `interval` ms. Used only for relative timestamps ("3 s ago").
export function useNow(interval = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), interval);
    return () => clearInterval(id);
  }, [interval]);
  return now;
}
