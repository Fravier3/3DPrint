import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { cleanCatalog, filterRows, readFavorites, writeFavorites } from '../src/catalog.js';

const file = 'https://raw.githubusercontent.com/owner/project/sha/piece.STL';
const row = {
  id: 'foo',
  name: 'Lámpara móvil',
  source: 'https://github.com/owner/project',
  category: 'Decoración',
  download: { method: 'file', format: 'STL', url: file },
  published: '2026-12-03',
};

test('catalog validates origins and deduplicates', () => {
  const result = cleanCatalog([row, row, null, { ...row, id: 'bar', source: 'javascript:alert(1)' }]);
  assert.deepEqual(result.map(item => [item.id, item.kind, item.model]), [['foo', 'STL', file]]);
});

test('search ignores diacritics and respects tabs', () => {
  const items = cleanCatalog([row]);
  assert.equal(filterRows(items, 'Decoración', 'lampara movil stl', new Set()).length, 1);
  assert.equal(filterRows(items, 'Mecánica', '', new Set()).length, 0);
  assert.equal(filterRows(items, 'Favoritos', '', new Set(['foo'])).length, 1);
  assert.equal(filterRows(items, 'Novedades', '', new Set(), Date.parse('2027-01-01')).length, 0);
});

test('favorite storage survives a new session; blocked storage has a fallback', () => {
  const state = new Map();
  const storage = { setItem: (key, value) => state.set(key, value), getItem: key => state.get(key) };
  assert.equal(writeFavorites(storage, new Set(['foo'])), true);
  assert.deepEqual([...readFavorites(storage)], ['foo']);
  assert.equal(writeFavorites(null, new Set()), false);
  assert.equal(readFavorites(null).size, 0);
});

test('curated model cards retain categories, trusted photos and their source platform', () => {
  const [figure, animal, utility] = cleanCatalog([
    { ...row, id: 'figure', category: 'Personajes', source: 'https://makerworld.com/en/models/21960', photo: 'https://makerworld.bblmw.com/example.jpg' },
    { ...row, id: 'animal', category: 'Animales', source: 'https://www.thingiverse.com/thing:2738211', photo: 'https://evil.test/example.jpg' },
    { ...row, id: 'utility', category: 'Utilidad', source: 'https://www.printables.com/model/494859' },
  ]);
  assert.equal(figure.platform, 'MakerWorld');
  assert.equal(figure.photo, 'https://makerworld.bblmw.com/example.jpg');
  assert.equal(animal.photo, '');
  assert.deepEqual(filterRows([figure, animal, utility], 'Utilidad', 'printables', new Set()).map(item => item.id), ['utility']);
});

test('each bundled design has a valid download and multi-part projects keep the full package separate from the preview', async () => {
  const entries = JSON.parse(await readFile(new URL('../public/catalog.json', import.meta.url)));
  const cleaned = cleanCatalog(entries);
  assert.ok(entries.length >= 20);
  assert.equal(cleaned.length, entries.length);
  const iris = cleaned.find(item => item.id === 'iris');
  assert.equal(iris.download.method, 'archive');
  assert.notEqual(iris.download.url, iris.model);
  assert.equal(cleaned.find(item => item.id === 'capybara-flexi').download.format, '3MF');
});

test('new entries need a recognized files page or an actual downloadable format', () => {
  const candidates = [
    { ...row, download: undefined },
    { ...row, download: { method: 'file', format: '3MF', url: file } },
    { ...row, download: { method: 'file', format: 'STL', url: 'https://evil.test/model.stl' } },
    { ...row, download: { method: 'files', format: 'STL', url: 'https://www.printables.com/' } },
    { ...row, download: { method: 'archive', format: 'STL', url: 'https://github.com/owner/project' } },
  ];
  assert.deepEqual(cleanCatalog(candidates), []);
  const download = { method: 'files', format: 'STL', url: 'https://www.printables.com/model/123-example/files' };
  assert.equal(cleanCatalog([{ ...row, download }])[0].download.url, download.url);
});
