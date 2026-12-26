import type { MultipleFieldErrors } from 'react-hook-form';

/** One reported error in RHF's nested error tree. */
interface FoundError {
  path: string;
  type: string;
  message?: string;
  types?: MultipleFieldErrors;
}

const serverErrorMark = 'studioServerError';
/** The mark tells these errors from ones an application reports itself, also after a row move. */
export const createServerError = (message: string) => ({
  type: 'server',
  message,
  types: { [serverErrorMark]: true },
});
export const isServerError = ({ types }: FoundError) => types?.[serverErrorMark] === true;

/** Row moves relocate RHF errors, so read their current paths instead of trusting the original path. */
export function findErrors(node: unknown, path: string): FoundError[] {
  if (!node || typeof node !== 'object') return [];
  const { type, message, types } = node as Record<string, unknown>;
  // An error owns these keys; on a plain group they are field names.
  const isError = typeof type === 'string';
  const own = isError ? [{ path, type, message, types } as FoundError] : [];
  return [
    ...own,
    ...Object.entries(node)
      .filter(([key]) => !isError || !['type', 'message', 'ref', 'types'].includes(key))
      .flatMap(([key, child]) => findErrors(child, `${path}.${key}`)),
  ];
}
