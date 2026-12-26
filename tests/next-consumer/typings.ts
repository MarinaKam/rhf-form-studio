import type { FormConfig, FormPlan } from 'rhf-form-studio/schema';
import type { FormAdapter, FieldComponentProps, LayoutRegistry } from 'rhf-form-studio/react';
import { neutralRegistry } from 'rhf-form-studio/ui';
import type { FormBuilderProps } from 'rhf-form-studio/builder';
export type InstalledContracts = {
  config: FormConfig;
  plan: FormPlan;
  adapter: FormAdapter<{ title: string }>;
  field: FieldComponentProps;
  layouts: LayoutRegistry;
  builder: FormBuilderProps;
  registry: typeof neutralRegistry;
};
