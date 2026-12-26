import { expect, it, vi } from 'vitest';

const { mount, render } = vi.hoisted(() => ({ mount: vi.fn(), render: vi.fn() }));
vi.mock('react-dom/client', () => ({ createRoot: mount.mockReturnValue({ render }) }));

it('mounts the selected profile into the root and starts mount timing', async () => {
  const root = document.createElement('div');
  root.id = 'root';
  document.body.append(root);
  history.replaceState(null, '', '?profile=stress');
  await import('./main');
  expect(mount).toHaveBeenCalledWith(root);
  expect(render.mock.calls[0][0].props.profile).toBe('stress');
  expect(render.mock.calls[0][0].props.mountStart).toBeGreaterThanOrEqual(0);
  expect(performance.getEntriesByName('studio-mount-start').length).toBeGreaterThan(0);
  root.remove();
  history.replaceState(null, '', '/');
});
