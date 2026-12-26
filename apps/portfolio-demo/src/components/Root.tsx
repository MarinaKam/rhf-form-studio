import { useCallback, useState } from 'react';
import { DemoApp } from './DemoApp';
import { ReviewApp } from './ReviewApp';
import type { View } from './ViewSwitch';

const read = (): View =>
  new URLSearchParams(location.search).get('view') === 'review' ? 'review' : 'studio';

// One bundle, two screens running the same form engine. The view lives in the
// URL so each screen can be linked to directly, and switching does not reload.
export function Root() {
  const [view, setView] = useState<View>(read);
  const change = useCallback((next: View) => {
    history.replaceState(null, '', next === 'review' ? '?view=review' : location.pathname);
    setView(next);
  }, []);
  return view === 'review' ? <ReviewApp onView={change} /> : <DemoApp onView={change} />;
}
