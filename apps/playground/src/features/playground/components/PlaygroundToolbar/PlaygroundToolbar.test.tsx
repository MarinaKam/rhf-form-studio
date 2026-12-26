import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { PlaygroundToolbar } from './PlaygroundToolbar';
import { PLAYGROUND_LABELS } from '@playground/features/playground/constants/labels';

afterEach(cleanup);

it('exposes the selected tab and dispatches tab and parent update actions', () => {
  const setTab = vi.fn();
  const rerender = vi.fn();
  render(<PlaygroundToolbar tab="preview" setTab={setTab} parentCount={3} rerender={rerender} />);
  expect(screen.getByRole('button', { name: PLAYGROUND_LABELS.preview })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  fireEvent.click(screen.getByRole('button', { name: PLAYGROUND_LABELS.builder }));
  expect(setTab).toHaveBeenCalledWith('builder');
  fireEvent.click(screen.getByRole('button', { name: PLAYGROUND_LABELS.rerender }));
  expect(rerender).toHaveBeenCalledOnce();
  expect(screen.getByText('Parent updates: 3')).toBeVisible();
});
