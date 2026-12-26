import type { FieldComponentProps } from 'rhf-form-studio/react';

// A multi-select as toggle chips. The native <select multiple> needs a
// modifier key to keep more than one option, which most people never find.
export function ChoiceField({
  field,
  binding,
  id,
  errorId,
  helpId,
  error,
  options,
}: FieldComponentProps) {
  const selected = Array.isArray(binding.value) ? (binding.value as string[]) : [];
  const locked = binding.disabled || binding.readOnly;

  function toggle(optionId: string) {
    const next = selected.includes(optionId)
      ? selected.filter((value) => value !== optionId)
      : [...selected, optionId];
    binding.onChange(next);
    binding.onBlur();
  }

  return (
    <div className="studio-field">
      <span className="choice-label" id={`${id}-label`}>
        {field.label}
        {binding.required && <span aria-hidden="true"> *</span>}
      </span>
      <div
        className="choices"
        role="group"
        aria-labelledby={`${id}-label`}
        aria-describedby={binding['aria-describedby']}
        aria-invalid={binding['aria-invalid']}
      >
        {options.map((option) => (
          <button
            key={option.id}
            type="button"
            className="choice"
            aria-pressed={selected.includes(option.id)}
            disabled={locked}
            onClick={() => toggle(option.id)}
          >
            {option.label}
          </button>
        ))}
      </div>
      {field.help && <small id={helpId}>{field.help}</small>}
      {error && (
        <span id={errorId} role="alert">
          {error}
        </span>
      )}
    </div>
  );
}
