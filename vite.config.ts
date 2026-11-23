import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'
import { cloudflare } from '@cloudflare/vite-plugin'
import { resolve } from 'node:path'

const root = import.meta.dirname

export default defineConfig({
  plugins: [vue(), tailwindcss(), cloudflare()],
  // Vite answers OPTIONS itself otherwise; let the Worker decide CORS.
  server: { cors: false },
  // ECharts is one lazy chunk (~195 kB gzip) loaded only when a chart renders.
  build: { chunkSizeWarningLimit: 650 },
  environments: {
    client: {
      build: {
        rollupOptions: {
          // Two pages: the site, and the lightweight chart used by /embed/* iframes.
          input: { main: resolve(root, 'index.html'), embed: resolve(root, 'embed.html') },
        },
      },
    },
  },
})
