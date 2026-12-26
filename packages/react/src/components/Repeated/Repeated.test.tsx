import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { Repeated } from './Repeated';
import { useRepeatedRows } from '@studio-react/hooks/useRepeatedRows';
import { useStudioRuntime } from '@studio-react/hooks/useStudioRuntime';
import { compileFormPlan, englishMessages } from 'rhf-form-studio/schema';
import type { Runtime } from '@studio-react/types/renderer';
import type { TreeProps } from '@studio-react/types/tree';

vi.mock('@studio-react/hooks/useRepeatedRows');
vi.mock('@studio-react/hooks/useStudioRuntime');
afterEach(cleanup);

it('keeps keyed rows across reorder and routes accessible add/remove/move actions with locks', () => {
  const plan = compileFormPlan({
    version: 1,
    id: 'repeated',
    nodes: [
      {
        kind: 'array',
        id: 'rows',
        name: 'rows',
        label: 'Rows',
        grid: { columns: 2 },
        children: [],
      },
    ],
  }).nodes[0];
  const rows = new Map<string, string>();
  vi.mocked(useStudioRuntime).mockReturnValue({ rows } as Runtime);
  const model = {
    name: 'rows',
    messages: englishMessages,
    fields: [{ id: 'one' }, { id: 'two' }],
    hidden: false,
    disabled: false,
    readOnly: false,
    appendRow: vi.fn(),
    removeRow: vi.fn(),
    moveUp: vi.fn(),
  };
  vi.mocked(useRepeatedRows).mockReturnValue(model);
  const Tree = vi.fn(({ identity }: TreeProps) => <input aria-label={identity.join('/')} />);
  const props = {
    node: plan.source,
    plan,
    rowPath: '',
    identity: ['parent'],
    hidden: false,
    disabled: false,
    Tree,
  };
  const { container, rerender } = render(<Repeated {...props} />);
  const first = screen.getByLabelText('parent/one');
  expect(screen.getByLabelText('Move Rows 1 up')).toBeDisabled();
  fireEvent.click(screen.getByLabelText('Move Rows 2 up'));
  fireEvent.click(screen.getByLabelText('Remove Rows 1'));
  fireEvent.click(screen.getByText('Add Rows'));
  expect(model.moveUp).toHaveBeenCalledWith(1);
  expect(model.removeRow).toHaveBeenCalledWith(0);
  expect(model.appendRow).toHaveBeenCalledOnce();
  vi.mocked(useRepeatedRows).mockReturnValue({
    ...model,
    fields: [...model.fields].reverse(),
    readOnly: true,
  });
  rerender(<Repeated {...props} />);
  expect(screen.getByLabelText('parent/one')).toBe(first);
  expect(rows.get('one')).toBe('rows.1');
  for (const button of screen.getAllByRole('button')) expect(button).toBeDisabled();
  expect(container.querySelector('fieldset')).toHaveStyle({ gridColumn: 'span 1' });
  vi.mocked(useRepeatedRows).mockReturnValue({ ...model, hidden: true, disabled: true });
  rerender(<Repeated {...props} />);
  expect(container.querySelector('fieldset')).not.toBeVisible();
  expect(container.querySelector('fieldset')).toBeDisabled();
});

it('uses the array ID as accessible copy when the consumer omits a label', () => {
  const plan = compileFormPlan({
    version: 1,
    id: 'form',
    nodes: [{ kind: 'array', id: 'items', name: 'items', children: [] }],
  }).nodes[0];
  vi.mocked(useStudioRuntime).mockReturnValue({ rows: new Map() } as Runtime);
  vi.mocked(useRepeatedRows).mockReturnValue({
    name: 'items',
    messages: englishMessages,
    fields: [{ id: 'row' }],
    hidden: false,
    disabled: false,
    readOnly: false,
    appendRow: vi.fn(),
    removeRow: vi.fn(),
    moveUp: vi.fn(),
  });
  render(
    <Repeated
      node={plan.source}
      plan={plan}
      rowPath=""
      identity={[]}
      hidden={false}
      disabled={false}
      Tree={() => null}
    />,
  );
  expect(screen.getByRole('button', { name: 'Add items' })).toBeEnabled();
  expect(screen.getByRole('button', { name: 'Remove items 1' })).toBeEnabled();
  expect(screen.getByRole('button', { name: 'Move items 1 up' })).toBeDisabled();
});
