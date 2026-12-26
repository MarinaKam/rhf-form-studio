export const forbidden = new Set(['__proto__', 'prototype', 'constructor']);
export function assertSafePath(path: string): void {
  if (
    !path ||
    path.length > 500 ||
    !path
      .split('.')
      .every((p) => /^(?:[A-Za-z_][A-Za-z0-9_]*|0|[1-9][0-9]*)$/.test(p) && !forbidden.has(p))
  )
    throw new Error(`Unsafe path: ${path}`);
}
export function resolvePath(path: string, rowPath = ''): string {
  const root = path.startsWith('$root.');
  const plain = root ? path.slice(6) : path;
  assertSafePath(plain);
  return root || !rowPath ? plain : `${rowPath}.${plain}`;
}
export function getValue(values: unknown, path: string): unknown {
  assertSafePath(path);
  return path
    .split('.')
    .reduce<unknown>(
      (v, key) =>
        v !== null && typeof v === 'object' && Object.hasOwn(v, key)
          ? (v as Record<string, unknown>)[key]
          : undefined,
      values,
    );
}
