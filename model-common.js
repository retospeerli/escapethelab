// Begehbare Lehrmodelle. Darstellung bewusst nicht massstäblich.
import {THREE,box,TABLE} from './engine.js?v=5.77';
export {THREE};
export const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const TAU=2*Math.PI, clamp=(n,a,b)=>Math.max(a,Math.min(b,n)), mod=(n,d)=>((n%d)+d)%d;
export const M=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.62,...extra});
export const L=(color,opacity=1)=>new THREE.MeshBasicMaterial({color,transparent:opacity<1,opacity,toneMapped:false,depthWrite:opacity>=1});
export const PALETTE={cyan:0x59ecff,yellow:0xffd46a,red:0xff454a,green:0x52ee76,blue:0x528aff,violet:0xb47dff};
const UP=V(0,1,0);
export function mesh(root,geometry,material,x=0,y=0,z=0){const o=new THREE.Mesh(geometry,material);o.position.set(x,y,z);root.add(o);return o;}
export function glow(root,a,b,color,r=.012,opacity=1){
 const d=b.clone().sub(a),len=d.length(); if(len<1e-8)return null;
 const o=mesh(root,new THREE.CylinderGeometry(r,r,len,8,1,true),L(color,opacity));
 o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(UP,d.normalize());o.raycast=()=>{};return o;
}
export function line(root,points,color,opacity=1){
 const o=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:false,toneMapped:false}));
 root.add(o);o.raycast=()=>{};return o;
}
export function dynamicLine(root,n,color,opacity=1,segments=false){
 const geom=new THREE.BufferGeometry(),pos=new Float32Array(n*3);
 geom.setAttribute('position',new THREE.BufferAttribute(pos,3).setUsage(THREE.DynamicDrawUsage));
 const mat=new THREE.LineBasicMaterial({color,transparent:opacity<1,opacity,depthWrite:false,toneMapped:false});
 const obj=segments?new THREE.LineSegments(geom,mat):new THREE.Line(geom,mat);
 root.add(obj);obj.frustumCulled=false;obj.raycast=()=>{};
 return {obj,pos,update(fn){for(let i=0;i<n;i++){const a=fn(i,i/(n-1));pos[i*3]=a.x;pos[i*3+1]=a.y;pos[i*3+2]=a.z;}geom.attributes.position.needsUpdate=true;}};
}
// Helle räumliche Kurve aus kurzen Zylindersegmenten, ohne neue Geometrie pro Frame.
export function waveCurve(root,n,color,r=.012){
 const o=new THREE.InstancedMesh(new THREE.CylinderGeometry(r,r,1,6,1,true),L(color),n);
 o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);o.frustumCulled=false;o.raycast=()=>{};root.add(o);
 const dummy=new THREE.Object3D(),d=V(),prev=V(),cur=V();
 return {obj:o,update(fn,visible=true){
  o.visible=visible;if(!visible)return;
  prev.copy(fn(0));
  for(let i=0;i<n;i++){
   cur.copy(fn((i+1)/n));d.copy(cur).sub(prev);const len=d.length();
   dummy.position.copy(prev).addScaledVector(d,.5);dummy.scale.set(1,Math.max(.0001,len+.004),1);
   dummy.quaternion.setFromUnitVectors(UP,len>1e-8?d.divideScalar(len):UP);dummy.updateMatrix();o.setMatrixAt(i,dummy.matrix);prev.copy(cur);
  }
  o.instanceMatrix.needsUpdate=true;
 }};
}
export function sphere(root,r,color,x=0,y=0,z=0,extra={}){return mesh(root,new THREE.SphereGeometry(r,24,16),M(color,extra),x,y,z);}
export function luminousSphere(root,r,color,x=0,y=0,z=0){const s=mesh(root,new THREE.SphereGeometry(r,12,10),L(color),x,y,z);s.raycast=()=>{};return s;}
export function arrow(root,color,length=.28,r=.026){
 const g=new THREE.Group();root.add(g);
 const shaft=mesh(g,new THREE.CylinderGeometry(r*.46,r*.46,length*.68,7),L(color),0,length*.34,0);
 const tip=mesh(g,new THREE.ConeGeometry(r*1.6,length*.32,9),L(color),0,length*.84,0);
 shaft.raycast=tip.raycast=()=>{};
 return {obj:g,place(p,d){g.position.copy(p);g.quaternion.setFromUnitVectors(UP,d);}};
}
export function pulseArrows(root,paths,color,{spacing=.6,speed=1.2,length=.20,r=.024}={}){
 const entries=[];
 for(const p of paths){const dir=p.b.clone().sub(p.a),len=dir.length();if(len<.01)continue;dir.normalize();const count=Math.max(1,Math.floor(len/spacing));for(let i=0;i<count;i++)entries.push({a:p.a,dir,len,offset:i*len/count,rotation:new THREE.Quaternion().setFromUnitVectors(UP,dir)});}
 const material=L(color),shaft=new THREE.InstancedMesh(new THREE.CylinderGeometry(r*.46,r*.46,length*.68,7),material,entries.length),tip=new THREE.InstancedMesh(new THREE.ConeGeometry(r*1.6,length*.32,9),material,entries.length);
 for(const o of [shaft,tip]){o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);o.frustumCulled=false;o.raycast=()=>{};root.add(o);}
 const dummy=new THREE.Object3D();
 return (t)=>{
  entries.forEach((p,i)=>{
   const d=mod(t*speed+p.offset,p.len),visible=d+length<=p.len;
   dummy.scale.setScalar(visible?1:0);dummy.quaternion.copy(p.rotation);
   dummy.position.copy(p.a).addScaledVector(p.dir,d+length*.34);dummy.updateMatrix();shaft.setMatrixAt(i,dummy.matrix);
   dummy.position.copy(p.a).addScaledVector(p.dir,d+length*.84);dummy.updateMatrix();tip.setMatrixAt(i,dummy.matrix);
  });
  shaft.instanceMatrix.needsUpdate=tip.instanceMatrix.needsUpdate=true;
 };
}
const frameMat=()=>M(0x25343d,{metalness:.55});
export function panel(root,w,h,lines,{x=0,y=1.3,z=0,tilt=0,yaw=0,bg='#11242d',accent='#73def4',fontScale=1}={}){
 const g=new THREE.Group();g.position.set(x,y,z);g.rotation.set(tilt,yaw,0,'YXZ');root.add(g);
 const c=document.createElement('canvas');c.width=1024;c.height=Math.max(120,Math.round(1024*h/w));const ctx=c.getContext('2d');
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
 const b=box(w+.045,h+.045,.052,frameMat(),0,0,-.026);g.add(b);
 const face=mesh(g,new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}),0,0,.004);
 const draw=(items=lines)=>{
  ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle=accent;ctx.fillRect(0,0,11,c.height);
  const arr=Array.isArray(items)?items:[items];const step=c.height/(arr.length+0.36);
  ctx.textBaseline='middle';ctx.textAlign='left';
  arr.forEach((str,i)=>{ctx.fillStyle=i===0?'#f2f7f6':'#b6d0d7';ctx.font=`${i===0?'700':'500'} ${Math.min(55,Math.floor(step*(i===0?.62:.51)*fontScale))}px system-ui`;ctx.fillText(str,34,step*(i+.65),c.width-62);});
  tex.needsUpdate=true;
 };draw();return {group:g,face,draw};
}
export function station(engine,{x,z,w=6.1,d=3.25,title,detail,accent=PALETTE.cyan,yaw=0}){
 const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=yaw;g.name=title;
 const metal=M(0x27343c,{metalness:.65}), top=M(0x18262f,{roughness:.48});
 g.add(box(w,.12,d,top,0,TABLE.y-.06,0),box(w-.07,.035,d-.07,M(0x33464e,{roughness:.78}),0,TABLE.y-.0125,0));
 for(const X of [-w/2+.22,w/2-.22])for(const Z of [-d/2+.22,d/2-.22])g.add(box(.16,.68,.16,metal,X,.34,Z));
 g.add(box(w-.45,.2,.14,metal,0,.25,0));
 const led=box(w-.18,.022,.022,L(accent,.65),0,.735,d/2+.006);g.add(led);
 g.updateMatrixWorld(true);engine.addFurniture(g,new THREE.Box3().setFromObject(g));
 // Aufliegendes Titelschild an der Vorderkante, nicht schwebend.
 panel(g,Math.min(w-.45,w>8?6.2:4.5),.43,[title,detail],{x:-.12,y:.832,z:d/2-.23,tilt:-Math.PI/2,accent:'#86dcec'});
 return g;
}
export function button(engine,root,x,z,label,onClick,{w=1.10,active=()=>true,y=.85,accent='#7be2e8'}={}){
 const p=panel(root,w,.25,[label],{x,y,z,tilt:-Math.PI/2,bg:'#20434c',accent,fontScale:1.5});
 const light=mesh(p.group,new THREE.BoxGeometry(.037,.035,.018),L(0x65ffb7),w/2-.065,-.072,.017);
 p.group.name=label;engine.register(p.group,{interactive:true,solid:false,hoverHint:label,onClick(){onClick();refresh();}});
 function refresh(newLabel=label){p.draw([newLabel]);light.material.color.setHex(active()?0x65ffb7:0xe59a42);}
 refresh();return {root:p.group,refresh};
}
export function stand(root,x,z,h=.5){
 const m=M(0x667981,{metalness:.65});root.add(box(.55,.05,.48,m,x,.825,z),box(.048,h,.048,m,x,.85+h/2,z));
}
export function source(root,x,y,z,color=0xffefb6,{radius=.11,laser=false}={}){
 if(laser){stand(root,x,z,y-.94);const body=mesh(root,new THREE.CylinderGeometry(.115,.115,.42,24),M(0x465862,{metalness:.8}),x-.23,y,z);body.rotation.z=Math.PI/2;const rim=mesh(root,new THREE.CylinderGeometry(.135,.135,.06,24),M(0x81969a,{metalness:.7}),x-.025,y,z);rim.rotation.z=Math.PI/2;}
 return luminousSphere(root,radius,color,x,y,z);
}
export function exitControl(engine){
 const p=new THREE.Group();p.position.set(2.02,1.39,-8.26);engine.add(p,{solid:false});
 const face=panel(p,.72,.52,['WEITER','Tür öffnen'],{accent:'#79e0bb',bg:'#244a43'});
 // Panel sitzt an der Wand, lokal auf Höhe 0.
 face.group.position.set(0,0,0);face.group.name='Tür öffnen';
 engine.register(face.group,{solid:false,interactive:true,hoverHint:'Zum nächsten Labor · Tür öffnen',onClick(){engine.completeLevel();}});
}
export function startRoom(engine,updates,hints,{intro='Erkunde die Modelle. Öffne die Tür, wenn du bereit bist.'}={}){
 engine.interactionReach=1.80;engine.setMainTableVisible(false);engine.camera.position.set(0,1.70,.10);engine.yaw=0;engine.pitch=-.08;engine.applyView();exitControl(engine);
 engine.setCleanup(()=>engine.levelRoot.traverse(o=>{if(o.isInstancedMesh)o.dispose();}));
 let t=0,last='';engine.setUpdate(dt=>{
  t+=dt;for(const f of updates)f(dt,t);
  const p=engine.camera.position;let message=intro,best=4.1;
  for(const [g,text] of hints){const dis=Math.hypot(p.x-g.position.x,p.z-g.position.z);if(dis<best){message=text;best=dis;}}
  if(message!==last){last=message;engine.setTask('lab',message);}
 });
}
