import { englishMessages } from '@schema/constants/englishMessages';
import type { StudioMessages } from '@schema/types/messages';
import type { Rule, FieldNode, FormNode, Option } from '@schema/types/schema';
import { getValue, resolvePath } from '@schema/utils/fieldPaths';
import { ancestorRuleContexts } from '@schema/utils/ruleScopes';
function empty(value: unknown): boolean {
  return (
    value === undefined ||
    value === null ||
    value === '' ||
    (Array.isArray(value) && value.length === 0)
  );
}
export function evaluateRule(rule: Rule, values: unknown, rowPath = ''): boolean {
  if (rule.op === 'and') return rule.rules.every((r) => evaluateRule(r, values, rowPath));
  if (rule.op === 'or') return rule.rules.some((r) => evaluateRule(r, values, rowPath));
  if (rule.op === 'not') return !evaluateRule(rule.rule, values, rowPath);
  if (!('path' in rule)) return false;
  const value = getValue(values, resolvePath(rule.path, rowPath));
  switch (rule.op) {
    case 'empty':
      return empty(value);
    case 'truthy':
      return Boolean(value);
    case 'eq':
      return Object.is(value, rule.value);
    case 'ne':
      return !Object.is(value, rule.value);
    case 'in':
      return Array.isArray(rule.value) && rule.value.some((v) => Object.is(v, value));
    case 'gt':
      return typeof value === 'number' && typeof rule.value === 'number' && value > rule.value;
    case 'gte':
      return typeof value === 'number' && typeof rule.value === 'number' && value >= rule.value;
    case 'lt':
      return typeof value === 'number' && typeof rule.value === 'number' && value < rule.value;
    case 'lte':
      return typeof value === 'number' && typeof rule.value === 'number' && value <= rule.value;
  }
}
export function ruleDependencies(rule: Rule, rowPath = ''): string[] {
  if (rule.op === 'and' || rule.op === 'or')
    return [...new Set(rule.rules.flatMap((r) => ruleDependencies(r, rowPath)))];
  if (rule.op === 'not') return ruleDependencies(rule.rule, rowPath);
  return 'path' in rule ? [resolvePath(rule.path, rowPath)] : [];
}
export function fieldDependencies(
  node: FieldNode,
  rowPath = '',
  ancestors: FormNode[] = [],
): string[] {
  const rules = [
    node.visibleWhen,
    node.disabledWhen,
    typeof node.required === 'object' ? node.required : undefined,
    ...(node.validate ?? []).map((v) => v.when),
    ...(node.options ?? []).map((v) => v.when),
  ].filter((r): r is Rule => Boolean(r));
  return [
    ...new Set([
      ...rules.flatMap((r) => ruleDependencies(r, rowPath)),
      ...ancestorRuleContexts(ancestors, rowPath).flatMap(({ node, scope }) =>
        [node.visibleWhen, node.disabledWhen].flatMap((r) => (r ? ruleDependencies(r, scope) : [])),
      ),
    ]),
  ];
}
export function availableOptions(node: FieldNode, values: unknown, rowPath = ''): Option[] {
  return (node.options ?? []).filter((o) => !o.when || evaluateRule(o.when, values, rowPath));
}
export function validateField(
  node: FieldNode,
  value: unknown,
  values: unknown,
  rowPath = '',
  messages: StudioMessages = englishMessages,
): true | string {
  const required =
    typeof node.required === 'object'
      ? evaluateRule(node.required, values, rowPath)
      : node.required;
  if (required && (empty(value) || (node.type === 'checkbox' && value !== true)))
    return messages.validation.required;
  if (
    value === undefined ||
    value === null ||
    value === '' ||
    (node.type === 'multiselect' && Array.isArray(value) && value.length === 0)
  ) {
    for (const validation of node.validate ?? [])
      if (!evaluateRule(validation.when, values, rowPath)) return validation.message;
    return true;
  }
  // NaN marks native input the browser could not read, such as a half-typed date.
  if (node.type === 'date' && Number.isNaN(value)) return messages.validation.date;
  if (node.type === 'number' && (typeof value !== 'number' || !Number.isFinite(value)))
    return messages.validation.number;
  if ((node.type === 'text' || node.type === 'date') && typeof value !== 'string')
    return messages.validation.text;
  if (node.type === 'checkbox' && typeof value !== 'boolean') return messages.validation.boolean;
  if (
    node.type === 'date' &&
    (typeof value !== 'string' ||
      !/^\d{4}-\d{2}-\d{2}$/.test(value) ||
      Number.isNaN(Date.parse(value)) ||
      new Date(value).toISOString().slice(0, 10) !== value)
  )
    return messages.validation.date;
  if (node.type === 'select' || node.type === 'multiselect') {
    const ids = new Set(availableOptions(node, values, rowPath).map((o) => o.id));
    if (node.type === 'select' && (typeof value !== 'string' || !ids.has(value)))
      return messages.validation.option;
    if (
      node.type === 'multiselect' &&
      (!Array.isArray(value) ||
        new Set(value).size !== value.length ||
        value.some((v) => typeof v !== 'string' || !ids.has(v)))
    )
      return messages.validation.options;
  }
  for (const validation of node.validate ?? [])
    if (!evaluateRule(validation.when, values, rowPath)) return validation.message;
  return true;
}
