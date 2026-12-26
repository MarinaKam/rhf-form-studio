import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { Tree } from './Tree';
import { Node } from '@studio-react/components/Node/Node';
import { compileFormPlan } from 'rhf-form-studio/schema';
import type { RecursiveNodeProps } from '@studio-react/types/tree';

vi.mock('@studio-react/components/Node/Node', () => ({
  Node: vi.fn(({ node }: RecursiveNodeProps) => <input aria-label={node.id} />),
}));
afterEach(cleanup);

it('routes plans in order with stable keys, recursive memo identity and inherited scope', () => {
  const nodes = compileFormPlan({
    version: 1,
    id: 'tree',
    nodes: ['a', 'b'].map((id) => ({ kind: 'field', id, name: id, label: id, type: 'text' })),
  }).nodes;
  const props = { nodes, rowPath: 'rows.2', identity: ['row-id'], hidden: true, disabled: true };
  const { rerender } = render(<Tree {...props} />);
  const first = screen.getByLabelText('a');
  expect(vi.mocked(Node).mock.calls[0][0]).toMatchObject({
    rowPath: props.rowPath,
    identity: props.identity,
    hidden: true,
    disabled: true,
    node: nodes[0].source,
    plan: nodes[0],
    Tree,
  });
  rerender(<Tree {...props} nodes={[nodes[1], nodes[0]]} />);
  expect(screen.getByLabelText('a')).toBe(first);
  expect(screen.getAllByRole('textbox').map((input) => input.getAttribute('aria-label'))).toEqual([
    'b',
    'a',
  ]);
});
