import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { englishMessages, type FormConfig, type StudioMessages } from 'rhf-form-studio/schema';
import {
  StudioForm,
  useStudioForm,
  defaultLayouts,
  type ComponentRegistry,
  type FieldComponentProps,
} from 'rhf-form-studio/react';
import { neutralRegistry, NeutralField } from 'rhf-form-studio/ui';
afterEach(cleanup);
const fixture: FormConfig = {
  version: 1,
  id: 'refresh',
  nodes: [
    {
      kind: 'grid',
      id: 'grid',
      grid: { columns: 2 },
      children: [
        { kind: 'field', id: 'field', name: 'value', label: 'Value', type: 'text', required: true },
        { kind: 'field', id: 'other', name: 'other', label: 'Other', type: 'text' },
      ],
    },
  ],
};
function Harness({
  config = fixture,
  registry = neutralRegistry,
  messages = englishMessages,
}: {
  config?: FormConfig;
  registry?: ComponentRegistry;
  messages?: StudioMessages;
}) {
  const studio = useStudioForm({ defaultValues: { value: '', other: 'kept' } });
  return (
    <StudioForm
      studio={studio}
      config={config}
      registry={registry}
      messages={messages}
      layouts={defaultLayouts}
    />
  );
}
it('propagates type/custom registry, required, labels and messages with stable field IDs', async () => {
  const view = render(<Harness />);
  const first = screen.getByRole('textbox', { name: 'Value' });
  const id = first.id;
  fireEvent.change(first, { target: { value: 'x' } });
  fireEvent.change(first, { target: { value: '' } });
  await waitFor(() => expect(screen.getByText('Required')).toBeTruthy());
  const messages = {
    ...englishMessages,
    validation: { ...englishMessages.validation, required: 'Обязательно' },
  };
  view.rerender(<Harness messages={messages} />);
  await waitFor(() => expect(screen.getByText('Обязательно')).toBeTruthy());
  const changed = structuredClone(fixture);
  const grid = changed.nodes[0];
  if (!('children' in grid) || grid.children[0].kind !== 'field') throw new Error('Fixture shape');
  grid.children[0].type = 'select';
  grid.children[0].options = [{ id: 'a', label: 'Alpha' }];
  grid.children[0].required = false;
  grid.children[0].component = 'custom';
  function Custom(props: FieldComponentProps) {
    return (
      <div data-testid="custom">
        <NeutralField {...props} />
      </div>
    );
  }
  view.rerender(<Harness config={changed} registry={{ ...neutralRegistry, custom: Custom }} />);
  const select = screen.getByRole('combobox', { name: 'Value' });
  expect(select.id).toBe(id);
  expect(select).not.toBeRequired();
  expect(screen.getByTestId('custom')).toBeTruthy();
  await waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
});
it('rejects missing renderers and partial message adapters explicitly', () => {
  expect(() => render(<Harness registry={{}} />)).toThrow('Missing component');
  expect(() =>
    render(
      <Harness messages={{ ...englishMessages, choose: undefined } as unknown as StudioMessages} />,
    ),
  ).toThrow('Missing message');
});
it('does not execute accessors introduced into an already rendered input object', async () => {
  const config = structuredClone(fixture);
  const view = render(<Harness config={config} />);
  await act(async () => {});
  let calls = 0;
  Object.defineProperty(config, 'id', {
    get() {
      calls++;
      return 'bad';
    },
    enumerable: true,
  });
  expect(() => view.rerender(<Harness config={config} />)).toThrow('accessors');
  expect(calls).toBe(0);
});
it('updates an in-place JSON change and resolves every layout kind', () => {
  const config = structuredClone(fixture);
  const view = render(<Harness config={config} />);
  const grid = config.nodes[0];
  if (!('children' in grid)) throw new Error('Fixture shape');
  grid.children[0].label = 'Changed label';
  view.rerender(<Harness config={config} />);
  expect(screen.getByRole('textbox', { name: 'Changed label' })).toBeTruthy();
  for (const kind of ['section', 'group', 'grid', 'row', 'column'] as const) {
    view.rerender(<Harness config={{ ...config, nodes: [{ ...grid, kind }] }} />);
    expect(screen.getByRole('textbox', { name: 'Other' })).toHaveValue('kept');
  }
});

it.each(['toString', 'constructor', '__proto__'])(
  'cannot resolve inherited registration %s',
  (component) => {
    const config = structuredClone(fixture);
    const grid = config.nodes[0];
    if ('children' in grid) Object.assign(grid.children[0], { component });
    expect(() => render(<Harness config={config} />)).toThrow('Missing component');
  },
);
