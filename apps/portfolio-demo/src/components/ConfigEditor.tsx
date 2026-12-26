import { useState } from 'react';
import { compileFormPlan, type FormConfig } from 'rhf-form-studio/schema';
import { copy } from '../data/copy';

const serialize = (config: FormConfig) => JSON.stringify(config, null, 2);

export function ConfigEditor({
  config,
  onApply,
}: {
  config: FormConfig;
  onApply: (config: FormConfig) => void;
}) {
  const [source, setSource] = useState(() => serialize(config));
  const [error, setError] = useState('');

  function apply() {
    try {
      // compileFormPlan parses, checks references and layout, then compiles.
      const plan = compileFormPlan(JSON.parse(source));
      onApply(plan.config);
      setError('');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : String(reason));
    }
  }

  function reset() {
    setSource(serialize(config));
    setError('');
  }

  const nodes = (source.match(/"kind":/g) ?? []).length;
  return (
    <div className="editor">
      <label htmlFor="config-source">{copy.editor.label}</label>
      <p className="hint">{copy.editor.help}</p>
      <textarea
        id="config-source"
        value={source}
        spellCheck={false}
        aria-invalid={Boolean(error)}
        onChange={(event) => setSource(event.target.value)}
      />
      {error && (
        <p className="editor-error" role="alert">
          {error}
        </p>
      )}
      <div className="editor-foot">
        <span className="mono">{copy.editor.stats(nodes, source.split('\n').length)}</span>
        <button type="button" onClick={reset}>
          {copy.actions.reset}
        </button>
        <button type="button" className="primary" onClick={apply}>
          {copy.actions.apply}
        </button>
      </div>
    </div>
  );
}
