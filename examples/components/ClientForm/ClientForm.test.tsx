import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { ClientForm } from './ClientForm';

afterEach(cleanup);

it('passes edited drafts to the consumer persistence adapter and reports conflicts', async () => {
  const persist = vi.fn().mockResolvedValue('conflict');
  const onConflict = vi.fn();
  render(
    <ClientForm
      initialValues={{ title: 'Synthetic workshop', seats: 2, remote: false }}
      persist={persist}
      onConflict={onConflict}
    />,
  );
  fireEvent.change(screen.getByRole('textbox', { name: 'Title' }), {
    target: { value: 'Updated workshop' },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Save draft' }));
  await waitFor(() =>
    expect(persist).toHaveBeenCalledWith({ title: 'Updated workshop', seats: 2, remote: false }),
  );
  await waitFor(() => expect(onConflict).toHaveBeenCalledOnce());
});

it('validates before saving and handles a successful consumer acknowledgement', async () => {
  const persist = vi.fn().mockResolvedValue('saved');
  render(
    <ClientForm
      initialValues={{ title: 'Workshop', seats: 2, remote: false }}
      persist={persist}
      onConflict={vi.fn()}
    />,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Validate and save' }));
  await waitFor(() =>
    expect(persist).toHaveBeenCalledWith({ title: 'Workshop', seats: 2, remote: false }),
  );
});
