import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';

import { NeutralField } from './NeutralField';
import type { FieldComponentProps } from 'rhf-form-studio/react';
import { englishMessages } from 'rhf-form-studio/schema';

afterEach(cleanup);

it('connects accessible help/errors, emits typed edits, and retains unavailable option IDs', () => {
  const onChange = vi.fn();
  const props: FieldComponentProps = {
    field: {
      kind: 'field',
      id: 'seats',
      name: 'seats',
      label: 'Seats',
      type: 'number',
      help: 'Enter seats',
    },
    id: 'seats',
    helpId: 'seats-help',
    errorId: 'seats-error',
    error: 'Required',
    options: [],
    locale: 'en',
    messages: englishMessages,
    disabled: false,
    readOnly: false,
    required: true,
    binding: {
      name: 'seats',
      id: 'seats',
      value: 2,
      onChange,
      onBlur: vi.fn(),
      ref: null,
      required: true,
      disabled: false,
      readOnly: false,
      'aria-invalid': true,
      'aria-describedby': 'seats-help seats-error',
    },
  };
  const { rerender } = render(<NeutralField {...props} />);
  expect(screen.getByRole('spinbutton', { name: 'Seats' })).toHaveAccessibleDescription(
    'Enter seats Required',
  );
  fireEvent.change(screen.getByRole('spinbutton', { name: 'Seats' }), {
    target: { value: '3' },
  });
  expect(onChange).toHaveBeenLastCalledWith(3);
  rerender(
    <NeutralField
      {...props}
      field={{ ...props.field, type: 'select' }}
      binding={{ ...props.binding, value: 'removed', readOnly: true }}
    />,
  );
  expect(screen.getByRole('combobox')).toHaveValue('removed');
  expect(screen.getByRole('combobox')).toBeDisabled();
  expect(
    screen.getByRole('option', { name: englishMessages.unavailable('removed') }),
  ).toBeDisabled();
});

it('shows null text values as an empty accessible input', () => {
  const props = {
    field: { kind: 'field', id: 'title', name: 'title', label: 'Title', type: 'text' },
    binding: {
      name: 'title',
      id: 'title',
      value: null,
      ref: null,
      onChange: vi.fn(),
      onBlur: vi.fn(),
    },
    id: 'title',
    options: [],
    messages: englishMessages,
  } as unknown as FieldComponentProps;
  render(<NeutralField {...props} />);
  expect(screen.getByRole('textbox', { name: 'Title' })).toHaveValue('');
});

it('reports an unreadable number when the person finishes, not on every key', () => {
  const onChange = vi.fn();
  const onBlur = vi.fn();
  const props = (value: unknown): FieldComponentProps => ({
    field: { kind: 'field', id: 'seats', name: 'seats', label: 'Seats', type: 'number' },
    binding: {
      name: 'seats',
      value,
      onChange,
      onBlur,
      ref: null,
      id: 'seats',
      'aria-invalid': false,
      required: false,
      disabled: false,
      readOnly: false,
    },
    id: 'seats',
    errorId: 'seats-error',
    helpId: 'seats-help',
    options: [],
    locale: 'en',
    messages: englishMessages,
    disabled: false,
    readOnly: false,
    required: false,
  });
  const { rerender } = render(<NeutralField {...props(7)} />);
  const input = screen.getByLabelText<HTMLInputElement>('Seats');
  fireEvent.blur(input);
  expect(onChange).not.toHaveBeenCalled();
  expect(onBlur).toHaveBeenCalledOnce();

  let badInput = true;
  Object.defineProperty(input, 'validity', { get: () => ({ badInput }) });
  fireEvent.input(input);
  expect(onChange).not.toHaveBeenCalled();
  fireEvent.blur(input);
  expect(onChange).toHaveBeenLastCalledWith(Number.NaN);
  rerender(<NeutralField {...props(Number.NaN)} />);
  expect(input).toHaveValue(null);
  onChange.mockClear();
  fireEvent.input(input);
  expect(onChange).not.toHaveBeenCalled();
  badInput = false;
  fireEvent.input(input);
  expect(onChange).toHaveBeenCalledWith(null);
});
