import manifest from '../data/woods-manifest.json';
import metadataFile from '../data/woods-metadata.json';
import officialData from '../../woods-official-data.json';

export const USER_NOTES_STORAGE_KEY = 'tw-timber-atlas:user-notes:v1';
export const FLASHCARD_PROGRESS_KEY = 'tw-timber-atlas:flashcard-progress:v1';

export const PORE_TYPES = ['無孔材', '環孔材', '半環孔材', '散孔材', '未標註'];

export const COMPARE_PRESETS = [
  { label: '紅檜 vs 臺灣扁柏', left: '紅檜', right: '臺灣扁柏', hint: '臺灣雙檜經典辨識' },
  { label: '櫸木 vs 楝樹', left: '櫸木', right: '楝樹', hint: '環孔材大山紋對照' },
  { label: '相思樹 vs 樟樹', left: '相思樹', right: '樟樹', hint: '深色重硬 vs 芳樟散孔' },
  { label: '臺灣杉 vs 巒大杉', left: '臺灣杉', right: '巒大杉', hint: '針葉五木雙杉比對' },
  { label: '牛樟 vs 樟樹', left: '牛樟', right: '樟樹', hint: '樟科雕刻名材比較' },
  { label: '大葉 vs 小葉桃花心木', left: '大葉桃花心木', right: '小葉桃花心木', hint: '桃花心木雙姊妹種' },
  { label: '光蠟樹 vs 櫸木', left: '光蠟樹', right: '櫸木', hint: '白雞油 vs 紅雞油' },
];

export function normalizeWoodName(name = '') {
  return String(name).trim().replace(/台/g, '臺').replace(/臘/g, '蠟');
}

function cleanRefString(str = '') {
  const cleaned = String(str).replace(/\s+/g, ' ').trim();
  if (!cleaned || cleaned === '-') return '';
  return cleaned;
}

function parseReferenceNames(refStr = '') {
  const cleaned = cleanRefString(refStr);
  if (!cleaned) return [];
  return cleaned
    .split(/[、；;,，]/)
    .map((s) => s.replace(/\s+/g, '').trim())
    .filter(Boolean);
}

function buildOfficialMap() {
  const map = new Map();
  const list = Array.isArray(officialData?.woods) ? officialData.woods : [];

  for (const entry of list) {
    const key = normalizeWoodName(entry.name);
    if (!map.has(key)) {
      map.set(key, {
        ...entry,
        officialIds: entry.id ? [entry.id] : [],
        detailUrls: entry.detailUrl ? [entry.detailUrl] : [],
        specs: { ...(entry.specs || {}) },
        notes: Array.isArray(entry.notes) ? [...entry.notes] : [],
      });
    } else {
      const existing = map.get(key);
      if (entry.id && !existing.officialIds.includes(entry.id)) {
        existing.officialIds.push(entry.id);
      }
      if (entry.detailUrl && !existing.detailUrls.includes(entry.detailUrl)) {
        existing.detailUrls.push(entry.detailUrl);
      }
      if (entry.specs) {
        existing.specs = { ...existing.specs, ...entry.specs };
      }
      if (Array.isArray(entry.notes)) {
        for (const n of entry.notes) {
          if (n && !existing.notes.includes(n)) existing.notes.push(n);
        }
      }
    }
  }
  return map;
}

function buildMetadataMap() {
  const map = new Map();
  const list = Array.isArray(metadataFile?.woods) ? metadataFile.woods : [];
  for (const entry of list) {
    const key = normalizeWoodName(entry.name);
    if (key) map.set(key, entry);
  }
  return map;
}

const officialMap = buildOfficialMap();
const metadataMap = buildMetadataMap();

export const MERGED_WOODS = (manifest?.woods || []).map((item) => {
  const key = normalizeWoodName(item.name);
  const official = officialMap.get(key) || null;
  const meta = metadataMap.get(key) || null;

  const officialRefs = parseReferenceNames(official?.referenceNames);
  const metaAliases = Array.isArray(meta?.aliases) ? meta.aliases : [];
  const allAliases = Array.from(
    new Set([...officialRefs, ...metaAliases].filter((a) => a && a !== item.name))
  );

  const scientificName =
    (official?.scientificName || '').trim() ||
    (meta?.scientificName || '').trim() ||
    '';

  const specs = official?.specs && typeof official.specs === 'object' ? official.specs : {};
  const notes = Array.isArray(official?.notes)
    ? official.notes.filter((n) => typeof n === 'string' && n.trim().length > 0)
    : [];

  return {
    id: item.id,
    officialId: official?.id || null,
    officialIds: official?.officialIds || [],
    name: item.name,
    fullName: (official?.fullName || item.name).trim(),
    category: item.category,
    officialCategory: official?.category || item.category,
    coverImage: item.coverImage,
    imageCount: item.imageCount,
    images: item.images,

    // Official data fields
    scientificName,
    englishName: (official?.englishName || '').trim(),
    family: (official?.family || '').trim(),
    referenceNames: cleanRefString(official?.referenceNames || ''),
    origin: (official?.origin || '').trim(),
    detailUrl: official?.detailUrl || '',
    detailUrls: official?.detailUrls || [],
    specs,
    notes,

    // Curated woodworking / identification metadata
    aliases: allAliases,
    poreType: (meta?.poreType || '').trim(),
    color: (meta?.color || '').trim(),
    grain: (meta?.grain || '').trim(),
    scent: (meta?.scent || '').trim(),
    texture: (meta?.texture || '').trim(),
    properties: (meta?.properties || '').trim(),
    uses: (meta?.uses || '').trim(),

    hasCuratedMetadata: Boolean(
      meta &&
        (meta.poreType ||
          meta.color ||
          meta.grain ||
          meta.scent ||
          meta.texture ||
          meta.properties ||
          meta.uses)
    ),
  };
});

export const ARCHIVE_STATS = {
  generatedAt: manifest?.generatedAt || '',
  officialSource: officialData?.source || '國家林產技術平臺',
  officialExportedAt: officialData?.exportedAt || '',
  totalSpecies: MERGED_WOODS.length,
  totalImages: manifest?.totalImages || 0,
  coniferCount: MERGED_WOODS.filter((w) => w.category === '針葉樹').length,
  broadleafCount: MERGED_WOODS.filter((w) => w.category === '闊葉樹').length,
};

export function loadUserNotes() {
  try {
    const raw = localStorage.getItem(USER_NOTES_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveUserNote(woodName, text) {
  const all = loadUserNotes();
  const trimmed = text.trim();
  if (trimmed) {
    all[woodName] = { text, updatedAt: new Date().toISOString() };
  } else {
    delete all[woodName];
  }
  try {
    localStorage.setItem(USER_NOTES_STORAGE_KEY, JSON.stringify(all));
  } catch {
    // ignore quota error
  }
  return all;
}

export function loadFlashcardProgress() {
  try {
    const raw = localStorage.getItem(FLASHCARD_PROGRESS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function saveFlashcardProgress(progressMap) {
  try {
    localStorage.setItem(FLASHCARD_PROGRESS_KEY, JSON.stringify(progressMap));
  } catch {
    // ignore quota error
  }
}
