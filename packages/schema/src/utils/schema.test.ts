import { describe, expect, it } from 'vitest';
import {
  ancestorRuleContexts,
  availableOptions,
  buildDependencyGraph,
  enumerateFields,
  evaluateRule,
  parseConfig,
  validateField,
  type FormConfig,
  type FieldNode,
} from 'rhf-form-studio/schema';

const fixture = (): FormConfig => ({
  version: 1,
  id: 'example',
  nodes: [
    { kind: 'field', id: 'enabled', name: 'enabled', type: 'checkbox', label: 'Enabled' },
    {
      kind: 'array',
      id: 'rows',
      name: 'rows',
      visibleWhen: { op: 'truthy', path: 'enabled' },
      children: [
        {
          kind: 'field',
          id: 'choice',
          name: 'choice',
          type: 'select',
          label: 'Choice',
          options: [
            { id: 'a', label: 'Same label' },
            { id: 'b', label: 'Same label', when: { op: 'truthy', path: '$root.enabled' } },
          ],
        },
        {
          kind: 'field',
          id: 'quantity',
          name: 'quantity',
          type: 'number',
          label: 'Quantity',
          validate: [{ when: { op: 'eq', path: 'choice', value: 'a' }, message: 'Choose A' }],
        },
        {
          kind: 'array',
          id: 'nested',
          name: 'nested',
          visibleWhen: { op: 'eq', path: 'choice', value: 'a' },
          children: [
            {
              kind: 'field',
              id: 'note',
              name: 'note',
              type: 'text',
              label: 'Note',
              required: { op: 'truthy', path: '$root.enabled' },
            },
          ],
        },
      ],
    },
  ],
});

