import { expect, it } from 'vitest';
import ts from 'typescript';

import { presentationFailures } from './presentation-boundaries.mjs';

function failures(text) {
  const source = ts.createSourceFile(
    'Example.tsx',
    text,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  return presentationFailures('components/Example.tsx', source, [{ name: 'Example' }]);
}

it.each([
  'fetch("/api")',
  'window.fetch("/api")',
  'useWatch({ control })',
  'form.subscribe({ callback })',
  'useSelector(selectState)',
  'validateField(field, value)',
  'useQuery({ queryKey })',
  'new XMLHttpRequest()',
])('rejects behavior entry point in presentation: %s', (call) => {
  expect(failures(`function Example() { ${call}; return null; }`).join()).toContain(
    'owned hook or utility',
  );
});

it('rejects alias-based subscriptions and inline route/options definitions', () => {
  expect(
    failures(
      'import { useWatch as watch } from "react-hook-form"; function Example() { watch({}); return null; }',
    ),
  ).toHaveLength(1);
  expect(failures('function Example() { return <a href="/settings" />; }').join()).toContain(
    'centralized builder',
  );
  expect(
    failures('function Example() { return <Select options={[{ id: "one" }]} />; }').join(),
  ).toContain('typed configuration');
});

it('accepts hook coordination, pure presentation mapping and configured navigation', () => {
  expect(
    failures(
      'function Example() { const model = useExample(); const display = getControlState(model); return <a href={profileUrl(model.profile)}><Select options={display.options} /></a>; }',
    ),
  ).toEqual([]);
});
