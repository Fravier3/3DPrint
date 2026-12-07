import { Box3,Color,DirectionalLight,GridHelper,HemisphereLight,Mesh,MeshStandardMaterial,PerspectiveCamera,OrthographicCamera,Scene,Vector3,WebGLRenderer } from 'three';
import {STLLoader} from 'three/addons/loaders/STLLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {canvasViewer} from './preview-canvas.js';
const LIMIT=20*1024*1024;
export async function mountPreview(host,row,signal){
 const response=await fetch(row.model,{signal,mode:'cors'});
 if(!response.ok||Number(response.headers.get('Content-Length'))>LIMIT)throw Error('Modelo no disponible');
 const reader=response.body?.getReader();if(!reader)throw Error('Modelo no disponible');
 let bytes=0,blocks=[];try{for(;;){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>LIMIT){await reader.cancel();throw Error('Modelo demasiado grande')}blocks.push(value)}}finally{reader.releaseLock()}
 const data=new Uint8Array(bytes);let offset=0;for(const chunk of blocks){data.set(chunk,offset);offset+=chunk.length}if(signal.aborted)return ()=>{};
 let root,renderer,controls,observer,grid,disposed=false;
 const dispose=()=>{if(disposed)return;disposed=true;observer?.disconnect();controls?.dispose();renderer?.dispose();renderer?.forceContextLoss();renderer?.domElement.remove();host.classList.remove('ready');root?.traverse(o=>{o.geometry?.dispose();for(const m of (Array.isArray(o.material)?o.material:[o.material]))m?.dispose()});grid?.geometry.dispose();grid?.material.dispose()};
 try{
  if(row.kind!=='STL')throw Error('Formato no disponible para vista previa');
  const geometry=new STLLoader().parse(data.buffer);if(!geometry?.attributes.position.count)throw Error('Sin malla');root=new Mesh(geometry,new MeshStandardMaterial({color:geometry.hasColors ? 0xffffff : 0xc8f489,vertexColors:Boolean(geometry.hasColors),metalness:.17,roughness:.43}));
  root.rotation.x=-Math.PI/2; const bounds=new Box3().setFromObject(root), size=bounds.getSize(new Vector3()), center=bounds.getCenter(new Vector3()), max=Math.max(size.x,size.y,size.z);
  if(!Number.isFinite(max)||max<=0)throw Error('Sin malla');
  root.position.sub(center);
  const scene=new Scene(); scene.background=new Color(0x102d23);
  const approvedView=row.id==='llavero-panerito';
  const camera=approvedView ? new OrthographicCamera(-44,44,44,-44,.1,max*30) : new PerspectiveCamera(36,1,max/160,max*30);
  if(approvedView){
   camera.position.set(70,69,91);
   camera.lookAt(0,0,0);
   camera.rotateZ(-Math.PI/12);
   camera.up.set(0,1,0).applyQuaternion(camera.quaternion);
  }else{
   camera.position.set(max*1.45,max*1.12,max*1.65);camera.lookAt(0,0,0);
  }
  const sun=new DirectionalLight(0xfff7df,3);sun.position.set(max,max*2,max);scene.add(new HemisphereLight(0xf0ffdd,0x294138,2),sun,root);
  grid=new GridHelper(max*2.6,18,0x587461,0x365446);grid.position.y=-size.y/2;scene.add(grid);
  const surface=document.createElement('canvas');const gl=surface.getContext('webgl2',{antialias:true,powerPreference:'low-power'});
  if(!gl){const off=canvasViewer(host,geometry,approvedView);return ()=>{off();dispose()}}
  renderer=new WebGLRenderer({canvas:surface,context:gl,antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(1.7,devicePixelRatio||1));renderer.domElement.setAttribute('aria-label','Visor interactivo de la pieza');host.replaceChildren(renderer.domElement);host.classList.add('ready');
  controls=new OrbitControls(camera,renderer.domElement);controls.minDistance=max*.9;controls.maxDistance=max*6;controls.enablePan=false;
  const draw=()=>renderer.render(scene,camera);
  const resize=()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;if(approvedView){
   const halfWidth=Math.max(44,28*w/h);
   camera.left=-halfWidth;camera.right=halfWidth;camera.top=halfWidth*h/w;camera.bottom=-camera.top;
  }else camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);draw()};
  controls.addEventListener('change',draw);observer=new ResizeObserver(resize);observer.observe(host);resize();return dispose;
 }catch(e){dispose();throw e}
}
