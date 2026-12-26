import { act, renderHook } from '@testing-library/react';
import { expect, it } from 'vitest';
import { useDraftSave } from './useDraftSave';
import { useStudioForm } from 'rhf-form-studio/react';

it('keeps the saved baseline unchanged when persistence rejects', async () => {
  const { result } = renderHook(() => {
    const studio = useStudioForm({ defaultValues: { title: 'Before', seats: 2, remote: false } });
    return {
      studio,
      save: useDraftSave(studio, async () => {
        throw new Error('Unavailable');
      }),
    };
  });
  act(() => result.current.studio.form.setValue('title', 'After'));
  await act(() => result.current.save());
  expect(result.current.studio.baseline().title).toBe('Before');
  expect(result.current.studio.snapshot().title).toBe('After');
  expect(result.current.studio.isDirty()).toBe(true);
});
