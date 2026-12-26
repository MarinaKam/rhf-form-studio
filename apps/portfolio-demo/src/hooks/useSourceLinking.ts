import { useEffect } from 'react';

const ACTIVE = 'is-active';

function centerIn(pane: Element, target: HTMLElement) {
  // On narrow screens the panes stack and stop scrolling on their own, so the
  // page has to move instead.
  if (pane.scrollHeight <= pane.clientHeight + 1) {
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
    return;
  }
  // Scroll the pane itself. scrollIntoView would also scroll the host page
  // when this demo runs inside an iframe.
  const top =
    target.getBoundingClientRect().top - pane.getBoundingClientRect().top + pane.scrollTop;
  pane.scrollTo({ top: top - pane.clientHeight / 2 + target.offsetHeight / 2, behavior: 'smooth' });
}

function activate(path: string, scroll: 'document' | 'form') {
  document.querySelectorAll(`.${ACTIVE}`).forEach((node) => node.classList.remove(ACTIVE));
  const mark = document.querySelector<HTMLElement>(`[data-source="${path}"]`);
  const cell = document.querySelector<HTMLElement>(`[data-field="${path}"]`);
  mark?.classList.add(ACTIVE);
  cell?.classList.add(ACTIVE);
  const documentPane = document.querySelector('.doc-pane');
  const formPane = document.querySelector('.review-form');
  if (scroll === 'document' && mark && documentPane) centerIn(documentPane, mark);
  if (scroll === 'form' && cell && formPane) centerIn(formPane, cell);
}

// Two-way link between a field and the passage its value came from. It works
// on the DOM so selecting a field never re-renders the form.
export function useSourceLinking() {
  useEffect(() => {
    const onFocus = (event: FocusEvent) => {
      const cell = (event.target as HTMLElement).closest<HTMLElement>('[data-field]');
      if (cell?.dataset.field) activate(cell.dataset.field, 'document');
    };
    const onClick = (event: MouseEvent) => {
      const mark = (event.target as HTMLElement).closest<HTMLElement>('[data-source]');
      const path = mark?.dataset.source;
      if (!path) return;
      activate(path, 'form');
      document
        .querySelector<HTMLElement>(`[data-field="${path}"] input, [data-field="${path}"] select`)
        ?.focus({ preventScroll: true });
    };
    document.addEventListener('focusin', onFocus);
    document.addEventListener('click', onClick);
    return () => {
      document.removeEventListener('focusin', onFocus);
      document.removeEventListener('click', onClick);
    };
  }, []);
}
