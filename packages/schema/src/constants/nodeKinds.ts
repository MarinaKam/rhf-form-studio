export const fieldTypes = Object.freeze({
  text: 'text',
  number: 'number',
  date: 'date',
  checkbox: 'checkbox',
  select: 'select',
  multiselect: 'multiselect',
} as const);
export const nodeKinds = Object.freeze({
  field: 'field',
  array: 'array',
  group: 'group',
  section: 'section',
  grid: 'grid',
  row: 'row',
  column: 'column',
} as const);
