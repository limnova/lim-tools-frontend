import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: 'react', test: /node_modules[/\\](react|react-dom|react-router|scheduler)[/\\]/ }],
        },
      },
    },
  },
  server: {
    proxy: {
      '/api': process.env.REACT_DEMO_API_TARGET || 'http://127.0.0.1:8080',
    },
  },
})
