import { act, renderHook, waitFor } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { useDocumentWorkflow } from './useDocumentWorkflow';
import {
  useStudioForm,
  type FormAdapter,
  type FormDocument,
  type PersistResult,
} from 'rhf-form-studio/react';
import type { FormConfig } from 'rhf-form-studio/schema';

type Values = { title: string };
const config: FormConfig = {
  version: 1,
  id: 'document',
  nodes: [{ kind: 'field', id: 'title', name: 'title', label: 'Title', type: 'text' }],
};
const document = (id: string): FormDocument<Values> => ({ id, config, values: { title: id } });
function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}

it('rejects mismatched load identity and ignores a rejected abandoned load', async () => {
  const old = deferred<FormDocument<Values>>();
  const adapter: FormAdapter<Values> = {
    load: vi.fn((id) => (id === 'old' ? old.promise : Promise.resolve(document('foreign')))),
    save: vi.fn(),
  };
  const { result, rerender } = renderHook(
    ({ id }) => {
      const studio = useStudioForm({ defaultValues: { title: '' } });
      return useDocumentWorkflow(id, studio, adapter);
    },
    { initialProps: { id: 'old' } },
  );
  await act(() => result.current.save());
  expect(adapter.save).not.toHaveBeenCalled();
  rerender({ id: 'new' });
  await waitFor(() => expect(result.current.status).toBe('load-failed'));
  await act(async () => old.reject(new Error('Abandoned')));
  expect(result.current.config).toBeNull();
  expect(result.current.status).toBe('load-failed');
});

it('attaches only captured field errors and preserves state across failures and stale receipts', async () => {
  let pending = deferred<PersistResult>();
  const adapter: FormAdapter<Values> = {
    load: async (id) => document(id),
    save: () => pending.promise,
  };
  const { result, rerender } = renderHook(
    ({ id }) => {
      const studio = useStudioForm({ defaultValues: { title: '' } });
      return { studio, workflow: useDocumentWorkflow(id, studio, adapter) };
    },
    { initialProps: { id: 'one' } },
  );
  await waitFor(() => expect(result.current.workflow.status).toBe('ready'));
  let saving!: Promise<void>;
  act(() => {
    saving = result.current.workflow.save();
  });
  await act(async () => {
    pending.resolve({
      status: 'failure',
      errors: [
        { path: 'title', message: 'Known field' },
        { path: 'missing', message: 'Unknown field' },
      ],
    });
    await saving;
  });
  expect(result.current.workflow.status).toBe('failure');
  expect(result.current.studio.form.getFieldState('title').error?.message).toBe('Known field');
  expect(result.current.studio.form.getFieldState('missing' as 'title').error).toBeUndefined();
  pending = deferred();
  act(() => {
    saving = result.current.workflow.save();
  });
  await act(async () => {
    pending.resolve({ status: 'conflict' });
    await saving;
  });
  expect(result.current.workflow.status).toBe('conflict');
  pending = deferred();
  act(() => {
    saving = result.current.workflow.save();
  });
  await act(async () => {
    pending.reject(new Error('Disconnected'));
    await saving;
  });
  expect(result.current.workflow.status).toBe('failure');
  for (const response of ['saved', 'failure', 'exception'] as const) {
    pending = deferred();
    act(() => {
      saving = result.current.workflow.save();
    });
    act(() => result.current.studio.resetDocument({ title: 'Reset' }));
    await act(async () => {
      if (response === 'exception') pending.reject(new Error('Late'));
      else pending.resolve({ status: response });
      await saving;
    });
    expect(result.current.workflow.status).toBe('saving');
    expect(result.current.studio.snapshot()).toEqual({ title: 'Reset' });
  }
  pending = deferred();
  act(() => {
    saving = result.current.workflow.save();
  });
  rerender({ id: 'two' });
  await waitFor(() => expect(result.current.workflow.status).toBe('ready'));
  await act(async () => {
    pending.reject(new Error('Old document'));
    await saving;
  });
  expect(result.current.workflow.status).toBe('ready');
  expect(result.current.studio.snapshot()).toEqual({ title: 'two' });
});
