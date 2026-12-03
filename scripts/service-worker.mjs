import {readdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const dir=new URL('../dist/',import.meta.url);
// A separate navigation URL lets already-installed clients bypass stale landing pages.
await writeFile(new URL('inventario.html',dir),await readFile(new URL('index.html',dir)));
const all=await readdir(dir,{recursive:true,withFileTypes:true});
const files=all.filter(x=>x.isFile()).map(x=>x.parentPath.replace(dir.pathname.replace(/\/$/,''),'').replace(/^\//,'')+'/'+x.name).map(x=>x.replace(/^\//,'')).sort();
const hash=createHash('sha256');for(const file of files){hash.update(file);hash.update(await readFile(new URL(file,dir)));}
const version='3dprint-'+hash.digest('hex').slice(0,14);const paths=[...new Set(['./',...files.map(f=>'./'+f)])];
await writeFile(new URL('sw.js',dir),`const C=${JSON.stringify(version)}, ASSETS=${JSON.stringify(paths)};
self.addEventListener('install',e=>e.waitUntil(caches.open(C).then(cache=>cache.addAll(ASSETS.map(path=>new Request(new URL(path,self.registration.scope),{cache:"reload"}))))));
self.addEventListener('message',e=>{if(e.data==='ACTIVATE')self.skipWaiting()});
self.addEventListener('activate',e=>e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('3dprint-')&&k!==C)await caches.delete(k);await self.clients.claim()})()));
self.addEventListener('fetch',e=>{
 const r=e.request,u=new URL(r.url),scope=new URL(self.registration.scope);
 if(r.method!=='GET'||u.origin!==scope.origin||!u.pathname.startsWith(scope.pathname))return;
 const relative='./'+u.pathname.slice(scope.pathname.length), same=ASSETS.includes(relative);
 if(r.mode==='navigate')e.respondWith(fetch(r,{cache:'reload'}).then(res=>res.ok?res:caches.open(C).then(x=>x.match('./inventario.html'))).catch(()=>caches.open(C).then(x=>x.match('./inventario.html'))));
 else if(same)e.respondWith(caches.open(C).then(async cache=>{if(relative==='./catalog.json'||relative==='./db.json'){try{const res=await fetch(r,{cache:"no-store"});if(res.ok){await cache.put(r,res.clone());return res}}catch{}}return await cache.match(r)||fetch(r)}));
});`);
