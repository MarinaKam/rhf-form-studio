import type { FormNode } from '@schema/types/schema';
import { resolvePath } from '@schema/utils/fieldPaths';
/** Ancestor rules run in the row containing that ancestor, before entering its own array. */
export function ancestorRuleContexts(
  ancestors: FormNode[],
  rowPath: string,
): { node: FormNode; scope: string }[] {
  let scope = '';
  return ancestors.map((node) => {
    const entry = { node, scope };
    if (node.kind === 'array') {
      const path = resolvePath(node.name, scope);
      const index = rowPath.slice(path.length + 1).split('.')[0];
      scope = `${path}.${index}`;
    }
    return entry;
  });
}
