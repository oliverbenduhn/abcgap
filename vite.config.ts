import react from '@vitejs/plugin-react-swc';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      includeAssets: ['icon.svg', 'icon-192.png', 'icon-512.png'],
      registerType: 'autoUpdate',
      manifest: {
        name: 'Einer fehlt.',
        short_name: 'Einer fehlt.',
        description: '25 Buchstaben sind da. Einer fehlt.',
        lang: 'de',
        start_url: '/',
        display: 'standalone',
        background_color: '#f5f0e6',
        theme_color: '#1d3f9f',
        icons: [
          {
            src: '/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any',
          },
          {
            src: '/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable',
          },
          {
            src: '/icon.svg',
            sizes: 'any',
            type: 'image/svg+xml',
            purpose: 'any maskable',
          },
        ],
      },
      workbox: {
        navigateFallback: '/index.html',
      },
    }),
  ],
});
