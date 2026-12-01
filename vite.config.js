import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

// Netlify CLI can supply the placeholder "0" before a deploy exists.
// Each locally built release still needs a unique ID for installed-app updates.
const buildId = /^[a-f0-9]{24}$/.test(process.env.DEPLOY_ID || '') ? process.env.DEPLOY_ID : `${Date.now().toString(36)}`;

// Long-lived libraries get their own files. Their content, and so their hashed
// names, stay the same between releases, so an update skips them.
const VENDOR_CHUNKS = [
  ['vendor-react', /\/node_modules\/(react|react-dom|react-router|react-router-dom|@remix-run\/router|scheduler)\//],
  ['vendor-firebase', /\/node_modules\/(firebase|@firebase|idb)\//],
  ['vendor-motion', /\/node_modules\/(framer-motion|motion-dom|motion-utils)\//],
  ['vendor-icons', /\/node_modules\/(lucide-react|react-icons)\//],
];
// App code that most screens share. Kept out of the entry file so that a
// release which edits one screen does not rename every other screen's file.
const APP_CORE = /\/src\/(firebase\.js|UI\/|components\/UI\/|components\/Loaders\/|hooks\/|services\/|domain\/|utils\/|features\/commerce\/(auth|services)\/|features\/ecommerce\/services\/|components\/Header\/navigation\.js|components\/Login\/authNavigation\.mjs)/;

export default defineConfig({
  // Only the service worker embeds the build ID. The page reads it from a meta
  // tag in index.html, so the ID changing does not change any app bundle.
  define: { __APP_BUILD__: JSON.stringify(buildId) },
  plugins: [
    {
      name: 'pawppy-release-version',
      transformIndexHtml: () => [{ tag: 'meta', attrs: { name: 'pawppy-build', content: buildId }, injectTo: 'head' }],
      generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ buildId }) }); },
    },
    react({
      include: '**/*.{jsx,js}',
    }),
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.js',
      registerType: 'prompt',
      injectRegister: false, // PWAUpdateProvider owns the single registration.
      includeAssets: ['paw-icon.svg', 'favicon-v2.png', 'apple-touch-icon-v2.png', 'paw-icon-v2-192.png', 'paw-icon-v2-512.png', 'paw-icon-maskable-v2-512.png', 'robots.txt', 'sitemap.xml'],
      manifest: {
        name: 'Pawppy - Pet Parent Operating System',
        short_name: 'Pawppy',
        description: 'Daily routines, shared care, and pet records in one place.',
        theme_color: '#f7f6f2',
        background_color: '#f7f6f2',
        display: 'standalone',
        orientation: 'portrait',
        scope: '/',
        start_url: '/today',
        icons: [
          {
            src: 'paw-icon-v2-192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: 'paw-icon-v2-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: 'paw-icon-maskable-v2-512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          }
        ],
        shortcuts: [
          {
            name: 'Find a vet',
            short_name: 'Vets',
            description: 'Search for veterinary clinics',
            url: '/resource?service=vet',
            icons: [
              {
                src: 'paw-icon-v2-192.png',
                sizes: '192x192',
                type: 'image/png'
              }
            ]
          },
          {
            name: 'Find a groomer',
            short_name: 'Grooming',
            description: 'Search for pet grooming',
            url: '/resource?service=grooming',
            icons: [
              {
                src: 'paw-icon-v2-192.png',
                sizes: '192x192',
                type: 'image/png'
              }
            ]
          }
        ]
      },
      injectManifest: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,jpg,jpeg,webp}'],
        globIgnores: ['**/document-reader/**', '**/pdf.worker*.mjs'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
      },
      devOptions: {
        enabled: true,
        type: 'module',
        navigateFallback: 'index.html'
      }
    })
  ],
  esbuild: {
    loader: 'jsx',
    include: /src\/.*\.jsx?$/,
    exclude: []
  },
  optimizeDeps: {
    esbuildOptions: {
      loader: {
        '.js': 'jsx',
      },
    },
  },
  server: {
    port: 3000,
    open: true
  },
  build: {
    // WebKit can retain a failed modulepreload across a page reload. Let
    // dynamic import fetch JS itself; retain CSS preloads and initial HTML
    // preloads so route recovery can retry a formerly missing chunk.
    modulePreload: {
      resolveDependencies: (_url, dependencies, context) => context.hostType === 'js'
        ? dependencies.filter(dependency => !dependency.endsWith('.js'))
        : dependencies,
    },
    rollupOptions: {
      output: {
        manualChunks(id) {
          const file = id.split('?')[0];
          for (const [name, pattern] of VENDOR_CHUNKS) if (pattern.test(file)) return name;
          if (!file.includes('/node_modules/') && APP_CORE.test(file) && /\.(m?js|jsx)$/.test(file)) return 'app-core';
        },
      },
    },
    outDir: 'build',
    sourcemap: true
  },
  resolve: {
    alias: {
      '@': '/src'
    }
  }
});
