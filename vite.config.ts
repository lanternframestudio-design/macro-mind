import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  // Must match the GitHub Pages project path.
  base: '/macro-mind/',
  plugins: [react()],
})
