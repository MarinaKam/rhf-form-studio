import { cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { FormPreview } from './FormPreview';
import { exampleValues } from '@playground/features/playground/fixtures/formFixtures';
import { useStudioForm } from 'rhf-form-studio/react';
import { PLAYGROUND_LABELS } from '@playground/features/playground/constants/labels';
import type { FormConfig } from 'rhf-form-studio/schema';

afterEach(cleanup);

it('composes the form with draft, save and validated submit actions and saving lock', async () => {
  const { result } = renderHook(() =>
    useStudioForm({ defaultValues: { ...exampleValues, title: 'Workshop' } }),
  );
  const config: FormConfig = {
    version: 1,
    id: 'preview',
    nodes: [{ kind: 'field', id: 'title', name: 'title', label: 'Title', type: 'text' }],
  };
  const props = {
    config,
    studio: result.current,
    disabled: false,
    readOnly: false,
    locale: 'en',
    saving: false,
    draft: vi.fn(),
    save: vi.fn(),
    submit: vi.fn(),
  };
  const { rerender } = render(<FormPreview {...props} />);
  fireEvent.click(screen.getByRole('button', { name: PLAYGROUND_LABELS.draft }));
  fireEvent.click(screen.getByRole('button', { name: PLAYGROUND_LABELS.save }));
  expect(props.draft).toHaveBeenCalledOnce();
  expect(props.save).toHaveBeenCalledWith('success');
  fireEvent.click(screen.getByRole('button', { name: PLAYGROUND_LABELS.submit }));
  await waitFor(() =>
    expect(props.submit).toHaveBeenCalledWith(expect.objectContaining({ title: 'Workshop' })),
  );
  rerender(<FormPreview {...props} saving disabled />);
  expect(screen.getByRole('button', { name: PLAYGROUND_LABELS.save })).toBeDisabled();
  expect(screen.getByLabelText('Title')).toBeDisabled();
});
