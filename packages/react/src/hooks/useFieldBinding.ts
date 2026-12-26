import { useStudioRuntime } from '@studio-react/hooks/useStudioRuntime';
import { controlIds } from '@studio-react/utils/domIdentity';
import { fieldTypes } from 'rhf-form-studio/schema';
import { resolveRenderer } from '@studio-react/utils/registry';
import { useMemo, useRef, useEffect } from 'react';
import { useController } from 'react-hook-form';
import { resolvePath, validateField, type FieldNode } from 'rhf-form-studio/schema';
import type { NodeProps, FieldComponentProps } from '@studio-react/types/renderer';
import { useFieldProjection } from '@studio-react/hooks/useFieldProjection';
export function useFieldBinding({
  node: generic,
  plan,
  rowPath,
  identity,
  hidden: parentHidden,
  disabled: parentDisabled,
}: NodeProps) {
  const node = generic as FieldNode;
  const { form, registry, locale, messages, readOnly, instance } = useStudioRuntime();
  const name = resolvePath(node.name, rowPath);
  const derived = useFieldProjection(plan, rowPath);
  const hidden = parentHidden || derived.hidden;
  const disabled = parentDisabled || derived.disabled;
  const flags = useRef({ hidden, disabled, node, rowPath, messages });
  flags.current = { hidden, disabled, node, rowPath, messages };
  const { field, fieldState } = useController({
    control: form.control,
    name,
    exact: true,
    defaultValue:
      node.type === fieldTypes.checkbox ? false : node.type === fieldTypes.multiselect ? [] : '',
    rules: {
      validate(value) {
        const current = flags.current;
        return current.hidden || current.disabled
          ? true
          : validateField(current.node, value, form.getValues(), current.rowPath, current.messages);
      },
    },
  });
  const depKey = JSON.stringify(derived);
  useEffect(() => {
    if (hidden || disabled) form.clearErrors(name);
    else if (
      plan.dependencies.length ||
      node.type === fieldTypes.select ||
      node.type === fieldTypes.multiselect ||
      form.getFieldState(name).isTouched ||
      form.getFieldState(name).invalid
    )
      void form.trigger(name);
  }, [form, name, node, hidden, disabled, depKey, plan.dependencies.length, messages]);
  const { required } = derived;
  const { id, errorId, helpId } = controlIds(instance, identity, node.id);
  const Component = resolveRenderer(registry, node.component ?? node.type);
  const fieldReadOnly = readOnly || Boolean(node.readOnly);
  const error = fieldState.error?.message;
  const invalid = Boolean(fieldState.error);
  const componentProps = useMemo<FieldComponentProps>(
    () => ({
      field: node,
      id,
      errorId,
      helpId,
      binding: {
        ...field,
        id,
        ref: field.ref,
        required,
        disabled,
        readOnly: fieldReadOnly,
        'aria-invalid': invalid,
        'aria-describedby':
          [node.help ? helpId : '', invalid ? errorId : ''].filter(Boolean).join(' ') || undefined,
      },
      error,
      options: derived.options,
      locale,
      messages,
      disabled,
      readOnly: fieldReadOnly,
      required,
    }),
    [
      node,
      id,
      errorId,
      helpId,
      field,
      required,
      disabled,
      fieldReadOnly,
      invalid,
      error,
      derived.options,
      locale,
      messages,
    ],
  );
  return { Component, componentProps, hidden, name, gridSpan: node.grid?.span };
}
