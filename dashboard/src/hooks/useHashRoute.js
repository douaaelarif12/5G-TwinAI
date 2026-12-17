import { useCallback, useEffect, useState } from 'react';

const read = () => window.location.hash.replace(/^#\/?/, '');

// Minimal hash router: keeps the existing single-page architecture (no new dependency)
// while giving each view a shareable URL and working browser back/forward.
export function useHashRoute(validIds, fallback) {
  const [route, setRoute] = useState(() => (validIds.includes(read()) ? read() : fallback));

  useEffect(() => {
    const onHash = () => {
      const r = read();
      setRoute(validIds.includes(r) ? r : fallback);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [validIds, fallback]);

  const navigate = useCallback((id) => {
    if (read() !== id) window.location.hash = `/${id}`;
    setRoute(id);
  }, []);

  return [route, navigate];
}

export const hasHashRoute = () => read().length > 0;
