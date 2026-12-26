import type { LayoutRegistry, LayoutComponentProps } from '@studio-react/types/renderer';

function GridLayout({ plan, hidden, disabled, children }: LayoutComponentProps) {
  return (
    <fieldset
      hidden={hidden}
      disabled={disabled}
      style={{
        display: hidden ? 'none' : 'grid',
        gridTemplateColumns: `repeat(${plan.layout.columns}, minmax(0, 1fr))`,
        gridColumn: `span ${plan.layout.span}`,
      }}
    >
      {plan.source.label && <legend>{plan.source.label}</legend>}
      {children}
    </fieldset>
  );
}
/** Immutable per-instance overrides may replace any layout without changing schema data. */
export const defaultLayouts: LayoutRegistry = Object.freeze({
  group: GridLayout,
  section: GridLayout,
  grid: GridLayout,
  row: GridLayout,
  column: GridLayout,
});
