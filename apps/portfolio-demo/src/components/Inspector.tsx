import { useMemo } from 'react';
import { useFormState, type FieldValues } from 'react-hook-form';
import { buildDependencyGraph, enumerateFields, type FormConfig } from 'rhf-form-studio/schema';
import { copy } from '../data/copy';
import { Icon } from './Icon';
import type { DemoState } from '../hooks/useDemo';
import type { LiveValues } from '../hooks/useLiveValues';

function countErrors(errors: unknown): number {
  if (!errors || typeof errors !== 'object') return 0;
  if ('message' in errors && typeof (errors as { message: unknown }).message === 'string') return 1;
  return Object.values(errors).reduce<number>((total, value) => total + countErrors(value), 0);
}

const countRules = (config: FormConfig) => (JSON.stringify(config).match(/"op":/g) ?? []).length;

function Metric({
  label,
  value,
  tone,
}: {
  label: string;
  value: number;
  tone?: 'edited' | 'error';
}) {
  return (
    <div className={tone && value > 0 ? `metric metric-${tone}` : 'metric'}>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

type InspectorProps = Pick<
  DemoState,
  | 'config'
  | 'studio'
  | 'save'
  | 'saving'
  | 'readOnly'
  | 'setReadOnly'
  | 'highlight'
  | 'setHighlight'
  | 'large'
  | 'toggleLarge'
> & { live: LiveValues; edited: number };

export function Inspector({
  config,
  studio,
  live,
  edited,
  save,
  saving,
  readOnly,
  setReadOnly,
  highlight,
  setHighlight,
  large,
  toggleLarge,
}: InspectorProps) {
  const { errors } = useFormState({ control: studio.form.control });
  const values = live.values as FieldValues;
  const fields = useMemo(() => enumerateFields(config, values).length, [config, values]);
  const dependents = useMemo(
    () =>
      live.lastChanged
        ? [...(buildDependencyGraph(config, values).get(live.lastChanged) ?? [])]
        : [],
    [config, values, live.lastChanged],
  );

  return (
    <div className="inspector">
      <div className="metrics">
        <Metric label={copy.inspector.fields} value={fields} />
        <Metric label={copy.inspector.rules} value={countRules(config)} />
        <Metric label={copy.inspector.edited} value={edited} tone="edited" />
        <Metric label={copy.inspector.errors} value={countErrors(errors)} tone="error" />
      </div>
      <ul className="legend">
        <li className="legend-edited">{copy.legend.edited}</li>
        <li className="legend-error">{copy.legend.error}</li>
        <li className="legend-render">{copy.legend.render}</li>
      </ul>

      <h3>{copy.inspector.lastChange}</h3>
      {live.lastChanged ? (
        <>
          <code className="path">{live.lastChanged}</code>
          <p className="result">{copy.inspector.rerendered(live.rerendered.length, fields)}</p>
          <div className="chips">
            {live.rerendered.slice(0, 12).map((name) => (
              <code key={name}>{name}</code>
            ))}
          </div>
          <h3>{copy.inspector.dependents}</h3>
          {dependents.length ? (
            <div className="chips">
              {dependents.slice(0, 12).map((name) => (
                <code key={name}>{name}</code>
              ))}
            </div>
          ) : (
            <p className="hint">{copy.inspector.noDependents}</p>
          )}
        </>
      ) : (
        <p className="hint">{copy.inspector.none}</p>
      )}

      <h3>{copy.inspector.controls}</h3>
      <label className="switch">
        <input
          type="checkbox"
          checked={highlight}
          onChange={(event) => setHighlight(event.target.checked)}
        />
        {copy.inspector.highlight}
      </label>
      <label className="switch">
        <input
          type="checkbox"
          checked={readOnly}
          onChange={(event) => setReadOnly(event.target.checked)}
        />
        {copy.inspector.readOnly}
      </label>

      <h3>{copy.actions.scale}</h3>
      <div className="stack">
        <button type="button" onClick={toggleLarge}>
          <Icon name="rows" />
          {large ? copy.actions.loadSmall : copy.actions.loadLarge}
        </button>
      </div>

      <h3>{copy.inspector.lifecycle}</h3>
      <div className="stack">
        <button type="button" disabled={saving} onClick={() => save('failure')}>
          {copy.actions.fail}
        </button>
        <button type="button" disabled={saving} onClick={() => save('conflict')}>
          {copy.actions.conflict}
        </button>
      </div>
    </div>
  );
}
