import './style.css';
import {catalogs,filterRows,filters as catalogFilters,getCatalog,readFavorites,writeFavorites} from './catalog.js';
import {pwa} from './pwa.js';
const $=id=>document.getElementById(id), grid=$('grid'), filters=$('filters'), status=$('status'), search=$('search'), dialog=$('detail'), detail=$('detail-body'), base=import.meta.env.BASE_URL;
let items=[],tab='Todo',loading=true,preview,dispose,noticeTimer,clicked,refreshRevision=0;
const storage=(()=>{try{return localStorage}catch{return null}})(),favs=readFavorites(storage);
function el(tag,cls,text){const node=document.createElement(tag);if(cls)node.className=cls;if(text!=null)node.textContent=text;return node}
function showNotice(msg){clearTimeout(noticeTimer);$('notice').textContent=msg;$('notice').hidden=false;noticeTimer=setTimeout(()=>$('notice').hidden=true,4800)}
const categories = {
 'Utilidad': ['utility', 'M3 8l9-4 9 4v10l-9 4-9-4V8Zm0 0 9 4 9-4m-9 4v10M8 6l9 4'],
 'Personajes': ['character', 'M8 21v-4m8 4v-4M5 13v-3h14v3m-2 4H7v-4m5-7a2 2 0 1 0 0-4 2 2 0 0 0 0 4ZM12 6v4'],
 'Animales': ['animal', 'M8 13c1-2 2-3 4-3s3 1 4 3l3 4c1 2-1 4-3 3l-4-1-4 1c-2 1-4-1-3-3l3-4ZM5 11a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm4-4a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm6 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4Zm4 4a2 2 0 1 0 0-4 2 2 0 0 0 0 4Z'],
 'Decoración': ['decor', 'M8 21h8m-4 0v-7M5 14h14l-3-9H8l-3 9Z'],
 'Mecánica': ['mechanical', 'M7 8V5m10 3V5M4 12H2m20 0h-2m-3 4v3M7 16v3m-3-7a8 8 0 1 0 16 0 8 8 0 0 0-16 0Zm5 0a3 3 0 1 0 6 0 3 3 0 0 0-6 0Z'],
 'Tecnología': ['tech', 'M7 7h10v10H7V7Zm3 3h4v4h-4v-4Zm0-3V3m4 4V3m-4 18v-4m4 4v-4M3 10h4m-4 4h4m10-4h4m-4 4h4'],
};
function categoryIcon(path) {
 const namespace = 'http://www.w3.org/2000/svg';
 const graphic = document.createElementNS(namespace, 'svg');
 graphic.setAttribute('viewBox', '0 0 24 24');
 graphic.setAttribute('aria-hidden', 'true');
 const line = document.createElementNS(namespace, 'path');
 line.setAttribute('d', path);
 graphic.append(line);
 return graphic;
}
function artwork(row, eager = false) {
 const [style, path] = categories[row.category];
 const art = el('span', 'card-art ' + style);
 art.append(categoryIcon(path));
 if (!row.photo) return art;
 const image = el('img');
 image.loading = eager ? 'eager' : 'lazy';
 image.decoding = 'async';
 image.referrerPolicy = 'no-referrer';
 image.alt = '';
 image.addEventListener('error', () => image.remove());
 image.src = row.photo;
 art.append(image);
 return art;
}
function card(row){
 const article=el('article','card'), open=el('button','open');open.type='button';open.setAttribute('aria-label','Ver diseño: '+row.name);
 const art=artwork(row);
 art.append(el('span','badge',row.category));
 const copy=el('span','card-copy');
 copy.append(el('span','meta',row.platform+' · '+row.download.format),el('strong',null,row.name),el('span','desc',row.summary));
 open.append(art,copy);open.onclick=()=>{clicked=open;openDetail(row)};
 const save=el('button','save',favs.has(row.id)?'♥':'♡');save.type='button';save.setAttribute('aria-pressed',String(favs.has(row.id)));save.setAttribute('aria-label','Favorito: '+row.name);
 save.onclick=()=>{if(favs.has(row.id))favs.delete(row.id);else favs.add(row.id);if(!writeFavorites(storage,favs))showNotice('Tu navegador no pudo guardar los favoritos.');save.textContent=favs.has(row.id)?'♥':'♡';save.setAttribute('aria-pressed',String(favs.has(row.id)));if(tab==='Favoritos'){render();filters.lastElementChild?.focus()}};
 const footer = el('div', 'card-actions');
 footer.append(downloadAction(row, 'card-download'));
 article.append(open, save, footer);
 return article;
}
function render(){const result=filterRows(items,tab,search.value,favs); status.textContent=loading?'Cargando diseños…':result.length+' '+(result.length===1?'diseño':'diseños');if(!loading&&!result.length){grid.replaceChildren(el('p','empty',tab==='Favoritos'?'Todavía no hay favoritos. Toca el corazón de un diseño para guardarlo.':'No hay diseños que coincidan con esta búsqueda.'));return}grid.replaceChildren(...result.map(card))}
function link(name,url,cls='ghost'){const a=el('a',cls,name);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
function downloadAction(row, className) {
 const { method, format, url, platform } = row.download;
 const formats = format.replace('/', ' o ');
 if (method === 'generator') return link('Generar y descargar STL', url, className);
 if (method === 'archive') return link('Descargar ZIP con ' + formats, url, className);
 if (method === 'files') {
  const anchor = link('Descargar ' + formats, url, className);
  anchor.title = 'Elegir los archivos en ' + platform;
  return anchor;
 }
 const button = el('button', className, 'Descargar ' + format);
 button.type = 'button';
 button.onclick = async () => {
  button.disabled = true;
  try { await downloadModel(url); } finally { button.disabled = false; }
 };
 return button;
}

async function downloadModel(fileUrl) {
 try {
  const response = await fetch(fileUrl, { signal: AbortSignal.timeout(20000) });
  if (!response.ok || !response.body || response.headers.get('Content-Type')?.includes('text/html')) throw new Error();
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  for (;;) {
   const { value, done } = await reader.read();
   if (done) break;
   size += value.length;
   if (size > 30 * 1024 * 1024) {
    await reader.cancel();
    throw new Error();
   }
   chunks.push(value);
  }
  if (!size) throw new Error();

  const url = URL.createObjectURL(new Blob(chunks, { type: 'application/octet-stream' }));
  const anchor = el('a');
  anchor.href = url;
  anchor.download = decodeURIComponent(new URL(fileUrl).pathname.split('/').pop());
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  showNotice('Descarga iniciada. Abre el archivo en Bambu Studio.');
 } catch {
  showNotice('La descarga directa falló. Abre la ficha del autor para obtener el archivo.');
 }
}
function closePreview(){preview?.abort();preview=null;dispose?.();dispose=null}
function openDetail(row){
 closePreview();
 const top=el('div','dialog-top'),topCopy=el('div'), title=el('h2',null,row.name);title.id='dialog-title';
 topCopy.append(el('p','meta',row.category+' · '+row.license),title);
 const close=el('button','close','×');close.type='button';close.setAttribute('aria-label','Cerrar diseño');close.onclick=()=>dialog.close();top.append(topCopy,close);
 const summary=el('p',null,row.summary+(row.creator?' Autor: '+row.creator+'.':''));
 const facts=el('ul');for(const n of row.notes)facts.append(el('li',null,n));
 const downloadBox = el('section', 'download-box');
 const downloadTitle = el('h3', null, 'Descargar para Bambu Studio');
 const { method, platform } = row.download;
 const instructions = {
  file: 'Abre el archivo en Bambu Studio, selecciona la P2S y lamina el modelo.',
  archive: 'Descomprime el ZIP e importa las piezas en Bambu Studio con el perfil P2S.',
  files: 'Elige los archivos en ' + platform + ' e impórtalos en Bambu Studio con el perfil P2S. Descomprime el ZIP si el autor agrupa las piezas.',
  generator: 'Elige el tamaño de la bandeja, genera el STL e impórtalo en Bambu Studio con el perfil P2S.',
 };
 downloadBox.append(downloadTitle, el('p', 'download-hint', instructions[method]));
 const actions = el('div','dialog-links');
 actions.append(downloadAction(row, 'primary'));
 downloadBox.append(actions);

 const original = link('Ficha del autor', row.source);
 original.className = 'author-link';
 if (row.maker) {
  actions.append(link('Abrir MakerWorld para Handy', row.source, 'ghost'));
  downloadBox.append(el('p', 'download-hint handy-hint', 'En Bambu Handy, elige un perfil para tu P2S si el diseñador ofrece uno.'));
 }
 const viewer=el('div','viewer'),tip=el('p','view-tip',row.kind==='STL'?'Arrastra para girar la pieza y pellizca para acercar.':row.photo?row.photoKind+' · '+row.platform:'Consulta las fotos y archivos en la ficha original.');
 if(row.kind==='STL'){
  const load=el('button','primary','Cargar vista 3D');load.type='button';if(row.photo){const cover=el('img');cover.referrerPolicy='no-referrer';cover.alt='';cover.onerror=()=>cover.remove();cover.src=row.photo;viewer.append(cover)}viewer.append(load);
  load.onclick=async()=>{const request=new AbortController();preview=request;const timeout=AbortSignal.any([request.signal,AbortSignal.timeout(15000)]);viewer.textContent='Cargando vista 3D…';try{const {mountPreview}=await import('./preview.js');if(request.signal.aborted)return;const end=await mountPreview(viewer,row,timeout);if(request.signal.aborted)end();else dispose=end}catch{if(!request.signal.aborted){viewer.textContent='No se pudo mostrar esta pieza. Puedes descargar el archivo o abrir el proyecto original.'}}};
 }else if(row.photo){const photo=el('img');photo.src=row.photo;photo.alt=row.photoKind+' de '+row.name;photo.referrerPolicy='no-referrer';photo.onerror=()=>{viewer.textContent='La vista no está disponible; consulta el proyecto original.'};viewer.append(photo)}else viewer.textContent=row.maker?'Busca un perfil para P2S en MakerWorld.':'Este diseño no tiene una vista 3D directa.';
 detail.replaceChildren(top, summary, downloadBox);
 if (row.kind === 'STL' || row.photo) detail.append(viewer, tip);
 if (facts.childElementCount) detail.append(facts);
 if (!row.maker) detail.append(original);
 dialog.showModal();
 close.focus();
}
dialog.addEventListener('close',()=>{closePreview();clicked?.focus()});
dialog.onclick=e=>{if(e.target===dialog){const rect=dialog.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)dialog.close()}};
for (const [value, label] of catalogFilters) {
 const button = el('button', 'chip', label);
 button.type = 'button';
 button.setAttribute('aria-pressed', String(tab === value));
 button.onclick = () => {
  tab = value;
  for (const filter of filters.children) filter.setAttribute('aria-pressed', String(filter === button));
  render();
 };
 filters.append(button);
}
for (const catalog of catalogs) {
 const anchor = link('', catalog.url, 'directory-link ' + catalog.color);
 anchor.append(el('strong', null, catalog.name), el('span', null, catalog.description));
 $('directory-grid').append(anchor);
}
const featured = $('featured');
function renderFeature() {
 const row = items.find(item => item.id === 'crystal-dragon');
 if (!row || !featured.hidden) return;
 const caption = featured.querySelector('.feature-caption');
 caption.firstElementChild.textContent = row.name;
 caption.lastElementChild.textContent = [row.creator, row.platform].filter(Boolean).join(' · ');
 featured.prepend(artwork(row, true));
 featured.onclick = () => {
  clicked = featured;
  openDetail(row);
 };
 featured.hidden = false;
}

search.oninput = render;
render();
async function refresh() {
 const revision = ++refreshRevision;
 const result = await getCatalog(base, rows => {
  if (revision !== refreshRevision || !loading || !rows.length) return;
  items = rows;
  loading = false;
  renderFeature();
  render();
 });
 if (revision !== refreshRevision) return;
 if (!loading && JSON.stringify(result.rows) === JSON.stringify(items)) return;
 if (result.rows.length || !items.length) items = result.rows;
 loading = false;
 renderFeature();
 render();
}
void refresh();
document.addEventListener('visibilitychange', () => { if (!document.hidden) void refresh(); });
window.addEventListener('online', refresh);
pwa(base, showNotice);
