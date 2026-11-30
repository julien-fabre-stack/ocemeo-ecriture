import { defineConfig } from 'vitest/config'
import type { Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import pkg from './package.json'

// Confidentialité : en production, le navigateur lui-même interdit à l'appli
// de charger ou d'envoyer quoi que ce soit ailleurs que sur son propre site.
function politiqueDeSecurite(): Plugin {
  return {
    name: 'ocemeo-csp',
    apply: 'build',
    transformIndexHtml() {
      return [
        {
          tag: 'meta',
          attrs: {
            'http-equiv': 'Content-Security-Policy',
            content:
              "default-src 'self'; connect-src 'self' https://api.github.com; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'self'; form-action 'none'",
          },
          injectTo: 'head-prepend',
        },
      ]
    },
  }
}

export default defineConfig({
  // L'appli est servie sur https://julien-fabre-stack.github.io/ocemeo-ecriture/
  base: '/ocemeo-ecriture/',
  define: { __VERSION__: JSON.stringify(pkg.version) },
  plugins: [
    react(),
    politiqueDeSecurite(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['apple-touch-icon.png', 'favicon.png'],
      manifest: {
        name: 'Le Fil — outil d’écriture d’Ocemeo',
        short_name: 'Le Fil',
        description: 'Lit les fiches scénario d’Ocemeo, hors connexion, pour ne plus perdre le fil.',
        lang: 'fr',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#0f1418',
        theme_color: '#0f1418',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
    }),
  ],
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
