import type { FieldValues } from 'react-hook-form';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import type { FormConfig } from 'rhf-form-studio/schema';
import { StudioForm, useStudioForm, type Studio } from 'rhf-form-studio/react';
import { neutralRegistry } from 'rhf-form-studio/ui';
import { controlIds } from '@studio-react/utils/domIdentity';
afterEach(cleanup);
const fixture: FormConfig = {
  version: 1,
  id: 'document with\tspace',
  nodes: [
    {
      kind: 'field',
      id: 'field with\nspace',
      name: 'title',
      label: 'Title',
      type: 'text',
      help: 'Title help',
      required: true,
    },
    {
      kind: 'array',
      id: 'rows',
      name: 'rows',
      label: 'Rows',
      children: [
        {
          kind: 'field',
          id: 'rowLeaf',
          name: 'name',
          label: 'Row name',
          type: 'text',
          help: 'Row help',
          required: true,
        },
        {
          kind: 'array',
          id: 'nested',
          name: 'nested',
          label: 'Nested',
          children: [
            {
              kind: 'field',
              id: 'leaf',
              name: 'name',
              label: 'Nested name',
              type: 'text',
              help: 'Nested help',
              required: true,
            },
          ],
        },
      ],
    },
  ],
};
let studio: Studio;
function Harness({ config = fixture }: { config?: FormConfig }) {
  studio = useStudioForm<FieldValues>({
    defaultValues: {
      title: '',
      rows: [
        { name: '', nested: [{ name: '' }] },
        { name: '', nested: [{ name: '' }] },
      ],
    },
  });
  return <StudioForm studio={studio} config={config} registry={neutralRegistry} />;
}
function assertBindings() {
  const ids = [...document.querySelectorAll('[id]')].map((element) => element.id);
  expect(new Set(ids).size).toBe(ids.length);
  expect(ids.every((id) => !/\s|[\u0000-\u001f\u007f]/.test(id))).toBe(true);
  for (const label of document.querySelectorAll<HTMLLabelElement>('label[for]')) {
    expect(ids.filter((id) => id === label.htmlFor)).toHaveLength(1);
    expect(
      label.closest('[data-field-path]')?.contains(document.getElementById(label.htmlFor)),
    ).toBe(true);
  }
  for (const input of document.querySelectorAll('input[aria-describedby]')) {
    const expected = input.closest('[data-field-path]')!;
    const tokens = input.getAttribute('aria-describedby')!.split(/\s+/);
    for (const token of tokens) {
      expect(ids.filter((id) => id === token)).toHaveLength(1);
      expect(expected.contains(document.getElementById(token))).toBe(true);
    }
  }
}
it('keeps label/help/error bindings valid through whitespace IDs, equivalent refresh and nested mutations', async () => {
  const view = render(<Harness />);
  await act(async () => {
    await studio.form.trigger();
  });
  assertBindings();
  const initial = [...document.querySelectorAll('input')].map((input) => input.id);
  view.rerender(<Harness config={structuredClone(fixture)} />);
  expect([...document.querySelectorAll('input')].map((input) => input.id)).toEqual(initial);
  fireEvent.click(screen.getByLabelText('Move Rows 2 up'));
  assertBindings();
  fireEvent.click(screen.getByLabelText('Remove Rows 1'));
  fireEvent.click(screen.getByText('Add Rows'));
  fireEvent.click(screen.getAllByText('Add Nested')[1]);
  await act(async () => {
    await studio.form.trigger();
  });
  assertBindings();
});
it('cannot collide root IDs with observed one-level or nested row identity tuples on refresh', async () => {
  const view = render(<Harness />);
  const outer = document.querySelector('[data-row-path="rows.0"]')!.getAttribute('data-row-id');
  const inner = document
    .querySelector('[data-row-path="rows.0.nested.0"]')!
    .getAttribute('data-row-id');
  const config = structuredClone(fixture);
  config.nodes.push(
    {
      kind: 'field',
      id: `${outer}-rowLeaf`,
      name: 'attackOne',
      label: 'Root one',
      type: 'text',
      help: 'Root help',
      required: true,
    },
    {
      kind: 'field',
      id: `${outer}-${inner}-leaf`,
      name: 'attackTwo',
      label: 'Root two',
      type: 'text',
      help: 'Root help',
      required: true,
    },
  );
  view.rerender(<Harness config={config} />);
  await act(async () => {
    await studio.form.trigger();
  });
  assertBindings();
  expect(screen.getByRole('textbox', { name: 'Root one' })).toBeTruthy();
  expect(screen.getAllByRole('textbox', { name: 'Nested name' })).toHaveLength(2);
});
it('separates multiple instances with the same semantic IDs', () => {
  render(
    <>
      <Harness />
      <Harness />
    </>,
  );
  assertBindings();
  expect(screen.getAllByRole('textbox', { name: 'Title' })).toHaveLength(2);
});
it('injectively encodes generated delimiter/control/unicode tuple mutations and role suffixes', () => {
  const atoms = ['a', 'a-b', 'a b', 'a\tb', 'a\nb', '\0', '\ud800', 'é', '%5D', ']'];
  const ids = new Set<string>();
  for (const instance of atoms)
    for (const document of atoms)
      for (const node of atoms) {
        for (const rows of [[], ['a-b'], ['a', 'b']]) {
          for (const id of Object.values(controlIds(instance, [document, ...rows], node))) {
            expect(ids.has(id)).toBe(false);
            expect(id).not.toMatch(/\s|[\u0000-\u001f\u007f]/);
            ids.add(id);
          }
        }
      }
  expect(ids.size).toBe(9000);
});
