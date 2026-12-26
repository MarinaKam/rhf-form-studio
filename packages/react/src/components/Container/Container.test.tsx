import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import type { TreeProps } from '@studio-react/types/tree';

import { Container } from './Container';
import { useContainerModel } from '@studio-react/hooks/useContainerModel';
import { compileFormPlan } from 'rhf-form-studio/schema';

vi.mock('@studio-react/hooks/useContainerModel');
afterEach(cleanup);

it('composes the selected layout and passes derived visibility and disability to descendants', () => {
  const plan = compileFormPlan({
    version: 1,
    id: 'container',
    nodes: [{ kind: 'group', id: 'group', children: [] }],
  }).nodes[0];
  const Component = vi.fn(({ children }: { children: ReactNode }) => (
    <section aria-label="Layout">{children}</section>
  ));
  const Tree = vi.fn((props: TreeProps) => (
    <input aria-label={props.hidden ? 'Descendant' : 'Visible'} />
  ));
  vi.mocked(useContainerModel).mockReturnValue({ Component, hidden: true, disabled: true });
  render(
    <Container
      node={plan.source}
      plan={plan}
      rowPath="rows.0"
      identity={['stable']}
      hidden={false}
      disabled={false}
      Tree={Tree}
    />,
  );
  expect(screen.getByLabelText('Layout')).toContainElement(screen.getByLabelText('Descendant'));
  expect(Component.mock.calls[0][0]).toMatchObject({ plan, hidden: true, disabled: true });
  expect(Tree.mock.calls[0][0]).toMatchObject({
    nodes: plan.children,
    rowPath: 'rows.0',
    identity: ['stable'],
    hidden: true,
    disabled: true,
  });
});
