import { expect, it } from 'vitest';
import { getControlState, readSelection, readTextInput } from './controlValues';

it('normalizes empty and multi selections and converts numeric inputs without string coercion', () => {
  const select = document.createElement('select');
  select.multiple = true;
  for (const value of ['', 'first', 'second']) {
    const option = document.createElement('option');
    option.value = value;
    option.selected = true;
    select.append(option);
  }
  expect(readSelection(select, 'multiselect')).toEqual(['first', 'second']);
  select.value = '';
  expect(readSelection(select, 'select')).toBeNull();
  const input = document.createElement('input');
  input.type = 'number';
  expect(readTextInput(input, 'number')).toBeNull();
  expect(
    getControlState(
      { kind: 'field', id: 'tags', name: 'tags', label: 'Tags', type: 'multiselect' },
      null,
      [],
    ).selected,
  ).toEqual([]);
});
