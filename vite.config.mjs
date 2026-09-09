import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: process.env.BASE_PATH || '/',
  build: {
    outDir: "dist/client",
  },
  optimizeDeps: {
    include: ["react", "react-dom/client"],
  },
  server: {
    host: "0.0.0.0",
    allowedHosts: ["terminal.local"],
    warmup: {
      clientFiles: ["./src/main.jsx"],
    },
  },
  plugins: [react(), VitePWA({
    registerType: 'prompt',
    includeAssets: ['icons/*.png'],
    manifest: {
      name: 'Run & Claim · 跑马圈地', short_name: 'Run & Claim',
      description: 'A personal running map powered by your GPS tracks.',
      start_url: '.', scope: '.', display: 'standalone',
      theme_color: '#286aef', background_color: '#ffffff',
      icons: [{src:'icons/icon-192.png',sizes:'192x192',type:'image/png'},{src:'icons/icon-512.png',sizes:'512x512',type:'image/png',purpose:'any'},{src:'icons/icon-maskable-512.png',sizes:'512x512',type:'image/png',purpose:'maskable'}]
    },
    workbox: {
      globPatterns: ['**/*.{js,css,html,png,ico,woff2}'],
      maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
      navigateFallback: 'index.html',
      runtimeCaching: [{urlPattern:/^https:\/\/fonts\.(?:googleapis|gstatic)\.com\//,handler:'StaleWhileRevalidate',options:{cacheName:'rc-fonts',expiration:{maxEntries:20,maxAgeSeconds:60*60*24*365}}}],
      cleanupOutdatedCaches: true
    }
  })],
});
