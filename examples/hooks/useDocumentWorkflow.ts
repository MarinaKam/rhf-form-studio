import { useCallback, useEffect, useRef, useState } from 'react';
import type { FieldValues } from 'react-hook-form';
import { compileFormPlan, enumerateFields, type FormConfig } from 'rhf-form-studio/schema';
import {
  lifecycleStates,
  type LifecycleState,
  type FormAdapter,
  type Studio,
} from 'rhf-form-studio/react';

/** Consumer-owned orchestration: external state receives statuses/config, never live RHF values. */
export function useDocumentWorkflow<T extends FieldValues>(
  id: string,
  studio: Studio<T>,
  adapter: FormAdapter<T>,
) {
  const generation = useRef(0);
  const [loadedId, setLoadedId] = useState<string | null>(null);
  const [config, setConfig] = useState<FormConfig | null>(null);
  const [status, setStatus] = useState<LifecycleState>(lifecycleStates.loading);
  useEffect(() => {
    const epoch = ++generation.current;
    const controller = new AbortController();
    setConfig(null);
    setStatus(lifecycleStates.loading);
    void adapter
      .load(id, controller.signal)
      .then((document) => {
        if (controller.signal.aborted || epoch !== generation.current) return;
        if (document.id !== id) throw new Error('Document identity mismatch');
        const plan = compileFormPlan(document.config);
        studio.resetDocument(document.values);
        setLoadedId(id);
        setConfig(plan.config);
        setStatus(lifecycleStates.ready);
      })
      .catch(() => {
        if (!controller.signal.aborted && epoch === generation.current)
          setStatus(lifecycleStates.loadFailed);
      });
    return () => {
      controller.abort();
      generation.current++;
    };
  }, [id, studio, adapter]);
  const save = useCallback(async () => {
    if (!config || loadedId !== id) return;
    const epoch = generation.current;
    const token = studio.beginSave();
    // Capture identities before the request; never attach delayed errors by numeric index alone.
    const identities = new Map<string, ReturnType<Studio<T>['captureIdentity']>>();
    for (const field of enumerateFields(config, token.snapshot))
      identities.set(field.path, studio.captureIdentity(field.path));
    setStatus(lifecycleStates.saving);
    try {
      const result = await adapter.save(id, token);
      if (epoch !== generation.current) return;
      if (result.status === 'saved') {
        if (studio.acknowledgeSave(token) === 'saved') setStatus(lifecycleStates.saved);
      } else if (studio.rejectSave(token, result.status) === 'rejected') {
        for (const error of result.errors ?? []) {
          const identity = identities.get(error.path);
          if (identity) studio.applyServerErrors([error], identity);
        }
        setStatus(result.status);
      }
    } catch {
      if (epoch === generation.current && studio.rejectSave(token, 'failure') === 'rejected')
        setStatus(lifecycleStates.failure);
    }
  }, [adapter, config, loadedId, id, studio]);
  return {
    config: loadedId === id ? config : null,
    status:
      loadedId !== id && status !== lifecycleStates.loadFailed ? lifecycleStates.loading : status,
    save,
  };
}
