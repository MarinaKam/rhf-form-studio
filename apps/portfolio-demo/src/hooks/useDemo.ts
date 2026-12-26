import { useCallback, useState } from 'react';
import { useStudioForm } from 'rhf-form-studio/react';
import type { FormConfig } from 'rhf-form-studio/schema';
import { copy } from '../data/copy';
import { scenarioConfig, scenarioValues, type ScenarioValues } from '../data/scenario';

const SMALL_ROWS = 3;
const LARGE_ROWS = 60;
type Outcome = 'success' | 'failure' | 'conflict';

export function useDemo() {
  const [config, setConfig] = useState<FormConfig>(scenarioConfig);
  const [status, setStatusText] = useState<string>(copy.status.ready);
  // Counts status events so the same message shown twice still notifies twice.
  const [statusId, setStatusId] = useState(0);
  const setStatus = useCallback((text: string) => {
    setStatusText(text);
    setStatusId((value) => value + 1);
  }, []);
  const [saving, setSaving] = useState(false);
  const [readOnly, setReadOnly] = useState(false);
  const [highlight, setHighlight] = useState(true);
  const [large, setLarge] = useState(false);
  // Bumped whenever the saved baseline or the mounted fields change.
  const [stamp, setStamp] = useState(0);
  const touch = useCallback(() => setStamp((value) => value + 1), []);
  const studio = useStudioForm<ScenarioValues>({
    defaultValues: scenarioValues(SMALL_ROWS),
    onStale: () => setStatus(copy.status.stale),
    onConflict: () => setStatus(copy.status.conflict),
  });

  const save = useCallback(
    (outcome: Outcome) => {
      const token = studio.beginSave();
      setSaving(true);
      setStatus(copy.status.pending);
      window.setTimeout(() => {
        setSaving(false);
        if (outcome !== 'success') {
          studio.rejectSave(token, outcome);
          if (outcome === 'failure') setStatus(copy.status.failure);
          return;
        }
        if (studio.acknowledgeSave(token) === 'saved')
          setStatus(studio.isDirty() ? copy.status.savedWithEdits : copy.status.saved);
        touch();
      }, 900);
    },
    [studio, touch, setStatus],
  );

  const applyConfig = useCallback(
    (next: FormConfig) => {
      setConfig(next);
      setStatus(copy.status.applied);
      touch();
    },
    [touch],
  );

  const toggleLarge = useCallback(() => {
    studio.resetDocument(scenarioValues(large ? SMALL_ROWS : LARGE_ROWS));
    setLarge(!large);
    setStatus(copy.status.ready);
    touch();
  }, [studio, large, touch, setStatus]);

  const submitted = useCallback(() => setStatus(copy.status.submitted), [setStatus]);
  const invalid = useCallback(() => setStatus(copy.status.invalid), [setStatus]);

  return {
    config,
    applyConfig,
    status,
    statusId,
    saving,
    save,
    readOnly,
    setReadOnly,
    highlight,
    setHighlight,
    large,
    toggleLarge,
    stamp,
    studio,
    submitted,
    invalid,
  };
}

export type DemoState = ReturnType<typeof useDemo>;
