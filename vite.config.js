import { readFileSync } from 'node:fs';
import { defineConfig } from 'vite';
import { catalogs, cleanCatalog } from './src/catalog.js';

const records = JSON.parse(readFileSync(new URL('./public/catalog.json', import.meta.url), 'utf8'));
const inventory = cleanCatalog(records, { bundled: true });
if (!inventory.length || inventory.length !== records.length) throw new Error('Inventario incluido incompleto');

function escapeHtml(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
}

function catalogCard(row) {
  const photo = row.photo ? `<img loading="lazy" src="${escapeHtml(row.photo)}" alt="">` : '';
  const actions = row.download?.files || [row.download?.url || row.source];
  const links = actions.map((url, index) => {
    const label = row.download?.files ? 'Descargar pieza ' + (index + 1) : row.download ? 'Descargar ' + (row.download.method === 'archive' ? 'ZIP' : row.download.format) : 'Ver en ' + row.platform;
    return `<a class="card-download" href="${escapeHtml(url)}">${escapeHtml(label)}</a>`;
  });
  return `<article class="card"><a class="open" href="${escapeHtml(row.source)}"><span class="card-art${row.id === 'llavero-panerito' ? ' panerito-art' : ''}">${photo}<span class="badge">${escapeHtml(row.category)}</span></span><span class="card-copy"><strong>${escapeHtml(row.name)}</strong><span class="desc">${escapeHtml(row.summary)}</span></span></a><div class="card-actions">${links.join(' ')}</div></article>`;
}

export default defineConfig(({ command }) => ({
  base: command === 'serve' ? '/' : '/3DPrint/',
  build: { sourcemap: false, minify: true, chunkSizeWarningLimit: 700 },
  define: { __INCLUDED_INVENTORY__: JSON.stringify(inventory) },
  plugins: [{
    name: 'initial-catalog',
    transformIndexHtml(html) {
      return html.replace('<!-- initial catalog -->', () => inventory.map(catalogCard).join('\n'))
        .replace('<!-- initial directories -->', () => catalogs.map(c => `<a class="directory-link ${c.color}" href="${escapeHtml(c.url)}"><strong>${escapeHtml(c.name)}</strong><span>${escapeHtml(c.description)}</span></a>`).join(''))
        .replace('<!-- initial count -->', inventory.length + ' diseños');
    },
  }],
}));