describe('configuration integrity boundary: untrusted JSON to validator and graph', () => {
  it('round trips nested config and resolves root, row, and ancestor dependencies at consumer', () => {
    const config = parseConfig(JSON.parse(JSON.stringify(parseConfig(fixture()))));
    const values = {
      enabled: true,
      rows: [
        { choice: 'a', quantity: 3, nested: [{ note: '' }] },
        { choice: 'b', quantity: 2, nested: [] },
      ],
    };
    const fields = enumerateFields(config, values);
    expect(fields.map((f) => f.path)).toEqual([
      'enabled',
      'rows.0.choice',
      'rows.0.quantity',
      'rows.0.nested.0.note',
      'rows.1.choice',
      'rows.1.quantity',
    ]);
    const graph = buildDependencyGraph(config, values);
    expect(graph.get('enabled')).toEqual(new Set(fields.slice(1).map((f) => f.path)));
    expect(graph.get('rows.0.choice')).toEqual(
      new Set(['rows.0.quantity', 'rows.0.nested.0.note']),
    );
    const note = fields[3];
    expect(ancestorRuleContexts(note.ancestors, note.rowPath).map((a) => a.scope)).toEqual([
      '',
      'rows.0',
    ]);
    expect(validateField(note.node, '', values, note.rowPath)).toBe('Required');
    expect(validateField(fields[5].node, 2, values, fields[5].rowPath)).toBe('Choose A');
  });
  it.each([
    '__proto__',
    'constructor',
    'prototype',
    'a.__proto__.b',
    'a..b',
    'a[0]',
    'a-b',
    '$root.foo',
  ])('rejects unsafe node name %s', (name) => {
    const c = fixture();
    (c.nodes[0] as FieldNode).name = name;
    expect(() => parseConfig(c)).toThrow();
  });
  it.each(['__proto__', 'constructor', 'prototype'])(
    'rejects unsafe keys independently of location: %s',
    (key) => {
      expect(() =>
        parseConfig(JSON.parse(`{"version":1,"id":"x","nodes":[],"${key}":{}}`)),
      ).toThrow();
      const c = fixture();
      (c.nodes[0] as FieldNode).required = JSON.parse(
        `{"op":"eq","path":"enabled","value":{"${key}":1}}`,
      );
      expect(() => parseConfig(c)).toThrow();
    },
  );
  it('rejects duplicate IDs, ambiguous paths, option identities, irrelevant and unknown keys', () => {
    const mutations = [
      (c: FormConfig) => {
        c.nodes[1].id = c.nodes[0].id;
      },
      (c: FormConfig) => {
        c.nodes.push({ ...c.nodes[0], id: 'other' });
      },
      (c: FormConfig) => {
        c.nodes.push({
          kind: 'field',
          id: 'other',
          name: 'enabled.deep',
          type: 'text',
          label: 'Other',
        });
      },
      (c: FormConfig) => {
        Object.assign(c.nodes[0], { eval: 'alert(1)' });
      },
      (c: FormConfig) => {
        Object.assign(c.nodes[0], { children: [] });
      },
      (c: FormConfig) => {
        Object.assign(c.nodes[0], { options: [] });
      },
      (c: FormConfig) => {
        Object.assign(c.nodes[0], { required: { op: 'eval', path: 'enabled' } });
      },
      (c: FormConfig) => {
        Object.assign(c.nodes[0], { required: { op: 'truthy', path: 'enabled', value: 1 } });
      },
      (c: FormConfig) => {
        Object.assign(c.nodes[0], { required: { op: 'eq', path: 'enabled' } });
      },
      (c: FormConfig) => {
        Object.assign(c.nodes[0], { required: { op: 'eq', path: 'enabled', value: {} } });
      },
      (c: FormConfig) => {
        Object.assign(c.nodes[0], {
          type: 'select',
          options: [
            { id: 'a', label: 'A' },
            { id: 'a', label: 'B' },
          ],
        });
      },
      (c: FormConfig) => {
        Object.assign(c.nodes[0], { type: 'select', options: [{ id: '', label: 'Placeholder' }] });
      },
    ];
    for (const mutation of mutations) {
      const c = fixture();
      mutation(c);
      expect(() => parseConfig(c)).toThrow();
    }
  });
  it('does not execute getters or accept functions, nonfinite values, cycles, excessive nesting', () => {
    let accessed = false;
    const c = fixture();
    Object.defineProperty(c, 'nodes', {
      get() {
        accessed = true;
        return [];
      },
    });
    expect(() => parseConfig(c)).toThrow();
    expect(accessed).toBe(false);
    for (const value of [() => {}, NaN, Infinity, new Date()])
      expect(() => parseConfig({ ...fixture(), extra: value })).toThrow();
    const cyclic: Record<string, unknown> = {};
    cyclic.self = cyclic;
    expect(() => parseConfig(cyclic)).toThrow(/bounds/);
    let rule: unknown = { op: 'truthy', path: 'enabled' };
    for (let i = 0; i < 40; i++) rule = { op: 'not', rule };
    const deep = fixture();
    Object.assign(deep.nodes[0], { required: rule });
    expect(() => parseConfig(deep)).toThrow(/bounds/);
  });
  it('rejects sparse arrays and non-index array properties at the input boundary', () => {
    expect(() => parseConfig({ version: 1, id: 'x', nodes: Array(1) })).toThrow();
    const nodes: unknown[] = [];
    Object.assign(nodes, { extra: 1 });
    expect(() => parseConfig({ version: 1, id: 'x', nodes })).toThrow();
  });
  it('returns independent data, never mutable caller aliases', () => {
    const c = fixture();
    const result = parseConfig(c);
    c.nodes[0].label = 'changed';
    expect(result.nodes[0].label).toBe('Enabled');
  });
});

