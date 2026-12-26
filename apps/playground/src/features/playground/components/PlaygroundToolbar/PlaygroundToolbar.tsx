import { demoCopy } from '@playground/features/playground/constants/demoCopy';
import { PLAYGROUND_LABELS } from '@playground/features/playground/constants/labels';
import type { PlaygroundState } from '@playground/features/playground/hooks/usePlayground';

type ToolbarProps = Pick<PlaygroundState, 'tab' | 'setTab' | 'parentCount' | 'rerender'>;

export function PlaygroundToolbar({ tab, setTab, parentCount, rerender }: ToolbarProps) {
  return (
    <div className="toolbar">
      <button type="button" aria-pressed={tab === 'preview'} onClick={() => setTab('preview')}>
        {PLAYGROUND_LABELS.preview}
      </button>
      <button type="button" aria-pressed={tab === 'builder'} onClick={() => setTab('builder')}>
        {PLAYGROUND_LABELS.builder}
      </button>
      <span className="spacer" />
      <button type="button" onClick={rerender}>
        {PLAYGROUND_LABELS.rerender}
      </button>
      <small data-parent-renders={parentCount}>{demoCopy.parentUpdates(parentCount)}</small>
    </div>
  );
}
