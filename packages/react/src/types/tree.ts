import type { ComponentType } from 'react';

import type { NodePlan } from 'rhf-form-studio/schema';
import type { NodeProps } from '@studio-react/types/renderer';

export interface TreeProps {
  nodes: readonly NodePlan[];
  rowPath: string;
  identity: readonly string[];
  hidden: boolean;
  disabled: boolean;
}

// Recursive composition is injected as a stable component, so descendants never
// import their ancestor. These types are internal to the renderer.
export type TreeRenderer = ComponentType<TreeProps>;

export interface RecursiveNodeProps extends NodeProps {
  Tree: TreeRenderer;
}
