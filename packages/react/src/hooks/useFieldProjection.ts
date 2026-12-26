import { useMemo, useSyncExternalStore } from 'react';
import {
  availableOptions,
  bindPlanPath,
  evaluateRule,
  getValue,
  type FieldNode,
  type NodePlan,
} from 'rhf-form-studio/schema';
import { useStudioRuntime } from '@studio-react/hooks/useStudioRuntime';
import { dependencySnapshot } from '@studio-react/utils/dependencySnapshot';
import { subscribeDependencies } from '@studio-react/utils/dependencySubscriptions';
/** Cache only derived presentation; RHF remains the sole value and validation authority. */
export function useFieldProjection(plan: NodePlan, rowPath: string) {
  const { form } = useStudioRuntime();
  const store = useMemo(() => {
    const node = plan.source as FieldNode;
    const names = plan.dependencies.map((path) => bindPlanPath(path, rowPath));
    const project = (watched: unknown[]) => {
      const values = dependencySnapshot(names, watched);
      return {
        hidden: Boolean(node.visibleWhen && !evaluateRule(node.visibleWhen, values, rowPath)),
        disabled: Boolean(node.disabledWhen && evaluateRule(node.disabledWhen, values, rowPath)),
        required:
          typeof node.required === 'object'
            ? evaluateRule(node.required, values, rowPath)
            : Boolean(node.required),
        options: availableOptions(node, values, rowPath),
        validations: (node.validate ?? []).map((rule) => evaluateRule(rule.when, values, rowPath)),
      };
    };
    let snapshot = project(names.length ? form.getValues(names) : []);
    let key = JSON.stringify(snapshot);
    return {
      getSnapshot: () => snapshot,
      subscribe: (notify: () => void) => {
        const update = (watched: unknown[]) => {
          const next = project(watched);
          const nextKey = JSON.stringify(next);
          if (nextKey !== key) {
            snapshot = next;
            key = nextKey;
            notify();
          }
        };
        const stop = subscribeDependencies(form, names, (values) =>
          update(names.map((name) => getValue(values, name))),
        );
        // Close the render-to-subscription gap and resync after a reconnect.
        if (names.length) update(form.getValues(names));
        return stop;
      },
    };
  }, [form, plan, rowPath]);
  return useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot);
}
