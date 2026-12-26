import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { PlaygroundSidebar } from './PlaygroundSidebar';
import { PLAYGROUND_LABELS } from '@playground/features/playground/constants/labels';
import { demoCopy } from '@playground/features/playground/constants/demoCopy';
import { profileUrl } from '@playground/features/playground/routes/profileRoutes';

afterEach(cleanup);

it('routes session controls and profile navigation, preventing duplicate saves', () => {
  const props = {
    profile: 'example' as const,
    disabled: false,
    setDisabled: vi.fn(),
    locale: 'en',
    setLocale: vi.fn(),
    saving: false,
    save: vi.fn(),
  };
  const { rerender } = render(<PlaygroundSidebar {...props} />);
  fireEvent.click(screen.getByLabelText(demoCopy.disable));
  expect(props.setDisabled).toHaveBeenCalledWith(true);
  fireEvent.change(screen.getByLabelText(demoCopy.locale), { target: { value: 'fr' } });
  expect(props.setLocale).toHaveBeenCalledWith('fr');
  fireEvent.click(screen.getByRole('button', { name: PLAYGROUND_LABELS.failure }));
  fireEvent.click(screen.getByRole('button', { name: PLAYGROUND_LABELS.conflict }));
  expect(props.save.mock.calls).toEqual([['failure'], ['conflict']]);
  expect(screen.getByRole('link')).toHaveAttribute('href', profileUrl('stress'));
  rerender(<PlaygroundSidebar {...props} saving profile="stress" />);
  for (const button of screen.getAllByRole('button')) expect(button).toBeDisabled();
  expect(screen.getByRole('link')).toHaveAttribute('href', profileUrl('example'));
});
