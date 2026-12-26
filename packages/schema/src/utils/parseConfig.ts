import { fieldTypes } from '@schema/constants/nodeKinds';
import type { FormConfig } from '@schema/types/schema';
import { forbidden, assertSafePath, resolvePath } from '@schema/utils/fieldPaths';
/** Rejects executable, ambiguous and excessively large configurations before consumption. */
export function parseConfig(input: unknown): FormConfig {
  let budget = 0;
  const json = (v: unknown, depth = 0): void => {
    if (++budget > 100000 || depth > 32) throw new Error('Configuration exceeds bounds');
    if (v === null || typeof v === 'boolean' || (typeof v === 'number' && Number.isFinite(v)))
      return;
    if (typeof v === 'string' && v.length <= 10000) return;
    if (
      typeof v !== 'object' ||
      v === null ||
      (!Array.isArray(v) &&
        Object.getPrototypeOf(v) !== Object.prototype &&
        Object.getPrototypeOf(v) !== null)
    )
      throw new Error('Configuration must be plain JSON');
    if (
      Array.isArray(v) &&
      (v.length > 10000 ||
        Object.keys(v).length !== v.length ||
        Object.keys(v).some((key, i) => key !== String(i)))
    )
      throw new Error('Expected dense JSON array');
    for (const key of Reflect.ownKeys(v)) {
      if (typeof key !== 'string' || forbidden.has(key)) throw new Error('Unsafe JSON key');
      const descriptor = Object.getOwnPropertyDescriptor(v, key)!;
      if (!('value' in descriptor)) throw new Error('Configuration cannot contain accessors');
      if (Array.isArray(v) && key === 'length') continue;
      json(descriptor.value, depth + 1);
    }
  };
  json(input);
  const object = (v: unknown, keys: string[]): Record<string, unknown> => {
    if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('Expected object');
    if (Object.keys(v).some((k) => !keys.includes(k))) throw new Error('Unknown configuration key');
    return v as Record<string, unknown>;
  };
  const string = (v: unknown, allowEmpty = false): string => {
    if (typeof v !== 'string' || (!allowEmpty && !v.trim()))
      throw new Error('Expected nonempty string');
    return v;
  };
  const list = (v: unknown): unknown[] => {
    if (!Array.isArray(v) || v.length > 10000) throw new Error('Expected bounded array');
    return v;
  };
  const rule = (v: unknown): void => {
    const r = object(v, ['op', 'path', 'value', 'rules', 'rule']);
    if (r.op === 'and' || r.op === 'or') {
      object(v, ['op', 'rules']);
      if (!list(r.rules).length) throw new Error('Empty rule group');
      list(r.rules).forEach(rule);
    } else if (r.op === 'not') {
      object(v, ['op', 'rule']);
      rule(r.rule);
    } else if (
      ['eq', 'ne', 'gt', 'gte', 'lt', 'lte', 'in', 'truthy', 'empty'].includes(String(r.op))
    ) {
      object(v, r.op === 'truthy' || r.op === 'empty' ? ['op', 'path'] : ['op', 'path', 'value']);
      resolvePath(string(r.path));
      if (r.op !== 'truthy' && r.op !== 'empty' && !Object.hasOwn(r, 'value'))
        throw new Error('Missing comparison value');
      if (r.op === 'in' && !Array.isArray(r.value)) throw new Error('in requires array');
      if (['gt', 'gte', 'lt', 'lte'].includes(String(r.op)) && typeof r.value !== 'number')
        throw new Error('Ordered comparison requires number');
      if (['eq', 'ne'].includes(String(r.op)) && r.value !== null && typeof r.value === 'object')
        throw new Error('Equality requires scalar');
    } else throw new Error('Unknown rule operator');
  };
  const ids = new Set<string>();
  const paths = new Set<string>();
  const walk = (nodes: unknown, prefix: string): void =>
    list(nodes).forEach((value) => {
      const n = object(value, [
        'kind',
        'id',
        'label',
        'visibleWhen',
        'disabledWhen',
        'grid',
        'name',
        'type',
        'component',
        'help',
        'placeholder',
        'readOnly',
        'options',
        'required',
        'validate',
        'children',
      ]);
      const base = ['kind', 'id', 'label', 'visibleWhen', 'disabledWhen', 'grid'];
      const id = string(n.id);
      if (ids.has(id)) throw new Error('Duplicate node id');
      ids.add(id);
      if (n.label !== undefined) string(n.label);
      for (const key of ['visibleWhen', 'disabledWhen']) if (n[key] !== undefined) rule(n[key]);
      if (n.grid !== undefined) {
        const g = object(n.grid, ['columns', 'span']);
        for (const v of Object.values(g))
          if (!Number.isInteger(v) || Number(v) < 1 || Number(v) > 12)
            throw new Error('Grid range is 1..12');
      }
      if (n.kind === 'field' || n.kind === 'array') {
        const name = string(n.name);
        assertSafePath(name);
        const path = prefix + name;
        // RHF drops everything under a top-level `root` error before it decides to submit.
        if (path.split('.')[0] === 'root') throw new Error('Reserved field path: root');
        if (
          [...paths].some(
            (p) =>
              p === path ||
              p.startsWith(path + '.') ||
              (path.startsWith(p + '.') && !path.startsWith(p + '.*.')),
          )
        )
          throw new Error('Overlapping field paths');
        paths.add(path);
        if (n.kind === 'array') {
          object(n, [...base, 'name', 'children']);
          walk(n.children, path + '.*.');
          return;
        }
        object(n, [
          ...base,
          'name',
          'type',
          'component',
          'help',
          'placeholder',
          'readOnly',
          'options',
          'required',
          'validate',
        ]);
        string(n.label);
        if (!(Object.values(fieldTypes) as string[]).includes(String(n.type)))
          throw new Error('Unknown field type');
        for (const key of ['component', 'help', 'placeholder'])
          if (n[key] !== undefined) string(n[key], key !== 'component');
        if (n.readOnly !== undefined && typeof n.readOnly !== 'boolean')
          throw new Error('readOnly must be boolean');
        if (n.required !== undefined && typeof n.required !== 'boolean') rule(n.required);
        if (n.validate !== undefined)
          list(n.validate).forEach((v) => {
            const validation = object(v, ['when', 'message']);
            rule(validation.when);
            string(validation.message);
          });
        if (n.type === 'select' || n.type === 'multiselect') {
          const options = list(n.options);
          const optionIds = new Set<string>();
          options.forEach((v) => {
            const o = object(v, ['id', 'label', 'when']);
            const oid = string(o.id);
            string(o.label);
            if (optionIds.has(oid)) throw new Error('Duplicate option id');
            optionIds.add(oid);
            if (o.when !== undefined) rule(o.when);
          });
        } else if (n.options !== undefined) throw new Error('Options only valid for selects');
      } else if (['group', 'section', 'grid', 'row', 'column'].includes(String(n.kind))) {
        object(n, [...base, 'children']);
        walk(n.children, prefix);
      } else throw new Error('Unknown node kind');
    });
  const config = object(input, ['version', 'id', 'nodes']);
  if (config.version !== 1) throw new Error('Unsupported configuration version');
  string(config.id);
  walk(config.nodes, '');
  return JSON.parse(JSON.stringify(input)) as FormConfig;
}
