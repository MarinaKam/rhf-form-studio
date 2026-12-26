import type { FormConfig, FormNode } from 'rhf-form-studio/schema';

export const exampleConfig: FormConfig = {
  version: 1,
  id: 'workshop',
  nodes: [
    {
      kind: 'group',
      id: 'basics',
      label: 'Workshop details',
      grid: { columns: 2 },
      children: [
        {
          kind: 'field',
          id: 'title',
          name: 'title',
          type: 'text',
          label: 'Workshop title',
          required: true,
          help: 'A short name for your next gathering.',
        },
        { kind: 'field', id: 'date', name: 'date', type: 'date', label: 'Start date' },
        {
          kind: 'field',
          id: 'capacity',
          name: 'capacity',
          type: 'number',
          label: 'Capacity',
          validate: [
            {
              when: { op: 'gte', path: 'capacity', value: 1 },
              message: 'Capacity must be at least one.',
            },
          ],
        },
        {
          kind: 'field',
          id: 'format',
          name: 'format',
          type: 'select',
          label: 'Format',
          options: [
            { id: 'remote', label: 'Remote' },
            { id: 'onsite', label: 'On site' },
          ],
        },
        {
          kind: 'field',
          id: 'topics',
          name: 'topics',
          type: 'multiselect',
          label: 'Topics',
          help: 'Use Ctrl or Command to select several topics.',
          options: [
            { id: 'design', label: 'Design' },
            { id: 'writing', label: 'Writing' },
            { id: 'research', label: 'Research' },
          ],
        },
        {
          kind: 'field',
          id: 'extras',
          name: 'extras',
          type: 'checkbox',
          label: 'Include arrival details',
        },
      ],
    },
    {
      kind: 'section',
      id: 'arrival',
      label: 'Arrival details',
      visibleWhen: { op: 'truthy', path: 'extras' },
      children: [
        {
          kind: 'field',
          id: 'arrival-note',
          name: 'arrivalNote',
          type: 'text',
          label: 'Arrival note',
          required: true,
          help: 'Retained when this section is hidden.',
        },
      ],
    },
    {
      kind: 'array',
      id: 'sessions',
      name: 'sessions',
      label: 'Sessions',
      children: [
        {
          kind: 'field',
          id: 'session-name',
          name: 'name',
          type: 'text',
          label: 'Session name',
          required: true,
        },
        {
          kind: 'field',
          id: 'session-venue',
          name: 'venue',
          type: 'select',
          label: 'Session venue',
          options: [
            {
              id: 'video',
              label: 'Video room',
              when: { op: 'eq', path: '$root.format', value: 'remote' },
            },
            {
              id: 'studio',
              label: 'Studio',
              when: { op: 'eq', path: '$root.format', value: 'onsite' },
            },
          ],
        },
        {
          kind: 'field',
          id: 'session-needs-notes',
          name: 'needsNotes',
          type: 'checkbox',
          label: 'Require session notes',
        },
        {
          kind: 'field',
          id: 'session-notes',
          name: 'notes',
          type: 'text',
          label: 'Session notes',
          required: { op: 'truthy', path: 'needsNotes' },
        },
        {
          kind: 'array',
          id: 'activities',
          name: 'activities',
          label: 'Activities',
          children: [
            {
              kind: 'field',
              id: 'activity-name',
              name: 'name',
              type: 'text',
              label: 'Activity name',
              required: true,
            },
            {
              kind: 'field',
              id: 'activity-minutes',
              name: 'minutes',
              type: 'number',
              label: 'Minutes',
              validate: [
                {
                  when: {
                    op: 'and',
                    rules: [
                      { op: 'gte', path: 'minutes', value: 1 },
                      { op: 'lte', path: 'minutes', value: 120 },
                    ],
                  },
                  message: 'Use between 1 and 120 minutes.',
                },
              ],
            },
          ],
        },
      ],
    },
  ],
};
export const exampleValues = {
  title: 'An afternoon of ideas',
  date: '2026-10-15',
  capacity: 24,
  format: 'remote',
  topics: ['design'],
  extras: false,
  arrivalNote: '',
  sessions: [
    {
      name: 'Opening conversation',
      venue: 'video',
      needsNotes: false,
      notes: '',
      activities: [{ name: 'Introductions', minutes: 15 }],
    },
    {
      name: 'Small group practice',
      venue: 'video',
      needsNotes: true,
      notes: 'Bring a notebook.',
      activities: [{ name: 'Sketching', minutes: 30 }],
    },
  ],
};

const stressNodes: FormNode[] = Array.from({ length: 26 }, (_, group) => ({
  kind: 'group',
  id: `profile-group-${group}`,
  label: `Profile group ${group + 1}`,
  grid: { columns: 4 },
  children: Array.from({ length: 20 }, (_, offset) => {
    const number = group * 20 + offset;
    return {
      kind: 'field',
      id: `profile-${number}`,
      name: `profile${number}`,
      type: 'text',
      label: `Profile field ${number + 1}`,
      required: {
        op: 'and',
        rules: [
          { op: 'truthy', path: 'extras' },
          { op: 'eq', path: 'format', value: 'onsite' },
        ],
      },
    };
  }),
}));
export const stressConfig: FormConfig = {
  ...exampleConfig,
  id: 'stress-workshop',
  nodes: [...exampleConfig.nodes, ...stressNodes],
};
export const stressValues = {
  ...exampleValues,
  ...Object.fromEntries(
    Array.from({ length: 520 }, (_, index) => [`profile${index}`, `Value ${index + 1}`]),
  ),
  sessions: Array.from({ length: 4 }, (_, index) => ({
    name: `Session ${index + 1}`,
    venue: 'video',
    needsNotes: false,
    notes: '',
    activities: Array.from({ length: 3 }, (_, activity) => ({
      name: `Activity ${activity + 1}`,
      minutes: 15,
    })),
  })),
};
