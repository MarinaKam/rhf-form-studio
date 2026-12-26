import { memo } from 'react';

import type { TreeProps } from '@studio-react/types/tree';
import { Node } from '@studio-react/components/Node/Node';

export const Tree = memo(function TreeView({
  nodes,
  rowPath,
  identity,
  hidden,
  disabled,
}: TreeProps) {
  return (
    <>
      {nodes.map((plan) => (
        <Node
          key={plan.id}
          Tree={Tree}
          node={plan.source}
          plan={plan}
          rowPath={rowPath}
          identity={identity}
          hidden={hidden}
          disabled={disabled}
        />
      ))}
    </>
  );
});
