'use client';

import { useDraftSave } from '@examples/components/ClientForm/hooks/useDraftSave';

import { config, exampleCopy, type Values } from '@examples/fixtures/clientFixture';
import { StudioForm, useStudioForm, type SaveToken } from 'rhf-form-studio/react';
import { neutralRegistry } from 'rhf-form-studio/ui';

/** Put this component below a Next.js client boundary. Backend behavior belongs to the consumer. */
export function ClientForm({
  initialValues,
  persist,
  onConflict,
}: {
  initialValues: Values;
  persist: (snapshot: Readonly<Values>) => Promise<'saved' | 'conflict'>;
  onConflict: (token: SaveToken<Values>) => void;
}) {
  const studio = useStudioForm({ defaultValues: initialValues, onConflict });
  const saveDraft = useDraftSave(studio, persist);
  return (
    <StudioForm
      studio={studio}
      config={config}
      registry={neutralRegistry}
      onSubmit={async () => {
        await saveDraft();
      }}
    >
      <button
        type="button"
        onClick={() => {
          void saveDraft();
        }}
      >
        {exampleCopy.save}
      </button>
      <button type="submit">{exampleCopy.submit}</button>
    </StudioForm>
  );
}
