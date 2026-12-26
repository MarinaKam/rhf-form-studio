import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { FieldValues } from 'react-hook-form';
import { StudioForm, useStudioForm, type Studio } from 'rhf-form-studio/react';
import { neutralRegistry } from 'rhf-form-studio/ui';
import type { FieldNode, FieldType, FormConfig, FormNode } from 'rhf-form-studio/schema';

afterEach(cleanup);

let studio: Studio;
const field = (name: string, type: FieldType = 'text', extra: Partial<FieldNode> = {}) =>
  ({ kind: 'field', id: name, name, label: name, type, ...extra }) as FieldNode;
const list = (name: string, children: FormNode[], id = name): FormNode => ({
  kind: 'array',
  id,
  name,
  label: id,
  children,
});
const form = (...nodes: FormNode[]): FormConfig => ({ version: 1, id: 'safety', nodes });

interface HarnessProps {
  config: FormConfig;
  values: FieldValues;
  onSubmit?: (values: FieldValues) => void;
}

function Harness({ config, values, onSubmit }: HarnessProps) {
  studio = useStudioForm({ defaultValues: values });
  return (
    <StudioForm studio={studio} config={config} registry={neutralRegistry} onSubmit={onSubmit}>
      <button type="submit">Submit</button>
    </StudioForm>
  );
}

const settle = () => act(async () => {});
const submit = () => act(async () => void fireEvent.click(screen.getByText('Submit')));
const shown = (label: string) =>
  screen.getAllByLabelText<HTMLInputElement>(label).map((input) => input.value);

it('never carries values of the previous document into fields the next one omits', async () => {
  const config = form(
    field('title'),
    field('note'),
    field('count', 'number'),
    field('done', 'checkbox'),
    field('group.inner'),
    list('rows', [field('value'), field('extra')]),
  );
  const first = {
    title: 'first',
    note: 'private',
    count: 5,
    done: true,
    group: { inner: 'nested' },
    rows: [{ value: 'one', extra: 'secret' }, { value: 'two' }],
  };
  render(<Harness config={config} values={first} />);
  await settle();
  fireEvent.change(screen.getByLabelText('note'), { target: { value: 'edited' } });
  await act(async () => studio.resetDocument({ title: 'second', rows: [{ value: 'three' }] }));

  expect(studio.beginSave().snapshot).toEqual({
    title: 'second',
    note: '',
    count: '',
    done: false,
    group: { inner: '' },
    rows: [{ value: 'three', extra: '' }],
  });
  expect(shown('note')).toEqual(['']);
  await act(async () => studio.resetDocument({ title: 'third' }));
  expect(studio.snapshot().title).toBe('third');
  expect(studio.snapshot().rows ?? []).toEqual([]);
});

it('installs a document and its different configuration together without old fields', async () => {
  const values = { old: 'first' };
  const view = render(<Harness config={form(field('old'))} values={values} />);
  await settle();
  await act(async () => {
    studio.resetDocument({ next: 'second' });
    view.rerender(<Harness config={form(field('next'), field('blank'))} values={values} />);
  });
  expect(studio.snapshot()).toEqual({ next: 'second', blank: '' });
});

it('keeps every list intact when a configuration renames the mounted list', async () => {
  const values = {
    a: [{ value: 'a1' }, { value: 'a2' }],
    b: [{ value: 'b1' }],
  };
  const view = render(<Harness config={form(list('a', [field('value')], 'x'))} values={values} />);
  await settle();
  view.rerender(<Harness config={form(list('b', [field('value')], 'x'))} values={values} />);
  await settle();
  expect(studio.snapshot()).toEqual(values);
  expect(shown('value')).toEqual(['b1']);
  await act(async () => void fireEvent.click(screen.getByText('Add x')));
  expect(studio.snapshot()).toEqual({ ...values, b: [{ value: 'b1' }, { value: '' }] });
  view.rerender(<Harness config={form(list('a', [field('value')], 'x'))} values={values} />);
  await settle();
  expect(shown('value')).toEqual(['a1', 'a2']);
});

