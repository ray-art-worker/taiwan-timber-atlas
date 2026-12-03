import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const GALLERY_DIR = path.resolve(__dirname, '國家林產技術平臺_國產材全附圖圖庫');
const GALLERY_URL_PREFIX = '/wood-gallery';

const MIME_TYPES = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.avif': 'image/avif',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.bmp': 'image/bmp',
  '.tif': 'image/tiff',
  '.tiff': 'image/tiff',
};

function createGalleryMiddleware(isDev) {
  return (req, res, next) => {
    if (!req.url || !req.url.startsWith(`${GALLERY_URL_PREFIX}/`)) {
      return next();
    }

    try {
      const urlPath = req.url.split('?')[0];
      const relEncoded = urlPath.slice(GALLERY_URL_PREFIX.length + 1);
      const relDecoded = relEncoded
        .split('/')
        .map((segment) => decodeURIComponent(segment))
        .join(path.sep);

      const filePath = path.resolve(GALLERY_DIR, relDecoded);
      if (!filePath.startsWith(GALLERY_DIR + path.sep) && filePath !== GALLERY_DIR) {
        res.statusCode = 403;
        res.end('Forbidden');
        return;
      }

      if (!fs.existsSync(filePath) || !fs.statSync(filePath).isFile()) {
        res.statusCode = 404;
        res.end('Not Found');
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      const contentType = MIME_TYPES[ext] || 'application/octet-stream';
      const stat = fs.statSync(filePath);

      res.setHeader('Content-Type', contentType);
      res.setHeader('Content-Length', stat.size);
      res.setHeader(
        'Cache-Control',
        isDev ? 'public, max-age=60' : 'public, max-age=86400'
      );

      fs.createReadStream(filePath).pipe(res);
    } catch (err) {
      console.error('[wood-gallery middleware error]', err);
      res.statusCode = 500;
      res.end('Internal Server Error');
    }
  };
}

function woodGalleryPlugin() {
  let rescanTimer = null;

  const triggerRescan = () => {
    if (rescanTimer) clearTimeout(rescanTimer);
    rescanTimer = setTimeout(() => {
      const scriptPath = path.resolve(__dirname, 'scripts/generate-manifest.mjs');
      execFile(process.execPath, [scriptPath, '--if-changed'], { cwd: __dirname }, (err, stdout) => {
        if (err) {
          console.error('[wood-gallery] 自動重新掃描失敗:', err.message);
        } else if (stdout.trim()) {
          console.log(stdout.trim());
        }
      });
    }, 400);
  };

  return {
    name: 'taiwan-wood-gallery-static',
    configureServer(server) {
      server.middlewares.use(createGalleryMiddleware(true));

      // Watch gallery directory so newly dropped photos appear on refresh without restarting dev server
      if (fs.existsSync(GALLERY_DIR)) {
        try {
          const watcher = fs.watch(GALLERY_DIR, { recursive: true }, () => {
            triggerRescan();
          });
          server.httpServer?.once('close', () => watcher.close());
        } catch {
          // Recursive fs.watch may be unsupported on some setups; predev still guarantees fresh scans
        }
      }
    },
    configurePreviewServer(server) {
      server.middlewares.use(createGalleryMiddleware(false));
    },
    closeBundle() {
      const distDir = path.resolve(__dirname, 'dist');
      const linkPath = path.join(distDir, 'wood-gallery');
      if (!fs.existsSync(distDir) || !fs.existsSync(GALLERY_DIR)) return;

      const shouldCopy =
        process.env.CI === 'true' || process.env.COPY_GALLERY === 'true';

      if (shouldCopy) {
        fs.rmSync(linkPath, { recursive: true, force: true });
        fs.cpSync(GALLERY_DIR, linkPath, { recursive: true });
        console.log('[wood-gallery] CI 模式：已複製圖庫至 dist/wood-gallery 供靜態部署');
        return;
      }

      // Local build: link dist/wood-gallery -> gallery directory via junction/symlink without copying files
      if (!fs.existsSync(linkPath)) {
        try {
          fs.symlinkSync(
            GALLERY_DIR,
            linkPath,
            process.platform === 'win32' ? 'junction' : 'dir'
          );
        } catch (err) {
          console.warn('[wood-gallery] 無法建立 dist/wood-gallery 符號連結:', err.message);
        }
      }
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), woodGalleryPlugin()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: false,
  },
});
