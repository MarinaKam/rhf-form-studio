import { memo } from 'react';

import type { RecursiveNodeProps } from '@studio-react/types/tree';
import { Field } from '@studio-react/components/Field/Field';
import { Repeated } from '@studio-react/components/Repeated/Repeated';
import { Container } from '@studio-react/components/Container/Container';

const nodeRenderers = Object.freeze({
  field: Field,
  array: Repeated,
  group: Container,
  section: Container,
  grid: Container,
  row: Container,
  column: Container,
});

export const Node = memo(function Node(props: RecursiveNodeProps) {
  const Renderer = nodeRenderers[props.plan.kind];

  // RHF keeps the previous rows when a mounted field array changes its configured name.
  const key = props.plan.kind === 'array' ? props.plan.fieldPathTemplate : undefined;

  return <Renderer key={key} {...props} />;
});
