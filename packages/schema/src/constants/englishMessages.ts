import type { StudioMessages } from '@schema/types/messages';
/** All default user-facing library text lives in this bundle. */
export const englishMessages: StudioMessages = Object.freeze({
  validation: Object.freeze({
    required: 'Required',
    number: 'Enter a valid number',
    text: 'Enter text',
    boolean: 'Enter a boolean',
    date: 'Enter a valid date',
    option: 'Choose an available option',
    options: 'Choose available options',
  }),
  choose: 'Choose…',
  unavailable: (id: string) => `${id} (unavailable)`,
  add: (label: string) => `Add ${label}`,
  remove: 'Remove',
  removeRow: (label: string, position: number) => `Remove ${label} ${position}`,
  moveUp: 'Move up',
  moveRowUp: (label: string, position: number) => `Move ${label} ${position} up`,
});
