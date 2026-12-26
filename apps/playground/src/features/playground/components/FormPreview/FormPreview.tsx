import { StudioForm } from 'rhf-form-studio/react';
import type { FormConfig } from 'rhf-form-studio/schema';
import { PLAYGROUND_LABELS } from '@playground/features/playground/constants/labels';
import { playgroundRegistry } from '@playground/features/playground/constants/componentRegistry';
import type { PlaygroundState } from '@playground/features/playground/hooks/usePlayground';

type FormPreviewProps = Pick<
  PlaygroundState,
  'studio' | 'readOnly' | 'disabled' | 'locale' | 'saving' | 'draft' | 'save' | 'submit'
> & { config: FormConfig };

export function FormPreview({
  config,
  studio,
  disabled,
  readOnly,
  locale,
  saving,
  draft,
  save,
  submit,
}: FormPreviewProps) {
  return (
    <StudioForm
      studio={studio}
      config={config}
      registry={playgroundRegistry}
      disabled={disabled}
      readOnly={readOnly}
      locale={locale}
      onSubmit={submit}
    >
      <div className="actions">
        <button type="button" onClick={draft}>
          {PLAYGROUND_LABELS.draft}
        </button>
        <button type="button" onClick={() => save('success')} disabled={saving}>
          {PLAYGROUND_LABELS.save}
        </button>
        <button className="primary" type="submit">
          {PLAYGROUND_LABELS.submit}
        </button>
      </div>
    </StudioForm>
  );
}
