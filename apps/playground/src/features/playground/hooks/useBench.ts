import type { FieldValues } from 'react-hook-form';
import { counts } from '@playground/features/playground/utils/benchCounts';
import { useEffect, useRef } from 'react';
import type { Studio, SaveToken } from 'rhf-form-studio/react';
import type { FormConfig } from 'rhf-form-studio/schema';

interface Controls {
  config: FormConfig;
  setConfig(config: FormConfig): void;
  setLocale(locale: string): void;
  setReadOnly(value: boolean): void;
}
interface Bench {
  counts: Record<string, number>;
  resetCounts(): void;
  snapshot(): unknown;
  validate(): Promise<boolean>;
  config(): FormConfig;
  setConfig(config: FormConfig): void;
  setLocale(locale: string): void;
  setReadOnly(value: boolean): void;
  beginSave(): number;
  acknowledge(id: number): string;
  reject(id: number, reason: 'failure' | 'conflict'): string;
  resetDocument(values: FieldValues): void;
  baseline(): unknown;
  isDirty(): boolean;
  serverError(path: string, message: string): boolean;
  mountMs: number;
  fieldCount: number;
}

declare global {
  interface Window {
    __studioBench: Bench;
  }
}

export function useBench<T extends FieldValues>(
  studio: Studio<T>,
  mountStart: number,
  controls: Controls,
) {
  const latest = useRef(controls);
  latest.current = controls;
  useEffect(() => {
    const receipts = new Map<number, SaveToken<T>>();
    let frame = 0;
    window.__studioBench = {
      counts,
      config: () => structuredClone(latest.current.config),
      setConfig: (config) => latest.current.setConfig(config),
      setLocale: (locale) => latest.current.setLocale(locale),
      setReadOnly: (value) => latest.current.setReadOnly(value),
      beginSave: () => {
        const token = studio.beginSave();
        receipts.set(token.id, token);
        return token.id;
      },
      acknowledge: (id) => studio.acknowledgeSave(receipts.get(id)!),
      reject: (id, reason) => studio.rejectSave(receipts.get(id)!, reason),
      resetDocument: (values) => studio.resetDocument(values as T),
      baseline: studio.baseline,
      isDirty: studio.isDirty,
      serverError: (path, message) =>
        studio.applyServerErrors([{ path, message }], studio.captureIdentity(path)),
      resetCounts: () => {
        Object.keys(counts).forEach((key) => delete counts[key]);
      },
      snapshot: studio.snapshot,
      validate: () => studio.form.trigger(),
      mountMs: 0,
      fieldCount: 0,
    };
    frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        performance.mark('studio-mount-painted');
        performance.measure('studio-initial-mount', 'studio-mount-start', 'studio-mount-painted');
        window.__studioBench.mountMs = performance.now() - mountStart;
        window.__studioBench.fieldCount = document.querySelectorAll('[data-field-path]').length;
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [studio, mountStart]);
}
