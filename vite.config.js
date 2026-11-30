import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { identiqAI } from './server/vite-ai.mjs'

export default defineConfig({
  plugins: [react(), identiqAI()],
  server: { host: '127.0.0.1' },
  preview: { host: '127.0.0.1' },
  test: {
    include: ['src/**/*.test.{ts,tsx}'],
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/tests/setup.ts'],
  },
})
