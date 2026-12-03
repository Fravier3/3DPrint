let promptEvent,registration,reloading=false,checked=0;export function pwa(base,notice){
 const install=document.querySelector('#install'), update=document.querySelector('#update');
 window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();promptEvent=e;install.hidden=false});
 window.addEventListener('appinstalled',()=>{promptEvent=null;install.hidden=true;notice('3DPrint instalada.')});
 if(matchMedia('(display-mode: standalone)').matches||navigator.standalone)install.hidden=true;
 install.addEventListener('click',async()=>{if(promptEvent){const next=promptEvent;promptEvent=null;await next.prompt();await next.userChoice;return}notice(/iPad|iPhone|iPod/.test(navigator.userAgent)?'En Safari toca Compartir y Añadir a pantalla de inicio.':'En Chrome abre el menú ⋮ y elige Instalar app o Añadir a pantalla de inicio.')});
 if(!('serviceWorker' in navigator)||import.meta.env.DEV)return;
 const show=()=>{if(registration?.waiting&&navigator.serviceWorker.controller)update.hidden=false};
 const check=()=>{if(registration&&Date.now()-checked>20000){checked=Date.now();registration.update().catch(()=>{})}};
 navigator.serviceWorker.register(base+'sw.js').then(r=>{
  registration=r;show();check();r.addEventListener('updatefound',()=>r.installing?.addEventListener('statechange',show));
 }).catch(()=>{});
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)check()});
 window.addEventListener('online',()=>{checked=0;check()});
 update.addEventListener('click',()=>{if(!registration?.waiting)return;reloading=true;registration.waiting.postMessage('ACTIVATE');update.hidden=true});
 navigator.serviceWorker.addEventListener('controllerchange',()=>{if(reloading){reloading=false;location.reload()}});
}
