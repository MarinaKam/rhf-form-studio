/** JSON preserves tuple boundaries; URI encoding removes all whitespace and control characters.
 * Every base ends in encoded ']', so fixed help/error suffixes cannot alias a control base.
 * Semantic config IDs, row IDs and field paths are not modified.
 */
export function controlIds(instance: string, identity: readonly string[], node: string) {
  const id = `studio-${encodeURIComponent(JSON.stringify([instance, identity, node]))}`;
  return { id, helpId: `${id}-help`, errorId: `${id}-error` };
}
