import { useEffect, useRef, useState } from 'react';
import type { FieldValues, UseFormReturn } from 'react-hook-form';
import { changedSince, snapshotCounts } from '../data/renderCounts';

export interface LiveValues {
  values: FieldValues;
  lastChanged: string | null;
  rerendered: string[];
}

// Follows form values for the side panels only. The form's own fields never
// read this state, so observing them does not make them re-render.
export function useLiveValues(form: UseFormReturn<FieldValues>): LiveValues {
  const [state, setState] = useState<LiveValues>(() => ({
    values: form.getValues(),
    lastChanged: null,
    rerendered: [],
  }));
  const before = useRef(snapshotCounts());

  useEffect(() => {
    let frame = 0;
    // Baseline after the first paint, so mounting does not count as a change.
    before.current = snapshotCounts();
    const stop = form.subscribe({
      formState: { values: true },
      callback: ({ name, values }) => {
        cancelAnimationFrame(frame);
        // Two frames: let the fields that react to this change finish rendering.
        frame = requestAnimationFrame(() => {
          frame = requestAnimationFrame(() => {
            const rerendered = name ? changedSince(before.current) : [];
            before.current = snapshotCounts();
            setState({ values: structuredClone(values), lastChanged: name ?? null, rerendered });
          });
        });
      },
    });
    return () => {
      cancelAnimationFrame(frame);
      stop();
    };
  }, [form]);

  return state;
}
