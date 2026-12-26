import { act, renderHook } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useBench } from './useBench';
import { useStudioForm } from 'rhf-form-studio/react';
import type { FormConfig } from 'rhf-form-studio/schema';

it('exposes current consumer controls and measures after two frames while retaining receipt authority', async () => {
  const frames: FrameRequestCallback[] = [];
  const request = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    frames.push(callback);
    return frames.length;
  });
  const cancel = vi.spyOn(window, 'cancelAnimationFrame');
  const config: FormConfig = { version: 1, id: 'bench', nodes: [] };
  const controls = { config, setConfig: vi.fn(), setLocale: vi.fn(), setReadOnly: vi.fn() };
  performance.mark('studio-mount-start');
  const { result, rerender, unmount } = renderHook(
    ({ current }) => {
      const studio = useStudioForm({ defaultValues: { title: 'Initial' } });
      useBench(studio, 0, current);
      return studio;
    },
    { initialProps: { current: controls } },
  );
  const bench = window.__studioBench;
  expect(bench.config()).toEqual(config);
  expect(bench.config()).not.toBe(config);
  const replacement = { ...controls, setLocale: vi.fn() };
  rerender({ current: replacement });
  bench.setConfig(config);
  bench.setLocale('fr');
  bench.setReadOnly(true);
  expect(controls.setConfig).toHaveBeenCalledWith(config);
  expect(replacement.setLocale).toHaveBeenCalledWith('fr');
  expect(controls.setReadOnly).toHaveBeenCalledWith(true);
  expect(bench.snapshot()).toEqual({ title: 'Initial' });
  expect(bench.baseline()).toEqual({ title: 'Initial' });
  expect(bench.isDirty()).toBe(false);
  act(() => {
    const id = bench.beginSave();
    expect(bench.acknowledge(id)).toBe('saved');
    expect(bench.reject(id, 'failure')).toBe('stale');
  });
  act(() => {
    const id = bench.beginSave();
    expect(bench.reject(id, 'conflict')).toBe('rejected');
  });
  act(() => bench.resetDocument({ title: 'Replacement' }));
  expect(bench.snapshot()).toEqual({ title: 'Replacement' });
  act(() => expect(bench.serverError('title', 'Server issue')).toBe(true));
  expect(result.current.form.getFieldState('title').error?.message).toBe('Server issue');
  await act(async () => expect(await bench.validate()).toBe(true));
  bench.counts.title = 3;
  bench.resetCounts();
  expect(bench.counts).toEqual({});
  frames.shift()!(0);
  frames.shift()!(1);
  expect(bench.mountMs).toBeGreaterThan(0);
  expect(bench.fieldCount).toBe(0);
  unmount();
  expect(cancel).toHaveBeenCalled();
  request.mockRestore();
  cancel.mockRestore();
});
