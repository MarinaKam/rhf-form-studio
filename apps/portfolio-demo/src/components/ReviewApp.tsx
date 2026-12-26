import { useCallback, useState } from 'react';
import { useFormState, type FieldValues, type UseFormReturn } from 'react-hook-form';
import { StudioForm, useStudioForm } from 'rhf-form-studio/react';
import { copy } from '../data/copy';
import { Toast } from './Toast';
import { Icon } from './Icon';
import { ViewSwitch, type View } from './ViewSwitch';
import {
  confidence,
  needsAttention,
  reviewConfig,
  reviewValues,
  type ReviewValues,
} from '../data/reviewScenario';
import { useEditedMarkers } from '../hooks/useEditedMarkers';
import { useSourceLinking } from '../hooks/useSourceLinking';
import { demoLayouts } from './DemoLayouts';
import { reviewRegistry } from './ReviewField';
import { SourceDocument } from './SourceDocument';

function countErrors(errors: unknown): number {
  if (!errors || typeof errors !== 'object') return 0;
  if ('message' in errors && typeof (errors as { message: unknown }).message === 'string') return 1;
  return Object.values(errors).reduce<number>((total, value) => total + countErrors(value), 0);
}

function Summary({ form, edited }: { form: UseFormReturn<FieldValues>; edited: number }) {
  const { errors } = useFormState({ control: form.control });
  const failing = countErrors(errors);
  const text = copy.review.summary;
  return (
    <div className="summary">
      <span>
        <strong>{Object.keys(confidence).length}</strong> {text.extracted}
      </span>
      <span className="sum-attention">
        <strong>{needsAttention}</strong> {text.attention}
      </span>
      <span className={edited ? 'sum-edited' : undefined}>
        <strong>{edited}</strong> {text.edited}
      </span>
      <span className={failing ? 'sum-error' : undefined}>
        <strong>{failing}</strong> {text.errors}
      </span>
    </div>
  );
}

export function ReviewApp({ onView }: { onView: (view: View) => void }) {
  const [status, setStatusText] = useState<string>(copy.status.ready);
  const [statusId, setStatusId] = useState(0);
  const setStatus = useCallback((text: string) => {
    setStatusText(text);
    setStatusId((value) => value + 1);
  }, []);
  const [saving, setSaving] = useState(false);
  const [stamp, setStamp] = useState(0);
  const studio = useStudioForm<ReviewValues>({ defaultValues: reviewValues });
  const form = studio.form as unknown as UseFormReturn<FieldValues>;
  const edited = useEditedMarkers(studio, form, stamp);
  useSourceLinking();

  const save = useCallback(() => {
    const token = studio.beginSave();
    setSaving(true);
    setStatus(copy.status.pending);
    window.setTimeout(() => {
      setSaving(false);
      if (studio.acknowledgeSave(token) === 'saved') setStatus(copy.status.draft);
      setStamp((value) => value + 1);
    }, 700);
  }, [studio, setStatus]);

  async function approve() {
    setStatus((await form.trigger()) ? copy.review.approved : copy.review.blocked);
  }

  const legend = copy.review.legend;
  return (
    <div className="shell review">
      <header className="topbar">
        <div className="title">
          <span className="mark" aria-hidden="true" />
          <div>
            <strong>{copy.review.product}</strong>
            <span className="mono" title={copy.review.record}>
              {copy.review.record}
            </span>
          </div>
          <span className="tag">{copy.synthetic}</span>
        </div>
        <ViewSwitch current="review" onChange={onView} />
        <span className="spacer" />
        <div className="actions">
          <button type="button" disabled={saving} onClick={save}>
            <Icon name="save" />
            {copy.actions.draft}
          </button>
          <button type="button" className="primary" onClick={approve}>
            <Icon name="check" />
            {copy.review.approve}
          </button>
        </div>
      </header>

      <section className="doc-column">
        <div className="pane-head">
          <span className="eyebrow">{copy.review.documentLabel}</span>
          <span className="queue">{copy.review.queue}</span>
          <ul className="bands">
            <li className="band-high">{legend.high}</li>
            <li className="band-medium">{legend.medium}</li>
            <li className="band-low">{legend.low}</li>
          </ul>
        </div>
        <SourceDocument />
      </section>

      <main className="review-form">
        <div className="pane-head">
          <span className="eyebrow">{copy.review.formLabel}</span>
          <Summary form={form} edited={edited} />
        </div>
        <p className="hint">{copy.review.hint}</p>
        <StudioForm
          studio={studio}
          config={reviewConfig}
          registry={reviewRegistry}
          layouts={demoLayouts}
        />
      </main>
      <Toast message={status} nonce={statusId} />
    </div>
  );
}
