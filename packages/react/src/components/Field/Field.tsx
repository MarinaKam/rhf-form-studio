import { memo, useMemo } from 'react';

import type { NodeProps } from '@studio-react/types/renderer';
import { useFieldBinding } from '@studio-react/hooks/useFieldBinding';

export const Field = memo(function Field(props: NodeProps) {
  const { Component, componentProps, hidden, name, gridSpan } = useFieldBinding(props);

  return useMemo(
    () =>
      hidden ? null : (
        <div
          data-field-path={name}
          style={{ gridColumn: gridSpan ? `span ${gridSpan}` : undefined }}
        >
          <Component {...componentProps} />
        </div>
      ),
    [Component, componentProps, hidden, name, gridSpan],
  );
});
