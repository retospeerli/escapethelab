// Begehbare Lehrmodelle. Darstellung bewusst nicht massstäblich.
import {THREE,box,TABLE} from './engine.js?v=5.83';
export {THREE};
export const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const TAU=2*Math.PI, clamp=(n,a,b)=>Math.max(a,Math.min(b,n)), mod=(n,d)=>((n%d)+d)%d;
export const M=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.62,...extra});
export const L=(color,opacity=1)=>new THREE.MeshBasicMaterial({color,transparent:opacity<1,opacity,toneMapped:false,depthWrite:opacity>=1});
export const PALETTE={cyan:0x59ecff,yellow:0xffd46a,red:0xff454a,green:0x52ee76,blue:0x528aff,violet:0xb47dff};
const UP=V(0,1,0);
export function mesh(root,geometry,material,x=0,y=0,z=0){const o=new THREE.Mesh(geometry,material);o.position.set(x,y,z);root.add(o);return o;}
export function glow(root,a,b,color,r=.003,opacity=1){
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
export function waveCurve(root,n,color,r=.003){
 const o=new THREE.InstancedMesh(new THREE.CylinderGeometry(r,r,1,6,1,true),L(color),n);
 o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);o.frustumCulled=false;o.raycast=()=>{};root.add(o);
 const dummy=new THREE.Object3D(),d=V(),prev=V(),cur=V();
 return {obj:o,update(fn,visible=true){
  o.visible=visible;if(!visible)return;
  prev.copy(fn(0));
  for(let i=0;i<n;i++){
   cur.copy(fn((i+1)/n));d.copy(cur).sub(prev);const len=d.length();
   dummy.position.copy(prev).addScaledVector(d,.5);dummy.scale.set(1,Math.max(.0001,len+.0008),1);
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
export function pulseArrows(root,paths,color,{spacing=.6,speed=1.2,length=.12,r=.008}={}){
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
// Niedrige, eigenständige Ausstellungsmöbel und taktile Bedienelemente.
export const H=.58;
function naturalTexture(kind,w=1,h=1){
 const c=document.createElement('canvas');c.width=c.height=512;const ctx=c.getContext('2d'),data=ctx.createImageData(512,512);let seed=74321;const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const hash=(x,y)=>{let n=Math.imul(x+329,374761393)^Math.imul(y+817,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;};
 const smooth=(x,y)=>{const a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b,U=u*u*(3-2*u),V=v*v*(3-2*v);return (hash(a,b)*(1-U)+hash(a+1,b)*U)*(1-V)+(hash(a,b+1)*(1-U)+hash(a+1,b+1)*U)*V;};
 const knots=[[131,85,15],[389,291,12],[218,437,9]];
 for(let y=0;y<512;y++)for(let x=0;x<512;x++){
  const coarse=smooth(x/79,y/64)-.5,medium=smooth(x/20,y/17)-.5,fine=smooth(x/4,y/4)-.5,n=(random()-.5);
  let rgb;
  if(kind==='oak'){
   let warp=y+12*(smooth(x/118,y/39)-.5)+5*(smooth(x/28,y/16)-.5),knot=0;
   for(const [kx,ky,r] of knots){const dx=x-kx,dy=y-ky,q=Math.exp(-(dx*dx/(r*4)**2+dy*dy/(r*1.7)**2));warp+=dy*q*.85;knot+=23*Math.exp(-(dx*dx/(r*1.7)**2+dy*dy/(r*.44)**2));}
   const rings=Math.sin(warp*1.16+smooth(x/90,y/15)*9),pore=Math.pow(Math.max(0,Math.sin(warp*3.1+smooth(x/10,y/6)*4)),12);
   const seam=y%128<1?-13:0,plank=7*(hash(1,Math.floor(y/128))-.5);
   const v=7*rings-8*pore+16*coarse+6*medium+3*fine+n*5+seam+plank-knot;rgb=[178+v,139+v,98+v];
  }else if(kind==='stone'){
   const veins=Math.pow(Math.max(0,Math.sin(x*.022+y*.018+smooth(x/48,y/52)*8)),14),fossil=random()<.006?12:0;
   const v=20*coarse+13*medium+7*fine+n*10-veins*8-fossil;rgb=[191+v,184+v,169+v];
  }else if(kind==='plaster'){const v=5*coarse+4*medium+6*fine+n*6;rgb=[213+v,209+v,199+v];}
  else {const v=n*5+coarse*6;rgb=[58+v,62+v,62+v];}
  const i=(y*512+x)*4;data.data[i]=rgb[0];data.data[i+1]=rgb[1];data.data[i+2]=rgb[2];data.data[i+3]=255;
 }
 ctx.putImageData(data,0,0);
 if(kind==='stone'){ctx.strokeStyle='#a6a194';ctx.lineWidth=1.2;ctx.strokeRect(.5,.5,511,511);}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(w,h);t.anisotropy=8;return t;
}
function surface(kind,w,h){
 const tex=naturalTexture(kind,w,h);
 return M(0xffffff,{map:tex,bumpMap:tex,bumpScale:kind==='oak'?.012:.009,roughness:kind==='oak'?.72:.94,metalness:0});
}
export function galleryRoom(engine){
 const previous=[],materials=[];
 if(!engine.roomShell)return ()=>{};
 for(const o of engine.roomShell){
  const p=o.geometry?.parameters;if(!p)continue;
  let m;
  if(o===engine.museumFloor)m=surface('stone',Math.max(1,p.width*.72),Math.max(1,p.depth*.72));
  else if(p.height>2&&Math.max(p.width,p.depth)>1)m=surface('plaster',Math.max(p.width,p.depth)*.65,p.height*.65);
  else if(p.width>10&&p.depth>10)m=surface('plaster',6,6);
  if(m){previous.push([o,o.material]);materials.push(m);o.material=m;}
 }
 // Reale Holzvertäfelung als Sockel, nur in den Modellräumen; Tür bleibt frei.
 const half=engine.roomHalf||8.4;
 const wood=surface('oak',5,1),dark=M(0x45413b,{roughness:.87});
 const wainscot=new THREE.Group();
 for(const side of [-1,1]){
  wainscot.add(box(.025,.66,half*2-.3,wood,side*(half-.135),.54,0));
  wainscot.add(box(.042,.032,half*2-.3,dark,side*(half-.13),.885,0));
  const w=half-1.65;wainscot.add(box(w,.66,.025,wood,side*(1.65+w/2),.54,-half+.135));
 }
 wainscot.add(box(half*2-.3,.66,.025,wood,0,.54,half-.135));
 engine.add(wainscot,{solid:false});wainscot.traverse(o=>{o.raycast=()=>{};});
 return ()=>{for(const [o,m] of previous)o.material=m;for(const m of materials){m.map.dispose();m.dispose();}};
}
function rounded(w,h,d,r,mat,x,y,z){
 const shape=new THREE.Shape(),a=w/2-r,b=d/2-r;shape.moveTo(-a,-b);shape.lineTo(a,-b);shape.lineTo(a,b);shape.lineTo(-a,b);shape.closePath();
 const geom=new THREE.ExtrudeGeometry(shape,{depth:Math.max(.001,h-2*r),bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelSegments:3,steps:1});
 geom.translate(0,0,-(h-2*r)/2);geom.rotateX(-Math.PI/2);
 // ExtrudeGeometry uses world-sized UVs: normalise for the timber map.
 const uv=geom.attributes.uv,ps=geom.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,ps.getX(i)/w+.5,ps.getZ(i)/d+.5);uv.needsUpdate=true;
 const o=new THREE.Mesh(geom,mat);o.position.set(x,y,z);o.castShadow=o.receiveShadow=true;return o;
}
export function station(engine,{x,z,w=6.1,d=3.25,title,yaw=0}){
 const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=yaw;g.name=title;g.userData.stationDepth=d;
 const top=surface('oak',Math.max(1,w/2),Math.max(1,d/1.3)),metal=M(0x42484a,{roughness:.64,metalness:.48});
 g.add(rounded(w,.09,d,.023,top,0,H-.045,0));
 for(const X of [-w/2+.24,w/2-.24])for(const Z of [-d/2+.22,d/2-.22]){
  g.add(rounded(.095,H-.11,.095,.012,metal,X,(H-.11)/2+.025,Z));
  g.add(box(.115,.025,.115,M(0x262b2b),X,.0125,Z));
 }
 for(const Z of [-d/2+.24,d/2-.24])g.add(box(w-.45,.071,.061,metal,0,H-.137,Z));
 g.updateMatrixWorld(true);engine.addFurniture(g,new THREE.Box3().setFromObject(g));
 return g;
}
function iconTexture(symbol){
 const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');
 ctx.strokeStyle=ctx.fillStyle='#fff';ctx.lineCap='round';ctx.lineWidth=11;
 if(symbol==='power'){ctx.beginPath();ctx.arc(64,65,35,-Math.PI*.30,Math.PI*1.30);ctx.stroke();ctx.beginPath();ctx.moveTo(64,21);ctx.lineTo(64,61);ctx.stroke();}
 else if(symbol==='exit'){ctx.strokeRect(27,24,49,80);ctx.beginPath();ctx.moveTo(54,64);ctx.lineTo(107,64);ctx.lineTo(91,49);ctx.moveTo(107,64);ctx.lineTo(91,79);ctx.stroke();}
 else {ctx.font=`bold ${symbol.length>1?49:83}px system-ui`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(symbol,64,66);}
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
export function roundControl(engine,root,x,z,{symbol='power',color=0xc91420,active=()=>true,hint='',action,y=H,r=.069}){
 const g=new THREE.Group();g.position.set(x,y,z);g.name=hint;root.add(g);
 mesh(g,new THREE.CylinderGeometry(r*1.19,r*1.19,.023,32),M(0x282e32,{metalness:.6,roughness:.34}),0,.012,0);
 const cap=mesh(g,new THREE.CylinderGeometry(r,r*.98,.026,40),M(color,{roughness:.42,emissive:color,emissiveIntensity:.12}),0,.031,0);
 const face=mesh(g,new THREE.CircleGeometry(r*.76,40),new THREE.MeshBasicMaterial({map:iconTexture(symbol),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}),0,.045,0);face.rotation.x=-Math.PI/2;
 function refresh(){const on=!!active();cap.material.emissiveIntensity=on?.26:0;cap.position.y=on?.029:.035;face.position.y=cap.position.y+.014;}
 engine.register(g,{solid:false,interactive:true,hoverHint:hint,onClick(){action();refresh();}});refresh();
 if(symbol==='i'){g.userData.rayIgnore=g.userData.laserIgnore=true;g.userData.infoPulse=t=>{cap.material.emissiveIntensity=.42+.65*(.5+.5*Math.sin(t*3.4));};}
 return {root:g,refresh};
}
export function modelInfo(engine,title,body){
 if(engine.dialogOpen||engine.state!=='playing')return;
 engine.dialogOpen=true;engine.releaseMouse();engine.syncHUD();
 const d=document.createElement('dialog');d.setAttribute('aria-label',title);
 Object.assign(d.style,{width:'min(680px, 88vw)',maxHeight:'84vh',overflow:'auto',padding:'30px',background:'#f3f1eb',color:'#202c33',border:'1px solid #b8b5ac',borderRadius:'13px',font:'18px/1.6 system-ui',boxShadow:'0 18px 85px #0008'});
 const h=document.createElement('h2');h.textContent=title;Object.assign(h.style,{margin:'0 0 12px',fontSize:'25px',lineHeight:'1.25',color:'#173d5a'});d.append(h);
 for(const s of (typeof body==='function'?body():body).split('\n')){const p=document.createElement('p');p.textContent=s;p.style.margin='0 0 16px';d.append(p);}
 const closeButton=document.createElement('button');closeButton.type='button';closeButton.textContent='Schliessen';Object.assign(closeButton.style,{padding:'10px 18px',background:'#255d87',color:'#fff',border:0,borderRadius:'5px',font:'600 16px system-ui',cursor:'pointer'});d.append(closeButton);document.body.append(d);
 function close(resume=true){if(engine.interactionNoticeClose!==close)return;engine.interactionNoticeClose=null;d.remove();engine.dialogOpen=false;engine.syncHUD();if(resume&&engine.state==='playing')engine.captureMouse();}
 engine.interactionNoticeClose=close;closeButton.addEventListener('click',()=>close());d.addEventListener('cancel',e=>{e.preventDefault();close();});try{d.showModal();closeButton.focus();}catch{close(false);}
}
export function modelControls(engine,g,title,body,{active=()=>true,toggle,x=0,z=g.userData.stationDepth/2-.20}){
 const on=roundControl(engine,g,x-.12,z,{hint:title+' · ein/aus',active,action:toggle});
 const model=engine.levelNumber===8?'Strahlenmodell':engine.levelNumber===9?'Wellenmodell':engine.levelNumber===10?'Quantenmodell':null;
 const info=roundControl(engine,g,x+.12,z,{symbol:'i',color:0x1566b8,hint:'Information · '+title,active:()=>true,action:()=>modelInfo(engine,(model?model+' · ':'')+title,body)});
 return {on,info};
}
function registerAdjust(engine,g,hint,adjust){
 engine.register(g,{solid:false,interactive:true,rotatable:true,rotationKeys:['Q','E'],hoverHint:hint,onClick(){},onTurnCommand(mode){if(mode!=='Q'&&mode!=='E')return false;adjust(mode==='Q'?-1:1);engine.audio.play('click');return true;}});
 g.userData.modelAdjust=true;
}
export function slider(engine,g,x,z,{value=.5,change,step=.025,symbol='λ',hint}){
 const a=new THREE.Group();a.position.set(x,H,z);g.add(a);
 a.add(rounded(.87,.034,.19,.012,M(0x383e41,{metalness:.32,roughness:.62}),0,.017,0));
 a.add(box(.65,.007,.023,M(0x0f1416),0,.037,0));
 for(let i=0;i<=10;i++)a.add(box(.003,.003,i%5===0?.025:.013,M(0xb8bdbd),-.325+i*.065,.036,-.056));
 const handle=rounded(.086,.045,.11,.014,M(0xc1c6c8,{metalness:.35,roughness:.38}),0,.058,0);a.add(handle);
 const sign=mesh(a,new THREE.PlaneGeometry(.065,.065),new THREE.MeshBasicMaterial({map:iconTexture(symbol),transparent:true,depthWrite:false}),-.394,.037,.001);sign.rotation.x=-Math.PI/2;
 function render(){handle.position.x=(value-.5)*.65;}render();
 registerAdjust(engine,a,hint+' · Q / E',d=>{value=clamp(value+d*step,0,1);render();change(value);});return a;
}
export function dial(engine,g,x,z,{value=.4,change,step=.07,hint}){
 const a=new THREE.Group();a.position.set(x,H,z);g.add(a);
 mesh(a,new THREE.CylinderGeometry(.105,.108,.023,48),M(0x30383d,{metalness:.3}),0,.012,0);
 for(let i=0;i<=12;i++){const θ=(-.75+i*1.5/12)*Math.PI;const k=box(.008,.004,.023,M(0xb8c1c6),Math.sin(θ)*.12,.019,Math.cos(θ)*.12);k.rotation.y=θ;a.add(k);}
 const rotor=new THREE.Group();a.add(rotor);mesh(rotor,new THREE.CylinderGeometry(.071,.081,.054,48),M(0x8d969b,{metalness:.62,roughness:.45}),0,.05,0);
 for(let i=0;i<28;i++){let θ=i*TAU/28;const r=box(.004,.041,.007,M(0x575f63),Math.sin(θ)*.075,.05,Math.cos(θ)*.075);r.rotation.y=θ;rotor.add(r);}
 rotor.add(box(.011,.004,.037,L(0xf6f6ef),0,.078,.04));
 function render(){rotor.rotation.y=(-.75+value*1.5)*Math.PI;}render();registerAdjust(engine,a,hint+' · Q / E',d=>{value=clamp(value+d*step,0,1);render();change(value);});return a;
}
export function stand(root,x,z,h=.3){
 const m=M(0x535b60,{metalness:.65,roughness:.42});root.add(rounded(.31,.035,.26,.01,m,x,H+.0175,z),box(.035,Math.max(.015,h),.035,m,x,H+.035+h/2,z));
}
export function source(root,x,y,z,color=0xffefb6,{radius=.06,laser=false}={}){
 if(laser){stand(root,x-.13,z,Math.max(.02,y-H-.11));const body=mesh(root,new THREE.CylinderGeometry(.067,.067,.30,24),M(0x444d52,{metalness:.68}),x-.16,y,z);body.rotation.z=Math.PI/2;const rim=mesh(root,new THREE.CylinderGeometry(.076,.076,.035,24),M(0x929b9d,{metalness:.7}),x-.015,y,z);rim.rotation.z=Math.PI/2;}
 return luminousSphere(root,radius,color,x,y,z);
}
export function exitControl(engine,{canExit=()=>true,lockedMessage=()=>'Beende zuerst den Versuch.'}={}){
 const p=new THREE.Group();p.position.set(2.02,1.39,-8.26);engine.add(p,{solid:false});
 const control=roundControl(engine,p,0,0,{symbol:'exit',color:0x20835d,y:0,r:.12,hint:'Tür öffnen · nächster Raum',action:()=>{if(canExit())engine.completeLevel();else modelInfo(engine,'Versuch noch nicht abgeschlossen',lockedMessage);}});control.root.rotation.x=Math.PI/2;
}
export function startRoom(engine,updates,{exit,cleanup}={}){
 engine.interactionReach=1.80;engine.setMainTableVisible(false);engine.camera.position.set(0,1.70,.10);engine.yaw=0;engine.pitch=-.15;engine.applyView();exitControl(engine,exit);
 const restore=galleryRoom(engine);
 // Q/E funktionieren sowohl mit ausgewähltem Regler als auch direkt im Fadenkreuz.
 const onKey=e=>{if(!['KeyQ','KeyE'].includes(e.code)||!engine.locked||engine.dialogOpen||engine.state!=='playing')return;const aim=engine.pick();const obj=aim?.userData.modelAdjust?aim:engine.selected?.userData.modelAdjust&&engine.withinReach(engine.selected)?engine.selected:null;if(!obj)return;e.preventDefault();e.stopImmediatePropagation();if(!e.repeat||performance.now()-(obj.userData.lastAdjust||0)>75){obj.userData.lastAdjust=performance.now();engine.rotate(obj,e.code==='KeyQ'?'Q':'E');}};
 window.addEventListener('keydown',onKey,true);
 engine.setCleanup(()=>{window.removeEventListener('keydown',onKey,true);cleanup?.();restore();engine.levelRoot.traverse(o=>{if(o.isInstancedMesh)o.dispose();});});
 engine.setTask(null,'');let t=0;engine.setUpdate(dt=>{t+=dt;for(const f of updates)f(dt,t);});
}

// Progress is earned from observed model effects, never from simply opening an info dialog.
export function experimentProgress(engine,labels){
 const done=new Set();let last='';
 const missing=()=>Object.keys(labels).filter(key=>!done.has(key));
 const ready=()=>missing().length===0;
 function sync(){const pending=missing(),key=pending.join('|');if(key===last)return;last=key;engine.roomStatus.draw((done.size)+' / '+Object.keys(labels).length+' VERSUCHE');engine.setTask('lab',ready()?'Alle Versuche durchgeführt. Du kannst die Tür öffnen.':'Noch offen: '+pending.map(k=>labels[k]).join(' · '));}
 return {mark(key){if(!(key in labels)||done.has(key))return;done.add(key);engine.audio.play('confirm');sync();},ready,sync,lockedMessage:()=> 'Führe zuerst diese Versuche durch:\n'+missing().map(k=>labels[k]).join('\n')};
}
export function variationTracker(initial,delta=.075){
 let previous=initial,up=0,down=0;
 return {change(value,enabled){if(enabled){up+=Math.max(0,value-previous);down+=Math.max(0,previous-value);}previous=value;},get done(){return up>=delta-1e-8&&down>=delta-1e-8;}};
}
export function installInfoButton(engine,x,y,z,title,body,{yaw=0,vertical=false,parent=null}={}){
 const g=new THREE.Group();g.position.set(x,y,z);g.rotation.order='YXZ';g.rotation.y=yaw;if(vertical)g.rotation.x=Math.PI/2;g.userData.rayIgnore=g.userData.laserIgnore=true;
 if(parent)parent.add(g);else engine.add(g,{solid:false});
 return roundControl(engine,g,0,0,{y:0,symbol:'i',r:.080,color:0x1566b8,hint:'Information · '+title,action:()=>modelInfo(engine,title,body)});
}
