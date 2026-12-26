import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { Node } from './Node';
import { Field } from '@studio-react/components/Field/Field';
import { Repeated } from '@studio-react/components/Repeated/Repeated';
import { Container } from '@studio-react/components/Container/Container';
import type { RecursiveNodeProps } from '@studio-react/types/tree';

vi.mock('@studio-react/components/Field/Field', () => ({ Field: vi.fn(() => null) }));
vi.mock('@studio-react/components/Repeated/Repeated', () => ({ Repeated: vi.fn(() => null) }));
vi.mock('@studio-react/components/Container/Container', () => ({ Container: vi.fn(() => null) }));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

it.each(['field', 'array', 'group', 'section', 'grid', 'row', 'column'])(
  'dispatches %s to its renderer and memoizes unchanged props',
  (kind) => {
    const props = {
      plan: { kind },
      node: { kind },
      identity: ['stable'],
      rowPath: 'rows.0',
      hidden: false,
      disabled: false,
      Tree: () => null,
    } as unknown as RecursiveNodeProps;
    const Renderer = kind === 'field' ? Field : kind === 'array' ? Repeated : Container;
    const { rerender } = render(<Node {...props} />);
    expect(vi.mocked(Renderer).mock.calls[0][0]).toEqual(props);
    rerender(<Node {...props} />);
    expect(Renderer).toHaveBeenCalledOnce();
    rerender(<Node {...props} disabled />);
    expect(Renderer).toHaveBeenCalledTimes(2);
    expect(vi.mocked(Renderer).mock.calls[1][0].disabled).toBe(true);
  },
);
