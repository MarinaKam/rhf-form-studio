import { renderHook } from '@testing-library/react';
import { expect, it } from 'vitest';
import { useStudioRuntime } from './useStudioRuntime';
import { useStudioForm } from './useStudioForm';

it('rejects renderer hooks outside the provider and unsafe identity paths', () => {
  expect(() => renderHook(() => useStudioRuntime())).toThrow('Missing StudioForm');
  const { result } = renderHook(() => useStudioForm({ defaultValues: { title: '' } }));
  for (const path of ['', 'a..b', '__proto__.x', 'rows.*.name'])
    expect(() => result.current.captureIdentity(path)).toThrow('Unsafe field path');
});
