import type { BuilderMessages } from '@builder/types/messages';
export const englishBuilderMessages: BuilderMessages = Object.freeze({
  title: 'Configuration',
  description: 'Field, group, section and repeated array nodes use the same serializable schema.',
  sourceLabel: 'Configuration JSON',
  apply: 'Apply configuration',
  addField: 'Add text field',
  reset: 'Reset editor',
  previewLabel: 'Configuration preview',
  previewTitle: 'Live preview',
  invalidConfiguration: 'Invalid configuration',
  newField: (index: number) => `New field ${index}`,
});
