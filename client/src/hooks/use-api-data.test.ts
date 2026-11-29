/**
 * AIRWISE — useApiData Hook Unit & Regression Tests
 *
 * Verifies:
 * 1. Automatic refetch on fetcher identity/dependency change.
 * 2. Race condition resistance: older slow response cannot overwrite newer response.
 * 3. Component unmount safety (no state updates after unmount).
 * 4. Manual refresh updates data and tracks refreshing state.
 * 5. Loading, success, and error state transitions.
 * 6. Error recovery upon subsequent successful request.
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { StrictMode } from 'react';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useApiData } from './use-api-data.js';

describe('useApiData Hook Lifecycle & Regression Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // 1. Automatic refetch on fetcher identity change (preference change)
  it('automatically triggers a fresh request when fetcher identity / preferences change', async () => {
    let city = 'New Delhi';
    const fetcherA = vi.fn().mockResolvedValue({ city: 'New Delhi', aqi: 150 });
    const fetcherB = vi.fn().mockResolvedValue({ city: 'Mumbai', aqi: 85 });

    const { result, rerender } = renderHook(
      ({ currentCity }) =>
        useApiData({
          fetcher: currentCity === 'New Delhi' ? fetcherA : fetcherB,
          enabled: true,
        }),
      { initialProps: { currentCity: city } }
    );

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });
    expect(result.current.data).toEqual({ city: 'New Delhi', aqi: 150 });
    expect(fetcherA).toHaveBeenCalledTimes(1);
    expect(fetcherB).not.toHaveBeenCalled();

    // Change city -> changes fetcher identity (simulates user selecting a new city)
    city = 'Mumbai';
    rerender({ currentCity: city });

    await waitFor(() => {
      expect(result.current.data).toEqual({ city: 'Mumbai', aqi: 85 });
    });
    expect(fetcherB).toHaveBeenCalledTimes(1);
  });

  // 2. Race condition protection: older slow response cannot overwrite newer response
  it('prevents an older slow response from overwriting a newer response (request sequencing)', async () => {
    let resolveFirst: (val: string) => void = () => {};
    const slowFirstPromise = new Promise<string>(res => {
      resolveFirst = res;
    });

    const fastSecondPromise = Promise.resolve('second-fast-result');

    const fetcherFirst = vi.fn().mockReturnValue(slowFirstPromise);
    const fetcherSecond = vi.fn().mockReturnValue(fastSecondPromise);

    const { result, rerender } = renderHook(
      ({ activeFetcher }) =>
        useApiData({
          fetcher: activeFetcher,
          enabled: true,
        }),
      { initialProps: { activeFetcher: fetcherFirst } }
    );

    // Initial state: loading first request
    expect(result.current.loading).toBe(true);

    // Second request is dispatched before first finishes
    rerender({ activeFetcher: fetcherSecond });

    // Wait for the second fast request to resolve and set state
    await waitFor(() => {
      expect(result.current.data).toBe('second-fast-result');
    });

    // Now let the older slow request resolve
    await act(async () => {
      resolveFirst('first-stale-result');
    });

    // Verify the state was NOT overwritten by the stale older response
    expect(result.current.data).toBe('second-fast-result');
  });

  // 3. Unmount prevents subsequent state updates
  it('does not update state or log errors when request resolves after unmount', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    let resolvePromise: (val: string) => void = () => {};
    const pendingPromise = new Promise<string>(res => {
      resolvePromise = res;
    });

    const fetcher = vi.fn().mockReturnValue(pendingPromise);

    const { result, unmount } = renderHook(() =>
      useApiData({
        fetcher,
        enabled: true,
      })
    );

    expect(result.current.loading).toBe(true);

    // Unmount while request is in flight
    unmount();

    // Resolve after unmount
    await act(async () => {
      resolvePromise('data-after-unmount');
    });

    // No error logs occurred during unmount resolution
    expect(consoleSpy).not.toHaveBeenCalled();
    consoleSpy.mockRestore();
  });

  // 4. Manual refresh triggers a fresh request and updates displayed data
  it('triggers a fresh request and updates displayed data on manual refresh', async () => {
    let counter = 1;
    const fetcher = vi.fn().mockImplementation(async () => {
      return `count-${counter++}`;
    });

    const { result } = renderHook(() =>
      useApiData({
        fetcher,
        enabled: true,
      })
    );

    await waitFor(() => {
      expect(result.current.data).toBe('count-1');
      expect(result.current.loading).toBe(false);
      expect(result.current.refreshing).toBe(false);
    });

    // Trigger manual refresh
    await act(async () => {
      await result.current.refetch(true);
    });

    expect(result.current.data).toBe('count-2');
    expect(result.current.refreshing).toBe(false);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });

  // 5. Loading, success, and error state transitions
  it('transitions through loading and error states accurately', async () => {
    const failingFetcher = vi.fn().mockRejectedValue(new Error('Network timeout'));

    const { result } = renderHook(() =>
      useApiData({
        fetcher: failingFetcher,
        enabled: true,
        errorMessage: 'Custom fallback error',
      })
    );

    expect(result.current.loading).toBe(true);

    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.data).toBeNull();
    expect(result.current.error).toBe('Network timeout');
  });

  // 6. Error recovery upon subsequent successful request
  it('recovers and updates data when a subsequent request succeeds after a failure', async () => {
    let shouldFail = true;
    const recoveringFetcher = vi.fn().mockImplementation(async () => {
      if (shouldFail) {
        throw new Error('Initial failure');
      }
      return 'Recovered success';
    });

    const { result } = renderHook(() =>
      useApiData({
        fetcher: recoveringFetcher,
        enabled: true,
      })
    );

    await waitFor(() => {
      expect(result.current.error).toBe('Initial failure');
      expect(result.current.data).toBeNull();
    });

    // Recover on next fetch
    shouldFail = false;
    await act(async () => {
      await result.current.refetch();
    });

    expect(result.current.error).toBeNull();
    expect(result.current.data).toBe('Recovered success');
  });

  // 7. StrictMode lifecycle: effect setup -> cleanup -> setup
  it('remains functional under React Strict Mode (setup -> cleanup -> setup lifecycle)', async () => {
    let callCount = 0;
    const strictFetcher = vi.fn().mockImplementation(async () => {
      callCount += 1;
      return { payload: `strict-data-${callCount}` };
    });

    const { result } = renderHook(
      () =>
        useApiData({
          fetcher: strictFetcher,
          enabled: true,
        }),
      { wrapper: StrictMode }
    );

    // In StrictMode, effects run setup -> cleanup -> setup.
    // The hook must remain mounted and functional after the second setup.
    await waitFor(() => {
      expect(result.current.loading).toBe(false);
    });

    expect(result.current.data).toEqual({ payload: expect.stringMatching(/^strict-data-\d+$/) });
    expect(result.current.error).toBeNull();

    // Verify manual refetch after StrictMode setup still works cleanly
    await act(async () => {
      await result.current.refetch(true);
    });

    expect(result.current.data).toEqual({ payload: `strict-data-${callCount}` });
    expect(result.current.refreshing).toBe(false);
  });
});
