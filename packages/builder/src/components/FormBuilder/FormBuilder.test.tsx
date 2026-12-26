// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { FormBuilder } from '@builder/components/FormBuilder/FormBuilder';
import type { FormConfig } from 'rhf-form-studio/schema';
const config: FormConfig = {
  version: 1,
  id: 'builder-test',
  nodes: [{ kind: 'field', id: 'title', name: 'title', label: 'Title', type: 'text' }],
};
afterEach(cleanup);
describe('builder publication boundary', () => {
  it('keeps the accepted preview when edited JSON is invalid or unsafe', () => {
    const onChange = vi.fn();
    render(
      <FormBuilder
        config={config}
        onChange={onChange}
        renderPreview={(value) => <p>Accepted {value.id}</p>}
      />,
    );
    const editor = screen.getByRole('textbox', { name: 'Configuration JSON' });
    fireEvent.change(editor, { target: { value: '{' } });
    fireEvent.click(screen.getByRole('button', { name: 'Apply configuration' }));
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.change(editor, {
      target: {
        value: JSON.stringify({
          ...config,
          nodes: [{ ...config.nodes[0], name: '__proto__.value' }],
        }),
      },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Apply configuration' }));
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText('Accepted builder-test')).toBeTruthy();
  });
  it('adds a serializable field and publishes only on explicit apply', () => {
    const onChange = vi.fn();
    render(<FormBuilder config={config} onChange={onChange} renderPreview={() => null} />);
    fireEvent.click(screen.getByRole('button', { name: 'Add text field' }));
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Apply configuration' }));
    expect(onChange.mock.calls[0][0].nodes).toHaveLength(2);
    expect(config.nodes).toHaveLength(1);
  });
  it('rejects semantic dependency errors before publishing or replacing the accepted preview', () => {
    const onChange = vi.fn();
    render(
      <FormBuilder
        config={config}
        onChange={onChange}
        renderPreview={() => <p>Accepted preview</p>}
      />,
    );
    fireEvent.change(screen.getByRole('textbox', { name: 'Configuration JSON' }), {
      target: {
        value: JSON.stringify({
          ...config,
          nodes: [{ ...config.nodes[0], visibleWhen: { op: 'truthy', path: 'missing' } }],
        }),
      },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Apply configuration' }));
    expect(screen.getByRole('alert')).toHaveTextContent('Unknown dependency path');
    expect(onChange).not.toHaveBeenCalled();
    expect(screen.getByText('Accepted preview')).toBeTruthy();
  });
});
