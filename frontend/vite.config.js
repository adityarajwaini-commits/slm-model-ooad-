import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      '/api/chat': {
        target: 'http://localhost:5678',
        changeOrigin: true,
        rewrite: () => '/webhook/scholar-chat',
      },
      '/api/health/query': {
        target: 'http://localhost:5006',
        changeOrigin: true,
        rewrite: () => '/health',
      },
      '/api/health/chromadb': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        rewrite: () => '/api/v1/heartbeat',
      },
      '/api/health/ollama': {
        target: 'http://localhost:11434',
        changeOrigin: true,
        rewrite: () => '/api/tags',
      },
    },
  },
})
