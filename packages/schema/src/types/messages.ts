import type { validationCodes } from '@schema/constants/validationCodes';
export type ValidationCode = (typeof validationCodes)[keyof typeof validationCodes];
export interface StudioMessages {
  validation: Readonly<Record<ValidationCode, string>>;
  choose: string;
  unavailable(id: string): string;
  add(label: string): string;
  remove: string;
  removeRow(label: string, position: number): string;
  moveUp: string;
  moveRowUp(label: string, position: number): string;
}
