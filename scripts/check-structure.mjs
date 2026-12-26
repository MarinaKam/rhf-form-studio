import ts from 'typescript';
import { readdir, readFile } from 'node:fs/promises';
import { basename, dirname, join, resolve, relative } from 'node:path';

import { componentDeclarations, componentFileFailures } from './component-declarations.mjs';
import { presentationFailures } from './presentation-boundaries.mjs';

const files = [];

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory() && !['dist', 'node_modules'].includes(entry.name)) await walk(path);
    else if (entry.isFile() && /\.[tj]sx?$/.test(path) && !/\.test\.[tj]sx?$/.test(path))
      files.push(path);
  }
}

for (const directory of ['packages', 'apps/playground/src', 'examples']) await walk(directory);

const components = [];
const duplicates = new Map();
const imports = new Map();
const parsedConfig = ts.parseJsonConfigFileContent(
  JSON.parse(await readFile('tsconfig.json', 'utf8')),
  ts.sys,
  process.cwd(),
);
const failures = [];

for (const path of files) {
  const text = await readFile(path, 'utf8');
  if (/\b(?:istanbul|v8|c8)\s+ignore\b/i.test(text))
    failures.push(`${path}: production coverage-ignore pragmas are forbidden`);
  const source = ts.createSourceFile(
    path,
    text,
    ts.ScriptTarget.Latest,
    true,
    path.endsWith('tsx') ? ts.ScriptKind.TSX : ts.ScriptKind.TS,
  );
  const declared = componentDeclarations(source);
  failures.push(...componentFileFailures(path, declared));
  failures.push(...presentationFailures(path, source, declared));
  if (declared.length) {
    const stem = basename(path).replace(/\.[tj]sx?$/, '');
    const siblings = await readdir(dirname(path));
    if (!siblings.some((file) => file.startsWith(`${stem}.`) && /\.test\.[tj]sx?$/.test(file)))
      failures.push(`${path}: component requires a focused colocated test`);
  }
  for (const { name, line, lines } of declared) {
    components.push({ path, name, lines });
    if (!path.includes('/components/') && !path.includes('/app/') && !path.includes('/pages/'))
      failures.push(`${path}: component outside presentation/composition owner`);
    if (lines > 150) failures.push(`${path}:${line} ${name}: ${lines} lines`);
  }
  const edges = [];
  imports.set(path, edges);
  if (/packages\/[^/]+\/src\/[^/]+$/.test(path) && !path.endsWith('/index.ts'))
    failures.push(`${path}: misplaced package root module`);
  if (/use[A-Z].*\.tsx?$/.test(path) && !path.includes('/hooks/'))
    failures.push(`${path}: hook outside its owner hooks directory`);
  if (/\/use-[^/]+/.test(path)) failures.push(`${path}: hook must use camelCase`);
  const visit = (node) => {
    if (
      (ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) &&
      node.moduleSpecifier &&
      ts.isStringLiteral(node.moduleSpecifier)
    ) {
      const specifier = node.moduleSpecifier.text;
      if (/^(\.\.\/){2,}/.test(specifier))
        failures.push(`${path}: deep relative import ${specifier}`);
      const clause = ts.isImportDeclaration(node) ? node.importClause : undefined;
      const onlyTypes =
        node.isTypeOnly ||
        clause?.isTypeOnly ||
        (clause &&
          !clause.name &&
          clause.namedBindings &&
          ts.isNamedImports(clause.namedBindings) &&
          clause.namedBindings.elements.every((item) => item.isTypeOnly));
      if (!onlyTypes) {
        const resolved = ts.resolveModuleName(
          specifier,
          resolve(path),
          parsedConfig.options,
          ts.sys,
        ).resolvedModule;
        if (resolved) edges.push(relative(process.cwd(), resolved.resolvedFileName));
      }
    }
    if (ts.isFunctionDeclaration(node) || ts.isFunctionExpression(node)) {
      if (node.body) {
        const normalized = node.body.getText(source).replace(/\s+/g, ' ');
        if (normalized.length >= 200) {
          const locations = duplicates.get(normalized) ?? [];
          locations.push(
            `${path}:${source.getLineAndCharacterOfPosition(node.getStart()).line + 1}`,
          );
          duplicates.set(normalized, locations);
        }
      }
    }
    if (ts.isJsxText(node) && /[A-Za-z\u0400-\u04ff]/.test(node.text.trim()))
      failures.push(`${path}: inline UI text ${node.text.trim()}`);
    ts.forEachChild(node, visit);
  };
  visit(source);
}

const visited = new Set();
const active = new Set();
const cycles = [];

function walkImports(path, chain = []) {
  if (active.has(path)) {
    cycles.push([...chain, path]);
    return;
  }
  if (visited.has(path) || !imports.has(path)) return;
  active.add(path);
  for (const next of imports.get(path)) walkImports(next, [...chain, path]);
  active.delete(path);
  visited.add(path);
}

for (const path of files) walkImports(path);
if (cycles.length)
  failures.push(...cycles.map((cycle) => `Runtime import cycle: ${cycle.join(' -> ')}`));
const repeatedBodies = [...duplicates.values()].filter((locations) => locations.length > 1);
console.log(
  JSON.stringify(
    {
      inspectedFiles: files.length,
      components,
      runtimeImportCycles: cycles,
      repeatedFunctionBodies: repeatedBodies,
    },
    null,
    2,
  ),
);
if (failures.length || repeatedBodies.length)
  throw new Error(
    [
      ...failures,
      ...repeatedBodies.map((items) => `Repeated function body: ${items.join(', ')}`),
    ].join('\n'),
  );
