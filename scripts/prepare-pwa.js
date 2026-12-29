const fs = require('fs');
const path = require('path');

const distDir = path.resolve(process.argv[2] || 'web-dist');
const basePath = (process.env.PAGES_BASE_PATH || '/tetris-phone').replace(/\/$/, '');

const indexPath = path.join(distDir, 'index.html');
if (!fs.existsSync(indexPath)) {
  console.error('Missing index.html in', distDir);
  process.exit(1);
}

// Copy app icons for Apple Touch Icon & PWA Manifest
const assetsDir = path.resolve('assets');
fs.copyFileSync(
  path.join(assetsDir, 'icon.png'),
  path.join(distDir, 'apple-touch-icon.png')
);
fs.copyFileSync(
  path.join(assetsDir, 'icon.png'),
  path.join(distDir, 'icon-512.png')
);

// Write Web App Manifest
const manifest = {
  name: 'Tetris',
  short_name: 'Tetris',
  description: 'SRS Tetris for iPhone & Android — Touch, Gestures & Sound',
  start_url: `${basePath}/`,
  scope: `${basePath}/`,
  display: 'standalone',
  orientation: 'portrait',
  background_color: '#070A12',
  theme_color: '#070A12',
  icons: [
    {
      src: `${basePath}/icon-512.png`,
      sizes: '1024x1024',
      type: 'image/png',
      purpose: 'any maskable',
    },
  ],
};
fs.writeFileSync(
  path.join(distDir, 'manifest.webmanifest'),
  JSON.stringify(manifest, null, 2)
);

// Collect all exported files to precache for offline airplane/subway play
function walk(dir, prefix = '') {
  let files = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      files = files.concat(walk(path.join(dir, entry.name), rel));
    } else if (entry.name !== 'sw.js') {
      files.push(`${basePath}/${rel}`);
    }
  }
  return files;
}

const precacheUrls = [`${basePath}/`, ...walk(distDir)];
const cacheVersion = `tetris-pwa-${Date.now()}`;

const swSource = `const CACHE_NAME = ${JSON.stringify(cacheVersion)};
const PRECACHE_URLS = ${JSON.stringify(precacheUrls, null, 2)};

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(PRECACHE_URLS)).then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
    ).then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    caches.match(event.request).then((cached) => {
      if (cached) return cached;
      return fetch(event.request)
        .then((response) => {
          if (response && response.status === 200 && response.type === 'basic') {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
          }
          return response;
        })
        .catch(() => caches.match('${basePath}/index.html'));
    })
  );
});
`;
fs.writeFileSync(path.join(distDir, 'sw.js'), swSource);

// Patch index.html for native-feeling full-screen iPhone Safari PWA
let html = fs.readFileSync(indexPath, 'utf8');

// Replace viewport meta tag for no-zoom + notch/Dynamic Island edge-to-edge
html = html.replace(
  /<meta name="viewport"[^>]*>/i,
  '<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover" />'
);

// Replace title
html = html.replace(/<title>[^<]*<\/title>/i, '<title>Tetris</title>');

const pwaHead = `
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="Tetris" />
    <meta name="theme-color" content="#070A12" />
    <link rel="apple-touch-icon" href="${basePath}/apple-touch-icon.png" />
    <link rel="manifest" href="${basePath}/manifest.webmanifest" />
    <style>
      html, body {
        margin: 0;
        padding: 0;
        width: 100%;
        height: 100%;
        background-color: #070A12;
        overflow: hidden;
        overscroll-behavior: none;
        touch-action: none;
        user-select: none;
        -webkit-user-select: none;
        -webkit-touch-callout: none;
        -webkit-tap-highlight-color: transparent;
      }
      #root {
        position: fixed;
        inset: 0;
        display: flex;
        flex-direction: column;
        background-color: #070A12;
        padding-top: env(safe-area-inset-top);
        padding-right: env(safe-area-inset-right);
        padding-bottom: env(safe-area-inset-bottom);
        padding-left: env(safe-area-inset-left);
        box-sizing: border-box;
      }
    </style>
`;

html = html.replace('</head>', `${pwaHead}\n  </head>`);

// Register offline service worker before </body>
const swScript = `
    <script>
      if ('serviceWorker' in navigator) {
        window.addEventListener('load', function () {
          navigator.serviceWorker.register('${basePath}/sw.js').catch(function () {});
        });
      }
    </script>
`;
html = html.replace('</body>', `${swScript}\n  </body>`);

fs.writeFileSync(indexPath, html);
// Also create .nojekyll so GitHub Pages serves _expo/ directory without Jekyll stripping underscore dirs!
fs.writeFileSync(path.join(distDir, '.nojekyll'), '');

console.log(`Prepared iPhone PWA in ${distDir} (basePath=${basePath}, precached ${precacheUrls.length} files)`);
