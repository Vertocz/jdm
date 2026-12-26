import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Même alias que tsconfig.json, pour tester les modules qui importent « @/… ».
export default defineConfig({
  resolve: { alias: { '@': fileURLToPath(new URL('.', import.meta.url)) } },
});
