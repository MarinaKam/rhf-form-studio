import { expect, it } from 'vitest';
import { evaluateRule, ruleDependencies, validateField } from './rules';
import { compileFormPlan } from './compileFormPlan';
import { buildDependencyGraph, enumerateFields } from './dependencyGraph';
import { parseConfig } from './parseConfig';
import type { FieldNode, FormConfig, Rule } from '@schema/types/schema';

const field: FieldNode = {
  kind: 'field',
  id: 'value',
  name: 'value',
  label: 'Value',
  type: 'number',
};
const config = (node: unknown) => ({ version: 1, id: 'boundary', nodes: [node] });

it('evaluates comparison and logical rule boundaries and deduplicates scoped dependencies', () => {
  for (const [op, expected] of [
    ['gt', true],
    ['lt', false],
    ['ne', true],
  ] as const) {
    expect(evaluateRule({ op, path: 'value', value: 2 }, { value: 3 })).toBe(expected);
  }
  expect(evaluateRule({ op: 'lt', path: 'value', value: 4 }, { value: 3 })).toBe(true);
  expect(evaluateRule({ op: 'gt', path: 'value', value: 3 }, { value: 3 })).toBe(false);
  const alternatives: Rule = {
    op: 'or',
    rules: [
      { op: 'eq', path: 'value', value: 1 },
      { op: 'not', rule: { op: 'empty', path: 'value' } },
    ],
  };
  expect(evaluateRule(alternatives, { value: 2 })).toBe(true);
  expect(evaluateRule(alternatives, { value: '' })).toBe(false);
  expect(ruleDependencies({ op: 'and', rules: [alternatives, alternatives] }, 'rows.0')).toEqual([
    'rows.0.value',
  ]);
  expect(evaluateRule({ op: 'unknown' } as unknown as Rule, {})).toBe(false);
  expect(ruleDependencies({ op: 'unknown' } as unknown as Rule)).toEqual([]);
  expect(
    validateField(
      { ...field, validate: [{ when: { op: 'empty', path: 'value' }, message: 'Must be empty' }] },
      '',
      { value: '' },
    ),
  ).toBe(true);
});

it.each([
  [null, 'Expected object'],
  [{ version: 2, id: 'boundary', nodes: [] }, 'Unsupported configuration version'],
  [{ version: 1, id: 'boundary', nodes: {} }, 'Expected bounded array'],
  [config({ ...field, visibleWhen: { op: 'and', rules: [] } }), 'Empty rule group'],
  [config({ ...field, visibleWhen: { op: 'in', path: 'value', value: 1 } }), 'in requires array'],
  [
    config({ ...field, visibleWhen: { op: 'gt', path: 'value', value: '1' } }),
    'Ordered comparison requires number',
  ],
  [config({ ...field, grid: { columns: 0 } }), 'Grid range'],
  [config({ ...field, grid: { columns: 13 } }), 'Grid range'],
  [config({ ...field, grid: { columns: 1.5 } }), 'Grid range'],
  [config({ ...field, readOnly: 'true' }), 'readOnly must be boolean'],
])('rejects malformed configuration %# with a specific boundary error', (input, error) => {
  expect(() => parseConfig(input)).toThrow(String(error));
});

it('compiles negation and membership while preserving container/array dependency scope', () => {
  const source: FormConfig = {
    version: 1,
    id: 'scope',
    nodes: [
      field,
      {
        kind: 'group',
        id: 'group',
        visibleWhen: { op: 'not', rule: { op: 'empty', path: 'value' } },
        children: [
          {
            kind: 'array',
            id: 'rows',
            name: 'rows',
            children: [
              {
                ...field,
                id: 'child',
                readOnly: true,
                visibleWhen: { op: 'in', path: '$root.value', value: [1, 2] },
              },
            ],
          },
        ],
      },
    ],
  };
  const plan = compileFormPlan(source);
  expect(plan.byId.group.dependencies).toEqual(['value']);
  expect(plan.byId.child.dependencies).toEqual(['value']);
  expect(enumerateFields(source, {})).toHaveLength(1);
  const graph = buildDependencyGraph(source, { value: 1, rows: [{ value: 2 }] });
  expect([...graph.get('value')!]).toEqual(['rows.0.value']);
});

it('reports an unreadable date and number with their own messages', () => {
  const base = { kind: 'field', id: 'entry', name: 'entry', label: 'Entry' } as const;
  expect(validateField({ ...base, type: 'date' }, Number.NaN, {})).toBe('Enter a valid date');
  expect(validateField({ ...base, type: 'number', required: true }, Number.NaN, {})).toBe(
    'Enter a valid number',
  );
});
