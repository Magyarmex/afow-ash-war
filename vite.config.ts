import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  base: '/afow-ash-war/',
  plugins: [react()],
  build: { license: { fileName: 'third-party-licenses.md' } },
})
