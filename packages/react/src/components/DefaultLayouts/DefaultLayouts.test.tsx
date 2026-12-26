import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';

import { defaultLayouts } from './DefaultLayouts';
import { compileFormPlan } from 'rhf-form-studio/schema';

afterEach(cleanup);

it('renders all default layout kinds with accessible grouping, grid geometry and inherited locks', () => {
  for (const kind of ['group', 'section', 'grid', 'row', 'column'] as const) {
    const plan = compileFormPlan({
      version: 1,
      id: 'layout',
      nodes: [{ kind, id: 'group', label: 'Group', grid: { columns: 2 }, children: [] }],
    }).nodes[0];
    const Layout = defaultLayouts[kind];
    const { rerender, unmount } = render(
      <Layout plan={plan} hidden={false} disabled={false}>
        <input aria-label="Child" />
      </Layout>,
    );
    expect(screen.getByRole('group', { name: 'Group' })).toHaveStyle({
      display: 'grid',
      gridTemplateColumns: 'repeat(2, minmax(0, 1fr))',
    });
    rerender(
      <Layout plan={plan} hidden disabled>
        <input aria-label="Child" />
      </Layout>,
    );
    expect(screen.getByLabelText('Child')).toBeDisabled();
    expect(screen.getByLabelText('Child')).not.toBeVisible();
    unmount();
  }
});
