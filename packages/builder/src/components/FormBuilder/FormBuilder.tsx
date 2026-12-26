import { englishBuilderMessages } from '@builder/constants/englishMessages';
import type { BuilderMessages } from '@builder/types/messages';
import type { ReactNode } from 'react';
import { type FormConfig } from 'rhf-form-studio/schema';

import { useFormBuilder } from '@builder/hooks/useFormBuilder';

export interface FormBuilderProps {
  config: FormConfig;
  messages?: BuilderMessages;
  onChange: (config: FormConfig) => void;
  renderPreview: (config: FormConfig) => ReactNode;
}
/** A deliberately small JSON editor: only parsed, accepted configuration reaches preview. */
export function FormBuilder({
  config,
  onChange,
  renderPreview,
  messages = englishBuilderMessages,
}: FormBuilderProps) {
  const { source, setSource, error, apply, addField, reset, editorId, errorId } = useFormBuilder(
    config,
    onChange,
    messages,
  );
  return (
    <div className="studio-builder">
      <section>
        <h2>{messages.title}</h2>
        <p>{messages.description}</p>
        <label htmlFor={editorId}>{messages.sourceLabel}</label>
        <textarea
          id={editorId}
          value={source}
          onChange={(event) => setSource(event.target.value)}
          spellCheck={false}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
        />
        {error && (
          <p role="alert" id={errorId}>
            {error}
          </p>
        )}
        <div className="studio-builder-actions">
          <button type="button" className="primary" onClick={apply}>
            {messages.apply}
          </button>
          <button type="button" onClick={addField}>
            {messages.addField}
          </button>
          <button type="button" onClick={reset}>
            {messages.reset}
          </button>
        </div>
      </section>
      <section aria-label={messages.previewLabel}>
        <h2>{messages.previewTitle}</h2>
        {renderPreview(config)}
      </section>
    </div>
  );
}
