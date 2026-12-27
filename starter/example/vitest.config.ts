import { defineConfig } from 'vitest/config';

// Component tests live beside the component: src/components/<id>/<id>.test.tsx. They run in jsdom,
// which has no layout and loads no stylesheet: test what the component does here, and how it looks,
// focuses and is announced with npm run a11y.
export default defineConfig({
  test: {
    environment: 'jsdom',
    globals: true, // Testing Library cleans up after each test through the global afterEach
    include: ['src/**/*.test.{ts,tsx}'],
  },
});
