/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // 포트가 바뀌면 LocalStorage(저장 데이터)가 다른 곳으로 분리되므로 5173 고정
  server: { port: 5173, strictPort: true },
  build: { chunkSizeWarningLimit: 900 },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
  },
});
