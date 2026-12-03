import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = path.resolve(__dirname, '..');
const GALLERY_DIR_NAME = '國家林產技術平臺_國產材全附圖圖庫';
const GALLERY_DIR = path.join(PROJECT_ROOT, GALLERY_DIR_NAME);
const OFFICIAL_DATA_PATH = path.join(PROJECT_ROOT, 'woods-official-data.json');
const OUTPUT_PATH = path.join(PROJECT_ROOT, 'src', 'data', 'woods-manifest.json');

const IMAGE_EXTENSIONS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.avif',
  '.gif',
  '.bmp',
  '.tif',
  '.tiff',
]);

const CATEGORY_ORDER = ['針葉樹', '闊葉樹'];

function normalizeName(name = '') {
  return name.trim().replace(/台/g, '臺').replace(/臘/g, '蠟');
}

function naturalCompare(a, b) {
  return a.localeCompare(b, 'zh-Hant', { numeric: true, sensitivity: 'base' });
}

function buildImageLabel(filename, index) {
  const base = path.basename(filename, path.extname(filename));
  const match = base.match(/^(\d+)[_\-\s]*(.*)$/);
  if (match) {
    const num = match[1].padStart(2, '0');
    const rest = match[2].trim();
    return rest ? `#${num} ${rest}` : `#${num}`;
  }
  return `#${String(index + 1).padStart(2, '0')} ${base}`;
}

function loadOfficialLookup() {
  const lookup = new Map();
  if (!fs.existsSync(OFFICIAL_DATA_PATH)) return lookup;
  try {
    const raw = JSON.parse(fs.readFileSync(OFFICIAL_DATA_PATH, 'utf8'));
    const list = Array.isArray(raw.woods) ? raw.woods : [];
    for (const item of list) {
      const key = normalizeName(item.name);
      if (!lookup.has(key)) {
        lookup.set(key, item);
      }
    }
  } catch (err) {
    console.warn('[generate-manifest] 讀取 woods-official-data.json 失敗:', err.message);
  }
  return lookup;
}

function encodeUrlPath(segments) {
  return './wood-gallery/' + segments.map((s) => encodeURIComponent(s)).join('/');
}

function scanGallery() {
  if (!fs.existsSync(GALLERY_DIR)) {
    throw new Error(`找不到圖庫目錄：${GALLERY_DIR}`);
  }

  const officialLookup = loadOfficialLookup();
  const categoryEntries = fs
    .readdirSync(GALLERY_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .sort((a, b) => {
      const ia = CATEGORY_ORDER.indexOf(a.name);
      const ib = CATEGORY_ORDER.indexOf(b.name);
      if (ia !== -1 || ib !== -1) {
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      }
      return naturalCompare(a.name, b.name);
    });

  const woods = [];
  let totalImages = 0;

  for (const catDir of categoryEntries) {
    const category = catDir.name;
    const catPath = path.join(GALLERY_DIR, category);

    const speciesEntries = fs
      .readdirSync(catPath, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .sort((a, b) => naturalCompare(a.name, b.name));

    for (const spDir of speciesEntries) {
      const name = spDir.name;
      const spPath = path.join(catPath, name);

      const files = fs
        .readdirSync(spPath, { withFileTypes: true })
        .filter(
          (entry) =>
            entry.isFile() &&
            IMAGE_EXTENSIONS.has(path.extname(entry.name).toLowerCase())
        )
        .map((entry) => entry.name)
        .sort(naturalCompare);

      if (files.length === 0) continue;

      const official = officialLookup.get(normalizeName(name));
      const id = official?.id
        ? `wood-${official.id}`
        : `wood-${category}-${name}`;

      const images = files.map((filename, idx) => {
        const relativePath = `${GALLERY_DIR_NAME}/${category}/${name}/${filename}`;
        return {
          index: idx + 1,
          filename,
          label: buildImageLabel(filename, idx),
          relativePath,
          url: encodeUrlPath([category, name, filename]),
        };
      });

      totalImages += images.length;

      woods.push({
        id,
        name,
        category,
        coverImage: images[0].url,
        coverRelativePath: images[0].relativePath,
        imageCount: images.length,
        images,
      });
    }
  }

  return {
    galleryRoot: `./${GALLERY_DIR_NAME}`,
    totalSpecies: woods.length,
    totalImages,
    woods,
  };
}

function main() {
  const onlyIfChanged = process.argv.includes('--if-changed');
  const payload = scanGallery();

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });

  if (onlyIfChanged && fs.existsSync(OUTPUT_PATH)) {
    try {
      const existing = JSON.parse(fs.readFileSync(OUTPUT_PATH, 'utf8'));
      const { generatedAt: _oldTs, ...oldRest } = existing;
      if (JSON.stringify(oldRest) === JSON.stringify(payload)) {
        return;
      }
    } catch {
      // Fall through to rewrite
    }
  }

  const output = {
    generatedAt: new Date().toISOString(),
    ...payload,
  };

  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(output, null, 2) + '\n', 'utf8');
  console.log(
    `[generate-manifest] 已掃描 ${payload.totalSpecies} 個樹種、共 ${payload.totalImages} 張實拍附圖 -> src/data/woods-manifest.json`
  );
}

main();
