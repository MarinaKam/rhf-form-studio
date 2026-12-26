import { compileFormPlan } from 'rhf-form-studio/schema';
import { fixture, copy } from './fixture';
import { Client } from './client';
export default function Page() {
  const plan = compileFormPlan(fixture);
  return (
    <main>
      <h1>{copy.title}</h1>
      <p data-testid="server-plan">{plan.config.id}</p>
      <Client config={plan.config} />
    </main>
  );
}
