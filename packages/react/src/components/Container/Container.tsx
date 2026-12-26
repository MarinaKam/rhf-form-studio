import type { RecursiveNodeProps } from '@studio-react/types/tree';
import { useContainerModel } from '@studio-react/hooks/useContainerModel';

export function Container(props: RecursiveNodeProps) {
  const { rowPath, identity, Tree } = props;
  const { Component, hidden, disabled } = useContainerModel(props);

  return (
    <Component plan={props.plan} hidden={hidden} disabled={disabled}>
      <Tree
        nodes={props.plan.children}
        rowPath={rowPath}
        identity={identity}
        hidden={hidden}
        disabled={disabled}
      />
    </Component>
  );
}
