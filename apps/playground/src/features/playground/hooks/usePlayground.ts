import { useCallback, useState } from 'react';
import { useStudioForm } from 'rhf-form-studio/react';
import type { FormConfig } from 'rhf-form-studio/schema';
import {
  exampleConfig,
  exampleValues,
  stressConfig,
  stressValues,
} from '@playground/features/playground/fixtures/formFixtures';
import { PLAYGROUND_STATUS } from '@playground/features/playground/constants/labels';
import {
  type PlaygroundProfile,
  type PlaygroundTab,
  type SaveOutcome,
} from '@playground/features/playground/types/model';
import { useBench } from '@playground/features/playground/hooks/useBench';

export function usePlayground(profile: PlaygroundProfile, mountStart: number) {
  const stress = profile === 'stress';
  const [config, setConfig] = useState<FormConfig>(stress ? stressConfig : exampleConfig);
  const [tab, setTab] = useState<PlaygroundTab>('preview');
  const [parentCount, setParentCount] = useState(0);
  const [disabled, setDisabled] = useState(false);
  const [readOnly, setReadOnly] = useState(false);
  const [locale, setLocale] = useState('en');
  const [status, setStatus] = useState<string>(PLAYGROUND_STATUS.ready);
  const [snapshot, setSnapshot] = useState<unknown>(null);
  const [saving, setSaving] = useState(false);
  const studio = useStudioForm({
    defaultValues: stress ? stressValues : exampleValues,
    onStale: () => setStatus(PLAYGROUND_STATUS.stale),
    onConflict: () => setStatus(PLAYGROUND_STATUS.conflict),
  });
  useBench(studio, mountStart, { config, setConfig, setLocale, setReadOnly });

  const draft = useCallback(() => {
    setSnapshot(studio.snapshot());
    setStatus(PLAYGROUND_STATUS.draft);
  }, [studio]);

  const save = useCallback(
    (outcome: SaveOutcome) => {
      const token = studio.beginSave();
      setSaving(true);
      setStatus(PLAYGROUND_STATUS.pending);
      window.setTimeout(() => {
        setSaving(false);
        if (outcome === 'success') {
          const result = studio.acknowledgeSave(token);
          setSnapshot(token.snapshot);
          if (result === 'saved') {
            setStatus(
              studio.isDirty() ? PLAYGROUND_STATUS.savedWithEdits : PLAYGROUND_STATUS.saved,
            );
          }
        } else {
          studio.rejectSave(token, outcome);
          if (outcome === 'failure') {
            setStatus(PLAYGROUND_STATUS.failure);
          }
        }
      }, 1000);
    },
    [studio],
  );

  const submit = useCallback((values: typeof exampleValues) => {
    setSnapshot(values);
    setStatus(PLAYGROUND_STATUS.submitted);
  }, []);

  const rerender = useCallback(() => setParentCount((value) => value + 1), []);

  return {
    config,
    setConfig,
    tab,
    setTab,
    parentCount,
    rerender,
    readOnly,
    disabled,
    setDisabled,
    locale,
    setLocale,
    status,
    snapshot,
    saving,
    studio,
    draft,
    save,
    submit,
  };
}

export type PlaygroundState = ReturnType<typeof usePlayground>;
