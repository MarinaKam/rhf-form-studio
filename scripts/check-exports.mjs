import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const manifest = JSON.parse(await readFile(new URL('../package.json', import.meta.url)));
assert.equal(manifest.name, 'rhf-form-studio');
assert.equal(manifest.private, true, 'Library must remain private');
const publicExports = {
  schema: [
    'ancestorRuleContexts',
    'assertMessages',
    'assertSafePath',
    'availableOptions',
    'bindPlanPath',
    'buildDependencyGraph',
    'compileFormPlan',
    'englishMessages',
    'enumerateFields',
    'evaluateRule',
    'fieldDependencies',
    'fieldTypes',
    'getValue',
    'nodeKinds',
    'parseConfig',
    'resolvePath',
    'ruleDependencies',
    'validateField',
    'validationCodes',
  ],
  react: ['StudioForm', 'defaultLayouts', 'lifecycleStates', 'resolveRenderer', 'useStudioForm'],
  ui: ['NeutralField', 'neutralRegistry'],
  builder: ['FormBuilder', 'englishBuilderMessages'],
};
for (const name of ['schema', 'react', 'ui', 'builder']) {
  const entry = manifest.exports[`./${name}`];
  assert.ok(entry, `Missing ${name} subpath`);
  const module = await import(`rhf-form-studio/${name}`);
  assert.deepEqual(
    Object.keys(module).sort(),
    publicExports[name].sort(),
    `${name} public exports changed`,
  );
  await readFile(new URL(`../${entry.types}`, import.meta.url));
}
console.log('All four subpath imports and declarations resolve from the built library.');

const graph = JSON.parse(await readFile(new URL('../dist/metafile-esm.json', import.meta.url)));
function closure(entry, seen = new Set()) {
  if (seen.has(entry)) return [];
  seen.add(entry);
  const output = graph.outputs[entry];
  assert.ok(output, `Missing bundled output: ${entry}`);
  return [
    output,
    ...output.imports.filter((item) => !item.external).flatMap((item) => closure(item.path, seen)),
  ];
}
for (const name of ['schema', 'react']) {
  const outputs = closure(`dist/${name}.js`);
  const inputs = outputs.flatMap((output) => Object.keys(output.inputs));
  assert.ok(
    !inputs.some((input) => /packages\/(builder|ui)\/|apps\//.test(input)),
    `${name} pulls optional UI, builder or playground`,
  );
  if (name === 'schema') {
    assert.ok(
      !inputs.some((input) => input.startsWith('packages/react/')),
      'Schema pulls renderer',
    );
    assert.ok(
      !outputs.some((output) => output.imports.some((item) => item.external)),
      'Schema must have no external runtime dependency',
    );
  }
  console.log(
    `${name}: ${outputs.reduce((total, output) => total + output.bytes, 0)} built bytes; dependency boundary verified`,
  );
}
