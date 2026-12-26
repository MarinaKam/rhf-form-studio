import { useMemo, useRef } from 'react';
import { useForm, type FieldValues } from 'react-hook-form';

import { createServerError, findErrors, isServerError } from '@studio-react/utils/serverErrors';
import type { Studio, SaveToken, IdentityToken } from '@studio-react/types/studio';
const clone = <T>(value: T): T => structuredClone(value);
function freeze<T>(value: T): T {
  if (value && typeof value === 'object') {
    Object.values(value).forEach(freeze);
    Object.freeze(value);
  }
  return value;
}
/** JSON alone would turn an unreadable number into null and hide the edit. */
const comparable = (value: unknown) =>
  JSON.stringify(value, (_key, item: unknown) => (Number.isNaN(item) ? '\u0000NaN' : item));
const safePath = (path: string) =>
  /^(?:[A-Za-z_][A-Za-z0-9_]*|\d+)(?:\.(?:[A-Za-z_][A-Za-z0-9_]*|\d+))*$/.test(path) &&
  !path.split('.').some((p) => ['__proto__', 'prototype', 'constructor'].includes(p));
/** RHF owns values and validation. This hook stores only immutable save receipts and row identities. */
export function useStudioForm<T extends FieldValues = FieldValues>({
  defaultValues,
  normalize,
  onStale,
  onConflict,
}: {
  defaultValues: T;
  /** Convert presentation values to canonical persisted values; pure and deterministic. */
  normalize?: (values: T) => T;
  onStale?: (token: SaveToken<T>) => void;
  onConflict?: (token: SaveToken<T>) => void;
}): Studio<T> {
  const form = useForm<T>({
    defaultValues: defaultValues as never,
    mode: 'onChange',
    shouldUnregister: false,
  });
  const callbacks = useRef({ normalize, onStale, onConflict });
  callbacks.current = { normalize, onStale, onConflict };
  const initial = useRef<{ value: T } | null>(null);
  if (!initial.current)
    initial.current = { value: clone(normalize ? normalize(clone(defaultValues)) : defaultValues) };
  return useMemo(() => {
    let saved = initial.current!.value;
    let sequence = 0;
    let generation = 0;
    const identities = new WeakSet<IdentityToken>();
    const pending = new Map<number, SaveToken<T>>();
    const rows = new Map<string, string>();
    const serverErrorRoots = new Set<string>();
    let documentVersion = 0;
    const documentListeners = new Set<() => void>();
    const snapshot = () =>
      clone(
        callbacks.current.normalize
          ? callbacks.current.normalize(clone(form.getValues()))
          : form.getValues(),
      );
    const stale = (token: SaveToken<T>) => {
      callbacks.current.onStale?.(token);
      return 'stale' as const;
    };
    const isIdentityCurrent = (token: IdentityToken) =>
      identities.has(token) &&
      token.generation === generation &&
      token.rows.every(([id, path]) => rows.get(id) === path);
    return {
      form,
      rows,
      documentVersion: () => documentVersion,
      subscribeDocument(listener) {
        documentListeners.add(listener);
        return () => {
          documentListeners.delete(listener);
        };
      },
      snapshot,
      resetDocument(values) {
        const next = clone(values);
        const baseline = clone(
          callbacks.current.normalize ? callbacks.current.normalize(clone(next)) : next,
        );
        // Compute first so a failing normalizer cannot partially replace document authority.
        pending.clear();
        generation++;
        rows.clear();
        serverErrorRoots.clear();
        saved = baseline;
        form.reset(next);
        // Mounted RHF controllers restore their first value for keys the new document omits.
        documentVersion++;
        documentListeners.forEach((notify) => notify());
      },
      beginSave() {
        pending.clear();
        const token = freeze({ id: ++sequence, snapshot: snapshot() });
        pending.set(token.id, token);
        return token;
      },
      acknowledgeSave(token) {
        if (token.id !== sequence || pending.get(token.id) !== token) return stale(token);
        pending.clear();
        saved = clone(token.snapshot as T);
        // Keep current edits and errors while installing precisely the acknowledged defaults.
        form.reset(clone(saved), { keepValues: true, keepErrors: true, keepTouched: true });
        generation++;
        return 'saved';
      },
      rejectSave(token, reason) {
        if (token.id !== sequence || pending.get(token.id) !== token) return stale(token);
        pending.delete(token.id);
        if (reason === 'conflict') callbacks.current.onConflict?.(token);
        return 'rejected';
      },
      isDirty: () => comparable(snapshot()) !== comparable(saved),
      baseline: () => clone(saved),
      captureIdentity(path) {
        if (!safePath(path)) throw new Error('Unsafe field path');
        const parts = path.split('.');
        if (
          parts.some(
            (part, index) =>
              /^\d+$/.test(part) &&
              ![...rows.values()].includes(parts.slice(0, index + 1).join('.')),
          )
        )
          throw new Error('Array row is not mounted');
        const token = freeze({
          path,
          generation,
          rows: [...rows].filter(([, row]) => path === row || path.startsWith(`${row}.`)),
        });
        identities.add(token);
        return token;
      },
      isIdentityCurrent,
      applyServerErrors(errors, identity) {
        if (identity && !isIdentityCurrent(identity)) return false;
        if (
          errors.some(
            (error) =>
              !safePath(error.path) ||
              (!identity && /(?:^|\.)\d+(?:\.|$)/.test(error.path)) ||
              (identity && error.path !== identity.path),
          )
        )
          return false;
        errors.forEach((error) => {
          serverErrorRoots.add(error.path.split('.')[0]);
          form.setError(error.path as never, createServerError(error.message));
        });
        return true;
      },
      clearServerErrors() {
        // RHF keeps an error without a control forever, which would block every later submit.
        serverErrorRoots.forEach((root) => {
          const found = findErrors(form.getFieldState(root as never).error, root);
          const server = found.filter(isServerError);
          server.forEach(({ path }) => form.clearErrors(path as never));
          // Clearing a parent path also removes unrelated errors below it.
          found
            .filter(
              (error) =>
                !isServerError(error) &&
                server.some((parent) => error.path.startsWith(`${parent.path}.`)),
            )
            .forEach(({ path, ...error }) => form.setError(path as never, error));
        });
        serverErrorRoots.clear();
      },
    };
  }, [form]);
}
