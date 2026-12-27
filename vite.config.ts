import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

const { REACT_DEMO_API_TARGET } = loadEnv('development', import.meta.dirname, 'REACT_DEMO_API_TARGET')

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
      '/api': REACT_DEMO_API_TARGET || 'http://127.0.0.1:8080',
    },
  },
})
