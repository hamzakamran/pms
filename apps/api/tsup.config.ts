import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: 'esm',
  target: 'node24',
  clean: true,
  sourcemap: true,
  // The shared package ships TypeScript source, so it is bundled into the API.
  noExternal: ['@pms/shared'],
});
