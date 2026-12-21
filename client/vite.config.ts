import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  plugins: [react()],
  // Membaca file .env dari root monorepo agar cukup punya 1 .env saja
  envDir: path.resolve(__dirname, '..'),
  server: {
    host: true,
    port: 5173,
    // Izinkan akses dari tunnel (cloudflared / ngrok) dan proxy Discord Activities
    allowedHosts: true,
    proxy: {
      '/api': {
        target: 'http://localhost:3001',
        changeOrigin: true,
      },
      '/socket.io': {
        target: 'http://localhost:3001',
        ws: true,
        changeOrigin: true,
      },
    },
  },
  preview: {
    host: true,
    port: 5173,
  },
});
