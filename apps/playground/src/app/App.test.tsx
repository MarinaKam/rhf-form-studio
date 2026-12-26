import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { App } from './App';
import type { PlaygroundProfile } from '@playground/features/playground/types/model';

vi.mock('@playground/features/playground/components/Playground/Playground', () => ({
  Playground: ({ profile, mountStart }: { profile: PlaygroundProfile; mountStart: number }) => (
    <output aria-label="Profile">
      {profile}:{mountStart}
    </output>
  ),
}));
afterEach(cleanup);

it('passes the selected profile and original mount timing into playground composition', () => {
  const { rerender } = render(<App profile="example" mountStart={10} />);
  expect(screen.getByLabelText('Profile')).toHaveTextContent('example:10');
  rerender(<App profile="stress" mountStart={10} />);
  expect(screen.getByLabelText('Profile')).toHaveTextContent('stress:10');
});
