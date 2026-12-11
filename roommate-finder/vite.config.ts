import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Forward API requests to the Express server, so the frontend can use
    // the same "/api/..." paths in development and in production.
    proxy: { '/api': 'http://localhost:3001' },
  },
})
