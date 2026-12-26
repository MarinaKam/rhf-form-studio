import type { ComponentRegistry, FieldComponentProps } from 'rhf-form-studio/react';
import { fieldTypes } from 'rhf-form-studio/schema';
import { NeutralField } from 'rhf-form-studio/ui';
import { copy } from '../data/copy';
import { bandOf, confidence } from '../data/reviewScenario';

// The library's native control with the model's confidence beside it. Once a
// reviewer edits the value the score no longer describes it, so CSS swaps the
// badge for an "Edited" tag.
function ReviewField(props: FieldComponentProps) {
  const name = props.binding.name;
  const score = confidence[name];
  return (
    <div className={`cell cell-${props.field.type}`} data-field={name}>
      <NeutralField {...props} />
      {score !== undefined && (
        <span className={`confidence band-${bandOf(score)}`}>{Math.round(score * 100)}%</span>
      )}
      <span className="edited-tag">{copy.review.edited}</span>
    </div>
  );
}

export const reviewRegistry: ComponentRegistry = Object.freeze(
  Object.fromEntries(Object.values(fieldTypes).map((type) => [type, ReviewField])),
);
