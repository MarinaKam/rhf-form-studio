import { createContext } from 'react';
import type { Runtime } from '@studio-react/types/renderer';
export const StudioContext = createContext<Runtime | null>(null);
