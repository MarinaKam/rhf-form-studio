import type { ContainerNode } from 'rhf-form-studio/schema';
import type { NodeProps } from '@studio-react/types/renderer';
import { useStudioRuntime } from '@studio-react/hooks/useStudioRuntime';
import { useNodeConditions } from '@studio-react/hooks/useNodeConditions';
import { resolveRenderer } from '@studio-react/utils/registry';
export function useContainerModel({
  node,
  plan,
  rowPath,
  hidden: parentHidden,
  disabled: parentDisabled,
}: NodeProps) {
  const { layouts } = useStudioRuntime();
  const Component = resolveRenderer(layouts, (node as ContainerNode).kind, 'layout');
  const conditions = useNodeConditions(plan, rowPath, parentHidden, parentDisabled);
  return { Component, ...conditions };
}
