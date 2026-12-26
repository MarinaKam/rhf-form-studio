import { englishBuilderMessages } from '@builder/constants/englishMessages';
import type { BuilderMessages } from '@builder/types/messages';
import { compileFormPlan, parseConfig, type FormConfig } from 'rhf-form-studio/schema';

export function parseSource(source: string): FormConfig {
  return compileFormPlan(JSON.parse(source)).config;
}

export function serializeConfig(config: FormConfig): string {
  return JSON.stringify(config, null, 2);
}

/** Return an independent configuration with an unused synthetic text-field name. */
export function appendTextField(
  config: FormConfig,
  messages: BuilderMessages = englishBuilderMessages,
): FormConfig {
  const next = parseConfig(config);
  const serialized = serializeConfig(next);
  let index = 1;
  while (serialized.includes(`"newField${index}"`)) {
    index++;
  }
  const name = `newField${index}`;
  next.nodes.push({ kind: 'field', id: name, name, type: 'text', label: messages.newField(index) });
  return next;
}

export function configurationError(
  reason: unknown,
  messages: BuilderMessages = englishBuilderMessages,
): string {
  return reason instanceof Error ? reason.message : messages.invalidConfiguration;
}
