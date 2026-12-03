import './style.css';
import {filterRows,getCatalog,readFavorites,tags,writeFavorites} from './catalog.js';
import {pwa} from './pwa.js';
const $=id=>document.getElementById(id), grid=$('grid'), filters=$('filters'), status=$('status'), search=$('search'), dialog=$('detail'), detail=$('detail-body'), base=import.meta.env.BASE_URL;
let items=[],tab='Todo',live=false,loading=true,preview,dispose,noticeTimer,clicked;
const storage=(()=>{try{return localStorage}catch{return null}})(),favs=readFavorites(storage);
function el(tag,cls,text){const node=document.createElement(tag);if(cls)node.className=cls;if(text!=null)node.textContent=text;return node}
function showNotice(msg){clearTimeout(noticeTimer);$('notice').textContent=msg;$('notice').hidden=false;noticeTimer=setTimeout(()=>$('notice').hidden=true,4800)}
const symbols={'Mecánica':'⚙','Decoración':'◇','Tecnología':'◈','Utilidad':'⬡'};
function card(row){
 const article=el('article','card'), open=el('button','open');open.type='button';open.setAttribute('aria-label','Ver diseño: '+row.name);
 const art=el('span','card-art'),mark=el('span','symbol',symbols[row.category]);mark.setAttribute('aria-hidden','true');art.append(mark);
 if(row.photo){const img=el('img');img.src=row.photo;img.alt='';img.loading='lazy';img.referrerPolicy='no-referrer';const label=el('span','badge',row.photoKind);img.addEventListener('error',()=>{img.remove();label.remove()});art.append(img,label)}
 const copy=el('span','card-copy');copy.append(el('span','meta',row.category+' · '+(row.kind||(row.maker?'MakerWorld':'Archivos del autor'))),el('strong',null,row.name),el('span','desc',row.summary));
 open.append(art,copy);open.onclick=()=>{clicked=open;openDetail(row)};
 const save=el('button','save',favs.has(row.id)?'♥':'♡');save.type='button';save.setAttribute('aria-pressed',String(favs.has(row.id)));save.setAttribute('aria-label','Favorito: '+row.name);
 save.onclick=()=>{if(favs.has(row.id))favs.delete(row.id);else favs.add(row.id);if(!writeFavorites(storage,favs))showNotice('Tu navegador no pudo guardar los favoritos.');save.textContent=favs.has(row.id)?'♥':'♡';save.setAttribute('aria-pressed',String(favs.has(row.id)));if(tab==='Favoritos'){render();filters.lastElementChild?.focus()}};
 article.append(open,save);return article;
}
function render(){const result=filterRows(items,tab,search.value,favs); status.textContent=loading?'Cargando diseños…':result.length+' '+(result.length===1?'diseño':'diseños')+(live?' · Catálogo al día':' · Colección base');if(!loading&&!result.length){grid.replaceChildren(el('p','empty',tab==='Favoritos'?'Todavía no hay favoritos. Toca el corazón de un diseño para guardarlo.':'No hay diseños que coincidan con esta búsqueda.'));return}grid.replaceChildren(...result.map(card))}
function link(name,url,cls='ghost'){const a=el('a',cls,name);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a}
async function downloadModel(row){
 try{
  const res=await fetch(row.model,{signal:AbortSignal.timeout(20000)});
  if(!res.ok)throw Error();
  const reader=res.body.getReader(), chunks=[];let size=0;
  for(;;){const {value,done}=await reader.read();if(done)break;size+=value.length;if(size>30*1024*1024){await reader.cancel();throw Error()}chunks.push(value)}
  const url=URL.createObjectURL(new Blob(chunks,{type:'application/octet-stream'})),a=el('a');a.href=url;a.download=decodeURIComponent(new URL(row.model).pathname.split('/').pop());document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
  showNotice('Descarga iniciada. Abre el archivo en Bambu Studio.');
 }catch{showNotice('No pudimos descargar el archivo. Usa «Ver proyecto y archivos del autor».')}
}
function closePreview(){preview?.abort();preview=null;dispose?.();dispose=null}
function openDetail(row){
 closePreview();
 const top=el('div','dialog-top'),topCopy=el('div'), title=el('h2',null,row.name);title.id='dialog-title';
 topCopy.append(el('p','meta',row.category+' · '+row.license),title);
 const close=el('button','close','×');close.type='button';close.setAttribute('aria-label','Cerrar diseño');close.onclick=()=>dialog.close();top.append(topCopy,close);
 const summary=el('p',null,row.summary+(row.creator?' Autor: '+row.creator+'.':''));
 const facts=el('ul');for(const n of row.notes)facts.append(el('li',null,n));
 facts.append(el('li',null,'Confirma las dimensiones, el filamento y el perfil P2S antes de imprimir. No se verificó una impresión física.'));
 const actions=el('div','dialog-links');
 if(row.maker)actions.append(link('Ver perfil en MakerWorld ↗',row.source,'primary'));
 else {
  if(row.model){const download=el('button','primary','Descargar '+row.kind+' de muestra ↓');download.type='button';download.onclick=async()=>{download.disabled=true;try{await downloadModel(row)}finally{download.disabled=false}};actions.append(download)}
  actions.append(link('Ver proyecto y archivos del autor ↗',row.source,row.model?'ghost':'primary'));
 }
 const viewer=el('div','viewer'),tip=el('p','view-tip',row.kind==='STL'?'Vista de una pieza, no del proyecto montado. Arrastra para girar y pellizca para acercar.':'La ficha original puede incluir fotos y archivos que no se pueden previsualizar aquí.');
 if(row.kind==='STL'){
  const load=el('button','primary','Cargar vista 3D');load.type='button';viewer.append(load);
  load.onclick=async()=>{const request=new AbortController();preview=request;const timeout=AbortSignal.any([request.signal,AbortSignal.timeout(15000)]);viewer.textContent='Cargando vista 3D…';try{const {mountPreview}=await import('./preview.js');if(request.signal.aborted)return;const end=await mountPreview(viewer,row,timeout);if(request.signal.aborted)end();else dispose=end}catch{if(!request.signal.aborted){viewer.textContent='No se pudo mostrar esta pieza. Puedes descargar el archivo o abrir el proyecto original.'}}};
 }else if(row.photo){const photo=el('img');photo.src=row.photo;photo.alt=row.photoKind+' de '+row.name;photo.referrerPolicy='no-referrer';photo.onerror=()=>{viewer.textContent='La vista no está disponible; consulta el proyecto original.'};viewer.append(photo)}else viewer.textContent=row.maker?'Busca un perfil para P2S en MakerWorld.':'Este diseño no tiene una vista 3D directa.';
 detail.replaceChildren(top,summary,viewer,tip,facts,actions);dialog.showModal();close.focus();
}
dialog.addEventListener('close',()=>{closePreview();clicked?.focus()});
dialog.onclick=e=>{if(e.target===dialog){const rect=dialog.getBoundingClientRect();if(e.clientX<rect.left||e.clientX>rect.right||e.clientY<rect.top||e.clientY>rect.bottom)dialog.close()}};
for(const name of tags){const b=el('button','chip',name);b.type='button';b.setAttribute('aria-pressed',String(tab===name));b.onclick=()=>{tab=name;for(const c of filters.children)c.setAttribute('aria-pressed',String(c===b));render()};filters.append(b)}
search.oninput=render;render();
async function refresh(){const result=await getCatalog(base);if(result.rows.length||!items.length){items=result.rows;live=result.live;}loading=false;render()}
void refresh();document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh()});window.addEventListener('online',refresh);
pwa(base,showNotice);
