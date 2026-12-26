import type { FieldValues, UseFormReturn } from 'react-hook-form';
export interface SaveToken<T> {
  readonly id: number;
  readonly snapshot: Readonly<T>;
}
export interface IdentityToken {
  readonly path: string;
  readonly rows: ReadonlyArray<readonly [string, string]>;
  readonly generation: number;
}
export interface ServerFieldError {
  path: string;
  message: string;
}
export interface Studio<T extends FieldValues = FieldValues> {
  form: UseFormReturn<T>;
  snapshot(): T;
  /** Load a different document, replacing its canonical baseline and invalidating old responses. */
  resetDocument(values: T): void;
  beginSave(): SaveToken<T>;
  acknowledgeSave(token: SaveToken<T>): 'saved' | 'stale';
  rejectSave(token: SaveToken<T>, reason: 'failure' | 'conflict'): 'rejected' | 'stale';
  isDirty(): boolean;
  baseline(): T;
  applyServerErrors(errors: readonly ServerFieldError[], identity?: IdentityToken): boolean;
  captureIdentity(path: string): IdentityToken;
  isIdentityCurrent(token: IdentityToken): boolean;
  /** Renderer infrastructure; consumers should use captureIdentity. */
  rows: Map<string, string>;
  /** Forget applied server errors; StudioForm calls it before each submit validates again. */
  clearServerErrors(): void;
  /** Renderer infrastructure: counts resetDocument calls so controls restart with each document. */
  documentVersion(): number;
  subscribeDocument(listener: () => void): () => void;
}
