import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  devtools: {
    // Remove this `apply` property to enable devtools for build as well
    apply: 'serve',
  },
  plugins: [react(), tailwindcss()],
  server: {
    // During development, pass API calls on to the backend.
    proxy: {
      '/api': process.env.API_PROXY ?? 'http://localhost:4000',
    },
  },
})
