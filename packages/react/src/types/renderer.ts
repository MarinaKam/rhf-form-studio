import type { ComponentType, ReactNode, Ref } from 'react';
import type { FieldValues, UseFormReturn } from 'react-hook-form';
import type {
  FieldNode,
  FormConfig,
  FormNode,
  ContainerNode,
  NodePlan,
  Option,
  StudioMessages,
} from 'rhf-form-studio/schema';
import type { Studio } from '@studio-react/types/studio';

export interface FieldBinding {
  name: string;
  value: unknown;
  onChange(value: unknown): void;
  onBlur(): void;
  ref: Ref<HTMLElement>;
  id: string;
  'aria-describedby'?: string;
  'aria-invalid': boolean;
  required: boolean;
  disabled: boolean;
  readOnly: boolean;
}
export interface FieldComponentProps {
  field: FieldNode;
  binding: FieldBinding;
  id: string;
  errorId: string;
  helpId: string;
  error?: string;
  options: readonly Option[];
  locale: string;
  messages: StudioMessages;
  disabled: boolean;
  readOnly: boolean;
  required: boolean;
}
export type ComponentRegistry = Readonly<Record<string, ComponentType<FieldComponentProps>>>;
export interface LayoutComponentProps {
  plan: NodePlan;
  hidden: boolean;
  disabled: boolean;
  children: ReactNode;
}
export type LayoutRegistry = Readonly<
  Record<ContainerNode['kind'], ComponentType<LayoutComponentProps>>
>;
export interface StudioFormProps<T extends FieldValues = FieldValues> {
  studio: Studio<T>;
  config: FormConfig;
  registry: ComponentRegistry;
  layouts?: LayoutRegistry;
  locale?: string;
  messages?: StudioMessages;
  disabled?: boolean;
  readOnly?: boolean;
  onSubmit?: (values: T) => void | Promise<void>;
  children?: ReactNode;
  className?: string;
}
export interface Runtime {
  form: UseFormReturn<FieldValues>;
  rows: Map<string, string>;
  registry: ComponentRegistry;
  layouts: LayoutRegistry;
  locale: string;
  messages: StudioMessages;
  disabled: boolean;
  readOnly: boolean;
  instance: string;
}
export interface NodeProps {
  node: FormNode;
  plan: NodePlan;
  rowPath: string;
  identity: readonly string[];
  hidden: boolean;
  disabled: boolean;
}
