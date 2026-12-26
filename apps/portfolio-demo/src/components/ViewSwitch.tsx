import { copy } from '../data/copy';

export type View = 'studio' | 'review';
const views: readonly View[] = ['studio', 'review'];

// Switches between the two screens of the demo without reloading the page.
export function ViewSwitch({
  current,
  onChange,
}: {
  current: View;
  onChange: (view: View) => void;
}) {
  return (
    <div className="view-switch" role="group" aria-label={copy.views.label}>
      {views.map((view) => (
        <button
          key={view}
          type="button"
          aria-pressed={view === current}
          onClick={() => onChange(view)}
        >
          {copy.views[view]}
        </button>
      ))}
    </div>
  );
}
