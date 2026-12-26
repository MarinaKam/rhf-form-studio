import { useContext } from 'react';
import { StudioContext } from '@studio-react/components/StudioForm/StudioContext';
export const useStudioRuntime = () => {
  const value = useContext(StudioContext);
  if (!value) throw new Error('Missing StudioForm');
  return value;
};
