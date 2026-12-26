import { useEffect, useState } from 'react';
import { copy } from '../data/copy';

type Tone = 'success' | 'error' | 'warning' | 'info';

const status = copy.status;
const tones: Readonly<Record<string, Tone>> = {
  [status.failure]: 'error',
  [status.invalid]: 'error',
  [copy.review.blocked]: 'error',
  [status.conflict]: 'warning',
  [status.stale]: 'warning',
  [status.savedWithEdits]: 'warning',
  [status.pending]: 'info',
};
const quiet = new Set<string>([status.ready]);
const HIDE_AFTER_MS = 4500;

// A snackbar for save and validation outcomes. Each new message replaces the
// previous one; everything except "saving" dismisses itself.
export function Toast({ message, nonce }: { message: string; nonce: number }) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (quiet.has(message)) {
      setOpen(false);
      return;
    }
    setOpen(true);
    if (message === status.pending) return;
    const timer = window.setTimeout(() => setOpen(false), HIDE_AFTER_MS);
    return () => window.clearTimeout(timer);
  }, [message, nonce]);

  if (!open) return <div className="toast-region" role="status" aria-live="polite" />;
  const tone = tones[message] ?? 'success';
  return (
    <div className="toast-region" role="status" aria-live="polite">
      <div className={`toast toast-${tone}`}>
        <span className="toast-icon" aria-hidden="true" />
        <span className="toast-text">{message}</span>
        <button
          type="button"
          className="toast-close"
          aria-label={copy.toast.close}
          onClick={() => setOpen(false)}
        >
          ×
        </button>
      </div>
    </div>
  );
}
