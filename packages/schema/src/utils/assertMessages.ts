import type { StudioMessages } from '@schema/types/messages';
import { englishMessages } from '@schema/constants/englishMessages';
import { validationCodes } from '@schema/constants/validationCodes';
/** Reject partial adapters rather than silently mixing languages. */
export function assertMessages(messages: StudioMessages): void {
  for (const key of Object.keys(englishMessages) as (keyof StudioMessages)[]) {
    if (key === 'validation') continue;
    if (typeof messages?.[key] !== typeof englishMessages[key])
      throw new Error(`Missing message: ${key}`);
  }
  for (const key of Object.values(validationCodes))
    if (typeof messages?.validation?.[key] !== 'string' || !messages.validation[key])
      throw new Error(`Missing validation message: ${key}`);
}
