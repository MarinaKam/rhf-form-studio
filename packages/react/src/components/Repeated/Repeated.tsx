import type { RecursiveNodeProps } from '@studio-react/types/tree';
import { Row } from '@studio-react/components/Row/Row';
import { useRepeatedRows } from '@studio-react/hooks/useRepeatedRows';

export function Repeated(props: RecursiveNodeProps) {
  const { node, identity, Tree } = props;
  const { name, messages, fields, hidden, disabled, readOnly, appendRow, removeRow, moveUp } =
    useRepeatedRows(props);

  return (
    <fieldset
      hidden={hidden}
      disabled={disabled}
      data-array-path={name}
      style={{ gridColumn: `span ${props.plan.layout.span}` }}
    >
      <legend>{node.label}</legend>
      {fields.map((row, index) => (
        <Row
          key={row.id}
          Tree={Tree}
          id={row.id}
          path={`${name}.${index}`}
          columns={props.plan.layout.columns}
          nodes={props.plan.children}
          identity={identity}
          hidden={hidden}
          disabled={disabled}
        >
          <button
            type="button"
            disabled={readOnly || disabled}
            onClick={() => removeRow(index)}
            aria-label={messages.removeRow(node.label ?? node.id, index + 1)}
          >
            {messages.remove}
          </button>
          <button
            type="button"
            disabled={readOnly || disabled || index === 0}
            onClick={() => moveUp(index)}
            aria-label={messages.moveRowUp(node.label ?? node.id, index + 1)}
          >
            {messages.moveUp}
          </button>
        </Row>
      ))}
      <button type="button" disabled={readOnly || disabled} onClick={appendRow}>
        {messages.add(node.label ?? node.id)}
      </button>
    </fieldset>
  );
}
