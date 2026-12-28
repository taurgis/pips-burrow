import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';
import { privacy } from './tools/privacy/plugin.mjs';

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
    privacy(),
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
        // What the browser shows before it installs the game (tools/brand/screenshots.mjs).
        screenshots: [
          { src: 'screenshots/level-upright.jpg', sizes: '1080x1920', type: 'image/jpeg', form_factor: 'narrow', label: 'A finger rests on an arrow and somebody looks out at the other end' },
          { src: 'screenshots/start-upright.jpg', sizes: '1080x1920', type: 'image/jpeg', form_factor: 'narrow', label: 'Pip before the hill' },
          { src: 'screenshots/level-wide.jpg', sizes: '1920x1080', type: 'image/jpeg', form_factor: 'wide', label: 'Make the tunnel look like the photo' },
          { src: 'screenshots/hill-wide.jpg', sizes: '1920x1080', type: 'image/jpeg', form_factor: 'wide', label: 'The hill where the guests live' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,webp,woff2,txt}'],
        // Icons, launch images and screenshots are only fetched when the game is put on the device.
        globIgnores: ['**/node_modules/**/*', '**/icons/**', '**/splash/**', '**/screenshots/**'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
        // The first worker takes the page that brought it. Without this that page asks the network for whatever
        // it has not loaded yet, until it is opened again, and that fails for a child who is in the car by then.
        clientsClaim: true,
        // No skipWaiting: a new version waits, the update is applied on purpose.
      },
    }),
  ],
});
