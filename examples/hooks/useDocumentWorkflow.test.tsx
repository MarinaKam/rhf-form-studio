import { useState } from 'react';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import type { FormConfig } from 'rhf-form-studio/schema';
import {
  StudioForm,
  useStudioForm,
  type FormAdapter,
  type FormDocument,
  type PersistResult,
  type SaveToken,
  type Studio,
} from 'rhf-form-studio/react';
import { neutralRegistry } from 'rhf-form-studio/ui';
import { useDocumentWorkflow } from '@examples/hooks/useDocumentWorkflow';
afterEach(cleanup);
type Values = { title: string };
const definition: FormConfig = {
  version: 1,
  id: 'consumer-fixture',
  nodes: [{ kind: 'field', id: 'title', name: 'title', label: 'Title', type: 'text' }],
};
function Shell({
  id,
  adapter,
  mode = 'dynamic',
}: {
  id: string;
  adapter: FormAdapter<Values>;
  mode?: 'static' | 'dynamic';
}) {
  const studio = useStudioForm({ defaultValues: { title: '' } });
  const workflow = useDocumentWorkflow(id, studio, adapter);
  const [viewer, setViewer] = useState('first');
  const renderers = { static: StaticForm, dynamic: StudioForm };
  const Renderer = renderers[mode];
  return (
    <div>
      <button onClick={() => setViewer('second')}>Viewer selection</button>
      <span>{viewer}</span>
      <p role="status">{workflow.status}</p>
      {workflow.config && (
        <Renderer studio={studio} config={workflow.config} registry={neutralRegistry} />
      )}
      <button disabled={!workflow.config} onClick={() => void workflow.save()}>
        Save
      </button>
    </div>
  );
}
// Explicit consumer registry entry, with no enrollment switch or external store inside the library.
function StaticForm({ studio }: { studio: Studio<Values> }) {
  return (
    <form>
      <label>
        Title
        <input {...studio.form.register('title')} />
      </label>
    </form>
  );
}
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}
it.each(['static', 'dynamic'] as const)(
  'same consumer shell loads config before render and saves exact RHF snapshot: %s',
  async (mode) => {
    const load = deferred<FormDocument<Values>>();
    const save = deferred<PersistResult>();
    const receipts: SaveToken<Values>[] = [];
    const adapter: FormAdapter<Values> = {
      load: () => load.promise,
      save: async (_id, token) => {
        receipts.push(token);
        return save.promise;
      },
    };
    render(<Shell id="one" adapter={adapter} mode={mode} />);
    expect(screen.queryByRole('textbox')).toBeNull();
    expect(screen.getByRole('status')).toHaveTextContent('loading');
    await act(async () =>
      load.resolve({ id: 'one', config: definition, values: { title: 'Loaded' } }),
    );
    fireEvent.click(screen.getByText('Viewer selection'));
    const field = screen.getByRole('textbox', { name: 'Title' });
    fireEvent.change(field, { target: { value: 'Snapshot A' } });
    expect(receipts).toHaveLength(0); // No adapter/store write on keystrokes.
    fireEvent.click(screen.getByText('Save'));
    fireEvent.change(field, { target: { value: 'Newer B' } });
    expect(receipts[0].snapshot).toEqual({ title: 'Snapshot A' });
    await act(async () => save.resolve({ status: 'saved' }));
    expect(field).toHaveValue('Newer B');
    expect(screen.getByText('second')).toBeTruthy();
    expect(screen.getByRole('status')).toHaveTextContent('saved');
  },
);
it('ignores stale cross-document loads and exposes config failure without rendering old controls', async () => {
  const one = deferred<FormDocument<Values>>();
  const two = deferred<FormDocument<Values>>();
  const adapter: FormAdapter<Values> = {
    load: (id) => (id === 'one' ? one.promise : two.promise),
    save: async () => ({ status: 'saved' }),
  };
  const view = render(<Shell id="one" adapter={adapter} />);
  view.rerender(<Shell id="two" adapter={adapter} />);
  await act(async () => one.resolve({ id: 'one', config: definition, values: { title: 'Wrong' } }));
  expect(screen.queryByRole('textbox')).toBeNull();
  await act(async () =>
    two.resolve({
      id: 'two',
      config: { ...definition, nodes: [definition.nodes[0], definition.nodes[0]] },
      values: { title: 'Invalid config' },
    }),
  );
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('load-failed'));
  expect(screen.queryByRole('textbox')).toBeNull();
});
it('old save and delayed errors cannot attach after switching documents', async () => {
  const saved = deferred<PersistResult>();
  const adapter: FormAdapter<Values> = {
    load: async (id) => ({ id, config: definition, values: { title: id } }),
    save: () => saved.promise,
  };
  const view = render(<Shell id="one" adapter={adapter} />);
  await screen.findByRole('textbox');
  fireEvent.click(screen.getByText('Save'));
  view.rerender(<Shell id="two" adapter={adapter} />);
  await waitFor(() => expect(screen.getByRole('textbox')).toHaveValue('two'));
  await act(async () =>
    saved.resolve({ status: 'failure', errors: [{ path: 'title', message: 'Old error' }] }),
  );
  expect(screen.queryByRole('alert')).toBeNull();
  expect(screen.getByRole('status')).toHaveTextContent('ready');
});
