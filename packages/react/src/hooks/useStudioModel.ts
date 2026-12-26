import { resolveRenderer } from '@studio-react/utils/registry';
import { type FormEvent, useId, useMemo, useSyncExternalStore } from 'react';
import type { FieldValues, UseFormReturn } from 'react-hook-form';
import {
  assertMessages,
  englishMessages,
  compileFormPlan,
  parseConfig,
} from 'rhf-form-studio/schema';
import { defaultLayouts } from '@studio-react/components/DefaultLayouts/DefaultLayouts';
import type { Runtime, StudioFormProps } from '@studio-react/types/renderer';
export function useStudioModel<T extends FieldValues>({
  studio,
  config,
  registry,
  layouts = defaultLayouts,
  locale = 'en',
  messages = englishMessages,
  disabled = false,
  readOnly = false,
  onSubmit,
}: StudioFormProps<T>) {
  const instance = useId();
  assertMessages(messages);
  // Equivalent JSON allocations must not invalidate field memoization.
  // Validate before serialization, including in-place mutations/accessors from faulty producers.
  // The semantic key preserves node identities across equivalent JSON allocations.
  const parsed = parseConfig(config);
  const key = JSON.stringify(parsed);
  const stable = useMemo(() => compileFormPlan(parsed), [key]);
  useMemo(() => {
    for (const plan of Object.values(stable.byId)) {
      const node = plan.source;
      if (node.kind === 'field') resolveRenderer(registry, node.component ?? node.type);
      if (node.kind !== 'field' && node.kind !== 'array')
        resolveRenderer(layouts, node.kind, 'layout');
    }
  }, [stable, registry, layouts]);
  const runtime = useMemo<Runtime>(
    () => ({
      form: studio.form as unknown as UseFormReturn<FieldValues>,
      rows: studio.rows,
      registry,
      layouts,
      locale,
      messages,
      disabled,
      readOnly,
      instance,
    }),
    [studio, registry, layouts, locale, messages, disabled, readOnly, instance],
  );
  const validateAndSubmit = studio.form.handleSubmit(async (values) => {
    await onSubmit?.(values);
  });
  const submit = (event: FormEvent<HTMLFormElement>) => {
    studio.clearServerErrors();
    // A submit can keep focus inside a half-typed native input; leaving it reports the entry.
    const active = event.currentTarget.ownerDocument.activeElement;
    if (event.currentTarget.contains(active) && (active as HTMLInputElement).validity?.badInput)
      (active as HTMLInputElement).blur();
    return validateAndSubmit(event);
  };
  const documentVersion = useSyncExternalStore(
    studio.subscribeDocument,
    studio.documentVersion,
    studio.documentVersion,
  );
  const identity = useMemo(() => [stable.config.id], [stable.config.id]);
  return { runtime, nodes: stable.nodes, identity, submit, documentVersion };
}
