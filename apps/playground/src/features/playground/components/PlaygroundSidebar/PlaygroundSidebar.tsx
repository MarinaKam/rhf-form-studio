import { demoCopy } from '@playground/features/playground/constants/demoCopy';
import { PLAYGROUND_LABELS } from '@playground/features/playground/constants/labels';
import { profileUrl } from '@playground/features/playground/routes/profileRoutes';
import { type PlaygroundProfile } from '@playground/features/playground/types/model';
import type { PlaygroundState } from '@playground/features/playground/hooks/usePlayground';

type SidebarProps = Pick<
  PlaygroundState,
  'disabled' | 'setDisabled' | 'locale' | 'setLocale' | 'saving' | 'save'
> & { profile: PlaygroundProfile };

export function PlaygroundSidebar({
  disabled,
  setDisabled,
  locale,
  setLocale,
  saving,
  save,
  profile,
}: SidebarProps) {
  const stress = profile === 'stress';
  return (
    <aside className="panel aside">
      <h2>{demoCopy.connections}</h2>
      <p>{demoCopy.connectionsIntro}</p>
      <ul>
        <li>{demoCopy.notesTip}</li>
        <li>{demoCopy.rowsTip}</li>
        <li>{demoCopy.visibilityTip}</li>
      </ul>
      <hr />
      <h2>{demoCopy.sessionControls}</h2>
      <p>
        <label>
          <input
            type="checkbox"
            checked={disabled}
            onChange={(event) => setDisabled(event.target.checked)}
          />{' '}
          {demoCopy.disable}
        </label>
      </p>
      <label htmlFor="locale">{demoCopy.locale}</label>
      <select id="locale" value={locale} onChange={(event) => setLocale(event.target.value)}>
        {demoCopy.locales.map((option) => (
          <option key={option.id} value={option.id}>
            {option.label}
          </option>
        ))}
      </select>
      <p>{demoCopy.localeHelp}</p>
      <button type="button" disabled={saving} onClick={() => save('failure')}>
        {PLAYGROUND_LABELS.failure}
      </button>
      <p>
        <button type="button" disabled={saving} onClick={() => save('conflict')}>
          {PLAYGROUND_LABELS.conflict}
        </button>
      </p>
      <hr />
      <h2>{demoCopy.laboratory}</h2>
      <p>{demoCopy.laboratoryHelp}</p>
      <a className="profile-link" href={profileUrl(stress ? 'example' : 'stress')}>
        {demoCopy.profileLinks[stress ? 'example' : 'stress']}
      </a>
    </aside>
  );
}
