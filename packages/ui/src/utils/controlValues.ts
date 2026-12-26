import { fieldTypes } from 'rhf-form-studio/schema';
import type { FieldNode, Option } from 'rhf-form-studio/schema';

export function getControlState(field: FieldNode, value: unknown, options: readonly Option[]) {
  const isSelect = field.type === fieldTypes.select || field.type === fieldTypes.multiselect;
  const selected =
    field.type === fieldTypes.multiselect ? (Array.isArray(value) ? value : []) : value;
  const selectedIds = Array.isArray(selected) ? selected : [selected];
  const unavailableIds = selectedIds.filter(
    (id): id is string =>
      typeof id === 'string' && id !== '' && !options.some((option) => option.id === id),
  );
  return { isSelect, selected, unavailableIds };
}

export function readSelection(input: HTMLSelectElement, type: FieldNode['type']) {
  if (type === fieldTypes.multiselect) {
    return Array.from(input.selectedOptions, (option) => option.value).filter(Boolean);
  }
  return input.value || null;
}

export function readTextInput(input: HTMLInputElement, type: FieldNode['type']) {
  if (type === fieldTypes.number) return input.value === '' ? null : input.valueAsNumber;
  return input.value;
}
