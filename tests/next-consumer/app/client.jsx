'use client';
import { useEffect, useState } from 'react';
import { StudioForm, useStudioForm } from 'rhf-form-studio/react';
import { neutralRegistry } from 'rhf-form-studio/ui';
import { FormBuilder } from 'rhf-form-studio/builder';
import { Adapter, registry } from './design-adapter';
import { copy } from './fixture';
function useConsumer(initialConfig) {
  const [config, setConfig] = useState(initialConfig);
  const [saved, setSaved] = useState('');
  const [hydrated, setHydrated] = useState(false);
  const studio = useStudioForm({ defaultValues: { title: 'Initial' } });
  useEffect(() => setHydrated(true), []);
  const save = () => {
    const receipt = studio.beginSave();
    setSaved(JSON.stringify(receipt.snapshot));
    studio.acknowledgeSave(receipt);
  };
  return { config, setConfig, saved, hydrated, studio, save };
}
export function Client({ config: initialConfig }) {
  const model = useConsumer(initialConfig);
  return (
    <Adapter>
      <div data-testid="hydrated">{String(model.hydrated)}</div>
      <StudioForm
        studio={model.studio}
        config={model.config}
        registry={registry ?? neutralRegistry}
      >
        <button type="button" onClick={model.save}>
          {copy.save}
        </button>
      </StudioForm>
      <output aria-label={copy.saved}>{model.saved}</output>
      <FormBuilder
        config={model.config}
        onChange={model.setConfig}
        renderPreview={() => <span>{copy.preview}</span>}
      />
    </Adapter>
  );
}
