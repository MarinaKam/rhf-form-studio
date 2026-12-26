import { Playground } from '@playground/features/playground/components/Playground/Playground';
import { type PlaygroundProfile } from '@playground/features/playground/types/model';
export function App({ profile, mountStart }: { profile: PlaygroundProfile; mountStart: number }) {
  return <Playground profile={profile} mountStart={mountStart} />;
}
