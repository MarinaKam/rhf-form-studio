/** Resolve only explicit registrations; inherited object properties are never components. */
export function resolveRenderer<T>(
  registry: Readonly<Record<string, T>>,
  key: string,
  kind = 'component',
): T {
  if (!Object.hasOwn(registry, key) || !registry[key]) throw new Error(`Missing ${kind}: ${key}`);
  return registry[key];
}
