import { useState } from 'react';
import type { FieldValues, UseFormReturn } from 'react-hook-form';
import { StudioForm } from 'rhf-form-studio/react';
import { copy } from '../data/copy';
import { Toast } from './Toast';
import { Icon } from './Icon';
import { ViewSwitch, type View } from './ViewSwitch';
import { useDemo } from '../hooks/useDemo';
import { useEditedMarkers } from '../hooks/useEditedMarkers';
import { useLiveValues } from '../hooks/useLiveValues';
import { ConfigEditor } from './ConfigEditor';
import { demoRegistry } from './DemoField';
import { demoLayouts } from './DemoLayouts';
import { Inspector } from './Inspector';
import { SectionNav } from './SectionNav';

type Tab = keyof typeof copy.tabs;

export function DemoApp({ onView }: { onView: (view: View) => void }) {
  const demo = useDemo();
  const { studio, config } = demo;
  const form = studio.form as unknown as UseFormReturn<FieldValues>;
  const live = useLiveValues(form);
  const edited = useEditedMarkers(studio, form, demo.stamp);
  const [tab, setTab] = useState<Tab>('inspector');

  async function validate() {
    if (await form.trigger()) demo.submitted();
    else demo.invalid();
  }

  return (
    <div className={`shell tab-${tab}${demo.highlight ? ' show-renders' : ''}`}>
      <header className="topbar">
        <div className="title">
          <span className="mark" aria-hidden="true" />
          <div>
            <strong>{copy.product}</strong>
            <span className="mono" title={copy.record}>
              {copy.record}
            </span>
          </div>
          <span className="tag">{copy.synthetic}</span>
        </div>
        <ViewSwitch current="studio" onChange={onView} />
        <span className="spacer" />
        <div className="actions">
          <button type="button" disabled={demo.saving} onClick={() => demo.save('success')}>
            <Icon name="save" />
            {copy.actions.draft}
          </button>
          <button type="button" className="primary" onClick={validate}>
            <Icon name="check" />
            {copy.actions.submit}
          </button>
        </div>
      </header>

      <SectionNav config={config} values={live.values} />

      <main className="form">
        <StudioForm
          studio={studio}
          config={config}
          registry={demoRegistry}
          layouts={demoLayouts}
          readOnly={demo.readOnly}
        />
      </main>

      <aside className="side">
        <div className="tabs" role="tablist" aria-label="Side panel">
          {(Object.keys(copy.tabs) as Tab[]).map((key) => (
            <button
              key={key}
              type="button"
              role="tab"
              id={`side-tab-${key}`}
              aria-controls="side-panel"
              aria-selected={tab === key}
              onClick={() => setTab(key)}
            >
              {copy.tabs[key]}
            </button>
          ))}
        </div>
        <div
          id="side-panel"
          role="tabpanel"
          aria-labelledby={`side-tab-${tab}`}
          className="side-panel"
        >
          {tab === 'inspector' ? (
            <Inspector {...demo} live={live} edited={edited} />
          ) : (
            <ConfigEditor config={config} onApply={demo.applyConfig} />
          )}
        </div>
      </aside>
      <Toast message={demo.status} nonce={demo.statusId} />
    </div>
  );
}
