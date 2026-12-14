import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  base: './', // Enforces relative asset resolution for Pages and Tauri shells
  server: {
    port: 5173,
    strictPort: true,
  },
});
