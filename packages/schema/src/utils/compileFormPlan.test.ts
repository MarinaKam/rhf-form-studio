import { describe, expect, it } from 'vitest';
import {
  compileFormPlan,
  bindPlanPath,
  englishMessages,
  assertMessages,
  validateField,
  type FormConfig,
  type FormNode,
  type StudioMessages,
} from 'rhf-form-studio/schema';
const leaf: FormNode = { kind: 'field', id: 'name', name: 'name', type: 'text', label: 'Name' };
const config = (nodes: FormNode[]): FormConfig => ({ version: 1, id: 'fixture', nodes });
describe('immutable normalized plan boundary', () => {
  it('normalizes deep layouts and scopes root and nested dependencies once', () => {
    const input = config([
      leaf,
      {
        kind: 'section',
        id: 'section',
        children: [
          {
            kind: 'grid',
            id: 'grid',
            grid: { columns: 2 },
            children: [
              {
                kind: 'array',
                id: 'rows',
                name: 'rows',
                children: [
                  {
                    kind: 'row',
                    id: 'row',
                    children: [
                      { ...leaf, id: 'rowName' },
                      {
                        kind: 'array',
                        id: 'nested',
                        name: 'nested',
                        children: [
                          {
                            ...leaf,
                            id: 'nestedName',
                            required: { op: 'truthy', path: '$root.name' },
                          },
                          {
                            ...leaf,
                            id: 'detail',
                            name: 'detail',
                            visibleWhen: { op: 'truthy', path: 'name' },
                          },
                        ],
                      },
                    ],
                  },
                ],
              },
            ],
          },
        ],
      },
    ]);
    const plan = compileFormPlan(input);
    expect(plan.byId.nestedName.fieldPathTemplate).toBe('rows.*.nested.*.name');
    expect(plan.byId.nestedName.dependencies).toEqual(['name']);
    expect(plan.byId.detail.dependencies).toEqual(['rows.*.nested.*.name']);
    expect(bindPlanPath(plan.byId.detail.dependencies[0], 'rows.2.nested.4')).toBe(
      'rows.2.nested.4.name',
    );
    expect(() => bindPlanPath('rows.*.name', '')).toThrow('Missing row scope');
    expect(Object.isFrozen(plan.byId.detail.source)).toBe(true);
    input.nodes[0].label = 'Changed externally';
    expect(plan.byId.name.source.label).toBe('Name');
  });
  it.each(['id', 'path', 'unknownDependency', 'grid', 'kind', 'type'])(
    'rejects sibling mutation %s before rendering',
    (mutation) => {
      const input = config([leaf, { ...leaf, id: 'second', name: 'second' }]);
      const second = input.nodes[1];
      if (mutation === 'id') second.id = 'name';
      if (mutation === 'path' && second.kind === 'field') second.name = 'name';
      if (mutation === 'unknownDependency') second.visibleWhen = { op: 'truthy', path: 'missing' };
      if (mutation === 'grid')
        input.nodes = [
          {
            kind: 'grid',
            id: 'grid',
            grid: { columns: 2 },
            children: [{ ...leaf, grid: { span: 3 } }],
          },
        ];
      if (mutation === 'kind') Object.assign(second, { kind: 'mystery' });
      if (mutation === 'type') Object.assign(second, { type: 'mystery' });
      expect(() => compileFormPlan(input)).toThrow();
    },
  );
  it('rejects cyclic JSON and generated broken references at every nesting depth', () => {
    const cyclic = config([]);
    cyclic.nodes.push({ kind: 'group', id: 'cycle', children: cyclic.nodes });
    expect(() => compileFormPlan(cyclic)).toThrow();
    for (let depth = 0; depth < 8; depth++) {
      let node: FormNode = { ...leaf, visibleWhen: { op: 'truthy', path: `missing${depth}` } };
      for (let i = 0; i < depth; i++) node = { kind: 'group', id: `group${i}`, children: [node] };
      expect(() => compileFormPlan(config([node]))).toThrow('Unknown dependency');
    }
  });
});
it('requires complete messages and translates validation without changing IDs', () => {
  expect(() => assertMessages({ ...englishMessages, validation: {} } as StudioMessages)).toThrow(
    'Missing validation message',
  );
  const translated = {
    ...englishMessages,
    validation: { ...englishMessages.validation, required: 'Обязательно' },
  };
  assertMessages(translated);
  expect(
    validateField(
      { ...leaf, required: true } as Extract<FormNode, { kind: 'field' }>,
      '',
      {},
      '',
      translated,
    ),
  ).toBe('Обязательно');
});
