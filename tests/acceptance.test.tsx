import React from 'react';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { StudioForm, useStudioForm, type Studio } from 'rhf-form-studio/react';
import { neutralRegistry } from 'rhf-form-studio/ui';
import { parseConfig, type FormConfig } from 'rhf-form-studio/schema';
afterEach(cleanup);
let studio: Studio<{ name: string; rows: { value: string }[] }>;
const config: FormConfig = {
  version: 1,
  id: 'acceptance',
  nodes: [
    { kind: 'field', id: 'name', name: 'name', type: 'text', label: 'Name', required: true },
    {
      kind: 'array',
      id: 'rows',
      name: 'rows',
      label: 'Rows',
      children: [{ kind: 'field', id: 'value', name: 'value', type: 'text', label: 'Value' }],
    },
  ],
};
function Harness({ definition = config }: { definition?: FormConfig }) {
  studio = useStudioForm({
    defaultValues: { name: 'initial', rows: [{ value: 'first' }, { value: 'second' }] },
  });
  return <StudioForm studio={studio} config={definition} registry={neutralRegistry} />;
}
it('document reset installs new clean baseline and invalidates outstanding save receipts', async () => {
  render(<Harness />);
  await act(async () => {});
  const old = studio.beginSave();
  act(() => studio.resetDocument({ name: 'new document', rows: [] }));
  expect(studio.baseline().name).toBe('new document');
  expect(studio.isDirty()).toBe(false);
  expect(studio.acknowledgeSave(old)).toBe('stale');
});
it('ordinary row value edit retains row identity; identity token is not a value revision', async () => {
  render(<Harness />);
  await act(async () => {});
  const old = studio.captureIdentity('rows.0.value');
  act(() => studio.form.setValue('rows.0', { value: 'replacement' }));
  act(() =>
    expect(studio.applyServerErrors([{ path: old.path, message: 'same row' }], old)).toBe(true),
  );
});
it('document reset invalidates root field identity tokens', async () => {
  render(<Harness />);
  await act(async () => {});
  const old = studio.captureIdentity('name');
  act(() => studio.resetDocument({ name: 'new document', rows: [] }));
  act(() =>
    expect(studio.applyServerErrors([{ path: 'name', message: 'previous document' }], old)).toBe(
      false,
    ),
  );
});
it('previous document acknowledgement cannot overwrite the new baseline', async () => {
  render(<Harness />);
  await act(async () => {});
  const old = studio.beginSave();
  act(() => studio.resetDocument({ name: 'new document', rows: [] }));
  act(() => expect(studio.acknowledgeSave(old)).toBe('stale'));
});
it('removing a configured field removes obsolete validation but retains values', async () => {
  const view = render(<Harness />);
  await act(async () => {});
  fireEvent.change(screen.getByLabelText('Name *'), { target: { value: '' } });
  await act(async () => {
    await studio.form.trigger();
  });
  view.rerender(<Harness definition={{ ...config, nodes: config.nodes.slice(1) }} />);
  await act(async () => {
    expect(await studio.form.trigger()).toBe(true);
  });
  expect(studio.snapshot().name).toBe('');
});
it('cross-instance receipts and identity tokens reject, native reorder invalidates path', async () => {
  const view = render(<Harness />);
  await act(async () => {});
  const a = studio.beginSave();
  const identity = studio.captureIdentity('rows.0.value');
  fireEvent.click(screen.getByLabelText('Move Rows 2 up'));
  expect(studio.isIdentityCurrent(identity)).toBe(false);
  view.unmount();
  render(<Harness />);
  await act(async () => {});
  studio.beginSave();
  expect(studio.acknowledgeSave(a)).toBe('stale');
  expect(studio.applyServerErrors([{ path: identity.path, message: 'cross' }], identity)).toBe(
    false,
  );
});
it('parser rejects prototype/path/unknown-key siblings through built exports', () => {
  const mutations = [
    JSON.parse('{"version":1,"id":"x","nodes":[],"__proto__":{}}'),
    { ...config, unknown: true },
    { ...config, nodes: [{ ...config.nodes[0], name: 'rows.__proto__.x' }] },
    { ...config, nodes: [{ ...config.nodes[0], required: { op: 'eval', path: 'name' } }] },
  ];
  for (const candidate of mutations) expect(() => parseConfig(candidate)).toThrow();
});

