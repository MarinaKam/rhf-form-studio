import type { FormNode } from 'rhf-form-studio/schema';

export function createDefaultRow(nodes: FormNode[]): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  const set = (path: string, value: unknown) => {
    const parts = path.split('.');
    let current = result;
    parts.forEach((part, index) => {
      if (index === parts.length - 1) current[part] = value;
      else current = (current[part] ??= {}) as Record<string, unknown>;
    });
  };
  nodes.forEach((node) => {
    if (node.kind === 'field')
      set(node.name, node.type === 'checkbox' ? false : node.type === 'multiselect' ? [] : '');
    else if (node.kind === 'array') set(node.name, []);
    else Object.assign(result, createDefaultRow(node.children));
  });
  return result;
}
