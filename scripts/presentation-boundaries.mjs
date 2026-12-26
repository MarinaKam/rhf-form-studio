import ts from 'typescript';

// Presentation delegates subscriptions, requests and domain validation to hooks
// or pure utilities. These are architectural entry points, not a proof that all
// possible business logic can be recognized statically.
const behaviorCalls = new Set([
  'fetch',
  'XMLHttpRequest',
  'useWatch',
  'useFormState',
  'useController',
  'useFieldArray',
  'useSelector',
  'useQuery',
  'useMutation',
  'subscribe',
  'validateField',
  'compileFormPlan',
  'parseConfig',
]);

export function presentationFailures(path, source, components) {
  if (!components.length) return [];
  const failures = [];
  const aliases = new Map();
  for (const statement of source.statements) {
    if (!ts.isImportDeclaration(statement)) continue;
    const bindings = statement.importClause?.namedBindings;
    if (bindings && ts.isNamedImports(bindings))
      for (const binding of bindings.elements)
        aliases.set(binding.name.text, binding.propertyName?.text ?? binding.name.text);
  }

  function visit(node) {
    if (ts.isCallExpression(node) || ts.isNewExpression(node)) {
      const expression = node.expression;
      const name = ts.isPropertyAccessExpression(expression)
        ? expression.name.text
        : expression.getText(source);
      if (behaviorCalls.has(aliases.get(name) ?? name))
        failures.push(`${path}: move ${name} behavior to an owned hook or utility`);
    }
    if (ts.isJsxAttribute(node) && node.initializer) {
      const name = node.name.getText(source);
      if (['href', 'action', 'to'].includes(name) && ts.isStringLiteral(node.initializer))
        failures.push(`${path}: route ${name} must use a centralized builder`);
      if (
        name === 'options' &&
        ts.isJsxExpression(node.initializer) &&
        node.initializer.expression &&
        ts.isArrayLiteralExpression(node.initializer.expression)
      )
        failures.push(`${path}: options must come from typed configuration`);
    }
    ts.forEachChild(node, visit);
  }
  visit(source);
  return failures;
}