it.each(['missing', 'rows'])('submits again after a server error on %s', async (path) => {
  const onSubmit = vi.fn();
  render(
    <Harness
      config={form(field('title', 'text', { required: true }), list('rows', [field('value')]))}
      values={{ title: 'kept', rows: [{ value: 'one' }] }}
      onSubmit={onSubmit}
    />,
  );
  await settle();
  await act(async () => void studio.applyServerErrors([{ path, message: 'Rejected' }]));
  expect(studio.form.getFieldState(path).error?.message).toBe('Rejected');
  await submit();
  expect(onSubmit).toHaveBeenCalledTimes(1);

  fireEvent.change(screen.getByLabelText('title *'), { target: { value: '' } });
  await submit();
  expect(onSubmit).toHaveBeenCalledTimes(1);
  expect(screen.getByRole('alert')).toHaveTextContent('Required');
});

it('validates fields called root below the reserved top level', async () => {
  const onSubmit = vi.fn();
  render(
    <Harness
      config={form(
        field('group.root', 'text', { required: true }),
        list('rows', [field('root', 'text', { required: true })]),
      )}
      values={{ group: { root: '' }, rows: [{ root: '' }] }}
      onSubmit={onSubmit}
    />,
  );
  await submit();
  expect(onSubmit).not.toHaveBeenCalled();
  fireEvent.change(screen.getByLabelText('group.root *'), { target: { value: 'set' } });
  await submit();
  expect(onSubmit).not.toHaveBeenCalled();
});

it.each(['number', 'date'] as const)('refuses to submit an unreadable %s', async (type) => {
  const onSubmit = vi.fn();
  render(
    <Harness config={form(field('entry', type))} values={{ entry: '' }} onSubmit={onSubmit} />,
  );
  await settle();
  const input = screen.getByLabelText<HTMLInputElement>('entry');
  let badInput = true;
  Object.defineProperty(input, 'validity', { get: () => ({ badInput }) });
  input.focus();
  await submit();
  expect(studio.isDirty()).toBe(true);
  expect(onSubmit).not.toHaveBeenCalled();
  expect(screen.getByRole('alert')).toBeInTheDocument();
  badInput = false;
  await act(async () => void fireEvent.input(input));
  await submit();
  expect(onSubmit).toHaveBeenCalledTimes(1);
});

it('clears a server error that moved with its row and keeps unrelated errors', async () => {
  const onSubmit = vi.fn();
  render(
    <Harness
      config={form(list('rows', [field('value')]), field('profile.name'))}
      values={{ rows: [{ value: 'A' }, { value: 'B' }], profile: { name: 'set' } }}
      onSubmit={onSubmit}
    />,
  );
  await settle();
  await act(async () => {
    const identity = studio.captureIdentity('rows.1.external');
    studio.applyServerErrors([{ path: 'rows.1.external', message: 'Rejected' }], identity);
  });
  await act(async () => void fireEvent.click(screen.getByLabelText('Move rows 2 up')));
  expect(studio.form.getFieldState('rows.0.external').invalid).toBe(true);
  await submit();
  expect(onSubmit).toHaveBeenCalledTimes(1);

  await act(async () => {
    studio.applyServerErrors([{ path: 'profile', message: 'Rejected' }]);
    studio.form.setError('profile.policy', { type: 'manual', message: 'Approval required' });
  });
  await submit();
  expect(onSubmit).toHaveBeenCalledTimes(1);
  expect(studio.form.getFieldState('profile').error?.message).toBeUndefined();
  expect(studio.form.getFieldState('profile.policy').error?.message).toBe('Approval required');
});

it('keeps errors the application reported itself, with their details', async () => {
  const onSubmit = vi.fn();
  render(
    <Harness
      config={form(field('profile.name'))}
      values={{ profile: { name: 'set' } }}
      onSubmit={onSubmit}
    />,
  );
  await settle();
  const types = { approval: 'Missing', region: 'Blocked' };
  await act(async () => {
    studio.applyServerErrors([{ path: 'profile', message: 'Rejected' }]);
    studio.form.setError('profile.policy', { type: 'server', message: 'Denied', types });
  });
  await submit();
  expect(onSubmit).not.toHaveBeenCalled();
  expect(studio.form.getFieldState('profile').error?.message).toBeUndefined();
  expect(studio.form.getFieldState('profile.policy').error).toMatchObject({
    type: 'server',
    message: 'Denied',
    types,
  });
});

it('tells an unreadable number from the text NaN', async () => {
  render(<Harness config={form(field('entry'))} values={{ entry: 'NaN' }} />);
  await settle();
  expect(studio.isDirty()).toBe(false);
  await act(async () => studio.form.setValue('entry', Number.NaN));
  expect(studio.isDirty()).toBe(true);
});
