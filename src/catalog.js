const categories = ['Utilidad', 'Personajes', 'Animales', 'Decoración', 'Mecánica', 'Tecnología'];

export const filters = [
  ['Todo', 'Todos'],
  ['Directas', 'Descarga directa'],
  ['Utilidad', 'Cosas útiles'],
  ...categories.slice(1).map(category => [category, category]),
  ['Novedades', 'Novedades'],
  ['Favoritos', 'Favoritos'],
];

export const catalogs = [
  { name: 'MakerWorld', url: 'https://makerworld.com/en', description: 'Modelos con perfiles de impresión para Bambu Lab.', color: 'green' },
  { name: 'Printables', url: 'https://www.printables.com/', description: 'Piezas útiles, colecciones y archivos STL.', color: 'orange' },
  { name: 'Thingiverse', url: 'https://www.thingiverse.com/', description: 'Figuras, accesorios y diseños de la comunidad.', color: 'blue' },
  { name: 'Thangs', url: 'https://thangs.com/', description: 'Busca modelos en distintas bibliotecas.', color: 'violet' },
];

const sources = new Map([
  ['github.com', 'GitHub'],
  ['makerworld.com', 'MakerWorld'],
  ['www.makerworld.com', 'MakerWorld'],
  ['printables.com', 'Printables'],
  ['www.printables.com', 'Printables'],
  ['www.thingiverse.com', 'Thingiverse'],
  ['thingiverse.com', 'Thingiverse'],
  ['www.makeronline.com', 'Makeronline'],
  ['thangs.com', 'Thangs'],
]);

const modelHosts = ['fravier3.github.io', 'raw.githubusercontent.com', 'files.printables.com'];
const sourceHosts = [...sources.keys()];
const printableFile = /\.(stl|3mf)$/i;
const photoHosts = [
  ...modelHosts,
  'media.printables.com',
  'files.printables.com',
  'makerworld.bblmw.com',
  'cdn.thingiverse.com',
  'cdn-acop.makeronline.com',
];

function httpsHost(value, hosts) {
  try {
    const url = new URL(value);
    if (url.hostname === 'fravier3.github.io' && !/^\/3DPrint\/figuras\/[a-z0-9-]+\/[a-zA-Z0-9_-]+\.(?:3mf|stl|png)$/.test(url.pathname)) return '';
    return url.protocol === 'https:' && !url.username && !url.password && hosts.includes(url.host) ? url.href : '';
  } catch {
    return '';
  }
}

const named = (value, length) => typeof value === 'string' ? value.trim().slice(0, length) : '';

function cleanFile(value) {
  const href = httpsHost(value, modelHosts);
  if (!href) return null;
  const { hostname, pathname, search, hash } = new URL(href);
  const format = pathname.match(printableFile)?.[1].toUpperCase();
  if (!format || search || hash) return null;
  if (hostname === 'files.printables.com' && !pathname.startsWith('/media/prints/')) return null;
  return { url: href, format };
}

function cleanDownload(value, bundled) {
  if (!value || !['STL', '3MF', 'STL/3MF'].includes(value.format)) return null;
  const { method, format } = value;
  if (method === 'file') {
    const file = cleanFile(value.url);
    return file?.format === format ? { method, ...file } : null;
  }
  if (method === 'bundle') {
    if (!Array.isArray(value.files) || value.files.length < 2 || value.files.length > 50) return null;
    const files = value.files.map(cleanFile);
    if (files.some(file => !file || !format.split('/').includes(file.format))) return null;
    if (new Set(files.map(file => file.url)).size !== files.length) return null;
    return { method, format, files: files.map(file => file.url) };
  }
  if (method !== 'archive') return null;
  if (bundled && value.url === './downloads/gridfinity-p2s.zip') return { method, format, url: value.url };
  const href = httpsHost(value.url, ['github.com']);
  if (!href) return null;
  const { pathname, search, hash } = new URL(href);
  return !search && !hash && /^\/[^/]+\/[^/]+\/(?:archive\/refs\/(?:heads|tags)\/.+|releases\/download\/[^/]+\/[^/]+)\.zip$/i.test(pathname)
    ? { method, format, url: href }
    : null;
}

