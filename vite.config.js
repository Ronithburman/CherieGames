import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'path';

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      // injectManifest lets us write our own sw.js (for the offline fallback)
      // while still getting Workbox's build-time asset injection
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      registerType: 'autoUpdate',
      // Include icons and offline page in the build output
      includeAssets: ['icons/*.png', 'offline.html', 'cycle-illustration.png'],
      manifest: {
        name: 'cherie games',
        short_name: 'cherie',
        description: 'Fun little games just for the two of you.',
        start_url: '/?source=pwa',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait-primary',
        theme_color: '#191919',
        background_color: '#EFE7DB',
        lang: 'en',
        icons: [
          {
            src: '/icons/icon-192.png',
            sizes: '192x192',
            type: 'image/png',
          },
          {
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
          },
          {
            // Maskable variant — same file for placeholder; swap for a
            // safe-zone-padded version when real icons arrive.
            src: '/icons/icon-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable',
          },
        ],
      },
      // Development-mode SW: disabled in dev to prevent caching/intercepting dev server & HMR
      devOptions: {
        enabled: false,
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    host: '0.0.0.0', // Listen on all network addresses (IPv4 127.0.0.1 + IPv6 localhost)
    port: 3000,
    allowedHosts: true, // Allow any host (localhost, 127.0.0.1, LAN, ngrok)
    watch: {
      ignored: ['**/media/**', '**/.agents/**', '**/.gemini/**', '**/*.af'],
    },
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:5000',
        changeOrigin: true,
      },
      '/socket.io': {
        target: 'http://127.0.0.1:5000',
        ws: true,
      },
    },
  },
});
