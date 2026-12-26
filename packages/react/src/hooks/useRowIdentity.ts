import { useLayoutEffect, useMemo } from 'react';
import { useStudioRuntime } from '@studio-react/hooks/useStudioRuntime';
export function useRowIdentity(id: string, path: string, parent: readonly string[]) {
  const { rows } = useStudioRuntime();
  useLayoutEffect(() => {
    rows.set(id, path);
    return () => {
      rows.delete(id);
    };
  }, [rows, id, path]);
  return useMemo(() => [...parent, id], [parent, id]);
}
