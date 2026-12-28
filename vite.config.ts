import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {fileURLToPath} from 'url';
import zlib from 'zlib';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

const rootDir = path.dirname(fileURLToPath(import.meta.url));

function createSolidPng(width: number, height: number, r: number, g: number, b: number, a = 255): Buffer {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const crcTable = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    crcTable[n] = c >>> 0;
  }
  const crc32 = (buf: Buffer): number => {
    let c = 0xffffffff;
    for (let i = 0; i < buf.length; i++) {
      c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
    }
    return (c ^ 0xffffffff) >>> 0;
  };
  const makeChunk = (type: string, data: Buffer): Buffer => {
    const t = Buffer.from(type);
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length, 0);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(Buffer.concat([t, data])), 0);
    return Buffer.concat([len, t, data, crc]);
  };

  const row = Buffer.alloc(1 + width * 4);
  row[0] = 0;
  for (let x = 0; x < width; x++) {
    row[1 + x * 4] = r;
    row[2 + x * 4] = g;
    row[3 + x * 4] = b;
    row[4 + x * 4] = a;
  }
  const raw = Buffer.concat(Array.from({length: height}, () => row));
  const idat = zlib.deflateSync(raw);
  return Buffer.concat([signature, makeChunk('IHDR', ihdr), makeChunk('IDAT', idat), makeChunk('IEND', Buffer.alloc(0))]);
}

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." still resolve in production builds.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build' as const,
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(rootDir, 'dist');
          const srcAssets = path.resolve(rootDir, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
          const distAiStudioAssets = path.resolve(distDir, 'assets/aistudio');
          if (fs.existsSync(distAiStudioAssets)) {
            const keepAiStudioIcons = new Set([
              'abysmal_2x_04c5db22.png',
              'very_poor_2x_0933cff0.png',
              'poor_2x_8d55c999.png',
              'fairly_poor_2x_4f549f89.png',
              'okay_2x_725566c8.png',
              'fairly_good_2x_b2c9a1ad.png',
              'good_2x_04b1e222.png',
              'very_good_2x_2187faa1.png',
              'superb_2x_d258cc6f.png',
              'fb517f8913bd99cd48ef00facb4a67c0_fc37e0e9.svg',
              'market-briefcase-clean.png',
              'career-tactics-clean.png',
              'career-trophy-clean.png',
              'career-match-clean.png',
              'istockphoto-1130905980-612x612_0334ae6b.jpg',
              '4349f35f1581b58f8d16f3ccb4612e84_a134e6df.jpg',
              'cc38667d76f9082774ba264a90a4b464_cad816dc.jpg',
              '001a3dcff32abd32a498ab082dc59c9c_3c0620e0.jpg',
              '3ea92bcfcf2a09190552af4e2821fdc5_8fd0aa4f.jpg',
              '19ae282802e0ba10a0e5d7a100b50d24_24fb0d18.jpg',
              '5b8ac8479cd6b16c5388bd24b00f9c27_1f6bc110.jpg',
              'fd5f3797bf182f5e8d2a737e665f1dd7_a665820d.jpg',
              '8c5e47c440884443067d135f11fd3a9f_fd0d10fe.jpg',
              'goal_cheers_f8f409f5.mp3',
              'file_0000000025c491f58a7b9f28e8e17391_c4b7dbc0.png',
              'uefa-europa-conference-league-2021-logo-png_seeklogo-404783_8d5d6ae0.png',
              '86672e592a7a9779c8e4a70439d2d465_66eb4466.jpg',
            ]);
            for (const entry of fs.readdirSync(distAiStudioAssets)) {
              if (!keepAiStudioIcons.has(entry)) {
                fs.rmSync(path.join(distAiStudioAssets, entry), {recursive: true, force: true});
              }
            }
          }
          if (process.env.GITHUB_ACTIONS === 'true') {
            const capAssetsDir = path.resolve(rootDir, 'assets');
            const bgIconPath = path.resolve(capAssetsDir, 'icon-background.png');
            if (!fs.existsSync(bgIconPath)) {
              fs.mkdirSync(capAssetsDir, {recursive: true});
              fs.writeFileSync(bgIconPath, createSolidPng(512, 512, 24, 145, 81));
            }
          }
        },
      },
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'pwa-192x192.png',
          'pwa-512x512.png',
          'pwa-maskable-512x512.png',
          'backgrounds/*.svg',
          'backgrounds/*.jpg',
          'backgrounds/*.webp',
          'flags/*.svg',
          'assets/fatigue/*.png',
          'assets/aistudio/istockphoto-1130905980-612x612_0334ae6b.jpg',
          'assets/aistudio/4349f35f1581b58f8d16f3ccb4612e84_a134e6df.jpg',
          'assets/aistudio/cc38667d76f9082774ba264a90a4b464_cad816dc.jpg',
          'assets/aistudio/001a3dcff32abd32a498ab082dc59c9c_3c0620e0.jpg',
          'assets/aistudio/3ea92bcfcf2a09190552af4e2821fdc5_8fd0aa4f.jpg',
          'assets/aistudio/19ae282802e0ba10a0e5d7a100b50d24_24fb0d18.jpg',
          'assets/aistudio/5b8ac8479cd6b16c5388bd24b00f9c27_1f6bc110.jpg',
          'assets/aistudio/fd5f3797bf182f5e8d2a737e665f1dd7_a665820d.jpg',
          'assets/aistudio/8c5e47c440884443067d135f11fd3a9f_fd0d10fe.jpg',
          'assets/aistudio/goal_cheers_f8f409f5.mp3',
          'assets/aistudio/file_0000000025c491f58a7b9f28e8e17391_c4b7dbc0.png',
          'assets/aistudio/uefa-europa-conference-league-2021-logo-png_seeklogo-404783_8d5d6ae0.png',
          'assets/aistudio/86672e592a7a9779c8e4a70439d2d465_66eb4466.jpg',
          'music/*.mp3',
          'sfx/*.mp3',
        ],
        manifest: {
          id: '/',
          name: 'SimulaciónHub - Dice Football',
          short_name: 'DiceFootball',
          description:
            'Simulación de fútbol con dados, ligas, modo carrera y torneos europeos e internacionales. 100% Offline.',
          theme_color: '#041109',
          background_color: '#041109',
          display: 'fullscreen',
          display_override: ['fullscreen', 'standalone'],
          orientation: 'any',
          start_url: '/',
          scope: '/',
          lang: 'es',
          icons: [
            {
              src: '/pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: '/pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,ico,png,svg,jpg,jpeg,webp,woff,woff2,mp3}'],
          globIgnores: [
            '**/*.zip',
            '**/logos/B',
            '**/assets/aistudio/Screenshot_*',
            '**/assets/aistudio/alba_mac-*',
            '**/assets/aistudio/dannymurillo_*',
            '**/assets/aistudio/denielcz-*',
            '**/assets/aistudio/dragon-studio-*',
            '**/assets/aistudio/emilianodleon-*',
            '**/assets/aistudio/juniorsoundays-*',
            '**/assets/aistudio/soulfuljamtracks-*',
            '**/assets/aistudio/universfield-*',
            '**/assets/aistudio/*.jpg',
            '**/assets/aistudio/*.webp',
          ],
          maximumFileSizeToCacheInBytes: 10 * 1024 * 1024,
          navigateFallback: '/index.html',
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          runtimeCaching: [
            {
              urlPattern: /^https:\/\/flagcdn\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'flagcdn-cache',
                expiration: {
                  maxEntries: 300,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.googleapis\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /^https:\/\/fonts\.gstatic\.com\/.*/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'gstatic-fonts-cache',
                expiration: {
                  maxEntries: 10,
                  maxAgeSeconds: 60 * 60 * 24 * 365,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
          type: 'module',
          navigateFallback: 'index.html',
        },
      }),
    ],
    resolve: {
      alias: {
        '@': path.resolve(rootDir, './src'),
      },
    },
    server: {
      host: '0.0.0.0',
      port: 3000,
      allowedHosts: true as const,
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
