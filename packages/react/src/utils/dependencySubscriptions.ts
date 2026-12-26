import type { FieldValues, UseFormReturn } from 'react-hook-form';
type Listener = (values: FieldValues) => void;
interface Source {
  paths: Map<string, Set<Listener>>;
  listeners: Set<Listener>;
  stop(): void;
}
const sources = new WeakMap<UseFormReturn<FieldValues>, Source>();
/** One RHF notification source per form; values are forwarded, never retained or written. */
export function subscribeDependencies(
  form: UseFormReturn<FieldValues>,
  names: readonly string[],
  listener: Listener,
) {
  if (!names.length) return () => {};
  let source = sources.get(form);
  if (!source) {
    const paths = new Map<string, Set<Listener>>();
    const listeners = new Set<Listener>();
    const stop = form.subscribe({
      formState: { values: true },
      callback: ({ name, values }) => {
        const targets = name ? new Set<Listener>() : listeners;
        if (name)
          paths.forEach((subscribers, path) => {
            if (path === name || path.startsWith(`${name}.`) || name.startsWith(`${path}.`))
              subscribers.forEach((subscriber) => targets.add(subscriber));
          });
        [...targets].forEach((notify) => {
          if (listeners.has(notify)) notify(values);
        });
      },
    });
    source = { paths, listeners, stop };
    sources.set(form, source);
  }
  const owned = source;
  owned.listeners.add(listener);
  names.forEach((name) => {
    const listeners = owned.paths.get(name) ?? new Set<Listener>();
    listeners.add(listener);
    owned.paths.set(name, listeners);
  });
  let active = true;
  return () => {
    if (!active) return;
    active = false;
    owned.listeners.delete(listener);
    names.forEach((name) => {
      const listeners = owned.paths.get(name);
      listeners?.delete(listener);
      if (!listeners?.size) owned.paths.delete(name);
    });
    if (!owned.listeners.size) {
      owned.stop();
      sources.delete(form);
    }
  };
}
