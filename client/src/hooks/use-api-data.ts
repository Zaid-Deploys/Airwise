/**
 * Generic data fetching hook with automatic reactivity to fetcher identity changes,
 * race-condition prevention (request sequencing), unmount safety, and manual refresh support.
 */

import { useState, useEffect, useCallback, useRef } from 'react';

export interface UseApiDataOptions<T> {
  /** Async fetcher function returning data */
  fetcher: () => Promise<T>;
  /** Condition under which to execute fetch (e.g. !!preferences). Defaults to true. */
  enabled?: boolean;
  /** Fallback error message if Error.message is empty */
  errorMessage?: string;
  /** Initial data value */
  initialData?: T | null;
}

export interface UseApiDataResult<T> {
  data: T | null;
  loading: boolean;
  refreshing: boolean;
  error: string | null;
  refetch: (isManual?: boolean) => Promise<void>;
  setData: React.Dispatch<React.SetStateAction<T | null>>;
}

export function useApiData<T>({
  fetcher,
  enabled = true,
  errorMessage = 'Failed to load data',
  initialData = null,
}: UseApiDataOptions<T>): UseApiDataResult<T> {
  const [data, setData] = useState<T | null>(initialData);
  const [loading, setLoading] = useState<boolean>(enabled);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const requestIdRef = useRef(0);
  const currentFetcherRef = useRef(fetcher);
  currentFetcherRef.current = fetcher;

  // Track component mount status and invalidate in-flight requests on unmount
  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      requestIdRef.current += 1;
    };
  }, []);

  const executeFetch = useCallback(
    async (targetFetcher: () => Promise<T>, isManual: boolean): Promise<void> => {
      if (!enabled) return;

      const requestId = ++requestIdRef.current;

      if (isManual) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const result = await targetFetcher();
        // Ignore if component unmounted or a newer request was dispatched
        if (!isMountedRef.current || requestId !== requestIdRef.current) {
          return;
        }
        setData(result);
        setError(null);
      } catch (err) {
        // Ignore if component unmounted or a newer request was dispatched
        if (!isMountedRef.current || requestId !== requestIdRef.current) {
          return;
        }
        const msg = err instanceof Error && err.message ? err.message : errorMessage;
        console.error('[useApiData Error]:', msg, err);
        setError(msg);
      } finally {
        if (isMountedRef.current && requestId === requestIdRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [enabled, errorMessage]
  );

  // Automatically execute whenever enabled changes or fetcher identity changes
  useEffect(() => {
    if (enabled) {
      executeFetch(fetcher, false);
    } else {
      setLoading(false);
    }
  }, [enabled, fetcher, executeFetch]);

  // Manual refetch always invokes the latest fetcher
  const refetch = useCallback(
    (isManual = false): Promise<void> => {
      return executeFetch(currentFetcherRef.current, isManual);
    },
    [executeFetch]
  );

  return { data, loading, refreshing, error, refetch, setData };
}
