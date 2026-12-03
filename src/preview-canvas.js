// Geometry-only orbit viewer for phones or browser sessions without WebGL.
export function canvasViewer(host,geometry,approvedView=false){
 const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d');
 if(!ctx)throw Error('No hay contexto de dibujo');
 canvas.tabIndex=0;
 canvas.setAttribute('aria-label','Visor de pieza 3D: arrastra o usa las flechas para girar. Usa + y − para acercar.');
 const positions=geometry.attributes.position.array,count=Math.floor(positions.length/9);
 const step=count<=50000 ? 1 : Math.ceil(count/50000),triangles=[];
 const vertexColors=geometry.attributes.color;
 geometry.computeBoundingBox();const b=geometry.boundingBox, center=b.min.clone().add(b.max).multiplyScalar(.5), span=Math.max(b.max.x-b.min.x,b.max.y-b.min.y,b.max.z-b.min.z);
 if(!Number.isFinite(span)||span<=0)throw Error('Sin malla');
 for(let t=0;t<count;t+=step){let face=[];for(let i=t*9;i<t*9+9;i+=3)face.push([(positions[i]-center.x)/span,(positions[i+2]-center.z)/span,-(positions[i+1]-center.y)/span]);if(face.flat().every(Number.isFinite)){
   if(vertexColors)face.rgb=Array.from(vertexColors.array.slice(t*9,t*9+3),v=>255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055));
   triangles.push(face);
  }}
 if(!triangles.length)throw Error('Sin caras');
 let angle=approvedView?Math.PI-Math.atan2(70,91):.76,elevation=approvedView?-Math.atan2(69,Math.hypot(70,91)):-.57,scale=1,frame=0,W=0,H=0;const fingers=new Map();const colors=['#395f47','#4d7756','#659766','#86b472','#a6cf80','#c9ee92','#e2f7ae'];
 function render(){
  frame=0;if(!W||!H)return;
  ctx.clearRect(0,0,W,H);ctx.fillStyle='#102d23';ctx.fillRect(0,0,W,H);
  ctx.fillStyle='#426050';for(let y=12;y<H;y+=18)for(let x=12;x<W;x+=18)ctx.fillRect(x,y,1.1,1.1);
  const a=Math.cos(angle),s=Math.sin(angle),b=Math.cos(elevation),q=Math.sin(elevation), zoom=Math.min(W,H)*.66*scale;
  function project([x,y,z]){
   if(approvedView){
    const u=-a*x-s*z, v=s*x-a*z;
    const up=b*y+q*v, depth=q*y-b*v;
    const roll=Math.PI/12, k=Math.min(W/88,H/56)*span*scale;
    return [W/2+(u*Math.cos(roll)-up*Math.sin(roll))*k,H/2-(u*Math.sin(roll)+up*Math.cos(roll))*k,depth];
   }const u=a*x+s*z,v=-s*x+a*z,d=q*y+b*v, f=zoom/(1+d*.22);return [W/2+u*f,H/2-(b*y-q*v)*f,d]}
  const drawn=triangles.map(t=>{const p=t.map(project),[i,j,k]=p;return {p,rgb:t.rgb,z:(i[2]+j[2]+k[2])/3}});
  drawn.sort((a,b)=>b.z-a.z);
  for(const {p,z,rgb} of drawn){const [i,j,k]=p;const area=(j[0]-i[0])*(k[1]-i[1])-(j[1]-i[1])*(k[0]-i[0]);if(Math.abs(area)<.02)continue;
   ctx.beginPath();ctx.moveTo(i[0],i[1]);ctx.lineTo(j[0],j[1]);ctx.lineTo(k[0],k[1]);ctx.closePath();
   if(rgb){
    const ux=j[0]-i[0],uy=j[1]-i[1],uz=(j[2]-i[2])*zoom;
    const vx=k[0]-i[0],vy=k[1]-i[1],vz=(k[2]-i[2])*zoom;
    const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
    const light=.55+.45*Math.abs((-.35*nx-.5*ny+.79*nz)/(Math.hypot(nx,ny,nz)||1));
    ctx.fillStyle='rgb('+rgb.map(c=>Math.round(c*light)).join(',')+')';
   }else ctx.fillStyle=colors[Math.max(0,Math.min(6,Math.round(3-z*3+Math.min(2,Math.abs(area)/280))))];ctx.fill();ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.45;ctx.stroke();
  }
 }
 const queue=()=>{if(!frame)frame=requestAnimationFrame(render)};
 const zoomBy=f=>{scale=Math.max(.55,Math.min(3,scale*f));queue()};
 const turn=(x,y)=>{angle+=x*.014;elevation=Math.max(-1.5,Math.min(1.5,elevation+y*.014));queue()};
 const distance=()=>{const [a,b]=fingers.values();return a&&b?Math.hypot(a[0]-b[0],a[1]-b[1]):0};
 canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);fingers.set(e.pointerId,[e.clientX,e.clientY]);canvas.focus({preventScroll:true})});
 canvas.addEventListener('pointermove',e=>{const old=fingers.get(e.pointerId);if(!old)return;const before=distance();fingers.set(e.pointerId,[e.clientX,e.clientY]);const after=distance();if(before&&after)zoomBy(after/before);else turn(e.clientX-old[0],e.clientY-old[1])});
 for(const name of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(name,e=>fingers.delete(e.pointerId));
 canvas.addEventListener('wheel',e=>{e.preventDefault();zoomBy(Math.exp(-e.deltaY*.001))},{passive:false});
 canvas.addEventListener('keydown',e=>{const keys={ArrowLeft:[-10,0],ArrowRight:[10,0],ArrowUp:[0,-10],ArrowDown:[0,10]};if(keys[e.key])turn(...keys[e.key]);else if(e.key==='+'||e.key==='=')zoomBy(1.12);else if(e.key==='-')zoomBy(.9);else return;e.preventDefault()});
 host.replaceChildren(canvas);host.classList.add('ready');
 const resize=()=>{W=host.clientWidth;H=host.clientHeight;const d=Math.min(1.5,devicePixelRatio||1);canvas.width=W*d;canvas.height=H*d;ctx.setTransform(d,0,0,d,0,0);queue()};
 const observer=new ResizeObserver(resize);observer.observe(host);resize();
 return ()=>{observer.disconnect();if(frame)cancelAnimationFrame(frame);canvas.remove();host.classList.remove('ready')};
}
