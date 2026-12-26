import type { ComponentRegistry } from 'rhf-form-studio/react';
import { fieldTypes } from 'rhf-form-studio/schema';
import { InstrumentedField } from '@playground/features/playground/components/InstrumentedField/InstrumentedField';
// Shared for the whole mount: parent updates must not change component identity.
export const playgroundRegistry: ComponentRegistry = Object.freeze(
  Object.fromEntries(Object.values(fieldTypes).map((type) => [type, InstrumentedField])),
);
