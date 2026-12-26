import { expect, it, vi } from 'vitest';
import type { FieldValues, UseFormReturn } from 'react-hook-form';
import { subscribeDependencies } from './dependencySubscriptions';

it('fans out broadcast/path notifications and tolerates removal during dispatch and repeated cleanup', () => {
  let notify!: (event: { name?: string; values: FieldValues }) => void;
  const stop = vi.fn();
  const form = {
    subscribe: vi.fn(({ callback }) => {
      notify = callback;
      return stop;
    }),
  } as unknown as UseFormReturn<FieldValues>;
  const first = vi.fn(() => removeSecond());
  const second = vi.fn();
  const removeFirst = subscribeDependencies(form, ['rows'], first);
  const removeSecond = subscribeDependencies(form, ['rows.0.name'], second);
  notify({ values: { rows: [{ name: 'current' }] } });
  expect(first).toHaveBeenCalledWith({ rows: [{ name: 'current' }] });
  expect(second).not.toHaveBeenCalled();
  notify({ name: 'other', values: {} });
  expect(first).toHaveBeenCalledOnce();
  notify({ name: 'rows.1.name', values: { rows: [] } });
  expect(first).toHaveBeenCalledTimes(2);
  removeFirst();
  removeFirst();
  removeSecond();
  expect(stop).toHaveBeenCalledOnce();
  subscribeDependencies(form, [], vi.fn())();
  expect(form.subscribe).toHaveBeenCalledOnce();
});
