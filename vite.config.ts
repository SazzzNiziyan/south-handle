import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
export default defineConfig({
  plugins:[react(), tailwindcss()],
  // Standardized dev server (user directive 2026-12-15): always
  // http://localhost:5173/ — strictPort prevents silent port drift.
  server: { port: 5173, strictPort: true },
})
