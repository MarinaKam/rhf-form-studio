import { expect, it } from 'vitest';
import { findErrors } from './serverErrors';

it('lists nested errors with their current paths and ignores control references', () => {
  const ref: Record<string, unknown> = { type: 'text' };
  ref.self = ref;
  expect(findErrors(undefined, 'rows')).toEqual([]);
  expect(
    findErrors(
      [
        undefined,
        {
          type: 'server',
          message: 'Row',
          ref,
          name: { type: 'required', message: 'Required', ref, types: { required: true } },
        },
      ],
      'rows',
    ),
  ).toEqual([
    { path: 'rows.1', type: 'server', message: 'Row' },
    { path: 'rows.1.name', type: 'required', message: 'Required', types: { required: true } },
  ]);
  expect(findErrors({ type: { type: 'server', message: 'Field' } }, 'group')).toEqual([
    { path: 'group.type', type: 'server', message: 'Field' },
  ]);
});
