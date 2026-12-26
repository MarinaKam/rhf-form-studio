import { useEffect, useState } from 'react';
import type { FieldValues, UseFormReturn } from 'react-hook-form';
import type { Studio } from 'rhf-form-studio/react';
import { getValue } from 'rhf-form-studio/schema';

const blank = (value: unknown) => value === undefined || value === null || value === '';
const same = (left: unknown, right: unknown) =>
  (blank(left) && blank(right)) || JSON.stringify(left) === JSON.stringify(right);

// Marks every field whose value differs from the last saved baseline. It
// toggles a class on the field's wrapper directly, so showing "edited" never
// re-renders a field. `stamp` changes whenever the baseline itself moves.
export function useEditedMarkers<T extends FieldValues>(
  studio: Studio<T>,
  form: UseFormReturn<FieldValues>,
  stamp: number,
): number {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let frame = 0;
    const mark = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          const baseline = studio.baseline();
          const values = form.getValues();
          let edited = 0;
          document.querySelectorAll<HTMLElement>('[data-field]').forEach((cell) => {
            const path = cell.dataset.field ?? '';
            const changed = !same(getValue(values, path), getValue(baseline, path));
            cell.classList.toggle('is-edited', changed);
            if (changed) edited += 1;
          });
          setCount(edited);
        });
      });
    };
    mark();
    const stop = form.subscribe({ formState: { values: true }, callback: mark });
    return () => {
      cancelAnimationFrame(frame);
      stop();
    };
  }, [studio, form, stamp]);

  return count;
}
