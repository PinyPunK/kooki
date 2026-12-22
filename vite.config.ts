import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico'],
      manifest: {
        name: 'Kooki - Planificador de comidas',
        short_name: 'Kooki',
        description: 'Planificador semanal de comidas, recetario, lista de la compra y despensa',
        theme_color: '#DC2626',
        background_color: '#FFFFFF',
        display: 'standalone',
        start_url: '/',
      },
    }),
  ],
});