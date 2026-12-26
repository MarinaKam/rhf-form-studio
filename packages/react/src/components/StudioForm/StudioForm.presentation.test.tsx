import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { StudioForm, useStudioForm, type FieldComponentProps } from 'rhf-form-studio/react';
import { NeutralField } from 'rhf-form-studio/ui';
import { englishMessages, type FormConfig } from 'rhf-form-studio/schema';
afterEach(cleanup);
it('keeps unchanged presentation stable across acknowledgements without hiding meaningful changes', async () => {
  const counts: Record<string, number> = {};
  let studio!: ReturnType<typeof useStudioForm<{ title: string; other: string }>>;
  function Control(props: FieldComponentProps) {
    counts[props.binding.name] = (counts[props.binding.name] ?? 0) + 1;
    return <NeutralField {...props} />;
  }
  const registry = { text: Control };
  const config: FormConfig = {
    version: 1,
    id: 'presentation',
    nodes: [
      { kind: 'field', id: 'title', name: 'title', label: 'Title', type: 'text', required: true },
      { kind: 'field', id: 'other', name: 'other', label: 'Other', type: 'text' },
    ],
  };
  function Harness({ readOnly = false, label = 'Title', locale = 'en' }) {
    studio = useStudioForm({ defaultValues: { title: 'Initial', other: 'Other' } });
    return (
      <StudioForm
        studio={studio}
        registry={registry}
        readOnly={readOnly}
        locale={locale}
        messages={englishMessages}
        config={{
          ...config,
          nodes: config.nodes.map((node, i) => (i === 0 ? { ...node, label } : node)),
        }}
      />
    );
  }
  const view = render(<Harness />);
  await act(async () => {});
  const token = studio.beginSave();
  await act(async () => {
    fireEvent.change(screen.getByRole('textbox', { name: 'Title' }), {
      target: { value: 'New edit' },
    });
  });
  await act(async () => studio.applyServerErrors([{ path: 'title', message: 'Server error' }]));
  await waitFor(() => expect(screen.getByRole('alert')).toHaveTextContent('Server error'));
  const before = { ...counts };
  await act(async () => {
    expect(studio.acknowledgeSave(token)).toBe('saved');
  });
  expect(counts).toEqual(before);
  expect(screen.getByRole('textbox', { name: 'Title' })).toHaveValue('New edit');
  expect(screen.getByRole('alert')).toHaveTextContent('Server error');
  expect(studio.baseline().title).toBe('Initial');
  expect(studio.form.getValues('title')).toBe('New edit');
  expect(studio.isDirty()).toBe(true);
  view.rerender(<Harness readOnly label="Renamed" locale="fr" />);
  expect(screen.getByRole('textbox', { name: 'Renamed' })).toHaveAttribute('readonly');
  expect(counts.title).toBeGreaterThan(before.title);
  await act(async () => studio.resetDocument({ title: 'Reset', other: 'Replacement' }));
  expect(screen.getByRole('textbox', { name: 'Renamed' })).toHaveValue('Reset');
  expect(screen.getByRole('textbox', { name: 'Other' })).toHaveValue('Replacement');
  expect(screen.queryByRole('alert')).toBeNull();
});

it('resubscribes dependency projections across static, changed dependency and static configurations', async () => {
  let studio!: ReturnType<typeof useStudioForm<{ a: boolean; b: boolean; value: string }>>;
  const registry = { text: NeutralField, checkbox: NeutralField };
  function Harness({ dependency }: { dependency?: 'a' | 'b' }) {
    studio = useStudioForm<{ a: boolean; b: boolean; value: string }>({
      defaultValues: { a: true, b: false, value: 'Retained' },
    });
    return (
      <StudioForm
        studio={studio}
        registry={registry}
        config={{
          version: 1,
          id: 'switch',
          nodes: [
            { kind: 'field', id: 'a', name: 'a', type: 'checkbox', label: 'A' },
            { kind: 'field', id: 'b', name: 'b', type: 'checkbox', label: 'B' },
            {
              kind: 'field',
              id: 'value',
              name: 'value',
              type: 'text',
              label: 'Dependent',
              ...(dependency ? { visibleWhen: { op: 'truthy' as const, path: dependency } } : {}),
            },
          ],
        }}
      />
    );
  }
  const view = render(<Harness />);
  const originalId = screen.getByRole('textbox', { name: 'Dependent' }).id;
  view.rerender(<Harness dependency="a" />);
  expect(screen.getByRole('textbox', { name: 'Dependent' }).id).toBe(originalId);
  await act(async () => studio.form.setValue('a', false));
  expect(screen.queryByRole('textbox', { name: 'Dependent' })).toBeNull();
  view.rerender(<Harness dependency="b" />);
  await act(async () => studio.form.setValue('a', true));
  expect(screen.queryByRole('textbox', { name: 'Dependent' })).toBeNull();
  await act(async () => studio.form.setValue('b', true));
  expect(screen.getByRole('textbox', { name: 'Dependent' })).toHaveValue('Retained');
  expect(screen.getByRole('textbox', { name: 'Dependent' }).id).toBe(originalId);
  view.rerender(<Harness />);
  await act(async () => studio.form.setValue('b', false));
  expect(screen.getByRole('textbox', { name: 'Dependent' })).toHaveValue('Retained');
});

it('isolates form notification ownership and resynchronizes dependencies after the last consumer reconnects', async () => {
  const studios: Record<string, ReturnType<typeof useStudioForm>> = {};
  const registry = { text: NeutralField, checkbox: NeutralField };
  function Harness({ id, show = true }: { id: string; show?: boolean }) {
    const studio = useStudioForm({ defaultValues: {} });
    studios[id] = studio;
    return (
      <StudioForm
        studio={studio}
        registry={registry}
        config={{
          version: 1,
          id,
          nodes: [
            {
              kind: 'field',
              id: 'enabled',
              name: 'enabled',
              label: `${id} toggle`,
              type: 'checkbox',
            },
            ...(show
              ? [
                  {
                    kind: 'field' as const,
                    id: 'value',
                    name: 'value',
                    type: 'text' as const,
                    label: `${id} detail`,
                    visibleWhen: { op: 'truthy' as const, path: 'enabled' },
                  },
                ]
              : []),
          ],
        }}
      />
    );
  }
  function Pair({ show = true }) {
    return (
      <>
        <Harness id="First" show={show} />
        <Harness id="Second" />
      </>
    );
  }
  const view = render(<Pair />);
  await act(async () => studios.First.form.setValue('enabled', true));
  expect(screen.getByRole('textbox', { name: 'First detail' })).toBeTruthy();
  expect(screen.queryByRole('textbox', { name: 'Second detail' })).toBeNull();
  view.rerender(<Pair show={false} />);
  await act(async () => {
    studios.First.form.setValue('enabled', false);
    studios.Second.form.setValue('enabled', true);
  });
  expect(screen.getByRole('textbox', { name: 'Second detail' })).toBeTruthy();
  view.rerender(<Pair />);
  expect(screen.queryByRole('textbox', { name: 'First detail' })).toBeNull();
  await act(async () => studios.First.form.setValue('enabled', true));
  expect(screen.getByRole('textbox', { name: 'First detail' })).toBeTruthy();
  expect(screen.getByRole('textbox', { name: 'Second detail' })).toBeTruthy();
});
