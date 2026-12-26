import type { FieldValues } from 'react-hook-form';
import { evaluateRule, type FormConfig } from 'rhf-form-studio/schema';
import { copy } from '../data/copy';

function scrollTo(id: string, arrayName?: string) {
  const selector = arrayName ? `[data-array-path="${arrayName}"]` : `#section-${id}`;
  const target = document.querySelector<HTMLElement>(selector);
  const pane = document.querySelector('.form');
  if (!target || !pane) return;
  // Scroll the pane itself: scrollIntoView would also move the host page
  // when the demo runs inside an iframe.
  const top =
    target.getBoundingClientRect().top - pane.getBoundingClientRect().top + pane.scrollTop;
  pane.scrollTo({ top: top - 12, behavior: 'smooth' });
}

export function SectionNav({ config, values }: { config: FormConfig; values: FieldValues }) {
  return (
    <nav className="nav" aria-label={copy.nav.title}>
      <div className="eyebrow">{copy.nav.title}</div>
      {config.nodes.map((node) => {
        const hidden = node.visibleWhen ? !evaluateRule(node.visibleWhen, values) : false;
        const rows =
          node.kind === 'array' ? (values[node.name] as unknown[] | undefined) : undefined;
        return (
          <button
            key={node.id}
            type="button"
            className={hidden ? 'nav-item is-hidden' : 'nav-item'}
            disabled={hidden}
            onClick={() => scrollTo(node.id, node.kind === 'array' ? node.name : undefined)}
          >
            <span>{node.label ?? node.id}</span>
            {hidden && <small>{copy.nav.hidden}</small>}
            {rows && <small>{rows.length}</small>}
          </button>
        );
      })}
    </nav>
  );
}
