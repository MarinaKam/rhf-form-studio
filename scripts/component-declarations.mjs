import ts from 'typescript';

const pascalCase = /^[A-Z][A-Za-z0-9]*$/;

// Count component definitions, not JSX uses, registry selections or the named
// implementation inside a wrapper. PascalCase callable declarations are the
// production convention, including components which currently return null.
export function componentDeclarations(source) {
  const components = [];
  const implementations = new Set();
  const wrappers = new Set(['memo', 'forwardRef', 'lazy']);
  for (const statement of source.statements) {
    if (ts.isImportDeclaration(statement) && statement.moduleSpecifier.text === 'react') {
      const bindings = statement.importClause?.namedBindings;
      if (bindings && ts.isNamedImports(bindings))
        for (const binding of bindings.elements)
          if (wrappers.has(binding.propertyName?.text ?? binding.name.text))
            wrappers.add(binding.name.text);
    }
  }

  function unwrap(node) {
    while (
      ts.isParenthesizedExpression(node) ||
      ts.isAsExpression(node) ||
      ts.isSatisfiesExpression(node) ||
      ts.isNonNullExpression(node)
    )
      node = node.expression;
    return node;
  }

  function callable(node) {
    node = unwrap(node);
    if (ts.isArrowFunction(node) || ts.isFunctionExpression(node) || ts.isClassExpression(node))
      return node;
    if (ts.isConditionalExpression(node))
      return callable(node.whenTrue) ?? callable(node.whenFalse);
    if (
      ts.isBinaryExpression(node) &&
      [
        ts.SyntaxKind.BarBarToken,
        ts.SyntaxKind.AmpersandAmpersandToken,
        ts.SyntaxKind.QuestionQuestionToken,
      ].includes(node.operatorToken.kind)
    )
      return callable(node.left) ?? callable(node.right);
    if (ts.isCallExpression(node)) {
      const callee = node.expression;
      const name = ts.isPropertyAccessExpression(callee)
        ? callee.name.text
        : callee.getText(source);
      if (wrappers.has(name) && node.arguments.length) {
        // A wrapper around an imported or previously declared component creates
        // another component even when it has no inline implementation.
        return callable(node.arguments[0]) ?? node;
      }
      // Covers memo/forwardRef/lazy and consumer HOCs, including nested wrappers.
      for (const argument of node.arguments) {
        const implementation = callable(argument);
        if (implementation) return implementation;
      }
    }
    return undefined;
  }

  function add(name, node) {
    const first = source.getLineAndCharacterOfPosition(node.getStart()).line;
    const last = source.getLineAndCharacterOfPosition(node.end).line;
    components.push({ name, line: first + 1, lines: last - first + 1 });
  }

  function visit(node) {
    if (
      ts.isVariableDeclaration(node) &&
      ts.isIdentifier(node.name) &&
      pascalCase.test(node.name.text) &&
      node.initializer
    ) {
      const implementation = callable(node.initializer);
      if (implementation) {
        const mark = (child) => {
          if (ts.isFunctionExpression(child)) implementations.add(child);
          // Only wrapper expression branches belong to this definition. Nested
          // component declarations inside its body remain separate components.
          if (!ts.isFunctionLike(child) && !ts.isClassExpression(child))
            ts.forEachChild(child, mark);
        };
        mark(node.initializer);
        implementations.add(implementation);
        add(node.name.text, node);
      }
    }
    if (ts.isExportAssignment(node)) {
      const implementation = callable(node.expression);
      if (implementation) {
        implementations.add(implementation);
        add('default', node);
      }
    }
    if (
      (ts.isFunctionDeclaration(node) || ts.isFunctionExpression(node)) &&
      node.body &&
      !implementations.has(node) &&
      (node.modifiers?.some((modifier) => modifier.kind === ts.SyntaxKind.DefaultKeyword) ||
        (node.name ? pascalCase.test(node.name.text) : ts.isFunctionDeclaration(node)))
    )
      add(node.name?.text ?? 'default', node);
    if (
      ts.isClassDeclaration(node) &&
      node.heritageClauses?.some((clause) =>
        clause.types.some((type) =>
          /(?:^|\.)(?:PureComponent|Component)$/.test(type.expression.getText(source)),
        ),
      )
    )
      add(node.name?.text ?? 'default', node);
    ts.forEachChild(node, visit);
  }

  visit(source);
  return components;
}

export function componentFileFailures(path, components) {
  if (!path.endsWith('.tsx') || !components.length) return [];
  const failures = [];
  if (components.length > 1)
    failures.push(
      `${path}: multiple React components: ${components.map(({ name }) => name).join(', ')}`,
    );
  if (!/\/[A-Z][A-Za-z0-9]*\.tsx$/.test(path))
    failures.push(`${path}: component requires a PascalCase file`);
  return failures;
}
