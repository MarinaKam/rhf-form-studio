export const PLAYGROUND_STATUS = {
  ready: 'Ready. Changes stay in this browser session.',
  stale: 'A stale save response was ignored.',
  conflict: 'Save conflict. Your current values are retained.',
  draft: 'Draft snapshot captured. Incomplete values are allowed.',
  pending: 'Simulated save pending for one second. You can keep editing.',
  savedWithEdits: 'Saved the requested snapshot. Newer edits remain unsaved.',
  saved: 'Saved the requested snapshot. No unsaved changes.',
  failure: 'Simulated save failed. Your values and validation errors are retained.',
  submitted: 'Full validation succeeded. Submission preview captured; nothing was sent.',
} as const;

export const PLAYGROUND_LABELS = {
  preview: 'Form preview',
  builder: 'Configuration builder',
  rerender: 'Rerender parent',
  draft: 'Capture draft',
  save: 'Simulate save',
  submit: 'Validate & submit',
  failure: 'Simulate failed save',
  conflict: 'Simulate conflict',
} as const;
