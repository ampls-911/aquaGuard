import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const backendTarget = process.env.VITE_API_URL || 'http://127.0.0.1:8000'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    proxy: {
      '/predict':  { target: backendTarget, changeOrigin: true },
      '/schedule': { target: backendTarget, changeOrigin: true },
      '/metrics':  { target: backendTarget, changeOrigin: true },
      '/health':   { target: backendTarget, changeOrigin: true },
      '/alert':    { target: backendTarget, changeOrigin: true },
    },
  },
})
