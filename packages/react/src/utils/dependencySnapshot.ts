/** Build only watched paths; presentation never clones the entire RHF value tree per leaf. */
export function dependencySnapshot(
  paths: readonly string[],
  values: readonly unknown[],
): Record<string, unknown> {
  const result: Record<string, unknown> = Object.create(null);
  paths.forEach((path, index) => {
    const parts = path.split('.');
    let current = result;
    parts.forEach((part, depth) => {
      if (depth === parts.length - 1) current[part] = values[index];
      else {
        current[part] ??= Object.create(null);
        current = current[part] as Record<string, unknown>;
      }
    });
  });
  return result;
}
