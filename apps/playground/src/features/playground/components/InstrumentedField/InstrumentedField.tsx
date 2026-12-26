import type { FieldComponentProps } from 'rhf-form-studio/react';
import { NeutralField } from 'rhf-form-studio/ui';
import { counts } from '@playground/features/playground/utils/benchCounts';
export function InstrumentedField(props: FieldComponentProps) {
  counts[props.binding.name] = (counts[props.binding.name] ?? 0) + 1;
  return <NeutralField {...props} />;
}
