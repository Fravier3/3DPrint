export const tags=['Todo','Novedades','Mecánica','Decoración','Tecnología','Utilidad','Favoritos'];
const httpsHost=(value,hosts)=>{try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&hosts.includes(u.hostname)?u.href:''}catch{return ''}};
const sources=['github.com','makerworld.com','www.makerworld.com','www.printables.com','printables.com'];
const modelHosts=['raw.githubusercontent.com'];
const named=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
export function cleanCatalog(raw){
 if(!Array.isArray(raw))return [];
 const seen=new Set();return raw.slice(0,500).flatMap(row=>{
  if(!row||typeof row!=='object')return [];
  const id=named(row.id,90),name=named(row.name,110),source=httpsHost(row.source,sources);
  if(!/^[a-z0-9-]+$/.test(id)||!name||!source||seen.has(id))return [];
  const category=tags.slice(2,-1).includes(row.category)?row.category:'Utilidad';
  const maker=source.includes('://makerworld.com/')||source.includes('://www.makerworld.com/');
  const model=httpsHost(row.model,modelHosts);
  const kind=/\.3mf$/i.test(model)?'3MF':/\.stl$/i.test(model)?'STL':'';
  const list=Array.isArray(row.notes)?row.notes.slice(0,5).map(n=>named(n,185)).filter(Boolean):[];
  seen.add(id);return [{id,name,source,category,maker,kind,model:kind?model:'',photo:httpsHost(row.photo,modelHosts),photoKind:row.photoKind==='Foto publicada'?'Foto publicada':'Vista publicada',creator:named(row.creator,70),summary:named(row.summary,280),license:named(row.license,65)||'Ver licencia del autor',published:named(row.published,30),notes:list}];
 });
}
const norm=s=>s.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu,'');
export function filterRows(rows,tab,query,favs,now=Date.now()){
 const q=norm(query.trim());return rows.filter(row=>{
  if(tab==='Favoritos'&&!favs.has(row.id))return false;
  if(tab==='Novedades'&&!(Date.parse(row.published)>=now-14*86400000&&Date.parse(row.published)<=now))return false;
  if(tags.slice(2,-1).includes(tab)&&row.category!==tab)return false;
  return !q||q.split(/\s+/).every(t=>norm([row.name,row.creator,row.category,row.summary,row.kind].join(' ')).includes(t));
 });
}
export function readFavorites(storage){try{const data=JSON.parse(storage.getItem('3dprint-favorites-v1')||'[]');return new Set(Array.isArray(data)?data.filter(x=>typeof x==='string'):[])}catch{return new Set()}}
export function writeFavorites(storage,favs){try{storage.setItem('3dprint-favorites-v1',JSON.stringify([...favs]));return true}catch{return false}}
export async function getCatalog(base){
 const force={signal:AbortSignal.timeout(5500)};
 const recent=fetch(base+'catalog.json',force).then(r=>r.ok?r.json():[]).then(cleanCatalog).catch(()=>[]);
 try {
  const config=await fetch(base+'db.json',force).then(r=>r.ok?r.json():null);
  if(!config||!/^https:\/\/[a-z0-9]+\.supabase\.co$/.test(config.url)||!config.key?.startsWith('sb_publishable_'))return {rows:await recent,live:false};
  const response=await fetch(config.url+'/rest/v1/print3d_catalog?select=entry&order=added_at.desc&limit=200',{headers:{apikey:config.key},signal:AbortSignal.timeout(5500),cache:'no-store'});
  if(!response.ok)throw Error('Catálogo en línea no disponible');
  const arr=await response.json();const live=cleanCatalog(arr.map(i=>i.entry));
  return {rows:cleanCatalog([...live,...await recent]),live:true};
 }catch{return {rows:await recent,live:false}}
}
