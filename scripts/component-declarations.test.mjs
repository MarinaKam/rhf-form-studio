import { describe, expect, it } from 'vitest';
import ts from 'typescript';

import { componentDeclarations, componentFileFailures } from './component-declarations.mjs';

function inspect(text, path = 'packages/react/src/components/Example/Example.tsx') {
  const source = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const components = componentDeclarations(source);
  return { components, failures: componentFileFailures(path, components) };
}

const definitions = [
  'function NAME() { return <div />; }',
  'const NAME = () => <div />;',
  'const NAME = function () { return null; };',
  'const NAME = memo(function NAME() { return <div />; });',
  'const NAME = React.memo(() => <div />);',
  'const NAME = memo(forwardRef((props, ref) => <div ref={ref} />));',
  'const NAME: React.FC = (() => null) satisfies React.FC;',
  'const NAME = decorate(() => <div />);',
  'const NAME = memo(Imported);',
  'const NAME = React.forwardRef(Imported);',
  'const NAME = lazy(() => import("./Deferred"));',
  'const NAME = class extends React.Component { render() { return <div />; } };',
  'const NAME = true ? (() => <span />) : (() => <div />);',
  'const NAME = fallback || (() => <span />);',
  'class NAME extends React.Component { render() { return <div />; } }',
];

describe('production component declarations', () => {
  it.each(definitions)(
    'accepts one definition without counting its wrapper twice: %s',
    (definition) => {
      const { components, failures } = inspect(definition.replaceAll('NAME', 'Example'));
      expect(components.map(({ name }) => name)).toEqual(['Example']);
      expect(failures).toEqual([]);
    },
  );

  // Cross every declaration family with every other family. This includes the
  // original memo(function) + function violation and mixed sibling mutations.
  it.each(definitions.flatMap((first) => definitions.map((second) => [first, second])))(
    'rejects mixed definitions %s / %s',
    (first, second) => {
      const { components, failures } = inspect(
        `${first.replaceAll('NAME', 'Example')}\n${second.replaceAll('NAME', 'Sibling')}`,
      );
      expect(components.map(({ name }) => name)).toEqual(['Example', 'Sibling']);
      expect(failures.join('\n')).toContain('multiple React components: Example, Sibling');
    },
  );

  it('rejects nested definitions and unnamed default functions', () => {
    expect(
      inspect('function Example() { function Nested() { return null; } return <Nested />; }')
        .components,
    ).toHaveLength(2);
    expect(
      inspect(
        'export default function() { return null; } const Sibling = () => null;',
      ).failures.join(),
    ).toContain('multiple React components');
  });

  it('accepts helpers, type declarations, registry references, context and JSX callbacks', () => {
    const { components, failures } = inspect(`
      interface Props { value: string }
      type Component = React.ComponentType<Props>;
      const Context = createContext(null);
      const Registry = Object.freeze({ field: ImportedField });
      function compute() { return 2; }
      const helper = (value) => value;
      const Example = memo(function Implementation() {
        const Renderer = Registry.field;
        return items.map(item => <Renderer key={item.id} />);
      });
    `);
    expect(components.map(({ name }) => name)).toEqual(['Example']);
    expect(failures).toEqual([]);
  });

  it('rejects anonymous default arrows and aliased wrappers as siblings', () => {
    expect(inspect('export default () => null; const Other = () => null;').components).toHaveLength(
      2,
    );
    expect(
      inspect(
        'import { memo as cache } from "react"; const Example = cache(Imported); const Other = () => null;',
      ).failures.join(),
    ).toContain('multiple React components');
  });

  it('counts lower-case named default components', () => {
    expect(
      inspect(
        'const Example = () => null; export default function sibling() { return <span />; }',
      ).failures.join(),
    ).toContain('multiple React components');
  });

  it('rejects non-PascalCase production filenames', () => {
    expect(
      inspect('const Example = () => null;', 'components/example.tsx').failures.join(),
    ).toContain('PascalCase file');
  });
});
