import { act, renderHook } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { usePlayground } from './usePlayground';
import { PLAYGROUND_STATUS } from '@playground/features/playground/constants/labels';

vi.mock('@playground/features/playground/hooks/useBench', () => ({ useBench: vi.fn() }));
afterEach(() => vi.useRealTimers());

it('preserves pending edits across save outcomes, stale replies and local actions', () => {
  vi.useFakeTimers();
  const { result } = renderHook(() => usePlayground('stress', 0));
  expect(result.current.config.nodes.length).toBeGreaterThan(1);
  act(() => result.current.save('success'));
  expect(result.current.saving).toBe(true);
  act(() => vi.advanceTimersByTime(1000));
  expect(result.current.status).toBe(PLAYGROUND_STATUS.saved);
  act(() => result.current.save('success'));
  act(() => result.current.studio.form.setValue('title', 'Later edit'));
  act(() => vi.advanceTimersByTime(1000));
  expect(result.current.status).toBe(PLAYGROUND_STATUS.savedWithEdits);
  for (const [outcome, status] of [
    ['failure', PLAYGROUND_STATUS.failure],
    ['conflict', PLAYGROUND_STATUS.conflict],
  ] as const) {
    act(() => result.current.save(outcome));
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current.status).toBe(status);
    expect(result.current.studio.snapshot().title).toBe('Later edit');
  }
  act(() => result.current.save('success'));
  act(() => result.current.studio.resetDocument(result.current.studio.snapshot()));
  act(() => vi.advanceTimersByTime(1000));
  expect(result.current.status).toBe(PLAYGROUND_STATUS.stale);
  act(() => result.current.draft());
  expect(result.current.status).toBe(PLAYGROUND_STATUS.draft);
  expect(result.current.snapshot).toEqual(result.current.studio.snapshot());
  act(() => result.current.submit(result.current.studio.snapshot()));
  expect(result.current.status).toBe(PLAYGROUND_STATUS.submitted);
  act(() => result.current.rerender());
  expect(result.current.parentCount).toBe(1);
});
