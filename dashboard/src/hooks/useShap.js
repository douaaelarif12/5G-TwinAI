import { useCallback, useEffect, useRef, useState } from 'react';

const POLL_MS = 3000; // unchanged polling period

// Same endpoint resolution as the original ShapPanel (backend on port 8000).
const shapUrl = () =>
  `${window.location.protocol}//${window.location.hostname}:8000/api/shap/explanation`;

export function useShap() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fetchedAt, setFetchedAt] = useState(null);
  const alive = useRef(true);

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch(shapUrl());
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      if (!alive.current) return;
      setData(json);
      setError(null);
      setFetchedAt(Date.now());
    } catch (e) {
      if (alive.current) setError(e.message || 'Request failed');
    } finally {
      if (alive.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    alive.current = true;
    fetchData();
    const iv = setInterval(fetchData, POLL_MS);
    return () => { alive.current = false; clearInterval(iv); };
  }, [fetchData]);

  return { data, error, loading, fetchedAt, refetch: fetchData, pollMs: POLL_MS };
}
