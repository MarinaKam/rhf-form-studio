// Render counters live outside React on purpose: reading them must not cause
// the renders they measure.
export const renderCounts: Record<string, number> = {};

export function snapshotCounts(): Record<string, number> {
  return { ...renderCounts };
}

export function changedSince(before: Record<string, number>): string[] {
  return Object.keys(renderCounts).filter((name) => renderCounts[name] !== before[name]);
}
