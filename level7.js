// Labor 7 – Biolumineszenz, Fluoreszenz, Photosynthese, Phosphoreszenz.
import {THREE,TABLE,box,createFloorMaterial} from './engine.js?v=5.83';
import {installWallVideo} from './wall-video.js?v=5.83';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneSkinned} from 'three/addons/utils/SkeletonUtils.js';
export const INSTRUCTIONS='Untersuche die 16 Aquarien und Terrarien bei hellem und ausgeschaltetem Raumlicht. Verwende die UV- und RGB-Taschenlampen. Hefte die vier Schilder an die passenden Glasbehälter. Danach sind die Quizze zum Pflanzenlicht und zur Phosphoreszenz freigeschaltet. Notiere die beiden zweistelligen Zahlen in der Reihenfolge A – B.';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), Z=V(0,0,1), Y=V(0,1,0), PI=Math.PI;
const M=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.72,...extra});
const B=(color,extra={})=>new THREE.MeshBasicMaterial({color,toneMapped:false,...extra});
const random=n=>Math.floor(Math.random()*n), clamp=THREE.MathUtils.clamp;
const pad=n=>String(n).padStart(2,'0');
// Vier getrennte Gruppen mit eindeutig zufälligen zweistelligen Nummern.
export function chooseSpecimens(rng=Math.random){
 const pick=n=>Math.min(n-1,Math.max(0,Math.floor(rng()*n)));
 const ids=Array.from({length:89},(_,i)=>11+i);
 for(let i=ids.length-1;i>0;i--){const j=pick(i+1);[ids[i],ids[j]]=[ids[j],ids[i]];}
 const groups={jelly:ids.slice(0,4),fungi:ids.slice(4,8),scorpion:ids.slice(8,12),insects:ids.slice(12,16)};
 return {groups,jelly:groups.jelly[pick(4)],fungi:groups.fungi[pick(4)],scorpion:groups.scorpion[pick(4)],fireflies:groups.insects[pick(4)]};
}
// Die beiden Quizstationen liefern unabhängig voneinander genau zwei Ziffern.
export function chooseCode(rng=Math.random){
 const plantLetter=rng()<.5?'A':'B',physicsLetter=plantLetter==='A'?'B':'A';
 const n=10+Math.min(89,Math.max(0,Math.floor(rng()*90)));
 const k=10+Math.min(88,Math.max(0,Math.floor(rng()*89))),other=k>=n?k+1:k;
 const plant={letter:plantLetter,number:String(n)},physics={letter:physicsLetter,number:String(other)};
 return {plant,physics,pin:(plantLetter==='A'?plant.number+physics.number:physics.number+plant.number)};
}
export function matchedLabels(assignments,chosen){
 return ['jelly','fungi','scorpion','fireflies'].every(key=>assignments[key]===chosen[key]);
}
export function shuffleOptions(options,rng=Math.random){const a=[...options];for(let i=a.length-1;i>0;i--){const j=Math.floor(rng()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}

export const photonOrder=['uv','blue','green','red'];
export const PHOSPHOR=Object.freeze({red:{charge:0,decay:0},green:{charge:.14,decay:.75},blue:{charge:.65,decay:4.2},uv:{charge:1,decay:11}});
// Ein didaktisches, materialabhängiges Modell: Belichtung lädt, danach exponentieller Abfall.
export function phosphorStep(q,kind,dt){const p=PHOSPHOR[kind];return p?q+(p.charge-q)*(1-Math.exp(-dt/1.6)):q;}
function canvas(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
function plaque(text,w,h,fg='#e8f4f1',bg='#25353c'){const t=canvas(512,Math.max(64,Math.round(512*h/w)),(c,W,H)=>{c.fillStyle=bg;c.fillRect(0,0,W,H);c.fillStyle=fg;c.font=`700 ${H*.68}px system-ui`;c.textAlign='center';c.textBaseline='middle';c.fillText(text,W/2,H/2,W*.93);});return new THREE.Mesh(new THREE.PlaneGeometry(w,h),B(0xffffff,{map:t}));}
function titleSign(parent,text,w,h,x,y,z,yaw=0){
 const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=yaw;
 g.add(box(w+.06,h+.05,.045,M(0x26363b),0,0,-.026));
 const p=plaque(text,w,h,'#e6f2ee','#244249');g.add(p);parent.add(g);return g;
}
function cyl(r1,r2,h,mat,n=16){const m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,n),mat);m.castShadow=false;m.receiveShadow=true;return m;}
function sphere(r,mat,n=12){return new THREE.Mesh(new THREE.SphereGeometry(r,n,10),mat);}
function desk(engine,x,z,w,d){const g=new THREE.Group();g.position.set(x,0,z);g.add(box(w,.08,d,M(0x92948d),0,.76,0));for(const a of [-w/2+.12,w/2-.12])for(const b of [-d/2+.12,d/2-.12])g.add(box(.09,.72,.09,M(0x414d54),a,.36,b));g.updateMatrixWorld(true);engine.addFurniture(g,new THREE.Box3(V(x-w/2,0,z-d/2),V(x+w/2,.8,z+d/2)));return g;}
function seven(ctx,d,x,y){const seg={0:'abcdef',1:'bc',2:'abdeg',3:'abcdg',4:'bcfg',5:'acdfg',6:'acdefg',7:'abc',8:'abcdefg',9:'abcdfg','-':'g'}[d]||'';const paths={a:[x+9,y,42,7],b:[x+51,y+7,7,31],c:[x+51,y+45,7,31],d:[x+9,y+76,42,7],e:[x,y+45,7,31],f:[x,y+7,7,31],g:[x+9,y+38,42,7]};for(const [k,p] of Object.entries(paths)){ctx.fillStyle=seg.includes(k)?'#9affac':'#19352a';ctx.fillRect(...p);}}
// Alle Bedienflächen befinden sich waagrecht AUF der Tischplatte (0,80 m).
function display(parent,x,z,w,label,count){
 const c=document.createElement('canvas');c.width=512;c.height=140;const ctx=c.getContext('2d'),tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
 const g=new THREE.Group();g.position.set(x,.80,z);
 g.add(box(w,.038,.22,M(0x24333a),0,.019,0));
 const p=new THREE.Mesh(new THREE.PlaneGeometry(w-.035,.185),B(0xffffff,{map:tex}));p.rotation.x=-PI/2;p.position.y=.040;g.add(p);parent.add(g);
 let last='';return text=>{if(text===last)return;last=text;ctx.fillStyle='#071918';ctx.fillRect(0,0,512,140);ctx.fillStyle='#b4d3c3';ctx.font='bold 22px system-ui';ctx.textAlign='center';ctx.fillText(label,256,26);for(let i=0;i<count;i++)seven(ctx,text[i]||'-',256-count*35+i*70+6,43);tex.needsUpdate=true;};
}
function flatButton(engine,parent,label,x,z,w,d,action,color=0x43545b){
 const g=new THREE.Group();g.name=label;g.position.set(x,.80,z);
 g.add(box(w,.028,d,M(color),0,.014,0));const p=plaque(label,w-.016,d-.014);p.rotation.x=-PI/2;p.position.y=.030;g.add(p);parent.add(g);
 engine.register(g,{interactive:true,solid:false,hoverHint:label,onClick:action});return g;
}
function quizSign(engine,parent,label,x,z,updates,onClick,solved,unlocked=()=>true){
 const g=new THREE.Group();g.name=label;g.position.set(x,.80,z);
 const base=cyl(.145,.145,.024,M(0x233f48,{metalness:.25}),48);base.position.y=.012;g.add(base);
 const tex=canvas(256,256,(c,W,H)=>{
  c.clearRect(0,0,W,H);c.fillStyle='#14383f';c.beginPath();c.arc(128,128,121,0,2*PI);c.fill();
  c.strokeStyle='#83e8d8';c.lineWidth=7;c.stroke();c.fillStyle='#e6fff7';c.font='bold 176px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText('?',128,130);
 });
 const face=new THREE.Mesh(new THREE.CircleGeometry(.134,48),B(0xffffff,{map:tex,transparent:true}));face.rotation.x=-PI/2;face.position.y=.025;g.add(face);
 const ring=new THREE.Mesh(new THREE.RingGeometry(.145,.153,48),B(0x7ce7d0,{transparent:true,opacity:.75,depthWrite:false}));ring.rotation.x=-PI/2;ring.position.y=.027;ring.raycast=()=>{};g.add(ring);
 parent.add(g);engine.register(g,{interactive:true,solid:false,hoverHint:label,onClick,lockedHint:()=>unlocked()?null:'Zuerst die vier Schilder richtig zuordnen.'});
 updates.push((dt,time)=>{const p=.5+.5*Math.sin(time*3.6);ring.scale.setScalar(unlocked()?1+.25*p:1);ring.material.opacity=solved()||!unlocked()?.25:.25+.65*(1-p);ring.material.color.setHex(solved()?0x82f993:unlocked()?0x7ce7d0:0xcf9854);});return g;
}
function dimmer(engine){
 const lights=[engine.ambientLight,engine.mainLight,engine.fillLight],saved=lights.map(l=>l.intensity),ceiling=engine.ceilingLightMaterial,ceilingSaved=ceiling.emissiveIntensity;let bright=true;
 function sync(){lights.forEach((l,i)=>l.intensity=bright?saved[i]:0);ceiling.emissiveIntensity=bright?ceilingSaved:0;}
 const control={get bright(){return bright;},toggle(){bright=!bright;sync();},dispose(){lights.forEach((l,i)=>l.intensity=saved[i]);ceiling.emissiveIntensity=ceilingSaved;}};engine.roomLightMode=control;sync();return control;
}
function flashlight(engine,x,z,uv=false){const root=new THREE.Group();root.name=uv?'UV-Taschenlampe · 365 nm':'RGB-Taschenlampe';root.position.set(x,.878,z);root.rotation.y=PI;const body=M(0x39454d,{metalness:.45}),bulb=M(uv?0x7551af:0xabb5be,{emissive:0x000000,emissiveIntensity:0});for(const [r,h,d,mat] of [[.055,.26,-.205,body],[.078,.075,-.0395,body],[.060,.006,-.003,bulb]]){const q=cyl(r,r,h,mat,24);q.rotation.x=PI/2;q.position.z=d;root.add(q);}const light=new THREE.SpotLight(0xffffff,0,6,PI/7,.25,1.5);light.position.z=.015;light.target.position.z=1;root.add(light,light.target);let mode=0;const colors=uv?[0,0x7750ff]:[0,0xff0000,0x00ff00,0x0000ff];engine.register(root,{draggable:true,rotatable:true,rotationStep:15,interactive:true,compoundCollider:true,hoverHint:root.name+' · Rechtsklick: schalten · Q/E/R/F ausrichten',onRightClick(){mode=(mode+1)%colors.length;light.color.setHex(colors[mode]);light.intensity=mode?(uv?1.2:13):0;bulb.emissive.setHex(colors[mode]);bulb.emissiveIntensity=mode?1.1:0;}});return {root,get mode(){return mode;},cone(point){if(!mode)return 0;const origin=root.getWorldPosition(V()),dir=Z.clone().applyQuaternion(root.getWorldQuaternion(new THREE.Quaternion())),d=point.clone().sub(origin),len=d.length();if(len<.04||len>6)return 0;const cos=d.dot(dir)/len;return clamp((cos-Math.cos(PI/7))/.045,0,1)*clamp((6-len)/2,0,1);}};}
function barkTexture(){return canvas(512,256,(c,w,h)=>{c.fillStyle='#4e3928';c.fillRect(0,0,w,h);for(let i=0;i<1000;i++){const x=Math.random()*w,y=Math.random()*h;c.strokeStyle=i%3?'#6e5137':'#2a231c';c.lineWidth=.5+Math.random()*3;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+40,y-8,x+70,y+10,x+130,y+3);c.stroke();}});}
function groundTexture(desert){
 return canvas(768,512,(c,w,h)=>{
  c.fillStyle=desert?'#ae9468':'#382e22';c.fillRect(0,0,w,h);
  for(let i=0;i<12000;i++){c.fillStyle=(desert?['#d4b880','#97805b','#bfa477']:['#725839','#211e17','#5b472b','#8b6c46'])[i%(desert?3:4)];c.fillRect(Math.random()*w,Math.random()*h,1+Math.random()*5,1+Math.random()*4);}
  if(!desert)for(let i=0;i<800;i++){
   c.save();c.translate(Math.random()*w,Math.random()*h);c.rotate(Math.random()*2*PI);const r=5+Math.random()*16;
   c.fillStyle=['#775130','#8d633c','#b38449','#53401e','#a66b37','#61532d'][i%6];
   c.beginPath();c.moveTo(-r,0);c.quadraticCurveTo(-r*.27,-r*.63,r,0);c.quadraticCurveTo(r*.22,r*.63,-r,0);c.fill();c.strokeStyle='#3d2c20';c.lineWidth=.65;c.beginPath();c.moveTo(-r,0);c.lineTo(r,0);c.stroke();
   for(let j=-2;j<=2;j++){c.beginPath();c.moveTo(j*r*.23,0);c.lineTo(j*r*.23+r*.20,-r*.25);c.moveTo(j*r*.23,0);c.lineTo(j*r*.23+r*.20,r*.25);c.stroke();}c.restore();
  }
 });
}
function forestHeight(x,z){return .865+.038*(.5+.5*Math.sin(3.9*x+2*z))+.023*(.5+.5*Math.cos(7*z-2*x))+.014*Math.sin(9*x)*Math.cos(9*z);}
function forestFloor(t,texture){
 const geom=new THREE.PlaneGeometry(t.w-.09,t.d-.09,24,18);geom.rotateX(-PI/2);const p=geom.attributes.position;
 const colors=[];const col=new THREE.Color();
 for(let i=0;i<p.count;i++){p.setY(i,forestHeight(p.getX(i),p.getZ(i))-.865);col.setRGB(.70+Math.random()*.25,.62+Math.random()*.25,.51+Math.random()*.22);colors.push(col.r,col.g,col.b);}
 geom.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geom.computeVertexNormals();
 const terrain=new THREE.Mesh(geom,M(0xffffff,{map:texture,vertexColors:true,roughness:1}));terrain.position.y=.865;terrain.receiveShadow=true;terrain.raycast=()=>{};t.inner.add(terrain);
 // Gewölbte einzelne Laubblätter mit Mittelrippe, Farb- und Grössenvariation.
 const leaf=new THREE.BufferGeometry();leaf.setAttribute('position',new THREE.Float32BufferAttribute([-.5,0,0,-.22,.03,-.25,.12,.055,-.29,.5,.018,0,.12,.035,.27,-.25,.01,.22,0,.10,0],3));leaf.setIndex([0,1,6,1,2,6,2,3,6,3,4,6,4,5,6,5,0,6]);leaf.computeVertexNormals();
 const litter=new THREE.InstancedMesh(leaf,M(0xffffff,{side:THREE.DoubleSide,roughness:1}),190);
 const temp=new THREE.Object3D(),palette=[0x976332,0x77532e,0xb58a51,0x51391e,0x957046,0x6e6134,0xb96d31,0x453721];
 for(let i=0;i<190;i++){const x=(Math.random()-.5)*(t.w-.16),z=(Math.random()-.5)*(t.d-.16),size=.095+Math.random()*.13;temp.position.set(x,forestHeight(x,z)+.012+Math.random()*.023,z);temp.rotation.set((Math.random()-.5)*.3,Math.random()*2*PI,(Math.random()-.5)*.3);temp.scale.set(size,size,size*(.7+Math.random()*.6));temp.updateMatrix();litter.setMatrixAt(i,temp.matrix);litter.setColorAt(i,col.setHex(palette[i%palette.length]));}
 litter.instanceMatrix.needsUpdate=true;litter.raycast=()=>{};t.inner.add(litter);
}
function tank(engine,id,x,z,yaw,w,d,h,ground){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=yaw;g.name='Behälter '+pad(id);const steel=M(0x36454b,{metalness:.32}),glass=new THREE.MeshPhysicalMaterial({color:0xc0e6e7,transparent:true,opacity:.105,roughness:.12,metalness:0,depthWrite:false,side:THREE.DoubleSide});const inner=new THREE.Group();g.add(box(w,.80,d,steel,0,.40,0),box(w-.06,.06,d-.06,M(0xffffff,{map:ground}),0,.83,0));
 // Glasfront und Seiten; die Rückwand ist opak und trennt die Lebensräume.
 const front=box(w,.98*h,.025,glass,0,.85+h*.49,d/2);front.castShadow=false;front.raycast=()=>{};g.add(front);
 for(const s of [-1,1]){const side=box(.025,h,d,glass,s*w/2,.85+h/2,0);side.castShadow=false;side.raycast=()=>{};g.add(side);for(const k of [-1,1])g.add(box(.045,h,.045,steel,s*(w/2-.02),.85+h/2,k*(d/2-.02)));}
 const back=box(w,h,.04,M(0x1a2629),0,.85+h/2,-d/2);g.add(back);for(const yy of [.85,.85+h]){g.add(box(w,.045,.05,steel,0,yy,d/2),box(w,.045,.05,steel,0,yy,-d/2));for(const s of [-1,1])g.add(box(.05,.045,d,steel,s*w/2,yy,0));}
 const p=plaque(pad(id),.25,.15,'#d2f0e7','#24353b');p.position.set(-.43,.65,d/2+.018);g.add(p,inner);g.updateMatrixWorld(true);engine.addFurniture(g,new THREE.Box3().setFromObject(g));return {g,inner,id,w,d,h,point:(local=V(0,1.25,0))=>g.localToWorld(local.clone()),back};}
