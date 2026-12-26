import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { Row } from './Row';
import { useStudioRuntime } from '@studio-react/hooks/useStudioRuntime';
import type { TreeProps } from '@studio-react/types/tree';
import type { Runtime } from '@studio-react/types/renderer';

vi.mock('@studio-react/hooks/useStudioRuntime');
afterEach(cleanup);

it('registers stable row identity, updates its path, forwards scope and cleans up on removal', () => {
  const rows = new Map<string, string>();
  vi.mocked(useStudioRuntime).mockReturnValue({ rows } as Runtime);
  const Tree = vi.fn((props: TreeProps) => (
    <input aria-label="Row child" disabled={props.disabled} />
  ));
  const props = {
    id: 'stable',
    path: 'rows.0',
    nodes: [],
    identity: ['parent'],
    hidden: false,
    disabled: true,
    columns: 2,
    Tree,
  };
  const { container, rerender, unmount } = render(
    <Row {...props}>
      <button>Remove</button>
    </Row>,
  );
  const child = screen.getByLabelText('Row child');
  expect(rows.get('stable')).toBe('rows.0');
  expect(Tree.mock.calls[0][0]).toMatchObject({
    identity: ['parent', 'stable'],
    rowPath: 'rows.0',
    hidden: false,
    disabled: true,
  });
  expect(container.firstChild).toHaveStyle({
    display: 'grid',
    gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
  });
  expect(screen.getByRole('button').parentElement).toHaveStyle({ gridColumn: '1 / -1' });
  rerender(
    <Row {...props} path="rows.1">
      <button>Remove</button>
    </Row>,
  );
  expect(rows.get('stable')).toBe('rows.1');
  expect(screen.getByLabelText('Row child')).toBe(child);
  unmount();
  expect(rows.size).toBe(0);
});
