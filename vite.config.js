import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: './',
  build: {
    target: ['es2021', 'safari15'],
    sourcemap: true,
    chunkSizeWarningLimit: 1000,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [{ name: 'three', test: (id) => /node_modules[\\/]three[\\/]/.test(id) }],
        },
      },
    },
  },
  plugins: [
    VitePWA({
      // 'prompt': a new version waits; src/platform/pwa.js decides when to apply it,
      // so a child is never reloaded in the middle of a level.
      registerType: 'prompt',
      // Without this the virtual register module makes `vite dev` answer HTTP 500.
      devOptions: { enabled: true },
      includeManifestIcons: false,
      manifest: {
        // Resolved against the origin, which the other Pip games share: keep the folder in it.
        id: '/pips-burrow/',
        name: "Pip's Burrow",
        short_name: 'Burrow',
        lang: 'en',
        dir: 'ltr',
        description: 'A 3D burrow puzzle for children. No ads, no tracking, plays offline.',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'any',
        background_color: '#8a5a3b',
        theme_color: '#8a5a3b',
        prefer_related_applications: false,
        categories: ['games', 'education', 'kids'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-maskable-192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,woff2,txt}'],
        // Install icons and launch images are only fetched when the game is put on the device.
        globIgnores: ['**/node_modules/**/*', '**/icons/**', '**/splash/**'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        // No skipWaiting or clientsClaim: the update is applied on purpose.
      },
    }),
  ],
});
