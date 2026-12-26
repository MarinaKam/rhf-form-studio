import type { FormConfig, FormNode } from '@schema/types/schema';
import { parseConfig } from '@schema/utils/parseConfig';

export interface NodePlan {
  readonly id: string;
  readonly kind: FormNode['kind'];
  readonly fieldPathTemplate?: string;
  readonly conditionDependencies: readonly string[];
  readonly dependencies: readonly string[];
  readonly layout: Readonly<{ columns: number; span: number }>;
  readonly source: FormNode;
  readonly children: readonly NodePlan[];
}
export interface FormPlan {
  readonly config: FormConfig;
  readonly nodes: readonly NodePlan[];
  readonly byId: Readonly<Record<string, NodePlan>>;
  readonly dependents: Readonly<Record<string, readonly string[]>>;
}
function freeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}
/** Parse, validate references/layout, then compile immutable templates before rendering. */
export function compileFormPlan(input: unknown): FormPlan {
  const config = parseConfig(input);
  const byId: Record<string, NodePlan> = Object.create(null);
  const dependents: Record<string, string[]> = Object.create(null);
  const paths = new Set<string>();
  const scoped = (path: string, scope: string) =>
    path.startsWith('$root.') ? path.slice(6) : scope + path;
  const walk = (nodes: FormNode[], scope: string, parentColumns: number): NodePlan[] =>
    nodes.map((source) => {
      const fieldPathTemplate = 'name' in source ? scope + source.name : undefined;
      if (fieldPathTemplate) paths.add(fieldPathTemplate);
      const columns = source.grid?.columns ?? 1;
      const span = source.grid?.span ?? 1;
      if (span > parentColumns) throw new Error(`Grid span exceeds parent columns: ${source.id}`);
      const rawRules =
        source.kind === 'field'
          ? [
              source.visibleWhen,
              source.disabledWhen,
              typeof source.required === 'object' ? source.required : undefined,
              ...(source.validate ?? []).map((item) => item.when),
              ...(source.options ?? []).map((item) => item.when),
            ]
          : [source.visibleWhen, source.disabledWhen];
      const rawPaths = (rule: NonNullable<typeof source.visibleWhen>): string[] => {
        if ('path' in rule) return [rule.path];
        if ('rules' in rule) return rule.rules.flatMap(rawPaths);
        return rawPaths(rule.rule);
      };
      const dependencies = [
        ...new Set(
          rawRules.flatMap((rule) =>
            rule ? rawPaths(rule).map((path) => scoped(path, scope)) : [],
          ),
        ),
      ];
      const plan: NodePlan = {
        id: source.id,
        kind: source.kind,
        fieldPathTemplate,
        dependencies,
        conditionDependencies: [
          ...new Set(
            [source.visibleWhen, source.disabledWhen].flatMap((rule) =>
              rule ? rawPaths(rule).map((path) => scoped(path, scope)) : [],
            ),
          ),
        ],
        layout: { columns, span },
        source,
        children:
          'children' in source
            ? walk(
                source.children,
                source.kind === 'array' ? `${fieldPathTemplate}.*.` : scope,
                columns,
              )
            : [],
      };
      byId[source.id] = plan;
      dependencies.forEach((path) => (dependents[path] ??= []).push(source.id));
      return plan;
    });
  const nodes = walk(config.nodes, '', 12);
  for (const path of Object.keys(dependents)) {
    if (!paths.has(path)) throw new Error(`Unknown dependency path: ${path}`);
  }
  return freeze({ config, nodes, byId, dependents });
}

/** Substitute ancestor row indices without changing immutable plan templates. */
export function bindPlanPath(template: string, rowPath: string): string {
  const row = rowPath.split('.');
  return template
    .split('.')
    .map((part, index) => {
      if (part !== '*') return part;
      const value = row[index];
      if (!value || !/^\d+$/.test(value)) throw new Error(`Missing row scope: ${template}`);
      return value;
    })
    .join('.');
}