export function cleanCatalog(raw, { bundled = false } = {}) {
  if (!Array.isArray(raw)) return [];
  const seen = new Set();
  return raw.slice(0, 500).flatMap(row => {
    if (!row || typeof row !== 'object') return [];
    const id = named(row.id, 90);
    const name = named(row.name, 110);
    const source = httpsHost(row.source, sourceHosts);
    if (!/^[a-z0-9-]+$/.test(id) || !name || !source || seen.has(id)) return [];

    const download = cleanDownload(row.download, bundled);
    if (!download && !(bundled && row.reference === true)) return [];
    const platform = sources.get(new URL(source).hostname);
    const model = httpsHost(row.model, modelHosts) || (download?.method === 'file' ? download.url : '');
    const extension = model ? new URL(model).pathname.match(printableFile)?.[1] : '';
    const kind = extension?.toUpperCase() || '';
    const notes = Array.isArray(row.notes) ? row.notes.slice(0, 5).map(note => named(note, 185)).filter(Boolean) : [];
    seen.add(id);
    return [{
      id, name, source, platform, download, kind, model: kind ? model : '',
      category: categories.includes(row.category) ? row.category : 'Utilidad',
      maker: platform === 'MakerWorld',
      photo: httpsHost(row.photo, photoHosts),
      photoKind: row.photoKind === 'Foto publicada' ? 'Foto publicada' : 'Vista publicada',
      creator: named(row.creator, 70),
      summary: named(row.summary, 280),
      license: named(row.license, 65) || 'Ver licencia del autor',
      published: named(row.published, 30),
      notes,
    }];
  });
}

const normalize = text => text.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
export function filterRows(rows, tab, query, favorites, now = Date.now()) {
  const terms = normalize(query.trim()).split(/\s+/).filter(Boolean);
  const today = Date.parse(new Date(now).toLocaleDateString('en-CA', { timeZone: 'America/Puerto_Rico' }) + 'T00:00:00Z');
  return rows.filter(row => {
    if (tab === 'Directas' && !row.download) return false;
    if (tab === 'Favoritos' && !favorites.has(row.id)) return false;
    if (tab === 'Novedades' && !(Date.parse(row.published) >= today - 14 * 86400000 && Date.parse(row.published) <= today)) return false;
    if (categories.includes(tab) && row.category !== tab) return false;
    const text = normalize([row.name, row.creator, row.category, row.summary, row.download?.format, row.platform, ...row.notes].join(' '));
    return terms.every(term => text.includes(term));
  });
}

export function readFavorites(storage) {
  try {
    const items = JSON.parse(storage.getItem('3dprint-favorites-v1') || '[]');
    return new Set(Array.isArray(items) ? items.filter(item => typeof item === 'string') : []);
  } catch {
    return new Set();
  }
}

export function writeFavorites(storage, favorites) {
  try {
    storage.setItem('3dprint-favorites-v1', JSON.stringify([...favorites]));
    return true;
  } catch {
    return false;
  }
}

export async function getCatalog(base, fallback, showIncluded) {
  const options = { cache: 'no-store', signal: globalThis.AbortSignal?.timeout?.(5500) };
  const included = fetch(base + 'catalog.json', options).then(response => response.ok ? response.json() : []).then(rows => cleanCatalog(rows, { bundled: true })).then(rows => rows.length ? rows : fallback).catch(() => fallback);
  if (showIncluded) void included.then(showIncluded);
  try {
    const config = await fetch(base + 'db.json', options).then(response => response.ok ? response.json() : null);
    if (!config || !/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(config.url) || !config.key?.startsWith('sb_publishable_')) {
      return { rows: await included, live: false };
    }
    const response = await fetch(config.url + '/rest/v1/print3d_catalog?select=entry&order=added_at.desc&limit=200', {
      headers: { apikey: config.key },
      signal: globalThis.AbortSignal?.timeout?.(5500),
      cache: 'no-store',
    });
    if (!response.ok) throw new Error('Catálogo en línea no disponible');
    const remote = cleanCatalog((await response.json()).map(row => row.entry));
    const local = await included;
    const updates = new Map(remote.map(row => [row.id, row]));
    const localIds = new Set(local.map(row => row.id));
    const additions = remote.filter(row => !localIds.has(row.id));
    return { rows: [...additions, ...local.map(row => updates.get(row.id) || row)], live: true };
  } catch {
    return { rows: await included, live: false };
  }
}
