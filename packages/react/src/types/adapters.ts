import type { lifecycleStates } from '@studio-react/constants/lifecycleStates';
import type { FieldValues } from 'react-hook-form';
import type { FormConfig } from 'rhf-form-studio/schema';
import type { SaveToken, ServerFieldError } from '@studio-react/types/studio';

/** Transport-neutral contracts; the consumer owns requests, routing and external stores. */
export interface FormDocument<T extends FieldValues> {
  id: string;
  config: FormConfig;
  values: T;
}
export type PersistResult =
  { status: 'saved' } | { status: 'failure' | 'conflict'; errors?: readonly ServerFieldError[] };
export interface FormAdapter<T extends FieldValues> {
  load(id: string, signal: AbortSignal): Promise<FormDocument<T>>;
  save(id: string, receipt: SaveToken<T>): Promise<PersistResult>;
}
export type LifecycleState = (typeof lifecycleStates)[keyof typeof lifecycleStates];
