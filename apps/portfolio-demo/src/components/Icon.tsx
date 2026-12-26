const paths = {
  save: 'M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6',
  check: 'M4 12.5l5 5L20 6.5',
  rows: 'M4 6h16M4 12h16M4 18h16',
} as const;

// Small stroke icons for buttons. Decorative: the button text carries the name.
export function Icon({ name }: { name: keyof typeof paths }) {
  return (
    <svg className="icon" width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
      <path
        d={paths[name]}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
