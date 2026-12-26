import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';

import { Playground } from './Playground';
import { PLAYGROUND_LABELS } from '@playground/features/playground/constants/labels';
import { demoCopy } from '@playground/features/playground/constants/demoCopy';

afterEach(cleanup);

it('switches preview/builder composition while preserving the edited form and draft snapshot', () => {
  render(<Playground profile="example" mountStart={performance.now()} />);
  const title = screen.getByRole('textbox', { name: 'Workshop title' });
  fireEvent.change(title, { target: { value: 'Synthetic update' } });
  fireEvent.click(screen.getByRole('button', { name: PLAYGROUND_LABELS.draft }));
  expect(screen.getByText(demoCopy.captured).parentElement).toHaveTextContent('Synthetic update');
  fireEvent.click(screen.getByRole('button', { name: PLAYGROUND_LABELS.builder }));
  expect(screen.getByRole('button', { name: 'Apply configuration' })).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: PLAYGROUND_LABELS.preview }));
  expect(screen.getByRole('textbox', { name: 'Workshop title' })).toHaveValue('Synthetic update');
});

it('identifies the larger synthetic performance profile', () => {
  render(<Playground profile="stress" mountStart={performance.now()} />);
  expect(screen.getByText(demoCopy.profileBadges.stress)).toBeVisible();
  expect(screen.getAllByRole('textbox').length).toBeGreaterThan(500);
});
