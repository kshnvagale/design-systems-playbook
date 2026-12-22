import { Button } from '../src/components/button';

// The page check-a11y.mjs and specs/button.keyboard.json run against: the real component, one
// instance per variant and state a user can reach.
export default function Page() {
  return (
    <main style={{ display: 'flex', gap: 'var(--ds-space-gap-md)', alignItems: 'center', padding: 'var(--ds-space-inset-lg)' }}>
      <Button id="before">Cancel</Button>
      <Button id="primary">Pay now</Button>
      <Button id="disabled" disabled>Unavailable</Button>
      <Button id="after">Next</Button>
    </main>
  );
}
