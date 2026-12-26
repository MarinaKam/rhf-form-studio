import { demoCopy } from '@playground/features/playground/constants/demoCopy';
import { FormBuilder } from 'rhf-form-studio/builder';
import type { FormConfig } from 'rhf-form-studio/schema';
import { type PlaygroundProfile } from '@playground/features/playground/types/model';
import { usePlayground } from '@playground/features/playground/hooks/usePlayground';
import { PlaygroundToolbar } from '@playground/features/playground/components/PlaygroundToolbar/PlaygroundToolbar';
import { PlaygroundSidebar } from '@playground/features/playground/components/PlaygroundSidebar/PlaygroundSidebar';
import { FormPreview } from '@playground/features/playground/components/FormPreview/FormPreview';

export function Playground({
  profile,
  mountStart,
}: {
  profile: PlaygroundProfile;
  mountStart: number;
}) {
  const {
    config,
    setConfig,
    tab,
    setTab,
    parentCount,
    rerender,
    disabled,
    readOnly,
    setDisabled,
    locale,
    setLocale,
    status,
    snapshot,
    saving,
    studio,
    draft,
    save,
    submit,
  } = usePlayground(profile, mountStart);
  const stress = profile === 'stress';
  function preview(previewConfig: FormConfig) {
    return (
      <FormPreview
        config={previewConfig}
        studio={studio}
        disabled={disabled}
        readOnly={readOnly}
        locale={locale}
        saving={saving}
        draft={draft}
        save={save}
        submit={submit}
      />
    );
  }
  return (
    <>
      <header>
        <div className="brand">
          <span>{demoCopy.brandMark}</span>
          {demoCopy.brand}
        </div>
        <span className="badge">{demoCopy.badge}</span>
      </header>
      <main>
        <div className="eyebrow">
          {demoCopy.eyebrow} {demoCopy.profiles[stress ? 'stress' : 'example']}
        </div>
        <h1>{demoCopy.heading}</h1>
        <p className="intro">{demoCopy.intro}</p>
        <PlaygroundToolbar
          tab={tab}
          setTab={setTab}
          parentCount={parentCount}
          rerender={rerender}
        />
        <div className="workspace">
          <div className="panel">
            <div className="panel-title">
              <span>{demoCopy.panels[tab]}</span>
              <span>{demoCopy.profileBadges[stress ? 'stress' : 'example']}</span>
            </div>
            <div className="form-area">
              {tab === 'preview' ? (
                preview(config)
              ) : (
                <FormBuilder config={config} onChange={setConfig} renderPreview={preview} />
              )}
              <p className="status" role="status">
                {status}
              </p>
              {snapshot !== null && (
                <details open>
                  <summary>{demoCopy.captured}</summary>
                  <pre>{JSON.stringify(snapshot, null, 2)}</pre>
                </details>
              )}
            </div>
          </div>
          <PlaygroundSidebar
            profile={profile}
            disabled={disabled}
            setDisabled={setDisabled}
            locale={locale}
            setLocale={setLocale}
            saving={saving}
            save={save}
          />
        </div>
        <p className="footer">{demoCopy.footer}</p>
      </main>
    </>
  );
}
