import { useEffect, useRef } from 'react';
import type { ComponentRegistry, FieldComponentProps } from 'rhf-form-studio/react';
import { fieldTypes } from 'rhf-form-studio/schema';
import { NeutralField } from 'rhf-form-studio/ui';
import { renderCounts } from '../data/renderCounts';
import { ChoiceField } from './ChoiceField';

// The library's accessible native control, plus two things the demo needs:
// a render counter and a short flash each time this field renders.
function DemoField(props: FieldComponentProps) {
  const name = props.binding.name;
  renderCounts[name] = (renderCounts[name] ?? 0) + 1;
  const wrapper = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = wrapper.current;
    if (!element) return;
    element.classList.remove('flash');
    // Reading layout restarts the animation on the next class change.
    void element.offsetWidth;
    element.classList.add('flash');
  });

  return (
    <div ref={wrapper} className={`cell cell-${props.field.type}`} data-field={name}>
      {props.field.type === fieldTypes.multiselect ? (
        <ChoiceField {...props} />
      ) : (
        <NeutralField {...props} />
      )}
    </div>
  );
}

export const demoRegistry: ComponentRegistry = Object.freeze(
  Object.fromEntries(Object.values(fieldTypes).map((type) => [type, DemoField])),
);