function normalise(model,height,width=Infinity,depth=Infinity,precise=false){
 // Wrapper statt direkter Verschiebung eines bereits transformierten GLB-Roots.
 const g=new THREE.Group(),content=new THREE.Group();g.add(content);content.add(model);g.updateMatrixWorld(true);
 const b=new THREE.Box3().setFromObject(content,precise),size=b.getSize(V()),center=b.getCenter(V());
 const s=Math.min(height/Math.max(.0001,size.y),width/Math.max(.0001,size.x),depth/Math.max(.0001,size.z));
 content.scale.setScalar(s);content.position.set(-center.x*s,-b.min.y*s,-center.z*s);g.updateMatrixWorld(true);return g;
}
function materialize(obj,fn){obj.traverse(o=>{if(o.isMesh){o.castShadow=false;o.receiveShadow=false;o.raycast=()=>{};o.material=Array.isArray(o.material)?o.material.map(fn):fn(o.material);}});}
// Emission mit Textur- und Normalenmodellierung: kein unbeleuchteter
// Vollfarbton. Auch im Dunkeln bleiben Körperform, Relief und Rand sichtbar.
function contourMaterial(old,color){
 const m=old.clone();m.emissive=new THREE.Color(color);m.emissiveIntensity=0;
 if(!m.isMeshStandardMaterial){const replacement=M(old.color||0xffffff,{map:old.map||null,transparent:old.transparent,opacity:old.opacity,side:old.side});return contourMaterial(replacement,color);}
 m.onBeforeCompile=shader=>{
  shader.fragmentShader=shader.fragmentShader.replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
   float l7facing=abs(dot(normalize(normal),normalize(vViewPosition)));
   float l7relief=0.22+0.78*max(0.0,dot(normalize(normal),normalize(vec3(-0.45,0.75,0.55))));
   float l7tex=dot(diffuseColor.rgb,vec3(0.2126,0.7152,0.0722));
   float l7rim=pow(1.0-l7facing,1.8);
   totalEmissiveRadiance *= (0.15+0.70*l7relief+0.24*l7rim)*(0.38+0.62*sqrt(max(l7tex,0.0))); `);
 };
 m.customProgramCacheKey=()=> 'level7-textured-contour-v1';return m;
}
function silhouetteGlow(material,color,intensity=0){const m=contourMaterial(material,color);m.emissiveIntensity=intensity;return m;}
function jellyFallback(){const g=new THREE.Group(),bell=sphere(.18,M(0x9ccbd9,{transparent:true,opacity:.65,depthWrite:false}),18);bell.scale.y=.55;bell.position.y=.25;g.add(bell);for(let i=0;i<8;i++){const a=i*PI/4;const pts=Array.from({length:8},(_,k)=>V(Math.cos(a)*.12+.025*Math.sin(k),.23-k*.047,Math.sin(a)*.12));g.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts),10,.008,5,false),M(0x98cbd8,{transparent:true,opacity:.75,depthWrite:false})));}return g;}
function water(t,updates){const geo=new THREE.PlaneGeometry(t.w-.10,t.d-.10,22,12);geo.rotateX(-PI/2);const surface=new THREE.Mesh(geo,new THREE.MeshPhysicalMaterial({color:0x78cbd6,transparent:true,opacity:.19,roughness:.15,depthWrite:false,side:THREE.DoubleSide}));surface.position.y=2.70;surface.castShadow=false;surface.raycast=()=>{};t.inner.add(surface);const tint=new THREE.Mesh(new THREE.PlaneGeometry(t.w-.08,1.81),B(0x4299aa,{transparent:true,opacity:.055,depthWrite:false,side:THREE.DoubleSide}));tint.position.set(0,1.755,t.d/2-.035);tint.raycast=()=>{};t.inner.add(tint);const pos=geo.attributes.position;const bubbles=new THREE.InstancedMesh(new THREE.SphereGeometry(.018,6,5),B(0xb5e8ee,{transparent:true,opacity:.28,depthWrite:false}),24);bubbles.raycast=()=>{};t.inner.add(bubbles);const seeds=Array.from({length:24},()=>[Math.random(),Math.random(),Math.random()]);const tmp=new THREE.Object3D();const caustic=canvas(256,256,(c,w,h)=>{c.clearRect(0,0,w,h);c.strokeStyle='#99d5de';c.lineWidth=2;for(let i=0;i<18;i++){c.beginPath();for(let k=0;k<=32;k++){const a=k/32*2*PI,r=11+4*Math.sin(a*3+i);const x=(i*73)%w+Math.cos(a)*r,y=(i*47)%h+Math.sin(a)*r;k?c.lineTo(x,y):c.moveTo(x,y);}c.stroke();}});caustic.wrapS=caustic.wrapT=THREE.RepeatWrapping;caustic.repeat.set(3,2);const caust=new THREE.Mesh(new THREE.PlaneGeometry(t.w-.12,t.d-.12),B(0xffffff,{map:caustic,transparent:true,opacity:.13,depthWrite:false,blending:THREE.AdditiveBlending}));caust.rotation.x=-PI/2;caust.position.y=.868;caust.raycast=()=>{};t.inner.add(caust);updates.push((dt,time,bright)=>{surface.visible=bright;tint.visible=bright;caust.visible=bright;bubbles.visible=bright;if(!bright)return;for(let i=0;i<pos.count;i++)pos.setY(i,.014*Math.sin(pos.getX(i)*4+time*1.4)+.012*Math.cos(pos.getZ(i)*5+time));pos.needsUpdate=true;geo.computeVertexNormals();caustic.offset.set(time*.017,time*.011);seeds.forEach(([a,b,c],i)=>{tmp.position.set((a-.5)*(t.w-.3),.95+((c+time*.18)%1)*1.68,(b-.5)*(t.d-.3));tmp.updateMatrix();bubbles.setMatrixAt(i,tmp.matrix);});bubbles.instanceMatrix.needsUpdate=true;});}
const MODELS='./assets/models/level7/';
function queueModel(assets,file,fn){if(!assets.models.has(file))assets.models.set(file,[]);assets.models.get(file).push(fn);}
function forestHabitat(t,bark,wood,updates,glowing,assets,index){
 forestFloor(t,wood);
 const supports=[],fungusHolders=[],snapRay=new THREE.Raycaster();
 function settleFungi(){
  t.g.updateWorldMatrix(true,true);
  for(const holder of fungusHolders){
   const x=holder.position.x,z=holder.position.z,origin=t.inner.localToWorld(V(x,1.70,z));
   snapRay.set(origin,V(0,-1,0));snapRay.near=0;snapRay.far=.95;
   const hits=snapRay.intersectObjects(supports,true);
   holder.position.y=Math.max(forestHeight(x,z),hits.length?t.inner.worldToLocal(hits[0].point.clone()).y:0);
  }
 }
 const place=(file,x,z,y,h,w,d,rotation,fallback,glow=false)=>{
  const holder=new THREE.Group();holder.position.set(x,y,z);holder.rotation.y=rotation;t.inner.add(holder);
  if(fallback)holder.add(fallback);
  let mats=[];
  function apply(o){if(!glow)return;mats=[];materialize(o,old=>{const m=contourMaterial(old,0x39ff14);mats.push(m);return m;});}
  if(fallback)apply(fallback);
  queueModel(assets,file,gltf=>{
   const model=normalise(gltf.scene.clone(true),h,w,d);
   apply(model);if(fallback){holder.remove(fallback);disposeTree(fallback,false);}holder.add(model);settleFungi();
  });
  if(glow)updates.push((dt,time,bright)=>{for(const m of mats)m.emissiveIntensity=glowing&&!bright?.9+.09*Math.sin(time*1.4+x):0;});
  return holder;
 };
 function woodFallback(length,r){const log=cyl(r,r*.88,length,M(0xffffff,{map:bark}),20);log.rotation.z=PI/2;log.position.y=r;return log;}
 function fungusFallback(){const group=new THREE.Group();for(let j=0;j<3;j++){const stem=cyl(.026,.035,.17,M(0xc6b99c));stem.position.set((j-1)*.13,.085,0);const cap=sphere(.108,M(0xaa8956),16);cap.scale.y=.44;cap.position.set((j-1)*.13,.19,0);group.add(stem,cap);}return group;}
 // Echte Totholzstücke, dazu beide unterschiedlichen Pilzscans.
 supports.push(place(index%2?'logs.glb':'log.glb',-.24,-.22,forestHeight(-.24,-.22)-.014,.42,1.78,.78,.12*(index-1),woodFallback(1.48,.16)));
 supports.push(place(index%2?'log.glb':'logs.glb',.73,.40,forestHeight(.73,.40)-.014,.25,.80,.36,-.36,woodFallback(.62,.10)));
 fungusHolders.push(place('frosted_fungi_trio__mushroom.glb',-.58,-.20,forestHeight(-.58,-.20),.42,.68,.46,.22*index,fungusFallback(),true));
 fungusHolders.push(place('russula_nigricans_-_real_fungi_3d_scan.glb',.36,.34,forestHeight(.36,.34),.30,.65,.50,-.35*index,fungusFallback(),true));
 settleFungi();
 place('ferns_lowpoly_model.glb',-.99,-.54,forestHeight(-.99,-.54),.52,.57,.55,index*.6,null);
 place('air_plant_v1.0.glb',.94,-.43,forestHeight(.94,-.43),.31,.46,.45,-index*.4,null);
}
function scorpionFallback(){const g=new THREE.Group(),m=M(0x735c3e);for(let i=0;i<5;i++){const o=sphere(.13,m);o.scale.set(.8,.42,1.05);o.position.set(0,.08,-i*.12);g.add(o);}for(const s of [-1,1]){for(let i=0;i<4;i++){const leg=box(.24,.035,.04,m,s*.14,.055,-i*.12);leg.rotation.y=s*.42;g.add(leg);}const claw=sphere(.12,m);claw.scale.set(.8,.4,1.4);claw.position.set(s*.19,.08,.16);g.add(claw);}for(let i=0;i<6;i++){const a=i*.37;const o=sphere(.066,m);o.position.set(0,.08+.30*Math.sin(a),-.5-.30*Math.cos(a));g.add(o);}return g;}
function bodyPart(g,r,sx,sy,sz,x,y,z,mat){const o=sphere(r,mat,12);o.scale.set(sx,sy,sz);o.position.set(x,y,z);g.add(o);return o;}
function limb(g,a,b,r,mat){const dir=b.clone().sub(a),o=cyl(r,r*.78,dir.length(),mat,8);o.position.copy(a).lerp(b,.5);o.quaternion.setFromUnitVectors(Y,dir.normalize());g.add(o);return o;}
function insectModel(kind){
 const g=new THREE.Group(),soft=kind==='firefly';
 const dark=soft?silhouetteGlow(M(0x343020),0x7d8731):M(kind==='grasshopper'?0x58772b:0x342c22);
 const head=soft?silhouetteGlow(M(0x221e17),0x5a641c):M(0x251e16);
 const wing=P=>M(P,{transparent:kind==='firefly',opacity:kind==='firefly'?.48:1,side:THREE.DoubleSide,depthWrite:kind!=='firefly'});
 const wingGroups=[];let lantern=null;
 const length=kind==='grasshopper'?.105:kind==='butterfly'?.074:.083;
 bodyPart(g,.05,.67,.58,1.34,0,.046,0,dark);
 bodyPart(g,.032,.85,.85,.90,0,.047,length*.70,head);
 bodyPart(g,.012,.90,.82,1, .023,.053,length*.77,M(0x161914));bodyPart(g,.012,.90,.82,1,-.023,.053,length*.77,M(0x161914));
 for(const sign of [-1,1]){
  limb(g,V(sign*.018,.058,length*.90),V(sign*.040,.081,length*1.48),.003,head);
  limb(g,V(sign*.040,.081,length*1.48),V(sign*.058,.089,length*1.66),.002,head);
  for(let j=0;j<3;j++){
   const z=-.024+j*.028,far=kind==='grasshopper'&&j===0?.090:.053;
   const knee=V(sign*far,.026+(kind==='grasshopper'&&j===0?.042:0),z-.015);
   limb(g,V(sign*.027,.042,z),knee,kind==='grasshopper'&&j===0?.008:.0038,dark);
   limb(g,knee,V(sign*(far+.025),.003,z-.034),.0026,dark);
  }
  if(kind==='ladybird'){
   const shell=M(0xb93124,{roughness:.38});const wingMesh=bodyPart(g,.061,.55,.70,1.05,sign*.024,.061,-.018,shell);
   for(let i=0;i<3;i++)bodyPart(g,.009,1,.3,1,sign*(.023+(i%2)*.018),.092-(i%2)*.007,-.051+i*.027,M(0x1d1a17));
  } else if(kind==='grasshopper'){
   const el=bodyPart(g,.075,.23,.24,1.07,sign*.018,.063,-.026,M(0x768f34));el.rotation.y=sign*.11;
  } else {
   const pivot=new THREE.Group();pivot.position.set(sign*.017,.068,.009);g.add(pivot);wingGroups.push({pivot,sign});
   if(kind==='firefly'){
    const shell=bodyPart(g,.062,.34,.30,1.08,sign*.018,.065,-.019,dark);shell.rotation.y=sign*.12;
    const w=bodyPart(pivot,.079,.94,.07,.46,sign*.054,0,-.017,wing(0xc8bf83));w.rotation.y=sign*.28;
   }else{
    const outer=M(0x9e5329,{roughness:.85,side:THREE.DoubleSide}),inner=M(0xe7b25e,{roughness:.8,side:THREE.DoubleSide}),edge=M(0x49311f,{roughness:.8,side:THREE.DoubleSide});
    const a=bodyPart(pivot,.095,1.0,.055,.77,sign*.089,0,.022,edge);a.rotation.y=sign*.30;
    const b=bodyPart(pivot,.083,.85,.047,.68,sign*.089,.004,.024,outer);b.rotation.y=sign*.30;
    bodyPart(pivot,.055,.89,.05,.68,sign*.061,0,-.050,outer);
    bodyPart(pivot,.027,1,.08,.82,sign*.107,.010,.042,inner);
    bodyPart(pivot,.014,1,.12,1,sign*.117,.014,.045,edge);
    bodyPart(pivot,.019,1,.08,.78,sign*.078,.007,-.054,inner);
   }
  }
 }
 if(soft){
  // Nur die letzten Abdominalsegmente sind das Leuchtorgan. Beine, Kopf,
  // Flügel und Deckflügel behalten eine eigene dunkle Kontur.
  const m=silhouetteGlow(M(0x909746,{roughness:.78}),0xe6ff65);
  lantern=bodyPart(g,.036,.90,.72,.73,0,.042,-.066,m);
  for(const z of [-.054,-.072]){const ring=new THREE.Mesh(new THREE.TorusGeometry(.029,.0024,5,16),dark);ring.position.set(0,.042,z);g.add(ring);}
 }
 return {g,wingGroups,lantern,dark,head};
}
function insectHabitat(t,kind,updates){
 const count=kind==='firefly'?9:kind==='butterfly'?5:4;
 const flying=kind==='firefly'||kind==='butterfly';
 const animals=Array.from({length:count},(_,i)=>{const m=insectModel(kind);m.seed=Math.random()*2*PI;m.g.scale.setScalar(kind==='butterfly'?.88:1.0+Math.random()*.23);t.inner.add(m.g);return m;});
 updates.push((dt,time,bright)=>{
  animals.forEach((m,i)=>{
   const phase=m.seed,xx=flying?Math.sin(phase+time*.40)*.40:(i%2-.5)*.52+.10*Math.sin(time*.26+phase);
   const zz=flying?Math.cos(phase+time*.29)*.38:(Math.floor(i/2)-.5)*.38+.07*Math.cos(time*.24+phase);
   const yy=flying?1.03+(i%4)*.165+.058*Math.sin(time*.75+phase):.870;
   m.g.position.set(xx,yy,zz);m.g.rotation.y=phase+time*.17;
   for(const {pivot,sign} of m.wingGroups)pivot.rotation.z=sign*(.25+.62*Math.sin(time*(kind==='butterfly'?8:23)+phase));
   if(m.lantern){const pulse=.38+.46*(.5+.5*Math.sin(time*2.4+phase));m.lantern.material.emissiveIntensity=bright?.12:pulse*1.7;m.dark.emissiveIntensity=bright?0:.15;m.head.emissiveIntensity=bright?0:.075;}
  });
 });
}
function plantLab(engine,rgb,room,updates,part,assets,bio){
 const x=-2.65,z=-2.75,table=desk(engine,x,z,2.70,1.40),hood=M(0x141b20);
 table.add(box(2.64,1.30,.05,hood,0,1.45,-.66),box(.045,1.30,1.30,hood,-1.30,1.45,0),box(.045,1.30,1.30,hood,1.30,1.45,0),box(2.64,.08,1.33,hood,0,2.10,0));
 titleSign(table,part.letter+'  ·  PFLANZENLICHT',2.28,.22,0,2.10,.695);
 let growOn=false;const strip=M(0x4b173d,{emissive:0xff00ff,emissiveIntensity:0});table.add(box(2.14,.04,.24,strip,0,2.035,-.12));
 const grow=new THREE.SpotLight(0xff00ff,0,1.8,PI/3,.40,1.5);grow.position.set(0,1.98,-.1);grow.target.position.set(0,.94,-.13);table.add(grow,grow.target);
 const uniforms={l7On:{value:0},l7Green:{value:0},l7Origin:{value:V()},l7Direction:{value:V(0,0,1)}};
 function spectrumMaterial(old){
  const m=old.isMeshStandardMaterial?old.clone():M(0xffffff,{map:old.map||null,side:old.side});
  if(m.transparent||m.alphaTest){m.transparent=false;m.alphaTest=.28;m.depthWrite=true;}
  m.side=THREE.DoubleSide;
  // Echte Blatttexturen bleiben erhalten; jede Stelle reflektiert nur die
  // vorhandenen RGB-Anteile. Die gerichtete grüne Lampe ergänzt Magenta.
  m.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,uniforms);
   shader.vertexShader='varying vec3 l7PlantWorld;\n'+shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\nl7PlantWorld=(modelMatrix*vec4(transformed,1.0)).xyz;');
   shader.fragmentShader='varying vec3 l7PlantWorld; uniform float l7Green,l7On; uniform vec3 l7Origin,l7Direction;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 l7delta=l7PlantWorld-l7Origin;
    float l7distance=length(l7delta);
    float l7cone=smoothstep(0.9009,0.9459,dot(l7delta/max(l7distance,0.0001),l7Direction))*clamp((6.0-l7distance)/2.0,0.0,1.0)*l7Green;
    float l7shade=0.50+0.50*max(0.0,dot(normalize(normal),normalize(vec3(-0.35,0.8,0.5))));
    if(l7On>.5)outgoingLight=diffuseColor.rgb*vec3(0.15,0.018+1.36*l7cone,0.20)*l7shade;
    #include <opaque_fragment>`);
  };
  m.customProgramCacheKey=()=> 'level7-plant-spectral-v1';return m;
 }
 const plantFiles=['air_plant_v1.0.glb','tropical_plant_2.glb','ferns_lowpoly_model.glb'],points=[];
 for(let i=0;i<3;i++){
  const g=new THREE.Group();g.position.set(-.78+i*.78,.8,-.18);table.add(g);const pot=cyl(.19,.14,.23,M(0x726657),24);pot.position.y=.115;g.add(pot);const dirt=cyl(.177,.177,.016,M(0x32261b));dirt.position.y=.226;g.add(dirt);
  const fallback=new THREE.Group();fallback.position.y=.23;g.add(fallback);
  const stem=cyl(.014,.020,.51,spectrumMaterial(M(0x405c21)));stem.position.y=.255;fallback.add(stem);
  for(let j=0;j<9;j++){const angle=j*2.4,leaf=sphere(.16,spectrumMaterial(M(0x358e2e)),16);leaf.scale.set(1.4,.08,.60);leaf.rotation.set(.12*Math.cos(j),angle,.22*Math.sin(j));leaf.position.set(Math.cos(angle)*.15,.10+j*.047,Math.sin(angle)*.15);fallback.add(leaf);}
  queueModel(assets,plantFiles[i],gltf=>{const model=normalise(gltf.scene.clone(true),.70,.70,.66,true);materialize(model,spectrumMaterial);// Präzise Vertex-Hüllbox statt der umrotierten AABB des GLB.
  // Der sichtbare Farnansatz liegt über den transparenten Kartenkanten;
  // 8 cm Versenkung bringt die wirklichen Stängel in die Erde.
  model.position.y=plantFiles[i]==='ferns_lowpoly_model.glb'?.15:.23;model.rotation.y=.30*(i-1);g.remove(fallback);disposeTree(fallback);g.add(model);});
  points.push(g);
 }
 const panel=new THREE.Group();panel.position.set(x,0,z);engine.add(panel,{solid:false});const show=display(panel,.91,.52,.52,'Code '+part.letter,2);show('--');let solved=false,greenSeen=false,plantButton;
 flatButton(engine,panel,'Pflanzenlicht',.0,.48,.52,.14,()=>{growOn=!growOn;grow.intensity=growOn?8:0;strip.emissiveIntensity=growOn?1.4:0;uniforms.l7On.value=growOn?1:0;});
 updates.push(()=>{
  const origin=rgb.root.getWorldPosition(V()),local=table.worldToLocal(origin.clone()),forward=Z.clone().applyQuaternion(rgb.root.getWorldQuaternion(new THREE.Quaternion()));
  const access=local.z>-.61&&(local.z>.66||Math.abs(local.x)<1.30);
  uniforms.l7Origin.value.copy(origin);uniforms.l7Direction.value.copy(forward);uniforms.l7Green.value=growOn&&rgb.mode===2&&access?1:0;
  if(uniforms.l7Green.value)for(const g of points)for(const y of [.30,.52,.74])if(rgb.cone(g.localToWorld(V(0,y,0)))>.18)greenSeen=true;
 });
 const options=[{id:'red',label:'Rot'},{id:'green',label:'Grün'},{id:'blue',label:'Blau'}];
 const reasons=[{id:'correct',label:'Pflanzen absorbieren rotes und blaues Licht besonders gut und nutzen es für die Photosynthese.'},{id:'a',label:'Pflanzen reflektieren rotes und blaues Licht besonders gut und nutzen nur grünes Licht.'},{id:'b',label:'Pflanzen brauchen rotes und blaues Licht nur für ihre Blattfarbe, nicht für die Photosynthese.'}];
 const items=[
  {prompt:'Welche Lichtfarbe fehlt der Magenta-Pflanzenlampe für weisses RGB-Licht?',options},
  {prompt:'Warum nutzt eine Pflanzenlampe gezielt Rot und Blau?',options:reasons},
  {prompt:'Was beobachtest du, wenn du die Blätter zusätzlich mit grünem Licht beleuchtest?',options:[{id:'dark',label:'Die Blätter bleiben dunkel, weil sie das grüne Licht absorbieren.'},{id:'green',label:'Die Blätter erscheinen grün, weil sie das grüne Licht reflektieren.'},{id:'red',label:'Die Blätter erscheinen rot, weil sie das grüne Licht umwandeln.'}]}
 ].map(item=>({...item,options:shuffleOptions(item.options)}));
 plantButton=quizSign(engine,panel,'Fragezeichen · Pflanzenlicht',-1.00,.48,updates,()=>{
  if(!bio.solved){engine.showInteractionNotice('Ordne zuerst die vier Schilder bei den Aquarien und Terrarien richtig zu.');return;}
  engine.requestQuiz({title:part.letter+' · Pflanzenlicht',description:'Untersuche die Pflanzen unter Magenta-Licht mit der RGB-Taschenlampe.',source:plantButton,items,
   completed:solved?{ok:true,station:part.letter,digit:part.number,message:'Richtig!'}:null,
   check:a=>{if(!bio.solved)return {ok:false,message:'Zuerst die Schilder richtig zuordnen.'};if(!greenSeen)return {ok:false,message:'Schalte zuerst die Pflanzenlampe ein und beleuchte die Blätter zusätzlich mit grünem Licht der RGB-Taschenlampe.'};
    if(a[0]!=='green'||a[1]!=='correct'||a[2]!=='green')return {ok:false,message:'Noch nicht alle Antworten richtig. Überprüfe deine Beobachtungen.'};
    solved=true;show(part.number);return {ok:true,station:part.letter,digit:part.number,message:'Richtig! Rot, Grün und Blau ergeben bei geeigneter Intensität weisses RGB-Licht.'};}});
 },()=>solved,()=>bio.solved);
 return {near:V(x,0,z),get solved(){return solved;}};
}
function phosphorLab(engine,room,updates,part,bio){
 const x=2.65,z=-2.75,t=desk(engine,x,z,2.70,1.40),rig=new THREE.Group();rig.position.set(x,0,z);engine.add(rig,{solid:false});
 const kinds=['red','green','blue','uv'],names=['Rot','Grün','Blau','UV'],colors=[0xff2222,0x00ff00,0x244bff,0x7645ff],cells=[];
 const hood=M(0x14191b,{roughness:1});let solved=false;const seen=new Set();
 // Titelschild ist am Rahmen der vier Testkammern befestigt.
 titleSign(rig,part.letter+'  ·  PHOSPHORESZENZ',2.36,.22,0,1.445,-.59);
 for(const xx of [-1.12,1.12])rig.add(box(.035,.30,.045,hood,xx,1.32,-.62));
 // Vier unabhängige, lichtdicht getrennte Kammern. Jede Lampe lädt nur
 // IHRE Platte; vier getrennte Ladungszustände und vier Abklingzeiten.
 for(let i=0;i<4;i++){
  const xx=-.99+i*.66,kind=kinds[i];
  rig.add(box(.61,.045,.65,hood,xx,.821,-.29),box(.61,.37,.035,hood,xx,1.015,-.606),box(.035,.37,.65,hood,xx-.295,1.015,-.29),box(.035,.37,.65,hood,xx+.295,1.015,-.29),box(.61,.035,.24,hood,xx,1.205,-.47));
  const slab=M(0xd3d8b5,{emissive:0x8fff37,emissiveIntensity:0,roughness:.9});rig.add(box(.45,.025,.43,slab,xx,.860,-.28));
  const bulb=M(colors[i],{emissive:colors[i],emissiveIntensity:0});
  rig.add(box(.23,.065,.18,M(0x353d43),xx,1.173,-.32),box(.19,.014,.14,bulb,xx,1.133,-.32));
  const light=new THREE.SpotLight(colors[i],0,.53,PI/5,.13,1.5);light.position.set(xx,1.126,-.32);light.target.position.set(xx,.873,-.28);rig.add(light,light.target);
  const cell={kind,slab,light,bulb,on:false,q:0,exposure:0,afterSeen:false};cells.push(cell);
  const indicator=M(0x525c60,{emissive:0x000000,emissiveIntensity:0}),dot=cyl(.025,.025,.012,indicator,16);
  dot.position.set(xx+.205,.835,.194);rig.add(dot);
  flatButton(engine,rig,names[i],xx,.115,.49,.17,()=>{
   cell.on=!cell.on;
   // Jeder echte Einschaltvorgang zählt. Keine Mindestzeit oder versteckte Ausschaltbedingung.
   if(cell.on){indicator.color.setHex(0x5ccf7b);indicator.emissive.setHex(0x5ccf7b);indicator.emissiveIntensity=.75;}
   cell.light.intensity=cell.on?3.2:0;cell.bulb.emissiveIntensity=cell.on?1.1:0;
  },0x455457);
 }
 flatButton(engine,rig,'Platten löschen',0,.49,.52,.14,()=>{if(cells.some(c=>c.on)){engine.showInteractionNotice('Schalte zuerst alle Testlampen aus.');return;}for(const c of cells)c.q=0;});
 const show=display(rig,.92,.50,.48,'Code '+part.letter,2);show('--');
 const items=[
  {prompt:'Welches Licht löst beim Glow-in-the-Dark-Material die stärkste Reaktion aus?',options:[
   {id:'red',label:'Die mit rotem Licht bestrahlte Platte.'},{id:'green',label:'Die mit grünem Licht bestrahlte Platte.'},{id:'blue',label:'Die mit blauem Licht bestrahlte Platte.'},{id:'uv',label:'Die mit UV-Licht bestrahlte Platte.'}]},
  {prompt:'Warum reagieren die Platten stärker auf blaues und ultraviolettes als auf rotes Licht?',options:[
   {id:'energy',label:'Blaue und UV-Lichtquanten tragen mehr Energie als rote Lichtquanten.'},{id:'reverse',label:'Rote Lichtquanten tragen mehr Energie als blaue und UV-Lichtquanten.'},{id:'same',label:'Alle Lichtquanten tragen unabhängig von der Lichtfarbe gleich viel Energie.'}]},
  {type:'order',prompt:'Ordne die Lichtarten nach der Energie ihrer Lichtquanten, von der höchsten zur niedrigsten.',options:[{id:'green',label:'Grün'},{id:'uv',label:'UV (365 nm)'},{id:'red',label:'Rot'},{id:'blue',label:'Blau'}]},
  {prompt:'Warum leuchtet das Glow-in-the-Dark-Material nach, obwohl die Lampe ausgeschaltet ist?',options:[
   {id:'reflect',label:'Es reflektiert Licht, das von der ausgeschalteten Lampe weiter ausgestrahlt wird.'},{id:'store',label:'Es speichert einen Teil der Lichtenergie und gibt ihn verzögert als Licht ab.'},{id:'create',label:'Es wandelt nach dem Ausschalten die Energie der Raumluft in neues Licht um.'}]}
 ].map(item=>({...item,options:shuffleOptions(item.options)}));
 let quiz;quiz=quizSign(engine,rig,'Fragezeichen · Phosphoreszenz',-1.00,.47,updates,()=>{
  if(!bio.solved){engine.showInteractionNotice('Ordne zuerst die vier Schilder bei den Aquarien und Terrarien richtig zu.');return;}
  const missing=kinds.filter(k=>!seen.has(k));
  if(missing.length){engine.showInteractionNotice('Noch nicht getestet: '+missing.map(k=>names[kinds.indexOf(k)]).join(', ')+'.');return;}
  if(!cells.some(c=>c.afterSeen)){engine.showInteractionNotice('Schalte eine geladene blaue oder UV-Platte aus und beobachte das Nachleuchten.');return;}
  engine.requestQuiz({title:part.letter+' · Phosphoreszenz',description:'Vier Platten aus Glow-in-the-Dark-Material. Beobachte die Reaktion beim Bestrahlen und nach dem Ausschalten.',source:quiz,items,
   completed:solved?{ok:true,station:part.letter,digit:part.number,message:'Richtig!'}:null,
   check:a=>{if(!bio.solved||seen.size!==4)return {ok:false,message:'Teste alle vier Lichtquellen und löse zuerst die Zuordnung.'};
    if(a[0]!=='uv'||a[1]!=='energy'||!Array.isArray(a[2])||a[2].join(',')!==photonOrder.join(',')||a[3]!=='store')return {ok:false,message:'Noch nicht alle Antworten richtig. Beobachte die vier Platten noch einmal.'};
    solved=true;show(part.number);return {ok:true,station:part.letter,digit:part.number,message:'Richtig! UV und Blau besitzen energiereichere Lichtquanten als Rot. Das Material gibt gespeicherte Energie verzögert als Licht ab.'};}});
 },()=>solved,()=>bio.solved);
 titleSign(rig,'GLOW-IN-THE-DARK-MATERIAL',1.66,.105,0,1.255,-.565);
 updates.push(dt=>{for(const cell of cells){const p=PHOSPHOR[cell.kind];if(cell.on){cell.q=phosphorStep(cell.q,cell.kind,dt);cell.exposure+=dt;if(cell.exposure>=.4)seen.add(cell.kind);}else {if((cell.kind==='blue'||cell.kind==='uv')&&cell.q>.04)cell.afterSeen=true;cell.q=p.decay?cell.q*Math.exp(-dt/p.decay):0;}cell.slab.emissiveIntensity=cell.q*(room.bright?.36:2.4);}});
 return {near:V(x,0,z),get solved(){return solved;}};
}
function bioTerminal(engine,chosen,tanks,updates){
 const root=new THREE.Group();root.position.set(0,0,5.05);root.rotation.y=PI;
 desk(engine,0,5.05,2.0,.88);engine.add(root,{solid:false});
 let solved=false;
 const slots=[],pieces=[],assignments={};
 // An jedem Behälter die gleiche magnetische Halterung; keine richtige
 // Position wird vorweggenommen. Die Schilder sind echte tragbare Objekte.
 for(const t of tanks){
  const frame=box(.66,.205,.027,M(0x394c51,{metalness:.25}),.22,.65,t.d/2+.021);
  t.g.add(frame);
  const empty=plaque('SCHILD HIER',.61,.16,'#a5b8b6','#263a3f');
  empty.position.set(.22,.65,t.d/2+.037);t.g.add(empty);
  t.g.updateWorldMatrix(true,true);
  const position=t.g.localToWorld(V(.22,.65,t.d/2+.053)),quaternion=t.g.getWorldQuaternion(new THREE.Quaternion());
  const slot={id:t.id,position,quaternion,piece:null,empty};
  frame.userData.l7LabelSlot=empty.userData.l7LabelSlot=slot;slots.push(slot);
 }
 const labels=[
  ['jelly','BIOLUMINESZENZ','Quallen'],
  ['fungi','BIOLUMINESZENZ','Pilze'],
  ['scorpion','FLUORESZENZ','Skorpion'],
  ['fireflies','BIOLUMINESZENZ','Glühwürmchen']
 ];
 function cardTexture(title,name){return canvas(640,180,(c,W,H)=>{
  c.fillStyle='#e6e6da';c.fillRect(0,0,W,H);c.strokeStyle='#57716d';c.lineWidth=7;c.strokeRect(8,8,W-16,H-16);
  c.textAlign='center';c.textBaseline='middle';c.fillStyle='#264748';c.font='bold 38px system-ui';c.fillText(title,W/2,49,W-28);
  c.fillStyle='#152627';c.font='bold 64px system-ui';c.fillText(name,W/2,121,W-28);
 });}
 const homeQ=new THREE.Quaternion().setFromEuler(new THREE.Euler(-PI/2,PI,0,'YXZ'));
 // The home pose is aligned with the table's front, facing the aisle.
 root.updateWorldMatrix(true,true);
 const homeMarker=box(1.80,.009,.42,M(0x4e615e),0,.8045,-.105);root.add(homeMarker);
 function remove(piece){
  if(piece.slot){piece.slot.piece=null;piece.slot.empty.visible=true;delete assignments[piece.key];piece.slot=null;}
  piece.atHome=false;
 }
 function putHome(piece){
  remove(piece);piece.g.position.copy(piece.home);piece.g.quaternion.copy(homeQ);
  piece.atHome=true;piece.g.updateMatrixWorld(true);
 }
 function mount(piece,slot){
  remove(piece);piece.slot=slot;slot.piece=piece;slot.empty.visible=false;assignments[piece.key]=slot.id;
  piece.g.position.copy(slot.position);piece.g.quaternion.copy(slot.quaternion);piece.g.updateMatrixWorld(true);
 }
 // Sichtbarer nächster Treffer, nicht durch Wände oder andere Möbel heften.
 function aimedHolder(piece){
  engine.setRay();
  for(const hit of engine.ray.intersectObjects(engine.scene.children,true)){
   if(!hit.object.isMesh||engine.related(hit.object,piece.g))continue;
   let visible=true;for(let n=hit.object;n;n=n.parent)if(!n.visible){visible=false;break;}if(!visible)continue;
   if(hit.distance>engine.interactionReach)return null;
   for(let n=hit.object;n;n=n.parent){
    if(n.userData.l7LabelSlot)return n.userData.l7LabelSlot;
    if(n.userData.l7LabelPiece?.slot)return n.userData.l7LabelPiece.slot;
   }
   return null;
  }
  return null;
 }
 shuffleOptions(labels).forEach(([key,title,name],i)=>{
  const g=new THREE.Group();g.name=title+' · '+name;
  g.add(box(.60,.165,.019,M(0xdddccf,{metalness:.08})));
  const face=new THREE.Mesh(new THREE.PlaneGeometry(.59,.155),B(0xffffff,{map:cardTexture(title,name)}));face.position.z=.0105;g.add(face);
  const home=root.localToWorld(V(i%2===0?-.47:.47,.822,i<2?-.21:.01));
  const piece={key,g,home,slot:null,origin:null,atHome:true};pieces.push(piece);g.userData.l7LabelPiece=piece;
  engine.register(g,{draggable:true,solid:true,surface:'both',lift:.08,hoverHint:g.name+' · Aufnehmen und an eine Halterung heften',
   isMounted:()=>piece.atHome||!!piece.slot,
   onGrab(){
    const old=piece.slot;remove(piece);
    if(old)g.position.add(Z.clone().applyQuaternion(old.quaternion).multiplyScalar(.065));
    // Lesbare, senkrechte Karte beim Tragen, vom Spieler aus sichtbar.
    const dir=engine.camera.getWorldDirection(V());
    g.rotation.set(0,Math.atan2(-dir.x,-dir.z),0);
    if(!old)g.position.y+=.105;
    return true;
   },
   onHeldPlace(){
    const slot=aimedHolder(piece);
    if(slot&&!slot.piece){mount(piece,slot);return true;}
    // Jeder andere Klick ist ein normales, freies Absetzen mit Schwerkraft.
    // Keine Meldung, kein Zurücksetzen an die Ablage, keine Sperre.
    const yaw=g.rotation.y;g.rotation.set(-PI/2,yaw,0,'YXZ');
    return undefined;
   }});
  putHome(piece);
 });
 const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d'),texture=new THREE.CanvasTexture(c);texture.colorSpace=THREE.SRGBColorSpace;
 const status=new THREE.Mesh(new THREE.PlaneGeometry(.56,.16),B(0xffffff,{map:texture}));status.rotation.x=-PI/2;status.position.set(.48,.814,.295);root.add(status);
 function setStatus(){
  ctx.fillStyle='#1f3237';ctx.fillRect(0,0,512,128);ctx.fillStyle=solved?'#9affac':'#d9ebe5';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 36px system-ui';
  ctx.fillText(solved?'QUIZZE FREI':'ZUORDNUNG OFFEN',256,64,476);texture.needsUpdate=true;
 }
 setStatus();
 // Automatische, einmalige Freigabe bei vollständiger korrekter Zuordnung.
 // Die Schilder bleiben danach weiterhin frei tragbar und ablegbar.
 updates.push(()=>{
  if(!solved&&Object.keys(assignments).length===4&&matchedLabels(assignments,chosen)){
   solved=true;setStatus();engine.audio.play('confirm');
  }
 });
 return {near:V(0,0,5.05),get solved(){return solved;}};
}
function exitTerminal(engine,stations,code,observations){
 const g=new THREE.Group();g.position.set(2.0,1.52,-8.24);g.add(box(.57,.57,.14,M(0x33444d)));
 const p=plaque('PIN · 4 ZIFFERN · A B',.48,.13);p.position.set(0,.18,.075);g.add(p);
 const keymat=M(0x72838a);
 for(let i=0;i<12;i++){
  const x=(i%3-1)*.13,y=.03-Math.floor(i/3)*.084;g.add(box(.10,.06,.026,keymat,x,y,.083));
  const q=plaque(['1','2','3','4','5','6','7','8','9','C','0','OK'][i],.09,.055);q.position.set(x,y,.099);g.add(q);
 }
 engine.register(g,{interactive:true,hoverHint:'Türcode · A (2 Ziffern) – B (2 Ziffern)',onClick(){
  if(!stations.every(s=>s.solved)){engine.showInteractionNotice('Ordne die Schilder richtig zu und löse beide Quizstationen.');return;}
  const missing=observations();if(missing){engine.showInteractionNotice(missing);return;}
  engine.requestCode({title:'Türcode · Labor 7',label:'4-stelliger Zahlencode · zuerst A, dann B',numeric:true,length:4,source:g,check:v=>stations.every(s=>s.solved)&&v===code.pin});
 }});
}
function disposeTree(o,disposeTextures=true){const gs=new Set(),ms=new Set(),ts=new Set();o.traverse(x=>{if(x.geometry)gs.add(x.geometry);if(x.material)for(const m of Array.isArray(x.material)?x.material:[x.material]){ms.add(m);for(const v of Object.values(m))if(v?.isTexture)ts.add(v);}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());if(disposeTextures)ts.forEach(t=>t.dispose());}
// Level 7 ersetzt die vertikalen Tischkantenschalter durch liegende Taster.
// Wird nach dem Recherche-PC installiert, damit auch dessen Tisch einen erhält.
export function installLevel7Lighting(engine){
 const room=engine.roomLightMode;if(!room)return;
 const switches=[];
 function make(x,y,z,yaw,wall=false){
  const root=new THREE.Group();root.name='Raumlicht';root.position.set(x,y,z);
  root.rotation.set(wall?0:-PI/2,yaw,0,'YXZ');
  const mat=M(0xbc6326,{emissive:0xff7918,emissiveIntensity:0,roughness:.74});
  root.add(box(.22,.155,.025,M(0x343e42),0,0,.0125),box(.115,.080,.020,mat,0,.020,.032));
  const label=plaque('Raumlicht',.198,.040,'#e4ebe8','#343e42');label.position.set(0,-.047,.026);root.add(label);
  const halo=new THREE.Mesh(new THREE.RingGeometry(.088,.101,40),B(0xff8c32,{transparent:true,opacity:.56,depthWrite:false}));halo.position.set(0,.018,.041);halo.raycast=()=>{};root.add(halo);
  engine.register(root,{interactive:true,solid:false,hoverHint:'Raumlicht ein/aus',onClick(){room.toggle();sync();}});switches.push({mat,halo});
 }
 const half=engine.roomHalf||8.5;
 make(-2.14,1.36,-half+.14,0,true);
 for(const b of engine.tableSurfaces()){
  const x=(b.min.x+b.max.x)/2,z=(b.min.z+b.max.z)/2,w=b.max.x-b.min.x,d=b.max.z-b.min.z;
  if(w<.48||d<.38)continue;
  if(z>3){make(x+.22,.801,b.min.z+.125,PI);}
  else{make(x-.43,.801,b.max.z-.115,0);}
 }
 function sync(){for(const {mat,halo} of switches){mat.color.setHex(room.bright?0xbc6326:0xffa33f);mat.emissiveIntensity=room.bright?0:1.0;halo.visible=!room.bright;}}
 engine.roomLighting={get bright(){return room.bright;},update:sync};sync();
}
export function buildLevel(engine){
 engine.interactionReach=1.8;engine.setMainTableVisible(false);
 if(!engine.floorMaterials.has('linoleum'))engine.floorMaterials.set('linoleum',createFloorMaterial('linoleum'));engine.museumFloor.material=engine.floorMaterials.get('linoleum');
 const room=dimmer(engine),chosen=chooseSpecimens(),groups=chosen.groups,code=chooseCode(),
 updates=[],tanks=[];
 let alive=true,time=0;const observedBio=new Set();let uvObserved=false;
 desk(engine,0,.05,2.0,1.20);
 const rgb=flashlight(engine,-.44,.12),uv=flashlight(engine,.44,.12,true);
 const assets={jellies:[],scorpions:[],models:new Map()},jellyGround=groundTexture(true),woodGround=groundTexture(false),sand=groundTexture(true),bark=barkTexture(),tankBacks=[];
 for(let i=0;i<4;i++){
  const t=tank(engine,groups.jelly[i],-6.15+i*4.1,7.25,PI,4,2,2,jellyGround);tankBacks.push(t.back);tanks.push(t);water(t,updates);
  const count=12+random(4);
  for(let j=0;j<count;j++){
   const float=new THREE.Group(),fallback=jellyFallback();float.add(fallback);t.inner.add(float);
   const seed=Math.random()*2*PI,xx=-1.38+(j%4)*.91,zz=-.52+Math.floor(j/4)*.35,height=.26+Math.random()*.20,yy=1.02+Math.random()*1.08,bio=t.id===chosen.jelly;
   let mixer=null,model=fallback,matList=[];
   function applyMaterials(o){matList=[];materialize(o,old=>{const m=contourMaterial(old,0x37c7e9);m.transparent=true;m.opacity=.70;m.depthWrite=false;matList.push(m);return m;});}
   applyMaterials(fallback);assets.jellies.push({replace(gltf){
    const newModel=normalise(cloneSkinned(gltf.scene),height,.55,.55);applyMaterials(newModel);float.remove(model);disposeTree(model);model=newModel;float.add(model);
    if(gltf.animations.length){mixer=new THREE.AnimationMixer(model);mixer.clipAction(gltf.animations[0]).play();mixer.setTime(seed);}
   }});
   updates.push((dt,tim,bright)=>{
    float.visible=bright||bio;if(!float.visible)return;
    float.position.set(xx+.12*Math.sin(tim*.53+seed),yy+.10*Math.sin(tim*.8+seed),zz+.10*Math.cos(tim*.46+seed));float.rotation.y=seed+.12*Math.sin(tim*.25);
    float.scale.set(1+.07*Math.sin(tim*2+seed),1-.07*Math.sin(tim*2+seed),1+.07*Math.sin(tim*2+seed));
    if(mixer)mixer.update(dt);for(const m of matList){m.emissiveIntensity=bio?(bright?.12:.95+.22*Math.sin(tim*2+seed)):0;m.opacity=bright?.62:.83;}
   });
  }
 }
 for(let i=0;i<4;i++){
  const t=tank(engine,groups.fungi[i],-7.32,-5.9+i*3.1,PI/2,2.72,1.78,1.55,woodGround);tankBacks.push(t.back);tanks.push(t);forestHabitat(t,bark,woodGround,updates,t.id===chosen.fungi,assets,i);
 }
 // Zwei getrennte Vierergruppen: kleine würfelförmige Schaukästen.
 // Die Nummern verraten das Phänomen nicht und werden nicht wiederverwendet.
 function cube(id,index,ground){const t=tank(engine,id,7.47,-6.65+index*1.67,-PI/2,1.24,1.24,1.24,ground);tankBacks.push(t.back);tanks.push(t);return t;}
 for(let i=0;i<4;i++){
  const t=cube(groups.scorpion[i],i,sand);
  for(let j=0;j<4;j++){const rock=new THREE.Mesh(new THREE.DodecahedronGeometry(.07+Math.random()*.055,0),M(0x89775c));rock.position.set(-.44+j*.28,.91,-.43);rock.scale.y=.65;t.inner.add(rock);}
  const spot=new THREE.Group();spot.position.set(0,.861,.08);spot.rotation.y=(i-1.5)*.20;t.inner.add(spot);
  let model=normalise(scorpionFallback(),.32,.83,.83),mats=[];spot.add(model);
  const setMats=obj=>{mats=[];materialize(obj,old=>{const m=contourMaterial(old,0x00f5d4);mats.push(m);return m;});};setMats(model);
  assets.scorpions.push({replace(gltf){const newModel=normalise(gltf.scene.clone(true),.37,.83,.85);setMats(newModel);spot.remove(model);disposeTree(model);model=newModel;spot.add(model);}});
  updates.push((dt,tim,bright)=>{
   const p=t.point(V(0,1.03,.08)),strength=uv.cone(p),blocked=strength>.015&&isBlocked(uv.root.getWorldPosition(V()),p);
   const glowing=t.id===chosen.scorpion&&uv.mode!==0&&strength>.015&&!blocked;
   // Fluoreszenz endet sofort ohne UV: kein Ladungs- oder Abklingzustand.
   if(glowing)uvObserved=true;spot.visible=true;for(const m of mats)m.emissiveIntensity=glowing?1.25*strength:0;
  });
 }
 const otherKinds=['ladybird','grasshopper','butterfly'];
 for(let i=0,j=0;i<4;i++){
  const id=groups.insects[i],t=cube(id,4+i,woodGround),kind=id===chosen.fireflies?'firefly':otherKinds[j++];
  const branch=cyl(.058,.073,.70,M(0xffffff,{map:bark}),16);branch.rotation.z=PI/2;branch.position.set(0,.925,-.39);t.inner.add(branch);
  queueModel(assets,'ferns_lowpoly_model.glb',gltf=>{const fern=normalise(gltf.scene.clone(true),.40,.33,.36);fern.position.set(-.40,.86,-.37);materialize(fern,old=>old.clone());t.inner.add(fern);});
  queueModel(assets,'air_plant_v1.0.glb',gltf=>{const plant=normalise(gltf.scene.clone(true),.27,.31,.30);plant.position.set(.40,.86,-.38);materialize(plant,old=>old.clone());t.inner.add(plant);});
  insectHabitat(t,kind,updates);
 }
 const occlusionRay=new THREE.Raycaster();function isBlocked(origin,p){const d=p.clone().sub(origin),len=d.length();if(len<.05)return false;occlusionRay.set(origin,d.normalize());occlusionRay.near=.03;occlusionRay.far=len-.04;return occlusionRay.intersectObjects(tankBacks,false).length>0;}
 const walls=new THREE.Group();engine.add(walls,{solid:false});
 titleSign(walls,'BIOLUMINESZENZ',3.60,.30,0,3.20,8.40,PI);
 titleSign(walls,'BIOLUMINESZENZ',2.90,.26,-8.39,2.72,-1.25,PI/2);
 titleSign(walls,'FLUORESZENZ',2.65,.26,8.39,2.43,-4.145,-PI/2);
 titleSign(walls,'BIOLUMINESZENZ',2.80,.26,8.39,2.43,2.535,-PI/2);
 const bio=bioTerminal(engine,chosen,tanks,updates),plant=plantLab(engine,rgb,room,updates,code.plant,assets,bio),
 physics=phosphorLab(engine,room,updates,code.physics,bio),stations=[bio,plant,physics];exitTerminal(engine,stations,code,()=>{
 const missing=['jelly','fungi','fireflies'].filter(k=>!observedBio.has(k)).map(k=>({jelly:'Quallen',fungi:'Pilze',fireflies:'Glühwürmchen'})[k]);
 if(missing.length)return 'Schalte das Raumlicht aus und betrachte noch die leuchtenden '+missing.join(', ')+'.';
 if(!uvObserved)return 'Beleuchte den fluoreszierenden Skorpion mit der UV-Taschenlampe.';
 return null;
 });
 // Zwei unabhängige Leinwände links und rechts des Ausgangs.
 // Oberhalb des Recherche-PCs und ausserhalb des Tür-/Schalterbereichs.
 const videos=[[-4.05,'video7a.mp4','VIDEO 7A'],[4.05,'video7b.mp4','VIDEO 7B']].map(([wallX,file,title])=>installWallVideo(engine,{
  wallX,wallZ:-8.30,wallYaw:0,centerY:2.43,switchUnder:true,compact:true,
  videoSrc:`./assets/${file}`,videoTitle:title
 }));
 const media={powerOff(){videos.forEach(v=>v.powerOff());},dispose(){videos.forEach(v=>v.dispose());if(engine.wallMedia===media)engine.wallMedia=null;}};engine.wallMedia=media;
 const loader=new GLTFLoader();
 function load(url,callbacks){loader.load(url,gltf=>{if(!alive){disposeTree(gltf.scene);return;}for(const callback of callbacks)try{callback(gltf);}catch(error){console.warn('Level 7 – Modell konnte nicht eingesetzt werden:',url,error);}},undefined,e=>console.warn('Level 7 – Modell nicht geladen:',url,e));}
 load('./assets/models/jellyfish/scene.gltf',assets.jellies.map(o=>gltf=>o.replace(gltf)));
 load('./assets/models/scorpion/scene.gltf',assets.scorpions.map(o=>gltf=>o.replace(gltf)));
 for(const [name,callbacks] of assets.models)load(MODELS+name,callbacks);
 const hints=[['Hefte die vier Schilder an die passenden Behälter.',bio.near],['Pflanzenlabor: Ergänze Magenta mit der RGB-Taschenlampe.',plant.near],['Phosphoreszenz: Belichte jede Platte getrennt und beobachte das Nachleuchten.',physics.near],['Ausrüstung: Taschenlampen aufnehmen, Rechtsklick schaltet.',V(0,0,.05)],['Raumlicht ausschalten und die leuchtenden Organismen beobachten.',V(0,0,6.2)]];
 let last='';
 engine.setUpdate(dt=>{time+=dt;engine.scene.updateMatrixWorld(true);for(const f of updates)f(dt,time,room.bright);
 if(!room.bright){
  for(const key of ['jelly','fungi','fireflies']){
   if(observedBio.has(key))continue;
   const tank=tanks.find(t=>t.id===chosen[key]);if(!tank)continue;
   const target=tank.point(V(0,1.20,tank.d/2+.03)),delta=target.clone().sub(engine.camera.position);
   if(delta.length()<3.1&&delta.normalize().dot(engine.camera.getWorldDirection(V()))>.70)observedBio.add(key);
  }
 }
 if(engine.doorOpen||engine.state!=='playing')return;const p=engine.camera.position;let hint='',best=2.8;for(const [s,v] of hints){const d=Math.hypot(p.x-v.x,p.z-v.z);if(d<best){best=d;hint=s;}}if(last!==hint){last=hint;engine.setTask(hint?'lab':null,hint);}});
 engine.setCleanup(()=>{alive=false;media.dispose();room.dispose();});
}
