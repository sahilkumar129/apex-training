import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  build: {
    rolldownOptions: {
      output: {
        // Third-party code changes rarely; keep it out of the app chunks so a deploy
        // does not invalidate it.
        advancedChunks: {
          groups: [
            { name: 'vendor-supabase', test: /node_modules[\\/]@supabase/ },
            { name: 'vendor-react', test: /node_modules[\\/](react|react-dom|react-router|react-router-dom|scheduler)[\\/]/ },
            { name: 'vendor-dexie', test: /node_modules[\\/]dexie/ },
          ],
        },
      },
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'icons.svg', 'icon-192.png', 'icon-512.png', 'apple-touch-icon.png'],
      // The manifest is a static file in public/ (the plugin's emit path is broken under Rolldown).
      manifest: false,
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,svg,png,webmanifest,woff2}'],
      },
    }),
  ],
})
