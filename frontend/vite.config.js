import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/books': 'http://127.0.0.1:8000',
      '/members': 'http://127.0.0.1:8000',
      '/loans': 'http://127.0.0.1:8000'
    }
  }
})
