import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        // Shared by the storefront and the dashboard. On its own, shoppers don't load the dashboard to get it.
        manualChunks: { dialog: ['@radix-ui/react-dialog'] },
      },
    },
  },
  server: {
    proxy: {
      '/v1': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: true,
      },
      '/img': {
        target: 'http://127.0.0.1:8787',
        changeOrigin: true,
      },
    },
  },
})
