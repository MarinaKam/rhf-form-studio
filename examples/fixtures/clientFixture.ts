import type { FormConfig } from 'rhf-form-studio/schema';
export interface Values {
  title: string;
  seats: number;
  remote: boolean;
}
export const config: FormConfig = {
  version: 1,
  id: 'event',
  nodes: [
    { kind: 'field', id: 'title', name: 'title', type: 'text', label: 'Title', required: true },
    {
      kind: 'field',
      id: 'seats',
      name: 'seats',
      type: 'number',
      label: 'Seats',
      validate: [
        { when: { op: 'gte', path: 'seats', value: 1 }, message: 'At least one seat is required' },
      ],
    },
    { kind: 'field', id: 'remote', name: 'remote', type: 'checkbox', label: 'Remote' },
  ],
};

export const exampleCopy = { save: 'Save draft', submit: 'Validate and save' } as const;