it('repeated same-value document boundaries reject every old response and renew nested row identities', async () => {
  type Values = { phone: string; other: string; rows: { children: { value: string }[] }[] };
  let nested!: Studio<Values>;
  const conflict = vi.fn();
  const values: Values = {
    phone: '(123)',
    other: 'other',
    rows: [{ children: [{ value: 'nested' }] }],
  };
  const definition: FormConfig = {
    version: 1,
    id: 'nested',
    nodes: [
      { kind: 'field', id: 'phone', name: 'phone', type: 'text', label: 'Phone' },
      { kind: 'field', id: 'other', name: 'other', type: 'text', label: 'Other' },
      {
        kind: 'array',
        id: 'rows',
        name: 'rows',
        label: 'Rows',
        children: [
          {
            kind: 'array',
            id: 'children',
            name: 'children',
            label: 'Children',
            children: [
              { kind: 'field', id: 'value', name: 'value', type: 'text', label: 'Nested' },
            ],
          },
        ],
      },
    ],
  };
  function Nested() {
    nested = useStudioForm({
      defaultValues: values,
      normalize: (v) => ({ ...v, phone: v.phone.replace(/\D/g, '') }),
      onConflict: conflict,
    });
    return <StudioForm studio={nested} config={definition} registry={neutralRegistry} />;
  }
  const view = render(<Nested />);
  await act(async () => {});
  const allIds = new Set<string>();
  for (let iteration = 0; iteration < 6; iteration++) {
    const ids = Array.from(view.container.querySelectorAll('[data-row-id]'), (el) =>
      el.getAttribute('data-row-id')!,
    );
    expect(ids).toHaveLength(2);
    for (const id of ids) {
      expect(allIds.has(id)).toBe(false);
      allIds.add(id);
    }
    const root = nested.captureIdentity('phone');
    const row = nested.captureIdentity('rows.0.children.0.value');
    const receipt = nested.beginSave();
    act(() => nested.resetDocument(structuredClone(values)));
    expect(nested.isDirty()).toBe(false);
    expect(nested.baseline().phone).toBe('123');
    expect(screen.getByLabelText('Phone')).toHaveValue('(123)');
    for (const token of [root, row])
      expect(nested.applyServerErrors([{ path: token.path, message: 'obsolete' }], token)).toBe(
        false,
      );
    expect(nested.acknowledgeSave(receipt)).toBe('stale');
    expect(nested.rejectSave(receipt, 'failure')).toBe('stale');
    expect(nested.rejectSave(receipt, 'conflict')).toBe('stale');
    expect(conflict).not.toHaveBeenCalled();
    expect(screen.queryByRole('alert')).toBeNull();
    const current = nested.captureIdentity('phone');
    expect(nested.applyServerErrors([{ path: 'other', message: 'wrong root' }], current)).toBe(
      false,
    );
    expect(nested.applyServerErrors([{ path: 'phone', message: 'forged' }], { ...current })).toBe(
      false,
    );
    act(() =>
      expect(nested.applyServerErrors([{ path: 'phone', message: 'current' }], current)).toBe(true),
    );
    expect(screen.getByRole('alert')).toHaveTextContent('current');
  }
  const fresh = nested.beginSave();
  fireEvent.change(screen.getByLabelText('Phone'), { target: { value: '456' } });
  act(() => expect(nested.acknowledgeSave(fresh)).toBe('saved'));
  expect(nested.baseline().phone).toBe('123');
  expect(nested.snapshot().phone).toBe('456');
  expect(nested.isDirty()).toBe(true);
});

it('failed normalization leaves document authority, baseline and controls intact', async () => {
  let local!: Studio<{ name: string }>;
  function Normalized() {
    local = useStudioForm({
      defaultValues: { name: 'original' },
      normalize: (values) => {
        if (values.name === 'reject') throw new Error('Cannot normalize');
        return values;
      },
    });
    return (
      <StudioForm
        studio={local}
        config={{ ...config, nodes: [config.nodes[0]] }}
        registry={neutralRegistry}
      />
    );
  }
  render(<Normalized />);
  await act(async () => {});
  const receipt = local.beginSave();
  const identity = local.captureIdentity('name');
  expect(() => local.resetDocument({ name: 'reject' })).toThrow('Cannot normalize');
  expect(local.baseline()).toEqual({ name: 'original' });
  expect(local.snapshot()).toEqual({ name: 'original' });
  expect(screen.getByLabelText('Name *')).toHaveValue('original');
  expect(local.isIdentityCurrent(identity)).toBe(true);
  act(() => expect(local.acknowledgeSave(receipt)).toBe('saved'));
});
