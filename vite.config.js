import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { seoPlugin } from './scripts/seoPlugin'

// https://vitejs.dev/config/
export default defineConfig(() => ({
  plugins: [react(), seoPlugin()],
  // Served from the domain root on Firebase Hosting (birkat-avraham.com).
  base: '/',
  server: {
    port: 5173,
    open: true,
  },
}))
