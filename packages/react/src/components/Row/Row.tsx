import type { ReactNode } from 'react';

import type { TreeProps, TreeRenderer } from '@studio-react/types/tree';
import { useRowIdentity } from '@studio-react/hooks/useRowIdentity';

export function Row({
  id,
  path,
  nodes,
  identity,
  hidden,
  disabled,
  children,
  columns,
  Tree,
}: Omit<TreeProps, 'rowPath'> & {
  id: string;
  path: string;
  children: ReactNode;
  columns: number;
  Tree: TreeRenderer;
}) {
  const rowIdentity = useRowIdentity(id, path, identity);

  return (
    <div
      data-row-id={id}
      data-row-path={path}
      style={{ display: 'grid', gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
    >
      <Tree
        nodes={nodes}
        rowPath={path}
        identity={rowIdentity}
        hidden={hidden}
        disabled={disabled}
      />
      <div style={{ gridColumn: '1 / -1' }}>{children}</div>
    </div>
  );
}
