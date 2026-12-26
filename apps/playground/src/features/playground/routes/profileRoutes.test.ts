import { expect, it } from 'vitest';
import { readProfile, profileUrl } from './profileRoutes';

it('round-trips both profiles and defaults unknown or missing query values', () => {
  expect(readProfile(profileUrl('stress'))).toBe('stress');
  expect(readProfile(profileUrl('example'))).toBe('example');
  expect(readProfile('?profile=unknown')).toBe('example');
  expect(readProfile('')).toBe('example');
});
