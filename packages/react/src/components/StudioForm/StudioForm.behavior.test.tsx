import React from 'react';
import type { FieldValues } from 'react-hook-form';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { FormConfig } from 'rhf-form-studio/schema';
import {
  StudioForm,
  useStudioForm,
  type Studio,
  type ComponentRegistry,
  type FieldComponentProps,
} from 'rhf-form-studio/react';
import { neutralRegistry, NeutralField } from 'rhf-form-studio/ui';
afterEach(cleanup);
const config: FormConfig = {
  version: 1,
  id: 'test',
  nodes: [
    { kind: 'field', id: 'enabled', name: 'enabled', label: 'Enabled', type: 'checkbox' },
    { kind: 'field', id: 'threshold', name: 'threshold', label: 'Threshold', type: 'number' },
    {
      kind: 'section',
      id: 'section',
      label: 'Details',
      visibleWhen: { op: 'truthy', path: 'enabled' },
      children: [
        {
          kind: 'field',
          id: 'detail',
          name: 'detail',
          label: 'Detail',
          type: 'text',
          required: true,
        },
      ],
    },
    {
      kind: 'array',
      id: 'rows',
      name: 'rows',
      label: 'Rows',
      children: [
        { kind: 'field', id: 'name', name: 'name', label: 'Name', type: 'text' },
        {
          kind: 'field',
          id: 'choice',
          name: 'choice',
          label: 'Choice',
          type: 'select',
          options: [
            { id: 'a', label: 'A', when: { op: 'gte', path: '$root.threshold', value: 2 } },
            { id: 'b', label: 'B', when: { op: 'eq', path: 'name', value: 'yes' } },
          ],
        },
        {
          kind: 'array',
          id: 'children',
          name: 'children',
          label: 'Children',
          children: [
            { kind: 'field', id: 'nested', name: 'nested', label: 'Nested', type: 'text' },
          ],
        },
      ],
    },
  ],
};
let studio: Studio;
function Harness({
  definition = config,
  registry = neutralRegistry,
  locale = 'en',
  disabled = false,
}: {
  definition?: FormConfig;
  registry?: ComponentRegistry;
  locale?: string;
  disabled?: boolean;
}) {
  studio = useStudioForm<FieldValues>({
    defaultValues: {
      enabled: false,
      threshold: 2,
      detail: '',
      rows: [
        { name: 'yes', choice: 'a', children: [{ nested: 'one' }] },
        { name: 'no', choice: null, children: [] },
      ],
    },
  });
  return (
    <StudioForm
      studio={studio}
      config={definition}
      registry={registry}
      locale={locale}
      disabled={disabled}
    >
      <button type="submit">Submit</button>
    </StudioForm>
  );
}
describe('renderer dependency and retention invariants', () => {
  it('root to rows, row to sibling, hidden section validation and optional null selection', async () => {
    render(<Harness />);
    await waitFor(() => expect(screen.queryAllByRole('alert')).toHaveLength(0));
    fireEvent.change(screen.getByLabelText('Threshold'), { target: { value: '1' } });
    await waitFor(() => expect(screen.getByText('Choose an available option')).toBeTruthy());
    expect(studio.snapshot().rows[0].choice).toBe('a');
    fireEvent.change(screen.getAllByLabelText('Choice')[0], { target: { value: 'b' } });
    await waitFor(() => expect(screen.queryAllByRole('alert')).toHaveLength(0));
    fireEvent.change(screen.getAllByLabelText('Name')[0], { target: { value: 'no' } });
    await waitFor(() => expect(screen.getByText('Choose an available option')).toBeTruthy());
    fireEvent.click(screen.getByLabelText('Enabled'));
    fireEvent.click(screen.getByText('Submit'));
    await waitFor(() => expect(screen.getByText('Required')).toBeTruthy());
    fireEvent.change(screen.getByLabelText('Detail *'), { target: { value: 'retained' } });
    fireEvent.click(screen.getByLabelText('Enabled'));
    expect(screen.queryByLabelText('Detail *')).toBeNull();
    expect(studio.snapshot().detail).toBe('retained');
  });
  it('configuration updates clear obsolete errors and programmatic ancestor values update dependencies', async () => {
    const view = render(<Harness />);
    await act(async () => {});
    act(() => studio.form.setValue('rows.0', { name: 'no', choice: 'b', children: [] }));
    await waitFor(() => expect(screen.getByText('Choose an available option')).toBeTruthy());
    fireEvent.click(screen.getByLabelText('Enabled'));
    await act(async () => {
      await studio.form.trigger();
    });
    expect(screen.getByText('Required')).toBeTruthy();
    const changed = structuredClone(config);
    const section = changed.nodes[2];
    if (section.kind === 'section' && section.children[0].kind === 'field')
      section.children[0].required = false;
    view.rerender(<Harness definition={changed} />);
    await waitFor(() => expect(screen.queryByText('Required')).toBeNull());
  });
  it('unchanged semantic config + parent renders do not render unrelated fields; locale and disabled update', async () => {
    const counts: Record<string, number> = {};
    function Count(props: FieldComponentProps) {
      counts[props.binding.name] = (counts[props.binding.name] ?? 0) + 1;
      return <NeutralField {...props} />;
    }
    const registry = Object.fromEntries(Object.keys(neutralRegistry).map((key) => [key, Count]));
    const view = render(<Harness registry={registry} />);
    await act(async () => {});
    const initial = { ...counts };
    view.rerender(<Harness registry={registry} definition={JSON.parse(JSON.stringify(config))} />);
    expect(counts).toEqual(initial);
    fireEvent.change(screen.getByLabelText('Threshold'), { target: { value: '3' } });
    await act(async () => {});
    expect(counts['rows.0.name']).toBe(initial['rows.0.name']);
    view.rerender(<Harness registry={registry} locale="fr" disabled />);
    expect(screen.getByLabelText('Threshold')).toBeDisabled();
    expect(counts['rows.0.name']).toBeGreaterThan(initial['rows.0.name']);
  });
  it('nested row identity survives move and removed row late responses never attach to replacements', async () => {
    const { container } = render(<Harness />);
    await act(async () => {});
    const old = studio.captureIdentity('rows.0.children.0.nested');
    const first = container.querySelector('[data-row-path="rows.0"]')?.getAttribute('data-row-id');
    fireEvent.click(screen.getByLabelText('Move Rows 2 up'));
    expect(container.querySelector('[data-row-path="rows.1"]')?.getAttribute('data-row-id')).toBe(
      first,
    );
    expect(studio.isIdentityCurrent(old)).toBe(false);
    expect(studio.isIdentityCurrent({ ...old, rows: [] })).toBe(false);
    expect(studio.applyServerErrors([{ path: 'rows.0.name', message: 'unguarded' }])).toBe(false);
    expect(() => studio.captureIdentity('rows.0.children.99.nested')).toThrow();
    expect(studio.applyServerErrors([{ path: old.path, message: 'late' }], old)).toBe(false);
    const removed = studio.captureIdentity('rows.1.name');
    fireEvent.click(screen.getByLabelText('Remove Rows 2'));
    fireEvent.click(screen.getByText('Add Rows'));
    expect(studio.isIdentityCurrent(removed)).toBe(false);
    const ids = Array.from(container.querySelectorAll('[data-row-id]'), (element) =>
      element.getAttribute('data-row-id'),
    );
    expect(ids).not.toContain(first);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
describe('save receipt invariant through RHF and controls', () => {
  it('acknowledges exactly the snapshot while preserving later edits/errors, reject preserves all', async () => {
    render(<Harness />);
    await act(async () => {});
    let token = studio.beginSave();
    fireEvent.change(screen.getAllByLabelText('Name')[0], { target: { value: 'new' } });
    act(() =>
      studio.applyServerErrors(
        [{ path: 'rows.0.name', message: 'server issue' }],
        studio.captureIdentity('rows.0.name'),
      ),
    );
    act(() => expect(studio.acknowledgeSave(token)).toBe('saved'));
    expect(studio.baseline().rows[0].name).toBe('yes');
    expect(studio.snapshot().rows[0].name).toBe('new');
    expect(studio.isDirty()).toBe(true);
    expect(screen.getByText('server issue')).toBeTruthy();
    token = studio.beginSave();
    act(() => expect(studio.rejectSave(token, 'failure')).toBe('rejected'));
    expect(studio.snapshot().rows[0].name).toBe('new');
    expect(screen.getByText('server issue')).toBeTruthy();
  });
  it('nested edits and empty array removal during an in-flight save keep live row IDs and dirty values', async () => {
    const { container } = render(<Harness />);
    await act(async () => {});
    const token = studio.beginSave();
    fireEvent.click(screen.getByLabelText('Move Rows 2 up'));
    fireEvent.click(screen.getAllByText('Add Children')[1]);
    fireEvent.change(screen.getAllByLabelText('Nested')[1], { target: { value: 'new nested' } });
    expect(studio.snapshot().rows[1].children[1].nested).toBe('new nested');
    const ids = Array.from(container.querySelectorAll('[data-row-id]'), (element) =>
      element.getAttribute('data-row-id'),
    );
    act(() => studio.acknowledgeSave(token));
    expect(
      Array.from(container.querySelectorAll('[data-row-id]'), (element) =>
        element.getAttribute('data-row-id'),
      ),
    ).toEqual(ids);
    expect(studio.snapshot().rows[1].children[1].nested).toBe('new nested');
    expect(studio.isDirty()).toBe(true);
    fireEvent.click(screen.getByLabelText('Remove Rows 2'));
    fireEvent.click(screen.getByLabelText('Remove Rows 1'));
    const empty = studio.beginSave();
    act(() => studio.acknowledgeSave(empty));
    expect(studio.baseline().rows).toEqual([]);
    expect(studio.isDirty()).toBe(false);
  });
  it('out of order, forged, modified and replayed receipts cannot replace baseline', async () => {
    render(<Harness />);
    await act(async () => {});
    const a = studio.beginSave();
    fireEvent.change(screen.getByLabelText('Threshold'), { target: { value: '4' } });
    const b = studio.beginSave();
    expect(() => {
      (b.snapshot as Record<string, unknown>).threshold = 9;
    }).toThrow();
    act(() => expect(studio.acknowledgeSave({ ...b })).toBe('stale'));
    act(() => expect(studio.acknowledgeSave(a)).toBe('stale'));
    act(() => expect(studio.acknowledgeSave(b)).toBe('saved'));
    expect(studio.baseline().threshold).toBe(4);
    expect(studio.isDirty()).toBe(false);
    act(() => expect(studio.acknowledgeSave(b)).toBe('stale'));
  });
  it('draft snapshot is partial while full submit validates; formatting canonicalizer avoids false dirty', async () => {
    function Canonical() {
      studio = useStudioForm<FieldValues>({
        defaultValues: { phone: '123' },
        normalize: (values) => ({ ...values, phone: String(values.phone).replace(/\D/g, '') }),
      });
      return (
        <StudioForm
          studio={studio}
          config={{
            version: 1,
            id: 'canonical',
            nodes: [
              {
                kind: 'field',
                id: 'phone',
                name: 'phone',
                label: 'Phone',
                type: 'text',
                required: true,
              },
            ],
          }}
          registry={neutralRegistry}
        />
      );
    }
    render(<Canonical />);
    fireEvent.change(screen.getByLabelText('Phone *'), { target: { value: '(123)' } });
    expect(studio.isDirty()).toBe(false);
    fireEvent.change(screen.getByLabelText('Phone *'), { target: { value: '' } });
    expect(studio.snapshot()).toEqual({ phone: '' });
    await act(async () => {
      expect(await studio.form.trigger()).toBe(false);
    });
    expect(screen.getByText('Required')).toBeTruthy();
  });
});
