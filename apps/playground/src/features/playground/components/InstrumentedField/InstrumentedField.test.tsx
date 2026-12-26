import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { InstrumentedField } from './InstrumentedField';
import { counts } from '@playground/features/playground/utils/benchCounts';
import type { FieldComponentProps } from 'rhf-form-studio/react';

vi.mock('rhf-form-studio/ui', () => ({
  NeutralField: ({ binding }: FieldComponentProps) => <input aria-label={binding.name} />,
}));
afterEach(cleanup);

it('counts only the rendered binding path and forwards the control', () => {
  counts['rows.0.title'] = 0;
  counts.other = 7;
  const props = { binding: { name: 'rows.0.title' } } as FieldComponentProps;
  const { rerender } = render(<InstrumentedField {...props} />);
  expect(screen.getByLabelText('rows.0.title')).toBeVisible();
  expect(counts['rows.0.title']).toBe(1);
  rerender(<InstrumentedField {...props} />);
  expect(counts['rows.0.title']).toBe(2);
  expect(counts.other).toBe(7);
});
