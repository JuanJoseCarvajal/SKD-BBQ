import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

// ArkansDS packages are consumed as TypeScript source from the pinned submodule (vendor/arkansds).
// `dedupe` makes the DS and the app share one copy of React, React Aria and the icon set, so context
// (for example React Aria's RouterProvider) works across the package boundary.
export default defineConfig({
  plugins: [react()],
  resolve: {
    dedupe: ['react', 'react-dom', 'react-aria-components', 'lucide-react'],
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
});
