import { useStudioRuntime } from '@studio-react/hooks/useStudioRuntime';
import { useCallback } from 'react';
import { useFieldArray } from 'react-hook-form';
import { resolvePath, type ArrayNode } from 'rhf-form-studio/schema';
import type { NodeProps } from '@studio-react/types/renderer';
import { useNodeConditions } from '@studio-react/hooks/useNodeConditions';
import { createDefaultRow } from '@studio-react/utils/createDefaultRow';
export function useRepeatedRows({
  node,
  plan,
  rowPath,
  hidden: parentHidden,
  disabled: parentDisabled,
}: NodeProps) {
  const array = node as ArrayNode;
  const { form, readOnly, messages } = useStudioRuntime();
  const { hidden, disabled } = useNodeConditions(plan, rowPath, parentHidden, parentDisabled);
  const name = resolvePath(array.name, rowPath);
  const { fields, append, remove, move } = useFieldArray({ control: form.control, name });
  const appendRow = useCallback(
    () => append(createDefaultRow(array.children)),
    [append, array.children],
  );
  const moveUp = useCallback((index: number) => move(index, index - 1), [move]);
  return {
    name,
    messages,
    fields,
    hidden,
    disabled,
    readOnly,
    appendRow,
    removeRow: remove,
    moveUp,
  };
}
