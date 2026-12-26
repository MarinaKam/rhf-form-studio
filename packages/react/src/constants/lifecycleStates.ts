export const lifecycleStates = Object.freeze({
  loading: 'loading',
  ready: 'ready',
  loadFailed: 'load-failed',
  saving: 'saving',
  saved: 'saved',
  failure: 'failure',
  conflict: 'conflict',
} as const);
