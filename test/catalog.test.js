import test from 'node:test';
import assert from 'node:assert/strict';
import {cleanCatalog,filterRows,readFavorites,writeFavorites} from '../src/catalog.js';
const row={id:'foo',name:'Lámpara móvil',source:'https://github.com/owner/project',category:'Decoración',model:'https://raw.githubusercontent.com/owner/project/sha/piece.STL',published:'2026-12-03'};
test('catalog validates origins and deduplicates',()=>{const a=cleanCatalog([row,row,null,{...row,id:'bar',source:'javascript:alert(1)'},{...row,id:'other',model:'https://evil.test/x.stl'}]);assert.deepEqual(a.map(x=>[x.id,x.kind]),[['foo','STL'],['other','']]);});
test('search ignores diacritics and respects tabs',()=>{const a=cleanCatalog([row]);assert.equal(filterRows(a,'Decoración','lampara movil',new Set()).length,1);assert.equal(filterRows(a,'Mecánica','',new Set()).length,0);assert.equal(filterRows(a,'Favoritos','',new Set(['foo'])).length,1);assert.equal(filterRows(a,'Novedades','',new Set(),Date.parse('2027-01-01')).length,0);});
test('favorite storage survives a new session; blocked storage has a fallback',()=>{const state=new Map();const storage={setItem:(k,v)=>state.set(k,v),getItem:k=>state.get(k)};assert.equal(writeFavorites(storage,new Set(['foo'])),true);assert.deepEqual([...readFavorites(storage)],['foo']);assert.equal(writeFavorites(null,new Set()),false);assert.equal(readFavorites(null).size,0);});

test('curated model cards retain categories, trusted photos and their source platform', () => {
  const [figure, animal, utility] = cleanCatalog([
    {...row, id:'figure', category:'Personajes', source:'https://makerworld.com/en/models/21960', photo:'https://makerworld.bblmw.com/example.jpg'},
    {...row, id:'animal', category:'Animales', source:'https://www.thingiverse.com/thing:2738211', photo:'https://evil.test/example.jpg'},
    {...row, id:'utility', category:'Utilidad', source:'https://www.printables.com/model/494859'},
  ]);
  assert.equal(figure.platform, 'MakerWorld');
  assert.equal(figure.photo, 'https://makerworld.bblmw.com/example.jpg');
  assert.equal(animal.photo, '');
  assert.deepEqual(filterRows([figure, animal, utility], 'Utilidad', 'printables', new Set()).map(item => item.id), ['utility']);
});
