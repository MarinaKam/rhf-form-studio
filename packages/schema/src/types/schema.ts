import type { fieldTypes } from '@schema/constants/nodeKinds';
export type FieldType = (typeof fieldTypes)[keyof typeof fieldTypes];
/** JSON-only configuration. Names are dotted object paths relative to the current array row. */
export type JsonValue =
  null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };
export type Rule =
  | { op: 'eq' | 'ne' | 'gt' | 'gte' | 'lt' | 'lte' | 'in'; path: string; value: JsonValue }
  | { op: 'truthy' | 'empty'; path: string }
  | { op: 'and' | 'or'; rules: Rule[] }
  | { op: 'not'; rule: Rule };
export interface Grid {
  columns?: number;
  span?: number;
}
export interface Option {
  id: string;
  label: string;
  when?: Rule;
}
export interface BaseNode {
  id: string;
  label?: string;
  visibleWhen?: Rule;
  disabledWhen?: Rule;
  grid?: Grid;
}
export interface FieldNode extends BaseNode {
  kind: 'field';
  name: string;
  type: FieldType;
  label: string;
  component?: string;
  help?: string;
  placeholder?: string;
  readOnly?: boolean;
  options?: Option[];
  required?: boolean | Rule;
  validate?: { when: Rule; message: string }[];
}
export interface ContainerNode extends BaseNode {
  kind: 'group' | 'section' | 'grid' | 'row' | 'column';
  children: FormNode[];
}
export interface ArrayNode extends BaseNode {
  kind: 'array';
  name: string;
  children: FormNode[];
}
export type FormNode = FieldNode | ContainerNode | ArrayNode;
export interface FormConfig {
  version: 1;
  id: string;
  nodes: FormNode[];
}
export interface ConcreteField {
  node: FieldNode;
  path: string;
  rowPath: string;
  ancestors: FormNode[];
}
