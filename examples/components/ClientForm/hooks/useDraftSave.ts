import { useCallback } from 'react';
import type { Studio } from 'rhf-form-studio/react';
import type { Values } from '@examples/fixtures/clientFixture';
export function useDraftSave(
  studio: Studio<Values>,
  persist: (snapshot: Readonly<Values>) => Promise<'saved' | 'conflict'>,
) {
  return useCallback(async () => {
    const token = studio.beginSave();
    try {
      const response = await persist(token.snapshot);
      if (response === 'saved') studio.acknowledgeSave(token);
      else studio.rejectSave(token, 'conflict');
    } catch {
      studio.rejectSave(token, 'failure');
    }
  }, [studio, persist]);
}
