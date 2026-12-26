export const demoCopy = {
  brandMark: 'f',
  brand: 'Form Studio',
  badge: 'Private · development preview',
  eyebrow: 'The playground /',
  heading: 'Structure meets possibility.',
  intro:
    'A small workshop, a flexible form. Explore conditional fields, repeated groups and a configuration you can make your own.',
  captured: 'Captured snapshot',
  footer: 'Synthetic example · React Hook Form owns form state · No backend connection',
  connections: 'Try a few connections',
  connectionsIntro: 'Change the workshop format to update available venues in every session.',
  notesTip: 'Require notes for an individual session.',
  rowsTip: 'Add, remove or reorder activities.',
  visibilityTip: 'Show arrival details, type a note, then hide and reveal it.',
  sessionControls: 'Session controls',
  disable: 'Disable form',
  locale: 'Locale context',
  localeHelp:
    'Configuration supplies labels. Your registry can format values using the locale context.',
  laboratory: 'Performance laboratory',
  laboratoryHelp:
    'Measure initial mount and interaction separately using the permanent larger fixture.',
  profiles: { stress: 'Performance profile', example: 'Interactive example' },
  panels: { builder: 'Edit & explore', preview: 'Your workshop' },
  profileBadges: { stress: '500+ fields', example: 'Example 01' },
  profileLinks: { example: 'Open small example ↗', stress: 'Open 500+ field profile ↗' },
  locales: [
    { id: 'en', label: 'English' },
    { id: 'fr', label: 'French context (labels unchanged)' },
  ],
  parentUpdates: (count: number) => `Parent updates: ${count}`,
} as const;
