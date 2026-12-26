import type { PlaygroundProfile } from '@playground/features/playground/types/model';
export function readProfile(search: string): PlaygroundProfile {
  return new URLSearchParams(search).get('profile') === 'stress' ? 'stress' : 'example';
}

export function profileUrl(profile: PlaygroundProfile): string {
  const params = new URLSearchParams();
  if (profile === 'stress') {
    params.set('profile', profile);
  }
  return `?${params.toString()}`;
}
