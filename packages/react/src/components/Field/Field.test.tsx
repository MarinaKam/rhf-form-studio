import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { Field } from './Field';
import { useFieldBinding } from '@studio-react/hooks/useFieldBinding';
import type { FieldComponentProps, NodeProps } from '@studio-react/types/renderer';

vi.mock('@studio-react/hooks/useFieldBinding');
afterEach(cleanup);

it('renders the bound component, grid span and visibility while memoizing stable props', () => {
  const Component = vi.fn((props: FieldComponentProps) => (
    <input aria-label="Bound field" lang={props.locale} />
  ));
  const binding = {
    Component,
    componentProps: { locale: 'en' },
    hidden: false,
    name: 'rows.0.title',
    gridSpan: 2,
  } as unknown as ReturnType<typeof useFieldBinding>;
  vi.mocked(useFieldBinding).mockReturnValue(binding);
  const props = { hidden: false } as NodeProps;
  const { container, rerender } = render(<Field {...props} />);
  expect(container.firstChild).toHaveAttribute('data-field-path', 'rows.0.title');
  expect(container.firstChild).toHaveStyle({ gridColumn: 'span 2' });
  expect(Component.mock.calls).toHaveLength(1);
  rerender(<Field {...props} />);
  expect(Component.mock.calls).toHaveLength(1);
  vi.mocked(useFieldBinding).mockReturnValue({
    ...binding,
    componentProps: { ...binding.componentProps, locale: 'fr' },
    name: 'rows.1.title',
    gridSpan: 1,
  });
  rerender(<Field {...props} rowPath="rows.1" />);
  expect(container.querySelector('input')).toHaveAttribute('lang', 'fr');
  expect(container.firstChild).toHaveAttribute('data-field-path', 'rows.1.title');
  expect(container.firstChild).toHaveStyle({ gridColumn: 'span 1' });
  vi.mocked(useFieldBinding).mockReturnValue({ ...binding, hidden: true });
  rerender(<Field {...props} hidden />);
  expect(container).toBeEmptyDOMElement();
});
