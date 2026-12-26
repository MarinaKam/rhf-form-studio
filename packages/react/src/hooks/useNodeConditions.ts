import { useStudioRuntime } from '@studio-react/hooks/useStudioRuntime';
import { useMemo } from 'react';
import { useWatch } from 'react-hook-form';
import { bindPlanPath, evaluateRule } from 'rhf-form-studio/schema';
import type { NodeProps } from '@studio-react/types/renderer';
import { dependencySnapshot } from '@studio-react/utils/dependencySnapshot';
export function useNodeConditions(
  plan: NodeProps['plan'],
  rowPath: string,
  parentHidden: boolean,
  parentDisabled: boolean,
) {
  const { form } = useStudioRuntime();
  const node = plan.source;
  const names = useMemo(
    () => plan.conditionDependencies.map((path) => bindPlanPath(path, rowPath)),
    [plan, rowPath],
  );
  const project = (watched: unknown[]) => {
    const values = dependencySnapshot(names, watched);
    return {
      source: node,
      hidden: Boolean(node.visibleWhen && !evaluateRule(node.visibleWhen, values, rowPath)),
      disabled: Boolean(node.disabledWhen && evaluateRule(node.disabledWhen, values, rowPath)),
    };
  };
  const watched = useWatch({
    control: form.control,
    name: names,
    exact: true,
    disabled: names.length === 0,
    compute: project,
  });
  // RHF compute updates on value events. A changed plan must project immediately as well.
  const conditions = watched.source === node ? watched : project(form.getValues(names));
  return {
    hidden: parentHidden || conditions.hidden,
    disabled: parentDisabled || conditions.disabled,
  };
}
