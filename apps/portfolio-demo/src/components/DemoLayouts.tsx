import {
  defaultLayouts,
  type LayoutComponentProps,
  type LayoutRegistry,
} from 'rhf-form-studio/react';

// A section rendered as a titled card. Everything else keeps the library's
// default grid layout.
function SectionCard({ plan, hidden, disabled, children }: LayoutComponentProps) {
  return (
    <section
      id={`section-${plan.id}`}
      className="card"
      hidden={hidden}
      style={{ gridColumn: `span ${plan.layout.span}` }}
    >
      {plan.source.label && <h2>{plan.source.label}</h2>}
      <fieldset
        className="grid"
        disabled={disabled}
        style={{ gridTemplateColumns: `repeat(${plan.layout.columns}, minmax(0, 1fr))` }}
      >
        {children}
      </fieldset>
    </section>
  );
}

export const demoLayouts: LayoutRegistry = Object.freeze({
  ...defaultLayouts,
  section: SectionCard,
});
