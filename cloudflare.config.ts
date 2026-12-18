import { defineConfig } from 'cf/config';

// The adapter adds the server entrypoint and the ASSETS binding on its own (pages are static, only /keystatic runs on demand).
export default defineConfig({
  worker: {
    name: 'gladiadorgymmm',
    compatibilityDate: '2026-12-18',
    observability: { enabled: true },
  },
});
