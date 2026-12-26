import type { FormConfig, FormNode, ConcreteField } from '@schema/types/schema';
import { getValue, resolvePath } from '@schema/utils/fieldPaths';
import { fieldDependencies } from '@schema/utils/rules';
export function enumerateFields(config: FormConfig, values: unknown): ConcreteField[] {
  const result: ConcreteField[] = [];
  const walk = (nodes: FormNode[], rowPath: string, ancestors: FormNode[]) => {
    for (const node of nodes) {
      if (node.kind === 'field')
        result.push({ node, path: resolvePath(node.name, rowPath), rowPath, ancestors });
      else if (node.kind === 'array') {
        const path = resolvePath(node.name, rowPath);
        const rows = getValue(values, path);
        if (Array.isArray(rows))
          rows.forEach((_, index) => walk(node.children, `${path}.${index}`, [...ancestors, node]));
      } else walk(node.children, rowPath, [...ancestors, node]);
    }
  };
  walk(config.nodes, '', []);
  return result;
}
export function buildDependencyGraph(
  config: FormConfig,
  values: unknown,
): Map<string, Set<string>> {
  const graph = new Map<string, Set<string>>();
  for (const field of enumerateFields(config, values))
    for (const dependency of fieldDependencies(field.node, field.rowPath, field.ancestors)) {
      const targets = graph.get(dependency) ?? new Set<string>();
      targets.add(field.path);
      graph.set(dependency, targets);
    }
  return graph;
}
