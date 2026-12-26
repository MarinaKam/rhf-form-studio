import { act, fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import { StudioForm, useStudioForm, type Studio } from 'rhf-form-studio/react';
import { neutralRegistry } from 'rhf-form-studio/ui';
import type { FormConfig } from 'rhf-form-studio/schema';

it('projects field/container disabled dependencies and skips validation for disabled or hidden fields', async () => {
  const config: FormConfig = {
    version: 1,
    id: 'disabled',
    nodes: [
      { kind: 'field', id: 'lock', name: 'lock', label: 'Lock', type: 'checkbox' },
      {
        kind: 'field',
        id: 'direct',
        name: 'direct',
        label: 'Direct',
        type: 'text',
        required: true,
        disabledWhen: { op: 'truthy', path: 'lock' },
      },
      {
        kind: 'group',
        id: 'group',
        disabledWhen: { op: 'truthy', path: 'lock' },
        children: [
          {
            kind: 'field',
            id: 'nested',
            name: 'nested',
            label: 'Nested',
            type: 'text',
            required: true,
          },
        ],
      },
      {
        kind: 'field',
        id: 'hidden',
        name: 'hidden',
        label: 'Hidden',
        type: 'text',
        required: true,
        visibleWhen: { op: 'not', rule: { op: 'truthy', path: 'lock' } },
      },
    ],
  };
  let studio!: Studio<{ lock: boolean; direct: string; nested: string; hidden: string }>;
  function Harness() {
    studio = useStudioForm<{ lock: boolean; direct: string; nested: string; hidden: string }>({
      defaultValues: { lock: false, direct: '', nested: '', hidden: '' },
    });
    return <StudioForm config={config} studio={studio} registry={neutralRegistry} />;
  }
  render(<Harness />);
  await act(async () => expect(await studio.form.trigger()).toBe(false));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Lock' }));
  expect(screen.getByRole('textbox', { name: 'Direct' })).toBeDisabled();
  expect(screen.getByRole('textbox', { name: 'Nested' })).toBeDisabled();
  expect(screen.queryByRole('textbox', { name: 'Hidden' })).toBeNull();
  await act(async () => expect(await studio.form.trigger()).toBe(true));
  fireEvent.click(screen.getByRole('checkbox', { name: 'Lock' }));
  expect(screen.getByRole('textbox', { name: 'Direct' })).toBeEnabled();
  await act(async () => expect(await studio.form.trigger()).toBe(false));
});
