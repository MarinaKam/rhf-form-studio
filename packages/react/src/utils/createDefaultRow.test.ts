import { expect, it } from 'vitest';
import { createDefaultRow } from './createDefaultRow';

it('creates independent typed nested defaults for fields, containers and arrays', () => {
  const make = () =>
    createDefaultRow([
      { kind: 'field', id: 'a', name: 'details.title', label: 'Title', type: 'text' },
      { kind: 'field', id: 'b', name: 'details.enabled', label: 'Enabled', type: 'checkbox' },
      { kind: 'field', id: 'c', name: 'tags', label: 'Tags', type: 'multiselect', options: [] },
      {
        kind: 'group',
        id: 'group',
        children: [{ kind: 'array', id: 'children', name: 'children', children: [] }],
      },
    ]);
  const first = make();
  expect(first).toEqual({ details: { title: '', enabled: false }, tags: [], children: [] });
  expect(make().details).not.toBe(first.details);
});