describe('validation invariant: semantic IDs, emptiness, rule assertions and types', () => {
  const select: FieldNode = {
    kind: 'field',
    id: 'choice',
    name: 'choice',
    type: 'select',
    label: 'Choice',
    options: [
      { id: 'one', label: 'Renamable' },
      { id: 'two', label: 'Renamable', when: { op: 'truthy', path: 'enabled' } },
    ],
  };
  it('retains optional emptiness but rejects stale IDs and labels after dependency change', () => {
    for (const empty of ['', null, undefined]) expect(validateField(select, empty, {})).toBe(true);
    expect(validateField(select, 'two', { enabled: true })).toBe(true);
    expect(validateField(select, 'two', { enabled: false })).toBe('Choose an available option');
    expect(validateField(select, 'Renamable', { enabled: true })).not.toBe(true);
    expect(availableOptions(select, { enabled: false }).map((o) => o.id)).toEqual(['one']);
  });
  it('checks every multi ID and rejects duplicates and incorrect shape', () => {
    const multi = { ...select, type: 'multiselect' as const };
    expect(validateField(select, [], {})).not.toBe(true);
    for (const value of [['one', 'bad'], ['one', 'one'], 'one', [1], {}])
      expect(validateField(multi, value, {})).not.toBe(true);
    expect(validateField(multi, [], {})).toBe(true);
    expect(validateField({ ...multi, required: true }, [], {})).toBe('Required');
  });
  it('does not bypass dependent assertions through optional empty values', () => {
    const node: FieldNode = {
      ...select,
      validate: [{ when: { op: 'truthy', path: 'enabled' }, message: 'Enable first' }],
    };
    for (const value of ['', null, undefined])
      expect(validateField(node, value, { enabled: false })).toBe('Enable first');
  });
  it('rejects date normalization, nonfinite numbers and wrong boolean/text shapes', () => {
    const field = (type: FieldNode['type']): FieldNode => ({
      kind: 'field',
      id: 'x',
      name: 'x',
      label: 'X',
      type,
    });
    for (const value of ['2025-02-29', '2024-02-30', '2024-1-01', 'no'])
      expect(validateField(field('date'), value, {})).not.toBe(true);
    expect(validateField(field('date'), '2024-02-29', {})).toBe(true);
    for (const value of [NaN, Infinity, '4'])
      expect(validateField(field('number'), value, {})).not.toBe(true);
    expect(validateField(field('checkbox'), 'false', {})).not.toBe(true);
    expect(validateField({ ...field('checkbox'), required: true }, false, {})).toBe('Required');
    expect(validateField(field('text'), {}, {})).not.toBe(true);
  });
  it('evaluates declarative composition with safe own-property reads', () => {
    expect(
      evaluateRule(
        {
          op: 'and',
          rules: [
            { op: 'gte', path: 'n', value: 2 },
            { op: 'not', rule: { op: 'empty', path: 'name' } },
            { op: 'in', path: 'name', value: ['a', 'b'] },
          ],
        },
        { n: 3, name: 'a' },
      ),
    ).toBe(true);
    expect(evaluateRule({ op: 'truthy', path: 'secret' }, Object.create({ secret: true }))).toBe(
      false,
    );
  });
});

it('rejects the top-level root path whose errors the form engine discards', () => {
  const config = (nodes: unknown[]) => ({ version: 1, id: 'reserved', nodes });
  const text = (name: string) => ({ kind: 'field', id: name, name, type: 'text', label: name });
  for (const name of ['root', 'root.name'])
    expect(() => parseConfig(config([text(name)]))).toThrow('Reserved field path: root');
  expect(() =>
    parseConfig(config([{ kind: 'group', id: 'group', children: [text('root')] }])),
  ).toThrow('Reserved field path: root');
  expect(() =>
    parseConfig(config([{ kind: 'array', id: 'root', name: 'root', children: [] }])),
  ).toThrow('Reserved field path: root');
  expect(() =>
    parseConfig(
      config([
        text('rootName'),
        text('group.root'),
        { kind: 'array', id: 'rows', name: 'rows', children: [{ ...text('root'), id: 'inner' }] },
      ]),
    ),
  ).not.toThrow();
});
