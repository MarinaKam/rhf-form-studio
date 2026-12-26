import { fieldTypes } from 'rhf-form-studio/schema';
import type { FieldComponentProps, ComponentRegistry } from 'rhf-form-studio/react';
import type { Ref } from 'react';
import { getControlState, readSelection, readTextInput } from '@studio-ui/utils/controlValues';
/** Optional accessible HTML controls. Applications can supply their own named registry. */
export function NeutralField({
  field,
  binding,
  id,
  errorId,
  helpId,
  error,
  options,
  messages,
}: FieldComponentProps) {
  const { value, onChange, ref, readOnly, ...common } = binding;
  const { isSelect, selected, unavailableIds } = getControlState(field, value, options);
  return (
    <div className="studio-field">
      <label htmlFor={id}>
        {field.label}
        {binding.required && <span aria-hidden="true"> *</span>}
      </label>
      {isSelect ? (
        <select
          {...common}
          ref={ref as Ref<HTMLSelectElement>}
          disabled={common.disabled || readOnly}
          multiple={field.type === fieldTypes.multiselect}
          value={selected == null ? '' : (selected as string | string[])}
          onChange={(event) => onChange(readSelection(event.target, field.type))}
        >
          {field.type === fieldTypes.select && (
            <option value="">{field.placeholder ?? messages.choose}</option>
          )}
          {unavailableIds.map((optionId) => (
            <option key={optionId} value={optionId} disabled>
              {messages.unavailable(optionId)}
            </option>
          ))}
          {options.map((option) => (
            <option key={option.id} value={option.id}>
              {option.label}
            </option>
          ))}
        </select>
      ) : field.type === fieldTypes.checkbox ? (
        <input
          {...common}
          ref={ref as Ref<HTMLInputElement>}
          type="checkbox"
          checked={value === true}
          disabled={common.disabled || readOnly}
          onChange={(event) => onChange(event.target.checked)}
        />
      ) : (
        <input
          {...common}
          ref={ref as Ref<HTMLInputElement>}
          readOnly={readOnly}
          type={field.type}
          placeholder={field.placeholder}
          value={value == null || Number.isNaN(value) ? '' : (value as string | number)}
          onChange={(event) => onChange(readTextInput(event.target, field.type))}
          onInput={(event) => {
            // React skips onChange when an unreadable entry is erased: both read as ''.
            if (Number.isNaN(value) && !event.currentTarget.validity.badInput)
              onChange(readTextInput(event.currentTarget, field.type));
          }}
          onBlur={(event) => {
            // An unreadable entry reads as empty while typing; leaving the input reports it.
            if (event.currentTarget.validity.badInput) onChange(Number.NaN);
            common.onBlur();
          }}
        />
      )}
      {field.help && <small id={helpId}>{field.help}</small>}
      {error && (
        <span id={errorId} role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
export const neutralRegistry: ComponentRegistry = Object.freeze(
  Object.fromEntries(Object.values(fieldTypes).map((type) => [type, NeutralField])),
);
