import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { compileFormPlan, type FormConfig } from 'rhf-form-studio/schema';
import { StudioForm, useStudioForm } from 'rhf-form-studio/react';
import { neutralRegistry } from 'rhf-form-studio/ui';
afterEach(cleanup);
const definition: FormConfig = {
  version: 1,
  id: 'layout-fixture',
  nodes: [
    {
      kind: 'grid',
      id: 'outer',
      grid: { columns: 2 },
      children: [
        {
          kind: 'array',
          id: 'rows',
          name: 'rows',
          label: 'Rows',
          grid: { columns: 2, span: 2 },
          children: [
            {
              kind: 'field',
              id: 'name',
              name: 'name',
              label: 'Name',
              type: 'text',
              grid: { span: 2 },
            },
            {
              kind: 'array',
              id: 'nested',
              name: 'nested',
              label: 'Nested',
              grid: { columns: 2, span: 2 },
              children: [
                {
                  kind: 'field',
                  id: 'leaf',
                  name: 'name',
                  label: 'Nested name',
                  type: 'text',
                  grid: { span: 2 },
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};
function Harness({ config = definition }: { config?: FormConfig }) {
  const studio = useStudioForm({
    defaultValues: {
      rows: [
        { name: 'one', nested: [{ name: 'child' }] },
        { name: 'two', nested: [{ name: 'other' }] },
      ],
    },
  });
  return <StudioForm studio={studio} config={config} registry={neutralRegistry} />;
}
it('preserves array span and per-row columns across root/nested add, move and remove', () => {
  const { container } = render(<Harness />);
  const assertLayout = () => {
    for (const array of container.querySelectorAll('[data-array-path]'))
      expect(array).toHaveStyle({ gridColumn: 'span 2' });
    for (const row of container.querySelectorAll('[data-row-id]'))
      expect(row).toHaveStyle({
        display: 'grid',
        gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
      });
    for (const field of container.querySelectorAll('[data-field-path]'))
      expect(field).toHaveStyle({ gridColumn: 'span 2' });
  };
  assertLayout();
  fireEvent.click(screen.getByLabelText('Move Rows 2 up'));
  fireEvent.click(screen.getAllByText('Add Nested')[0]);
  fireEvent.click(screen.getByLabelText('Move Nested 2 up'));
  assertLayout();
  fireEvent.click(screen.getByLabelText('Remove Rows 2'));
  fireEvent.click(screen.getByText('Add Rows'));
  assertLayout();
});
it('gives default array rows one column and rejects spans beyond either parent kind', () => {
  const array = definition.nodes[0];
  if (!('children' in array)) throw new Error('Fixture');
  const rows = array.children[0];
  if (rows.kind !== 'array') throw new Error('Fixture');
  const basic: FormConfig = {
    version: 1,
    id: 'default',
    nodes: [
      {
        ...rows,
        grid: undefined,
        children: [{ kind: 'field', id: 'name', name: 'name', label: 'Name', type: 'text' }],
      },
    ],
  };
  // JSON input omits optional properties instead of carrying undefined.
  delete basic.nodes[0].grid;
  const { container } = render(<Harness config={basic} />);
  expect(container.querySelector('[data-row-id]')).toHaveStyle({
    gridTemplateColumns: 'repeat(1, minmax(0, 1fr))',
  });
  for (const kind of ['group', 'array'] as const) {
    const parent =
      kind === 'array'
        ? { kind, id: 'parent', name: 'parent', grid: { columns: 1 }, children: [rows] }
        : { kind, id: 'parent', grid: { columns: 1 }, children: [rows] };
    expect(() => compileFormPlan({ version: 1, id: 'invalid', nodes: [parent] })).toThrow(
      'Grid span exceeds parent columns',
    );
  }
});
