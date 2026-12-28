// Labor 5 – Geometrische Optik. Alle Strahlen benutzen dieselbe 3D-Strahlverfolgung.
import {THREE,TABLE,box,glassMaterial,createShadowSpotLight,createLabFlashlight} from './engine.js?v=5.83';
import {installWallVideo} from './wall-video.js?v=5.83';
export const INSTRUCTIONS='Bestimme die Brennweite der passenden Sammellinse und den Einfallswinkel am Sensor. Lies beide Messwerte ab und trage sie auf den Schildern ein. Leite die drei Farblaser mit Spiegeln um die Trennwände zu ihren Sensoren. Untersuche die Brechung von Luft zu Wasser mit dem oberen Laser und erzeuge mit dem unteren Laser eine Totalreflexion. Die drei zweistelligen Ergebnisse bilden den Türcode. Laser mit Rechtsklick schalten, Spiegel und Winkellaser mit Q/E verstellen.';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), Y=V(0,1,0), Z=V(0,0,1), X=V(1,0,0);
const M=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.66,...extra});
const EPS=.00035, RAD=Math.PI/180, BEAM_Y=.98, SCALE=10, FOCALS=[45,52,60,68,75,82,90,98];
const random=n=>{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%n;};
const choose=a=>a[random(a.length)];
const digits=n=>String(n).padStart(2,'0');
export function reflectDirection(d,n){return d.clone().addScaledVector(n,-2*d.dot(n)).normalize();}
// Exaktes Snelliussches Gesetz für die Grenzfläche zweier Medien.
// Das Normalen-Vorzeichen bestimmt, ob der Strahl das Medium betritt oder verlässt.
export function opticalBoundary(direction,outward,nInside=1.333,nOutside=1){
 const d=direction.clone().normalize(),normal=outward.clone().normalize();
 const entering=d.dot(normal)<0,n1=entering?nOutside:nInside,n2=entering?nInside:nOutside;
 if(!entering)normal.negate();
 const ci=Math.max(0,Math.min(1,-d.dot(normal))),eta=n1/n2,k=1-eta*eta*(1-ci*ci);
 const reflected=reflectDirection(d,normal),incident=Math.acos(ci)/RAD;
 if(k<0)return {reflected,transmitted:null,reflectance:1,incident,refracted:null,total:true,n1,n2};
 const ct=Math.sqrt(Math.max(0,k)),transmitted=d.clone().multiplyScalar(eta).addScaledVector(normal,eta*ci-ct).normalize();
 const rs=(n1*ci-n2*ct)/(n1*ci+n2*ct||1e-9),rp=(n2*ci-n1*ct)/(n2*ci+n1*ct||1e-9);
 return {reflected,transmitted,reflectance:Math.max(0,Math.min(1,(rs*rs+rp*rp)*.5)),incident,refracted:Math.acos(Math.max(0,Math.min(1,ct)))/RAD,total:false,n1,n2};
}
// Dünne ideale Sammellinse: Strahlneigung relativ zur optischen Achse.
// Parallele Eingangsstrahlen schneiden sich exakt in der Brennebene.
export function refractThinLens(d,point,center,axis,f){
 const a=axis.clone();if(d.dot(a)<0)a.negate();const axial=d.dot(a);if(axial<1e-6)return d.clone();
 const p=point.clone().sub(center);p.addScaledVector(a,-p.dot(a));
 return d.clone().multiplyScalar(1/axial).addScaledVector(p,-1/f).normalize();
}
function cylinder(r,h,m){const q=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,24),m);q.castShadow=q.receiveShadow=true;return q;}
function canvasTexture(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
function plate(text,w,h,{bg='#23343c',fg='#f5f5ee',font=54}={}){const tex=canvasTexture(512,Math.max(64,Math.round(512*h/w)),(c,W,H)=>{c.fillStyle=bg;c.fillRect(0,0,W,H);c.fillStyle=fg;c.font=`bold ${Math.min(font,H*.67)}px system-ui`;c.textAlign='center';c.textBaseline='middle';c.fillText(text,W/2,H/2,W*.94);});const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,toneMapped:false,side:THREE.DoubleSide}));m.userData.laserIgnore=true;m.castShadow=false;return m;}
function flatPlate(text,w,h,x,z,y=.804){const m=plate(text,w,h);m.rotation.x=-Math.PI/2;m.position.set(x,y,z);return m;}

// Festes Anzeigemodul: sieben separate LED-Segmente pro Ziffer.
function display(engine,x,z,w=.53,letter='A'){
 const g=new THREE.Group();g.position.set(x,.8,z);g.add(box(w,.16,.13,M(0x25323a),0,.08,0));
 const c=document.createElement('canvas');c.width=640;c.height=160;const ctx=c.getContext('2d'),tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
 const p=new THREE.Mesh(new THREE.PlaneGeometry(w-.045,.125),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));p.position.set(0,.08,.066);g.add(p);engine.add(g);
 const map=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];let last='';
 function digit(ch,x){const lit=ch==='-'?'g':map[Number(ch)]||'';const h=52,v=43,t=12,y=14;
  const segments={a:[x+13,y,h,t],b:[x+65,y+12,t,v],c:[x+65,y+74,t,v],d:[x+13,y+117,h,t],e:[x+1,y+74,t,v],f:[x+1,y+12,t,v],g:[x+13,y+58,h,t]};
  for(const [k,r] of Object.entries(segments)){ctx.fillStyle=lit.includes(k)?'#a6ffac':'#193329';ctx.shadowColor='#8cff9d';ctx.shadowBlur=lit.includes(k)?9:0;ctx.fillRect(...r);}ctx.shadowBlur=0;
 }
 return {set(text,ok=false){const code=ok?String(text).match(/\d{2}/)?.[0]||'--':'--';if(last===code)return;last=code;ctx.fillStyle='#081415';ctx.fillRect(0,0,640,160);ctx.fillStyle='#b7c8c9';ctx.font='bold 72px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(letter,105,80);ctx.fillStyle='#3e5356';ctx.fillRect(174,18,2,124);digit(code[0],256);digit(code[1],366);tex.needsUpdate=true;}};
}
// Ein beschreibbares Messschild auf der Tischplatte, kein vorgegebenes Ergebnis.
// Eingabetaste schreibt den Wert auf das Schild; der Versuch selbst bestätigt ihn.
function measurementSign(engine,x,z,label,unit){
 const g=new THREE.Group();g.name=label+' eintragen';g.position.set(x,.8,z);
 g.add(box(.84,.028,.24,M(0x36484f),0,.014,0));
 const c=document.createElement('canvas');c.width=840;c.height=240;
 const ctx=c.getContext('2d'),tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
 const face=new THREE.Mesh(new THREE.PlaneGeometry(.81,.215),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));
 face.rotation.x=-Math.PI/2;face.position.y=.029;g.add(face);
 let value=null,confirmed=false,last='';
 function draw(){
  const key=value+':'+confirmed;if(last===key)return;last=key;
  ctx.fillStyle='#e8ece6';ctx.fillRect(0,0,840,240);ctx.fillStyle='#263940';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 51px system-ui';ctx.fillText(label,420,53,780);
  ctx.fillStyle=confirmed?'#185c38':'#203c4a';ctx.font='bold 75px system-ui';ctx.fillText((value===null?'____':String(value))+' '+unit,420,155,780);tex.needsUpdate=true;
 }
 function open(){
  if(confirmed||engine.state!=='playing'||engine.dialogOpen||engine.held||!engine.withinReach(g))return;
  engine.dialogOpen=true;engine.keys?.clear();engine.releaseMouse();engine.syncHUD();
  const d=document.createElement('dialog');d.setAttribute('aria-label',label+' eintragen');
  Object.assign(d.style,{width:'min(420px,88vw)',maxWidth:'88vw',padding:'22px',border:'1px solid #6f929b',borderRadius:'10px',background:'#192b35',color:'#edf6f7'});
  const heading=document.createElement('h2');heading.textContent=label;
  const form=document.createElement('form'),l=document.createElement('label'),input=document.createElement('input');
  l.textContent='Abgelesener Wert in '+unit; l.htmlFor='level5Measure';
  input.id='level5Measure';input.type='text';input.inputMode='numeric';input.maxLength=2;input.pattern='[0-9]{1,2}';input.required=true;input.autocomplete='off';input.value=value===null?'':String(value);
  Object.assign(input.style,{display:'block',width:'100%',margin:'10px 0 16px',fontSize:'1.5rem',boxSizing:'border-box'});
  const row=document.createElement('div');Object.assign(row.style,{display:'flex',gap:'10px',justifyContent:'flex-end'});
  const cancel=document.createElement('button');cancel.type='button';cancel.textContent='Abbrechen';
  const submit=document.createElement('button');submit.type='submit';submit.textContent='Eintragen';
  row.append(cancel,submit);form.append(l,input,row);d.append(heading,form);document.body.append(d);
  const close=(resume=true)=>{if(engine.interactionNoticeClose!==close)return;engine.interactionNoticeClose=null;d.remove();engine.dialogOpen=false;engine.syncHUD();if(resume&&engine.state==='playing')engine.captureMouse();};
  engine.interactionNoticeClose=close;cancel.onclick=()=>close();d.addEventListener('cancel',e=>{e.preventDefault();close();});
  form.addEventListener('submit',e=>{e.preventDefault();const n=Number(input.value);if(!/^[0-9]{1,2}$/.test(input.value)||n<=0)return;if(engine.withinReach(g)&&!confirmed){value=n;draw();}close();});
  try{d.showModal();input.focus();input.select();}catch{close(false);}
 }
 engine.register(g,{interactive:true,solid:false,hoverHint:label+' · anklicken und Messwert eingeben',onClick:open});
 draw();return {get value(){return value;},confirm(){confirmed=true;draw();}};
}
function measurementRuler(engine,lx,z){
 const w=1.12,h=.16,tex=canvasTexture(1120,160,(c,W,H)=>{
  c.fillStyle='#e4e6df';c.fillRect(0,0,W,H);c.strokeStyle='#273b42';c.fillStyle='#273b42';c.lineWidth=2;
  c.beginPath();c.moveTo(50,22);c.lineTo(1050,22);c.stroke();
  for(let mm=0;mm<=100;mm++){const x=50+mm*10,major=mm%10===0,half=mm%5===0;c.beginPath();c.moveTo(x,22);c.lineTo(x,major?81:half?62:42);c.stroke();if(major){c.font='bold 26px system-ui';c.textAlign='center';c.fillText(String(mm),x,112);}}
  c.font='bold 24px system-ui';c.textAlign='right';c.fillText('mm',W-12,148);
 });
 const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));m.rotation.x=-Math.PI/2;m.position.set(lx+.51,.804,z);m.userData.laserIgnore=true;m.raycast=()=>{};engine.add(m,{solid:false});
}
function table(engine,x,z,w,d){const g=new THREE.Group();g.position.set(x,0,z);const steel=M(0x45535a,{metalness:.35});g.add(box(w,.10,d,M(0xf1f1eb,{roughness:.93}),0,.75,0));for(const a of [-w/2+.13,w/2-.13])for(const b of [-d/2+.13,d/2-.13])g.add(box(.09,.70,.09,steel,a,.35,b));g.updateMatrixWorld(true);engine.addFurniture(g,new THREE.Box3(V(x-w/2,0,z-d/2),V(x+w/2,.8,z+d/2)));return g;}
function ring(engine,p,r=.15){const m=new THREE.Mesh(new THREE.RingGeometry(r-.012,r,48),new THREE.MeshBasicMaterial({color:0x687b84,side:THREE.DoubleSide}));m.rotation.x=-Math.PI/2;m.position.set(p.x,.803,p.z);m.userData.laserIgnore=true;engine.add(m,{solid:false});return m;}
function aimedAt(engine,p,r=.22){engine.setRay();const ray=engine.ray.ray,t=p.clone().sub(ray.origin).dot(ray.direction);return t>0&&t<=engine.interactionReach+.04&&ray.at(t,V()).distanceTo(p)<r;}
function mountAim(engine,p,r=.25){return aimedAt(engine,p,r)||aimedAt(engine,V(p.x,.805,p.z),r);}
function fixed(engine,o){engine.add(o);return o;}
function targetScreen(engine,x,z){const g=new THREE.Group();g.position.set(x,0,z);const face=box(.026,.47,.70,M(0xf7f7f0,{roughness:1}),0,1.035,0);face.name='Auffangschirm';g.add(face,box(.24,.045,.72,M(0x53616a),0,.823,0));fixed(engine,g);return face;}

// Gemeinsame Raycaster-Welt: echte sichtbare Meshes (auch Raumhülle, Möbel,
// Fremdgeräte, tragbare Kisten), plus separate Spielerkörper-Kollision.
// Laser-Dekorationen werden nie selbst zu Hindernissen.
export function createLaserWorld(engine){
 const root=new THREE.Group();root.name='Laserstrahlen';root.userData.laserIgnore=true;engine.add(root,{solid:false});
 const ray=new THREE.Raycaster(),normalMatrix=new THREE.Matrix3();ray.isLevel5Laser=true;let meshes=[];
 const player=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,1.70,24),new THREE.MeshBasicMaterial());player.name='Spieler';
 const beamGeo=new THREE.CylinderGeometry(1,1,1,8,1,true),spotGeo=new THREE.PlaneGeometry(1,1);
 const haloTex=canvasTexture(96,96,(c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.22,'rgba(255,255,255,.9)');g.addColorStop(.50,'rgba(255,255,255,.27)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,w,h);});
 const sources=[];
 function part(geometry,mat){const m=new THREE.Mesh(geometry,mat);m.visible=false;m.raycast=()=>{};m.castShadow=m.receiveShadow=false;root.add(m);return m;}
 function pool(color){const base={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false};const coreMat=new THREE.MeshBasicMaterial({...base,color,opacity:.98}),haloMat=new THREE.MeshBasicMaterial({...base,color,opacity:.20,side:THREE.DoubleSide});const spotMat=new THREE.MeshBasicMaterial({...base,map:haloTex,color,opacity:.9,side:THREE.DoubleSide});const whiteMat=new THREE.MeshBasicMaterial({...base,map:haloTex,color:0xffffff,opacity:.99,side:THREE.DoubleSide});const parts=[];
 return {parts,ensure(i){while(parts.length<=i)parts.push({core:part(beamGeo,coreMat),halo:part(beamGeo,haloMat),spot:part(spotGeo,spotMat),white:part(spotGeo,whiteMat)});return parts[i];},hide(){for(const p of parts)for(const m of Object.values(p))m.visible=false;}};}
 function addSource(color,emit,on=()=>true){const s={color,emit,on,pool:pool(color),result:null,sensorHits:new Set()};sources.push(s);return s;}
 function prepare(includePlayer=true){engine.scene.updateMatrixWorld(true);meshes=[];engine.scene.traverseVisible(o=>{if(!o.isMesh||o===player||o.userData.laserIgnore||o.material?.visible===false)return;for(let n=o.parent;n;n=n.parent)if(n.userData.laserIgnore)return;meshes.push(o);});if(includePlayer){player.position.set(engine.camera.position.x,.85,engine.camera.position.z);player.updateMatrixWorld(true);meshes.push(player);}}
 function hitAt(p,d){ray.set(p,d);ray.near=EPS*.5;ray.far=40;return ray.intersectObjects(meshes,false).find(h=>h.face&&h.distance>=EPS*.5)||null;}
 function drawSegment(p,a,b,hit,time,radius,strength=1){const scale=Math.sqrt(Math.max(.025,strength));radius*=scale;const delta=b.clone().sub(a),l=delta.length();if(l<EPS)return;for(const [mesh,r] of [[p.core,.0025],[p.halo,.007]]){mesh.visible=true;mesh.position.copy(a).lerp(b,.5);mesh.quaternion.setFromUnitVectors(Y,delta.clone().normalize());mesh.scale.set(r*scale,l,r*scale);}if(!hit)return;const n=hit.face.normal.clone().applyMatrix3(normalMatrix.getNormalMatrix(hit.object.matrixWorld)).normalize();if(n.dot(delta)>0)n.negate();const pulse=1+.08*Math.sin(time*5);for(const [m,s] of [[p.spot,radius*pulse],[p.white,radius*.30]]){m.visible=true;m.position.copy(hit.point).addScaledVector(n,m===p.white?.0018:.0012);m.quaternion.setFromUnitVectors(Z,n);m.scale.set(s,s,1);}}
 function trace(s,time,probe=false){
  const sensorHits=new Set();
  if(!probe){s.pool.hide();s.sensorHits=sensorHits;if(!s.on()){s.result=null;return sensorHits;}}
  const start=s.emit(),pending=[{origin:start.origin.clone(),d:start.direction.clone().normalize(),strength:1,primary:true}],limit=96;
  let used=0,spawned=0;
  for(let cursor=0;cursor<pending.length&&used<limit;cursor++){
   const branch=pending[cursor];let {origin,d,strength}=branch,reflections=0,lenses=0,surfaceBounces=0,last=null;
   const segments=[],mirrorHits=[],mirrorSurfaces=[],lensHits=[],boundaries=[];
   for(let i=0;i<limit&&used<limit;i++){
    const hit=hitAt(origin,d),end=hit?hit.point:origin.clone().addScaledVector(d,40);
    if(!probe)drawSegment(s.pool.ensure(used),origin,end,hit,time,start.spotSize||.045,strength);
    used++;
    if(hit?.object.userData.sensor)sensorHits.add(hit.object);
    segments.push({from:origin.clone(),to:end.clone(),object:hit?.object||null});last=hit;if(!hit)break;
    const info=hit.object.userData,n=hit.face.normal.clone().applyMatrix3(normalMatrix.getNormalMatrix(hit.object.matrixWorld)).normalize();
    if(info.laserMirror&&reflections<10){d=reflectDirection(d,n);reflections++;mirrorHits.push(info.laserSlotId??null);mirrorSurfaces.push(hit.object);}
    else if(info.laserLens){
     // Jede getroffene Linse wirkt; auch mehrere Linsen nacheinander.
     const opt=info.laserLens;d=refractThinLens(d,hit.point,opt.center(),opt.axis(),opt.f);lenses++;lensHits.push(opt);
    }
    else if(info.laserBoundary&&surfaceBounces<12){
     const medium=info.laserBoundary,opt=opticalBoundary(d,n,medium.nInside,medium.nOutside);
     boundaries.push({object:hit.object,point:hit.point.clone(),...opt});surfaceBounces++;
     if(opt.total){d=opt.reflected;}
     else{
      const r=strength*opt.reflectance;
      if(r>.004&&spawned<12){pending.push({origin:hit.point.clone().addScaledVector(opt.reflected,EPS),d:opt.reflected,strength:r,primary:false});spawned++;}
      d=opt.transmitted;strength*=1-opt.reflectance;if(strength<.003)break;
     }
    }else break;
    origin=hit.point.clone().addScaledVector(d,EPS);
   }
   if(branch.primary&&!probe)s.result={hit:last,reflections,lenses,segments,mirrorHits,mirrorSurfaces,lensHits,boundaries};
  }
  return sensorHits;
 }
 return {addSource,update(time){prepare();for(const s of sources)trace(s,time);},
  // Sensoren werten ausschliesslich den tatsächlich aufgetroffenen Lichtstrahl
  // seiner Farbe aus, einschliesslich physikalisch berechneter Teilstrahlen.
  receives(receiver,color){return sources.some(s=>s.color===color&&s.sensorHits.has(receiver));},
  // Dieselbe Three.js-Raycaster-Routine, ohne Lichteffekte und ohne Spieler,
  // prüft jeden Aufbau vor dem Erzeugen des eigentlichen Rätsels.
  probe(emit,receiver){prepare(false);return trace({emit},0,true).has(receiver);},
  dispose(){player.geometry.dispose();player.material.dispose();beamGeo.dispose();spotGeo.dispose();haloTex.dispose();}};
}

// Lasergehäuse: lokales +Z ist die Austrittsrichtung. Alle Strahlursprünge
// liegen knapp vor der realen Gehäusefront, nicht im eigenen Gehäuse.
function emitter(engine,p,d,color,{multiple=false,low=false,turn=null,hover='Laser · Rechtsklick: ein/aus'}={}){
 const g=new THREE.Group();g.position.copy(p);g.quaternion.setFromUnitVectors(Z,d.clone().normalize());g.name='Laser';const body=M(0x34434d,{metalness:.28}),led=M(color,{emissive:color,emissiveIntensity:0});
 const w=multiple?.40:.105;g.add(box(w,low?.070:.13,.22,body,0,0,-.115),box(w,low?.016:.035,.26,M(0x56646a),0,low?-.052:-.162,-.11));
 for(const u of (multiple?[-.14,-.07,0,.07,.14]:[0])){const aperture=cylinder(.013,.008,led);aperture.rotation.x=Math.PI/2;aperture.position.set(u,0,-.002);g.add(aperture);}
 let on=false;const toggle=()=>{on=!on;led.emissiveIntensity=on?2.7:0;};
 engine.register(g,{interactive:true,solid:true,rotatable:!!turn,rotationStep:5,rotationKeys:['Q','E'],hoverHint:hover,onClick:turn?()=>{}:toggle,onRightClick:toggle,...(turn?{onTurnCommand:turn}:{})});
 return {g,get on(){return on;},emit(offset=0,spotSize=.045){return {origin:g.localToWorld(V(offset,0,.007)),direction:Z.clone().applyQuaternion(g.getWorldQuaternion(new THREE.Quaternion())),spotSize};}};
}

// Flache Demonstrationslinsen: extrudiertes optisches Profil wie beim Schulversuch.
function flatLens(mm){
 const shape=new THREE.Shape(),r=.205,edge=.014,curve=.056*60/Math.abs(mm),half=(u)=>mm>0?edge+curve*(1-u*u):edge+curve*u*u;
 for(let j=0;j<=48;j++){const u=-1+2*j/48,x=half(u),y=r*u;j?shape.lineTo(x,y):shape.moveTo(x,y);}
 for(let j=48;j>=0;j--){const u=-1+2*j/48;shape.lineTo(-half(u),r*u);}shape.closePath();
 const geo=new THREE.ExtrudeGeometry(shape,{depth:.116,bevelEnabled:false,curveSegments:16});geo.rotateX(-Math.PI/2);
 const mesh=new THREE.Mesh(geo,glassMaterial({color:0xd5edf4,transmission:.75,roughness:.11,thickness:.09}));mesh.castShadow=false;return mesh;
}
function buildLensStation(engine,world){
 const x=-5.6,z=4.0,lx=-5.85,lensY=.86,p=V(lx,lensY,z);table(engine,x,z,3.8,1.75);table(engine,-2.55,z,2.15,2.05);
 const target=choose(FOCALS),f=target*SCALE/1000,screen=targetScreen(engine,lx+f+.013,z);
 // Nur die flache Messmarkierung bleibt, ohne Halterung oder Verriegelung.
 ring(engine,p,.235);
 for(const [w,d] of [[.085,.008],[.008,.085]]){
  const mark=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshBasicMaterial({color:0x687b84,side:THREE.DoubleSide}));
  mark.rotation.x=-Math.PI/2;mark.position.set(lx,.803,z);mark.userData.laserIgnore=true;mark.raycast=()=>{};engine.add(mark,{solid:false});
 }
 engine.add(flatPlate('Optische Bank · 10:1',.86,.11,lx-.85,z+.64),{solid:false});
 measurementRuler(engine,lx,z-.49);
 const laser=emitter(engine,V(-7.13,lensY,z),X,0xff0000,{multiple:true,low:true});const sources=[-.14,-.07,0,.07,.14].map(u=>world.addSource(0xff0000,()=>laser.emit(u,.027),()=>laser.on));
 const out=display(engine,lx,z+.65,.52,'A');out.set('--');const note=measurementSign(engine,lx+1.04,z+.65,'Brennweite f','mm');let solved=false;
 const options=[...FOCALS,-48,-62,-77,-94],lenses=[];
 options.forEach((mm,i)=>{const home=V(-3.34+(i%4)*.52,.80,z-.66+Math.floor(i/4)*.64);
  engine.add(flatPlate(`${mm<0?'−'+Math.abs(mm):mm} mm`,.30,.085,home.x,home.z+.265,.801),{solid:false});
  const g=new THREE.Group();lenses.push(g);g.name=`${mm>0?'Sammellinse':'Zerstreuungslinse'} ${mm} mm`;g.position.copy(home);
  const glass=flatLens(mm);g.add(glass);glass.userData.laserIgnore=true;
  // Die ideale optische Mittelebene ist nur für die Laserberechnung zuständig.
  // Beim Anvisieren kann sie die sichtbare Linse nicht verdecken.
  const optical=new THREE.Mesh(new THREE.PlaneGeometry(.410,.116),new THREE.MeshBasicMaterial({side:THREE.DoubleSide,colorWrite:false,depthWrite:false}));optical.rotation.y=Math.PI/2;optical.position.y=.06;
  optical.userData.noCollider=true;optical.userData.laserLens={mm,f:mm*SCALE/1000,center:()=>optical.getWorldPosition(V()),axis:()=>X.clone().applyQuaternion(g.getWorldQuaternion(new THREE.Quaternion()))};g.add(optical);
  engine.register(g,{draggable:true,rotatable:true,rotationStep:5,rotationKeys:['Q','E'],level5Lens:true,compoundCollider:true,lift:.08,hoverHint:`${g.name} · aufnehmen / Q/E drehen`,
   onHeldPlace(){
    // Nur die bestehende Messmarkierung erleichtert die exakte Ablage.
    // Keine Halterung: ausserhalb kann jede Linse frei abgelegt werden;
    // keine automatische Drehung, kein Überlagern einer anderen Linse.
    if(!mountAim(engine,p,.235)||lenses.some(o=>o!==g&&Math.hypot(o.position.x-lx,o.position.z-z)<.41&&Math.abs(o.position.y-.8)<.18))return;
    g.position.set(lx,.8,z);g.updateMatrixWorld(true);return true;
   }});
 });
 return {near:V(x,.8,z),areas:[V(x,.8,z),V(-2.55,.8,z)],update(){
  // Die Aufgabe misst weiterhin eine einzelne passende Sammellinse an
  // der Bankmarkierung. Freie Mehrlinsenanordnungen werden unabhängig davon vollständig berechnet.
  const hits=sources.map(s=>s.result),focused=laser.on&&hits.every(r=>r?.lenses===1&&r.lensHits[0].mm===target&&r.hit?.object===screen)&&
   hits.every(r=>r.hit.point.distanceTo(hits[2].hit.point)<.015)&&hits[2].lensHits[0].center().distanceTo(p)<.065;
  if(focused&&note.value===target&&!solved){solved=true;note.confirm();engine.audio.play('confirm');}
  out.set(solved?digits(target):'--',solved);
 },get solved(){return solved;},code:digits(target)};
}
function mirrorEnvironment(){return canvasTexture(512,256,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#aeb9c4');g.addColorStop(.32,'#e5ebef');g.addColorStop(.52,'#64717b');g.addColorStop(1,'#353e46');c.fillStyle=g;c.fillRect(0,0,w,h);for(const x of [36,196,356]){c.fillStyle='#ffffff';c.fillRect(x,30,72,17);c.fillStyle='#d8e4ed';c.fillRect(x,118,10,85);}});}
function mirror(engine,p,yaw,{movable=false,findSlot=null,angleStep=false,name='Planspiegel',slotId=null,env=null}={}){
 const g=new THREE.Group();g.name=name;g.position.copy(p);g.rotation.y=yaw;
 const frame=M(0x52656e,{metalness:.45}),silver=M(0xe3eff5,{metalness:1,roughness:.075,side:THREE.DoubleSide,envMap:env||engine.level5MirrorEnv,envMapIntensity:1.1});
 g.add(box(.22,.04,.22,frame,0,.02,0),box(.035,.08,.035,frame,0,.07,0));
 const face=new THREE.Mesh(new THREE.PlaneGeometry(.28,.22),silver);face.position.y=.18;face.userData.laserMirror=true;face.userData.laserSlotId=slotId;face.name='Spiegelfläche';g.add(face);
 for(const a of [-1,1])g.add(box(.014,.245,.025,frame,a*.148,.18,0),box(.31,.014,.025,frame,0,.18+a*.116,0));
 let slot=null;const opts={solid:true,compoundCollider:true,draggable:movable,rotatable:angleStep,rotationStep:5,rotationKeys:['Q','E'],fixedPivot:true,hoverHint:angleStep?'Spiegel · Q −5° / E +5°':name,onTurnCommand(mode){if(!angleStep||!['Q','E'].includes(mode))return false;g.rotation.y+=mode==='Q'?-5*RAD:5*RAD;g.updateMatrixWorld(true);return true;}};
 if(movable){opts.isMounted=()=>!!(slot||g.userData.initialMirrorSlot);opts.onGrab=()=>{const old=slot||g.userData.initialMirrorSlot;if(old){old.occupant=null;slot=null;g.userData.initialMirrorSlot=null;face.userData.laserSlotId=null;}return true;};opts.onHeldPlace=()=>{const dest=findSlot?.();if(!dest)return;slot=dest;dest.occupant=g;face.userData.laserSlotId=dest.id;g.position.copy(dest.p);g.rotation.y=dest.yaw+Math.round((g.rotation.y-dest.yaw)/(5*RAD))*5*RAD;g.updateMatrixWorld(true);return true;};}
 engine.register(g,opts);return g;
}
function sensor(engine,p,dir,color,width=.075){const g=new THREE.Group();g.name='Zielsensor';g.position.copy(p);g.quaternion.setFromUnitVectors(Z,dir.clone().normalize());const mat=M(color,{emissive:color,emissiveIntensity:.18});const face=new THREE.Mesh(new THREE.PlaneGeometry(width,.105),new THREE.MeshBasicMaterial({color,side:THREE.DoubleSide,toneMapped:false}));face.userData.sensor=true;g.add(face,box(width+.04,.15,.08,M(0x36454e),0,0,-.041),box(.16,.035,.17,mat,0,-.162,-.03));fixed(engine,g);return {face,set(on){mat.emissiveIntensity=on?2:.18;}};}
function buildAngleStation(engine,world){
 const cx=4.9,cz=4.73,r=1.08,center=V(cx,BEAM_Y,cz);table(engine,cx,4.02,3.45,2.35);
 const w=2.65,h=1.37,tex=canvasTexture(1325,685,(c,W,H)=>{const unit=W/w,ox=W/2,oy=H-55; c.fillStyle='#edece3';c.fillRect(0,0,W,H);c.strokeStyle='#29383d';c.fillStyle='#29383d';c.lineWidth=3;c.beginPath();c.arc(ox,oy,r*unit,Math.PI,2*Math.PI);c.stroke();for(let a=-90;a<=90;a+=5){const t=a*RAD,major=a%15===0,rr=r*unit;const x=ox+rr*Math.sin(t),y=oy-rr*Math.cos(t);c.beginPath();c.moveTo(x,y);c.lineTo(ox+(rr-(major?29:15))*Math.sin(t),oy-(rr-(major?29:15))*Math.cos(t));c.stroke();if(major){c.font='bold 23px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(`${Math.abs(a)}°`,ox+(rr-53)*Math.sin(t),oy-(rr-53)*Math.cos(t));}}c.setLineDash([12,8]);c.beginPath();c.moveTo(ox,oy);c.lineTo(ox,oy-r*unit);c.stroke();});
 const scale=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));scale.rotation.x=-Math.PI/2;scale.position.set(cx,.803,cz-(h/2-55/(1325/w)));scale.userData.laserIgnore=true;engine.add(scale,{solid:false});
 mirror(engine,V(cx,.8,cz),Math.PI,{name:'Fester Planspiegel'});
 const angles=Array.from({length:14},(_,i)=>15+5*i),target=choose(angles);let angle=choose(Array.from({length:17},(_,i)=>5+i*5).filter(a=>a!==target));let laser;
 const location=(a,side)=>V(cx+side*r*Math.sin(a*RAD),BEAM_Y,cz-r*Math.cos(a*RAD));
 const goal=location(target,1),detector=sensor(engine,goal,center.clone().sub(goal),0xff3030,.052);
 function setAngle(){const p=location(angle,-1);laser.g.position.copy(p);laser.g.quaternion.setFromUnitVectors(Z,center.clone().sub(p).normalize());laser.g.updateMatrixWorld(true);}
 const turn=mode=>{if(!['Q','E'].includes(mode))return false;angle=THREE.MathUtils.clamp(angle+(mode==='Q'?-5:5),5,85);setAngle();return true;};
 const p=location(angle,-1);laser=emitter(engine,p,center.clone().sub(p).normalize(),0xff0000,{turn,hover:'Winkellaser · Q/E 5° · Rechtsklick: Licht'});
 const source=world.addSource(0xff0000,()=>laser.emit(0,.036),()=>laser.on);const out=display(engine,cx,4.96,.58,'B');out.set('––°');const note=measurementSign(engine,cx+.91,5.01,'Einfallswinkel α','°');let solved=false;
 return {near:V(cx,.8,4.02),update(){const hit=source.result?.hit?.object===detector.face&&source.result.reflections===1&&angle===target;detector.set(hit);if(hit&&note.value===target&&!solved){solved=true;note.confirm();engine.audio.play('confirm');}out.set(solved?`${target}°`:'––°',solved);},get solved(){return solved;},code:digits(target),laser:laser.g};
}

// Alle Kreise liegen auf demselben neutralen Raster. Jede Farbzone hat
// 16 topologisch unterschiedliche Wege; die Wände verlaufen quer und längs.
const WALL_HEIGHT=.30;
export const ROUTES=Object.freeze([
 {color:0xff0000,label:'Rot',center:-3.8},
 {color:0x00ff00,label:'Grün',center:0},
 {color:0x0000ff,label:'Blau',center:3.8}
]);
const MAZE_TEMPLATES=Object.freeze([
 [
  {"points":[[1.48,-0.76],[-1.48,-0.76],[-0.74,0.76],[0.74,0.76]],"walls":[{"x":0.37,"z":0.38,"w":2.22,"d":0.065},{"x":-0.18,"z":0.0,"w":0.065,"d":1.0}],"alternatives":[[-1.48,0],[-1.48,0.76],[-0.74,-0.76],[-0.74,0],[0,-0.76],[0,0.76],[0.74,-0.76],[0.74,0],[1.48,0],[1.48,0.76]]},
  {"points":[[0,-0.76],[0.74,0],[0.74,-0.76],[-0.74,0.76]],"walls":[{"x":-0.92,"z":-0.19,"w":1.84,"d":0.065},{"x":0.37,"z":0.38,"w":0.065,"d":0.76}],"alternatives":[[-1.48,-0.76],[-1.48,0.76],[-0.74,-0.76],[0,0.76],[0.74,0.76],[1.48,-0.76],[1.48,0],[1.48,0.76]]},
  {"points":[[0,-0.76],[-0.74,0.76],[-1.48,0],[-1.48,0.76]],"walls":[{"x":-0.93,"z":-0.255,"w":0.065,"d":1.01},{"x":-1.105,"z":-0.38,"w":1.47,"d":0.065}],"alternatives":[[-1.48,-0.76],[0,0],[0,0.76],[0.74,-0.76],[0.74,0],[0.74,0.76],[1.48,-0.76],[1.48,0],[1.48,0.76]]},
  {"points":[[-0.74,0.76],[-0.74,0],[0.74,-0.76],[-1.48,-0.76]],"walls":[{"x":-1.11,"z":0.13,"w":0.065,"d":1.26},{"x":0.735,"z":0.38,"w":2.21,"d":0.065}],"alternatives":[[-1.48,0],[-1.48,0.76],[-0.74,-0.76],[0,-0.76],[0,0],[0,0.76],[0.74,0],[0.74,0.76],[1.48,-0.76],[1.48,0],[1.48,0.76]]},
  {"points":[[1.48,-0.76],[0.74,0.76],[-1.48,0],[-1.48,0.76]],"walls":[{"x":0.185,"z":-0.58,"w":1.85,"d":0.065},{"x":-1.11,"z":0.665,"w":0.065,"d":0.83}],"alternatives":[[-1.48,-0.76],[-0.74,0],[-0.74,0.76],[0,0],[0,0.76],[0.74,0],[1.48,0],[1.48,0.76]]},
  {"points":[[-0.74,-0.76],[0,0.76],[0,-0.76],[1.48,0]],"walls":[{"x":-0.37,"z":-0.665,"w":0.065,"d":0.83},{"x":0.74,"z":0.58,"w":0.74,"d":0.065}],"alternatives":[[-1.48,-0.76],[-1.48,0],[-1.48,0.76],[-0.74,0],[-0.74,0.76],[0,0],[0.74,-0.76],[0.74,0],[1.48,-0.76],[1.48,0.76]]},
  {"points":[[0.74,-0.76],[-0.74,0.76],[-1.48,0.76],[-1.48,0]],"walls":[{"x":-1.11,"z":-0.13,"w":0.065,"d":1.26},{"x":-0.555,"z":-0.58,"w":1.85,"d":0.065}],"alternatives":[[-0.74,0],[0,0],[0,0.76],[0.74,0],[0.74,0.76],[1.48,-0.76],[1.48,0],[1.48,0.76]]},
  {"points":[[-1.48,-0.76],[0,-0.76],[-1.48,0],[-0.74,0.76]],"walls":[{"x":-0.185,"z":0.19,"w":1.85,"d":0.065},{"x":-0.18,"z":0.0,"w":0.065,"d":1.0},{"x":-1.475,"z":-0.38,"w":0.73,"d":0.065}],"alternatives":[[-1.48,0.76],[-0.74,-0.76],[0,0.76],[0.74,-0.76],[0.74,0.76],[1.48,-0.76],[1.48,0],[1.48,0.76]]},
  {"points":[[-1.48,0],[1.48,0.76],[-0.74,-0.76],[1.48,-0.76]],"walls":[{"x":0.74,"z":-0.38,"w":1.48,"d":0.065},{"x":-1.11,"z":-0.38,"w":0.065,"d":0.76}],"alternatives":[[-1.48,-0.76],[-1.48,0.76],[-0.74,0],[-0.74,0.76],[0,-0.76],[0,0],[0,0.76],[0.74,-0.76],[0.74,0],[0.74,0.76],[1.48,0]]},
  {"points":[[1.48,0],[0,0],[1.48,-0.76],[-1.48,-0.76]],"walls":[{"x":-0.92,"z":-0.38,"w":1.84,"d":0.065},{"x":-0.37,"z":0.29,"w":0.065,"d":1.58},{"x":1.475,"z":-0.38,"w":0.73,"d":0.065}],"alternatives":[[-1.48,0],[-1.48,0.76],[-0.74,-0.76],[-0.74,0],[-0.74,0.76],[0,-0.76],[0,0.76],[0.74,-0.76],[0.74,0],[0.74,0.76],[1.48,0.76]]},
  {"points":[[-0.74,0.76],[-0.74,0],[0.74,-0.76],[1.48,0.76]],"walls":[{"x":-0.18,"z":0.54,"w":0.065,"d":1.08},{"x":0.37,"z":0.58,"w":1.48,"d":0.065}],"alternatives":[[-1.48,-0.76],[-1.48,0],[-1.48,0.76],[-0.74,-0.76],[0,-0.76],[0.74,0],[1.48,-0.76],[1.48,0]]},
  {"points":[[1.48,0],[-0.74,0],[-0.74,-0.76],[0,-0.76]],"walls":[{"x":0.735,"z":-0.38,"w":2.21,"d":0.065},{"x":0.55,"z":-0.665,"w":0.065,"d":0.83}],"alternatives":[[-1.48,-0.76],[-1.48,0],[-1.48,0.76],[-0.74,0.76],[0,0],[0,0.76],[0.74,0],[0.74,0.76],[1.48,-0.76],[1.48,0.76]]},
  {"points":[[1.48,0.76],[0,0],[1.48,0],[1.48,-0.76]],"walls":[{"x":1.475,"z":0.38,"w":0.73,"d":0.065},{"x":0.93,"z":-0.505,"w":0.065,"d":0.51}],"alternatives":[[-1.48,-0.76],[-1.48,0],[-1.48,0.76],[-0.74,-0.76],[-0.74,0],[-0.74,0.76],[0,-0.76],[0,0.76],[0.74,0],[0.74,0.76]]},
  {"points":[[0,0.76],[-0.74,0.76],[-1.48,-0.76],[-0.74,-0.76]],"walls":[{"x":0.0,"z":-0.38,"w":2.22,"d":0.065},{"x":-0.55,"z":-0.125,"w":0.065,"d":0.75}],"alternatives":[[-1.48,0],[-1.48,0.76],[0,-0.76],[0,0],[0.74,-0.76],[0.74,0],[0.74,0.76],[1.48,-0.76],[1.48,0],[1.48,0.76]]},
  {"points":[[0.74,-0.76],[1.48,-0.76],[0.74,0.76],[0,0.76]],"walls":[{"x":-0.55,"z":0.19,"w":2.58,"d":0.065},{"x":0.18,"z":-0.13,"w":0.065,"d":1.26}],"alternatives":[[-1.48,-0.76],[-1.48,0.76],[-0.74,-0.76],[-0.74,0.76],[1.48,0],[1.48,0.76]]},
  {"points":[[1.48,0],[0,0.76],[0.74,-0.76],[-1.48,0.76]],"walls":[{"x":-0.55,"z":0.79,"w":0.065,"d":0.58},{"x":1.475,"z":-0.38,"w":0.73,"d":0.065}],"alternatives":[[-1.48,-0.76],[-1.48,0],[-0.74,-0.76],[-0.74,0],[0,-0.76],[0,0],[0.74,0],[0.74,0.76],[1.48,-0.76],[1.48,0.76]]}
 ],
 [
  {"points":[[-1.48,-0.76],[-1.48,0.76],[-0.74,-0.76],[0.74,0.76],[-0.74,0.76]],"walls":[{"x":-0.555,"z":0.38,"w":1.11,"d":0.065},{"x":-1.11,"z":-0.79,"w":0.065,"d":0.58}],"alternatives":[[-1.48,0],[-0.74,0],[0,-0.76],[0,0],[0,0.76],[0.74,-0.76],[0.74,0],[1.48,-0.76],[1.48,0],[1.48,0.76]]},
  {"points":[[1.48,0.76],[1.48,0],[-1.48,-0.76],[-0.74,0.76],[-1.48,0.76]],"walls":[{"x":0.55,"z":0.54,"w":0.065,"d":1.08},{"x":-1.475,"z":0.38,"w":0.73,"d":0.065}],"alternatives":[[-1.48,0],[-0.74,-0.76],[-0.74,0],[0,-0.76],[0,0],[0,0.76],[0.74,-0.76],[1.48,-0.76]]},
  {"points":[[-0.74,-0.76],[1.48,0],[0,0.76],[0,0],[0.74,0.76]],"walls":[{"x":-0.92,"z":-0.38,"w":1.84,"d":0.065},{"x":-0.55,"z":0.29,"w":0.065,"d":1.58},{"x":1.475,"z":0.38,"w":0.73,"d":0.065}],"alternatives":[[-1.48,-0.76],[-1.48,0],[-1.48,0.76],[0,-0.76],[0.74,-0.76],[0.74,0],[1.48,-0.76],[1.48,0.76]]},
  {"points":[[1.48,0.76],[1.48,0],[0,-0.76],[-0.74,0.76],[0,0.76]],"walls":[{"x":1.11,"z":0.54,"w":0.065,"d":1.08},{"x":0.185,"z":0.38,"w":1.11,"d":0.065}],"alternatives":[[-1.48,-0.76],[-1.48,0],[-1.48,0.76],[-0.74,-0.76],[-0.74,0],[0,0],[0.74,-0.76],[0.74,0],[0.74,0.76],[1.48,-0.76]]},
  {"points":[[0.74,0.76],[0,0],[0,-0.76],[-0.74,-0.76],[-0.74,0.76]],"walls":[{"x":-0.37,"z":0.29,"w":0.065,"d":1.58},{"x":0.925,"z":0.19,"w":1.11,"d":0.065}],"alternatives":[[-1.48,-0.76],[-1.48,0],[-1.48,0.76],[-0.74,0],[0,0.76],[0.74,-0.76],[1.48,-0.76],[1.48,0.76]]},
  {"points":[[-1.48,0.76],[-0.74,0.76],[-0.74,-0.76],[-1.48,-0.76],[0.74,0.76]],"walls":[{"x":-0.37,"z":0.665,"w":0.065,"d":0.83},{"x":-1.475,"z":0.19,"w":0.73,"d":0.065},{"x":0.735,"z":-0.19,"w":2.21,"d":0.065},{"x":-1.3,"z":-0.125,"w":0.065,"d":0.75}],"alternatives":[[-0.74,0],[0,-0.76],[0,0.76],[0.74,-0.76],[1.48,-0.76],[1.48,0.76]]},
  {"points":[[-0.74,-0.76],[-1.48,-0.76],[0,0],[1.48,-0.76],[0.74,0.76]],"walls":[{"x":-0.185,"z":0.38,"w":1.85,"d":0.065},{"x":0.37,"z":-0.79,"w":0.065,"d":0.58},{"x":0.0,"z":-0.38,"w":0.74,"d":0.065}],"alternatives":[[-1.48,0],[-1.48,0.76],[-0.74,0],[-0.74,0.76],[0,-0.76],[0,0.76],[0.74,-0.76],[0.74,0],[1.48,0],[1.48,0.76]]},
  {"points":[[1.48,0.76],[0.74,-0.76],[0.74,0],[-0.74,0],[0,-0.76]],"walls":[{"x":0.37,"z":-0.505,"w":0.065,"d":0.51},{"x":0.185,"z":0.38,"w":1.85,"d":0.065}],"alternatives":[[-1.48,-0.76],[-1.48,0],[-1.48,0.76],[-0.74,-0.76],[-0.74,0.76],[0,0],[0,0.76],[0.74,0.76],[1.48,-0.76],[1.48,0]]},
  {"points":[[1.48,0.76],[-0.74,0],[0.74,-0.76],[0,0.76],[-0.74,0.76]],"walls":[{"x":0.37,"z":0.79,"w":0.065,"d":0.58},{"x":-0.92,"z":0.38,"w":1.84,"d":0.065},{"x":1.29,"z":0.19,"w":1.1,"d":0.065}],"alternatives":[[-1.48,-0.76],[-1.48,0],[-1.48,0.76],[-0.74,-0.76],[0,-0.76],[0,0],[0.74,0.76],[1.48,-0.76]]},
  {"points":[[0,0.76],[1.48,-0.76],[1.48,0],[-1.48,0.76],[-1.48,0]],"walls":[{"x":-0.93,"z":-0.29,"w":0.065,"d":1.58},{"x":1.105,"z":0.58,"w":1.47,"d":0.065}],"alternatives":[[-1.48,-0.76],[-0.74,0.76],[0,-0.76],[0,0],[0.74,-0.76],[0.74,0]]},
  {"points":[[0,-0.76],[-0.74,-0.76],[0.74,0],[-1.48,0.76],[-1.48,0]],"walls":[{"x":-1.11,"z":-0.29,"w":0.065,"d":1.58},{"x":1.105,"z":-0.38,"w":1.47,"d":0.065}],"alternatives":[[-1.48,-0.76],[-0.74,0],[-0.74,0.76],[0,0],[0,0.76],[0.74,-0.76],[0.74,0.76],[1.48,-0.76],[1.48,0],[1.48,0.76]]},
  {"points":[[0.74,0.76],[-0.74,-0.76],[-1.48,0],[-1.48,0.76],[-0.74,0.76]],"walls":[{"x":-0.18,"z":0.54,"w":0.065,"d":1.08},{"x":-0.74,"z":-0.19,"w":0.74,"d":0.065},{"x":-0.555,"z":0.38,"w":1.11,"d":0.065}],"alternatives":[[-1.48,-0.76],[0,-0.76],[0.74,-0.76],[0.74,0],[1.48,-0.76],[1.48,0],[1.48,0.76]]},
  {"points":[[0.74,-0.76],[0.74,0.76],[0,0.76],[-0.74,0],[-0.74,-0.76]],"walls":[{"x":0.18,"z":-0.29,"w":0.065,"d":1.58},{"x":0.0,"z":0.19,"w":0.74,"d":0.065}],"alternatives":[[-1.48,-0.76],[-1.48,0],[-1.48,0.76],[-0.74,0.76],[0.74,0],[1.48,-0.76],[1.48,0],[1.48,0.76]]},
  {"points":[[1.48,0.76],[1.48,0],[-1.48,-0.76],[-1.48,0],[0,0.76]],"walls":[{"x":0.55,"z":0.38,"w":0.065,"d":0.76},{"x":0.37,"z":0.38,"w":1.48,"d":0.065}],"alternatives":[[-1.48,0.76],[-0.74,-0.76],[-0.74,0],[-0.74,0.76],[0,-0.76],[0,0],[0.74,-0.76],[1.48,-0.76]]},
  {"points":[[0.74,-0.76],[1.48,-0.76],[0,0.76],[0.74,0.76],[-0.74,-0.76]],"walls":[{"x":-0.18,"z":-0.79,"w":0.065,"d":0.58},{"x":0.37,"z":-0.38,"w":0.74,"d":0.065},{"x":-0.74,"z":0.19,"w":1.48,"d":0.065},{"x":1.11,"z":0.38,"w":0.065,"d":0.76}],"alternatives":[[-1.48,-0.76],[-1.48,0.76],[-0.74,0.76],[0.74,0],[1.48,0],[1.48,0.76]]},
  {"points":[[0.74,0.76],[1.48,0.76],[-1.48,-0.76],[-1.48,0],[1.48,-0.76]],"walls":[{"x":0.92,"z":-0.19,"w":1.84,"d":0.065},{"x":0.18,"z":0.665,"w":0.065,"d":0.83},{"x":-0.18,"z":-0.79,"w":0.065,"d":0.58}],"alternatives":[[-1.48,0.76],[-0.74,-0.76],[-0.74,0],[-0.74,0.76],[0.74,-0.76]]}
 ],
 [
  {"points":[[1.48,-0.76],[0.74,0.76],[-1.48,-0.76],[-1.48,0.76],[1.48,0],[0,-0.76]],"walls":[{"x":1.11,"z":-0.79,"w":0.065,"d":0.58},{"x":-0.185,"z":-0.38,"w":1.11,"d":0.065},{"x":-0.18,"z":0.79,"w":0.065,"d":0.58},{"x":-0.55,"z":-0.79,"w":0.065,"d":0.58},{"x":1.11,"z":0.665,"w":0.065,"d":0.83}],"alternatives":[[-1.48,0],[-0.74,0],[-0.74,0.76],[0,0],[0.74,-0.76],[0.74,0],[1.48,0.76]]},
  {"points":[[-0.74,0.76],[0,0.76],[0,0],[-1.48,0.76],[-1.48,-0.76],[0,-0.76]],"walls":[{"x":0.0,"z":-0.38,"w":2.22,"d":0.065},{"x":-1.11,"z":-0.25,"w":0.065,"d":0.5}],"alternatives":[[-1.48,0],[-0.74,-0.76],[-0.74,0],[0.74,-0.76],[0.74,0],[0.74,0.76],[1.48,-0.76],[1.48,0],[1.48,0.76]]},
  {"points":[[-1.48,0],[0,0],[-0.74,0.76],[0,0.76],[0.74,-0.76],[0,-0.76]],"walls":[{"x":-0.37,"z":-0.38,"w":1.48,"d":0.065},{"x":-1.11,"z":0.665,"w":0.065,"d":0.83},{"x":-1.29,"z":0.38,"w":1.1,"d":0.065}],"alternatives":[[-1.48,-0.76],[-1.48,0.76],[-0.74,-0.76],[-0.74,0],[0.74,0],[0.74,0.76],[1.48,-0.76],[1.48,0],[1.48,0.76]]},
  {"points":[[0,0.76],[0,-0.76],[-1.48,-0.76],[-1.48,0.76],[1.48,0],[1.48,-0.76]],"walls":[{"x":1.11,"z":-0.54,"w":0.065,"d":1.08},{"x":-0.74,"z":-0.38,"w":0.74,"d":0.065},{"x":1.29,"z":0.38,"w":1.1,"d":0.065}],"alternatives":[[-1.48,0],[-0.74,-0.76],[-0.74,0],[-0.74,0.76],[0,0],[0.74,-0.76],[0.74,0],[0.74,0.76],[1.48,0.76]]},
  {"points":[[-1.48,0.76],[-0.74,-0.76],[0.74,-0.76],[1.48,0],[0,0],[0.74,0.76]],"walls":[{"x":-0.37,"z":0.13,"w":0.065,"d":1.26},{"x":0.0,"z":-0.38,"w":1.48,"d":0.065},{"x":1.11,"z":0.38,"w":0.74,"d":0.065}],"alternatives":[[-1.48,-0.76],[-1.48,0],[-0.74,0],[-0.74,0.76],[0,-0.76],[0,0.76],[0.74,0],[1.48,-0.76],[1.48,0.76]]},
  {"points":[[0.74,0.76],[0,0.76],[1.48,0],[-1.48,0],[-1.48,-0.76],[-0.74,0.76]],"walls":[{"x":-0.37,"z":0.505,"w":0.065,"d":0.51},{"x":0.0,"z":-0.19,"w":1.48,"d":0.065},{"x":-1.11,"z":0.505,"w":0.065,"d":0.51},{"x":1.475,"z":0.38,"w":0.73,"d":0.065}],"alternatives":[[-1.48,0.76],[-0.74,-0.76],[0,-0.76],[0.74,-0.76],[1.48,-0.76],[1.48,0.76]]},
  {"points":[[0,-0.76],[-0.74,0.76],[0,0.76],[0.74,0],[1.48,0],[1.48,-0.76]],"walls":[{"x":0.37,"z":-0.38,"w":0.065,"d":0.76},{"x":0.555,"z":-0.38,"w":1.11,"d":0.065},{"x":1.105,"z":0.58,"w":1.47,"d":0.065},{"x":-0.18,"z":0.25,"w":0.065,"d":0.5}],"alternatives":[[-1.48,-0.76],[-1.48,0],[-1.48,0.76],[-0.74,-0.76],[-0.74,0],[0.74,-0.76]]},
  {"points":[[1.48,-0.76],[-1.48,0],[1.48,0.76],[1.48,0],[0.74,0],[0,0.76]],"walls":[{"x":1.475,"z":-0.38,"w":0.73,"d":0.065},{"x":0.18,"z":0.0,"w":0.065,"d":0.5},{"x":-0.74,"z":0.58,"w":0.74,"d":0.065}],"alternatives":[[-1.48,-0.76],[-1.48,0.76],[-0.74,-0.76],[-0.74,0],[0,-0.76],[0.74,-0.76],[0.74,0.76]]},
  {"points":[[0.74,-0.76],[1.48,0],[-1.48,-0.76],[0,0.76],[0,0],[1.48,0.76]],"walls":[{"x":1.475,"z":0.38,"w":0.73,"d":0.065},{"x":0.37,"z":0.79,"w":0.065,"d":0.58},{"x":0.18,"z":-0.79,"w":0.065,"d":0.58}],"alternatives":[[-1.48,0],[-1.48,0.76],[-0.74,-0.76],[-0.74,0],[-0.74,0.76],[0.74,0],[0.74,0.76],[1.48,-0.76]]},
  {"points":[[0,-0.76],[0.74,0.76],[0.74,-0.76],[1.48,0.76],[-0.74,-0.76],[-1.48,0]],"walls":[{"x":-0.55,"z":0.29,"w":0.065,"d":1.58},{"x":0.37,"z":-0.505,"w":0.065,"d":0.51},{"x":-0.555,"z":0.38,"w":1.85,"d":0.065}],"alternatives":[[-1.48,-0.76],[-1.48,0.76],[0,0],[0,0.76],[0.74,0],[1.48,-0.76],[1.48,0]]},
  {"points":[[-1.48,0],[-0.74,-0.76],[0.74,-0.76],[1.48,0],[1.48,0.76],[0.74,0.76]],"walls":[{"x":-0.18,"z":0.13,"w":0.065,"d":1.26},{"x":0.0,"z":-0.19,"w":2.22,"d":0.065},{"x":0.185,"z":0.38,"w":1.85,"d":0.065}],"alternatives":[[-1.48,-0.76],[-1.48,0.76],[-0.74,0.76],[0,-0.76],[1.48,-0.76]]},
  {"points":[[-0.74,-0.76],[0,0.76],[1.48,0],[0.74,0],[0.74,0.76],[1.48,-0.76]],"walls":[{"x":0.18,"z":-0.415,"w":0.065,"d":1.33},{"x":0.37,"z":-0.38,"w":1.48,"d":0.065},{"x":1.475,"z":0.38,"w":0.73,"d":0.065}],"alternatives":[[-1.48,-0.76],[-1.48,0],[-1.48,0.76],[-0.74,0],[-0.74,0.76],[0.74,-0.76],[1.48,0.76]]},
  {"points":[[0,0.76],[0,0],[-0.74,-0.76],[-1.48,-0.76],[-0.74,0],[0.74,-0.76]],"walls":[{"x":1.105,"z":-0.38,"w":1.47,"d":0.065},{"x":-0.37,"z":0.54,"w":0.065,"d":1.08},{"x":-0.18,"z":-0.79,"w":0.065,"d":0.58}],"alternatives":[[-1.48,0],[-1.48,0.76],[-0.74,0.76],[0.74,0],[0.74,0.76],[1.48,-0.76],[1.48,0],[1.48,0.76]]},
  {"points":[[-1.48,0],[0,0.76],[-1.48,0.76],[0,-0.76],[1.48,0],[0.74,0.76]],"walls":[{"x":0.37,"z":0.255,"w":0.065,"d":1.01},{"x":-1.105,"z":-0.58,"w":1.47,"d":0.065},{"x":0.0,"z":0.19,"w":1.48,"d":0.065}],"alternatives":[[-0.74,0.76],[0.74,-0.76],[1.48,-0.76],[1.48,0.76]]},
  {"points":[[-1.48,0],[0,0],[0,-0.76],[-0.74,0.76],[0.74,0.76],[0.74,-0.76]],"walls":[{"x":0.37,"z":-0.13,"w":0.065,"d":1.26},{"x":0.0,"z":0.38,"w":0.74,"d":0.065},{"x":-1.29,"z":-0.38,"w":1.1,"d":0.065},{"x":-1.11,"z":0.665,"w":0.065,"d":0.83}],"alternatives":[[-1.48,-0.76],[-1.48,0.76],[-0.74,-0.76],[-0.74,0],[0,0.76],[0.74,0],[1.48,-0.76],[1.48,0],[1.48,0.76]]},
  {"points":[[0.74,-0.76],[0,0.76],[-0.74,0.76],[-0.74,0],[0,-0.76],[1.48,0.76]],"walls":[{"x":1.29,"z":-0.38,"w":1.1,"d":0.065},{"x":-0.37,"z":0.25,"w":0.065,"d":0.5},{"x":0.55,"z":0.54,"w":0.065,"d":1.08}],"alternatives":[[-1.48,-0.76],[-1.48,0],[-1.48,0.76],[-0.74,-0.76],[0,0],[1.48,-0.76],[1.48,0]]}
 ]
]);
function distanceWall(p,w){return Math.hypot(Math.max(0,Math.abs(p[0]-w.x)-w.w/2),Math.max(0,Math.abs(p[1]-w.z)-w.d/2));}
function crossesWall(a,b,w,margin=0){
 let lo=0,hi=1;
 for(const [i,center,half] of [[0,w.x,w.w/2+margin],[1,w.z,w.d/2+margin]]){
  const d=b[i]-a[i],v=a[i]-center;
  if(Math.abs(d)<1e-9){if(Math.abs(v)>half)return false;continue;}
  let l=(-half-v)/d,h=(half-v)/d;if(l>h)[l,h]=[h,l];
  lo=Math.max(lo,l);hi=Math.min(hi,h);if(lo>hi)return false;
 }
 return true;
}
export function routeVariant(index,variant){
 const variants=MAZE_TEMPLATES[index],v=((variant%variants.length)+variants.length)%variants.length;
 return {...ROUTES[index],...variants[v]};
}
export function extraSlots(route){return route.alternatives||[];}
function cratePositions(route){
 const pts=route.points,pads=[...pts,...extraSlots(route)],candidates=[];
 for(let i=1;i<pts.length;i++)for(const t of [.32,.50,.68]){
  const a=pts[i-1],b=pts[i],p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  if(route.walls.every(w=>distanceWall(p,w)>.24)&&pads.every(q=>Math.hypot(p[0]-q[0],p[1]-q[1])>.34))candidates.push(p);
 }
 return candidates;
}
function shuffle(items){const a=[...items];for(let i=a.length-1;i>0;i--){const j=random(i+1);[a[i],a[j]]=[a[j],a[i]];}return a;}
export function mirrorYaw(a,b,c){const d=b.clone().sub(a).normalize(),out=c.clone().sub(b).normalize(),n=d.clone().sub(out).normalize();return Math.atan2(n.x,n.z);}
function wallMesh(engine,route,z,w){
 const m=box(w.w,WALL_HEIGHT,w.d,M(0x45545d,{roughness:.95}),route.center+w.x,.8+WALL_HEIGHT/2,z+w.z);
 m.name='Lichtundurchlässige Trennwand';fixed(engine,m);return m;
}
function routeGeometricallyClear(route){
 const points=route.points;
 return points.slice(1).every((b,i)=>route.walls.every(w=>!crossesWall(points[i],b,w,.011)))
  &&route.walls.some(w=>crossesWall(points[0],points.at(-1),w))
  &&extraSlots(route).length>=4&&cratePositions(route).length>0
  &&route.walls.some(w=>w.w>w.d)&&route.walls.some(w=>w.d>w.w);
}
// Ein Kandidat wird mit den EXAKTEN sichtbaren Meshes (inklusive Rahmen,
// Lasergehäuse, Sensor, Trennwände) und derselben 3D-Strahlverfolgung geprüft.
// Die temporären Objekte verbleiben nicht im Spiel.
function validateRouteInScene(engine,world,route,z){
 if(!routeGeometricallyClear(route))return false;
 const root=new THREE.Group();engine.scene.add(root);
 const temp={add(o){root.add(o);},register(o){root.add(o);},level5MirrorEnv:engine.level5MirrorEnv};
 try{
  const pts=route.points.map(([x,d])=>V(route.center+x,BEAM_Y,z+d));
  route.walls.forEach(w=>wallMesh(temp,route,z,w));
  for(let i=1;i<pts.length-1;i++)mirror(temp,V(pts[i].x,.8,pts[i].z),mirrorYaw(pts[i-1],pts[i],pts[i+1]));
  const emitterDir=pts[1].clone().sub(pts[0]).normalize(),end=pts.at(-1);
  const laser=emitter(temp,pts[0],emitterDir,route.color);
  const detector=sensor(temp,end,pts.at(-2).clone().sub(end).normalize(),route.color,.15);
  return world.probe(()=>laser.emit(),detector.face);
 }finally{
  engine.scene.remove(root);const materials=new Set(),geometries=new Set();
  root.traverse(o=>{if(o.geometry)geometries.add(o.geometry);if(o.material)materials.add(o.material);});
  geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
 }
}
function chooseVerifiedRoute(engine,world,index,z){
 // Keine Abkürzung auf den alten Einheitsaufbau: jede gewählte Variante
 // wird mit dem echten Raycaster inklusive Spiegelrahmen geprüft.
 const candidates=shuffle(MAZE_TEMPLATES[index].map((_,i)=>i));
 for(const i of candidates){const route=routeVariant(index,i);if(validateRouteInScene(engine,world,route,z))return route;}
 throw new Error('Kein geprüfter Laserweg für '+ROUTES[index].label);
}
function buildMultiStation(engine,world){
 const z=.15,slots=[],channels=[],routes=[0,1,2].map(i=>chooseVerifiedRoute(engine,world,i,z)),code=digits(10+random(90)),missingRoute=random(routes.length);
 const findSlot=()=>slots.find(s=>!s.occupant&&mountAim(engine,s.p,.21));
 for(let k=0;k<routes.length;k++){
  const route=routes[k];table(engine,route.center,z+(k===1?.10:0),3.8,k===1?2.45:2.25);
  const pts=route.points.map(([x,d])=>V(route.center+x,BEAM_Y,z+d)),pads=[];
  for(let i=1;i<pts.length-1;i++)pads.push({p:V(pts[i].x,.8,pts[i].z),yaw:mirrorYaw(pts[i-1],pts[i],pts[i+1]),real:true});
  for(const [x,d] of extraSlots(route))pads.push({p:V(route.center+x,.8,z+d),yaw:random(36)*5*RAD,real:false});
  // Echte und alternative Plätze besitzen dieselbe neutrale Markierung.
  for(const pad of pads){Object.assign(pad,{id:slots.length,occupant:null});slots.push(pad);ring(engine,pad.p,.18);}
  for(const w of route.walls)wallMesh(engine,route,z,w);
  const start=pts[0],end=pts.at(-1),d=pts[1].clone().sub(start).normalize(),incoming=end.clone().sub(pts.at(-2)).normalize();
  const las=emitter(engine,start,d,route.color,{hover:`${route.label}-Laser · Rechtsklick: ein/aus`}),det=sensor(engine,end,incoming.clone().negate(),route.color,.15);
  world.addSource(route.color,()=>las.emit(),()=>las.on);channels.push({det,color:route.color});
  // Kennzeichnung direkt an Quelle und Ziel, ohne auf einen Umlenkpunkt hinzuweisen.
  engine.add(flatPlate(`${route.label}-Laser`,.32,.095,start.x,start.z+(start.z>z?.25:-.25)),{solid:false});
  engine.add(flatPlate(`${route.label}-Sensor`,.36,.095,end.x,end.z+(end.z>z?.25:-.25)),{solid:false});
  const count=pts.length-2+(k>0?1:0)-(k===missingRoute?1:0),homes=shuffle(pads).slice(0,count);
  if(homes.every(p=>p.real))homes[homes.length-1]=choose(pads.filter(p=>!p.real));
  // Keine vorgefertigte Kette; Spiegel sind versetzbar und starten auf
  // zufälligen, teils falschen Plätzen und mit zufälliger Orientierung.
  for(const home of homes){
   const initial=home.yaw+choose([-75,-60,-45,-30,-20,20,30,45,60,75])*RAD;
   const g=mirror(engine,home.p,initial,{movable:true,angleStep:true,findSlot,slotId:home.id});
   home.occupant=g;g.userData.initialMirrorSlot=home;
  }
 }
 table(engine,6.85,-2.65,1.55,1.0);const spare=mirror(engine,V(6.85,.8,-2.65),0,{movable:true,angleStep:true,findSlot});
 // Je eine Kiste in zwei zufällig gewählten Farbengängen; sie steht
 // auf einem Strahlsegment, nicht auf einer Spiegelmarkierung.
 for(const route of shuffle(routes).slice(0,2)){
  const [x,d]=choose(cratePositions(route)),p=V(route.center+x,.8,z+d);
  const g=new THREE.Group();g.name='Transportkiste';g.position.copy(p);const wood=M(0x9b7853,{roughness:.9});
  g.add(box(.30,.30,.30,wood,0,.15,0));for(const dx of [-.105,.105])g.add(box(.045,.025,.305,M(0x76583d),dx,.312,0));
  engine.register(g,{draggable:true,rotatable:false,compoundCollider:true,hoverHint:'Transportkiste wegräumen'});
 }
 const out=display(engine,0,z+1.22,.75,'C');out.set('0 / 3');let solved=false;
 return {near:V(0,.8,z),areas:routes.map(r=>V(r.center,.8,z)),update(){let count=0;for(const c of channels){const hit=world.receives(c.det.face,c.color);c.det.set(hit);if(hit)count++;}if(count===3&&!solved){solved=true;engine.audio.play('confirm');}out.set(solved?code:`${count} / 3`,solved);},get solved(){return solved;},code,spare};
}

// Freies Demonstrationsexperiment (kein Türcode, keine zusätzliche Aufgabe).
// Das Becken hat eine reale 3D-Wassergrenze; dieselbe Raycasting-Welt
// verarbeitet auch Strahlen, die von ausserhalb in das Becken gelangen.
export const WATER_STATEMENTS=Object.freeze([
 {prompt:'Betrachtest du einen Fisch im Wasser von ausserhalb des Beckens, erscheint er näher an der Wasseroberfläche, als er tatsächlich ist.',correct:'true'},
 {prompt:'Ein gefülltes Wasserbecken erscheint von oben betrachtet tiefer, als es tatsächlich ist.',correct:'false'},
 {prompt:'Trifft Licht schräg aus der Luft auf Wasser, wird es zum Einfallslot hin gebrochen.',correct:'true'},
 {prompt:'Trifft Licht schräg aus dem Wasser auf die Luft und tritt aus, wird es zum Einfallslot hin gebrochen.',correct:'false'},
 {prompt:'Trifft ein Lichtstrahl senkrecht auf die Wasseroberfläche, ändert er beim Übergang von Luft in Wasser seine Richtung.',correct:'false'},
 {prompt:'Trifft Licht aus dem Wasser in einem genügend grossen Winkel zum Einfallslot auf die Wasseroberfläche, kann es vollständig ins Wasser zurückreflektiert werden.',correct:'true'}
]);
export function checkWaterQuiz(answers){
 const ok=answers.length===WATER_STATEMENTS.length&&WATER_STATEMENTS.every((s,i)=>answers[i]===s.correct);
 return {ok,message:ok?'Alle Aussagen richtig beurteilt.':'Mindestens eine Aussage wurde falsch beurteilt. Überdenke deine Antworten.'};
}
function buildWaterStation(engine,world){
 const x=-.26,z=-4.70,w=4.30,d=.92,bottom=.865,level=1.305,top=1.69;
 table(engine,x,z+.22,5.12,2.09);
 const rig=new THREE.Group();rig.position.set(x,0,z);engine.add(rig,{solid:false});
 const dark=M(0x27373d,{roughness:.85});
 rig.add(box(w+.12,.065,d+.12,dark,0,bottom-.0325,0));
 // Dunkler, fester Boden fängt Strahlen auf. Durchsichtige Glaswände
 // sind optisch dünn; die Wasser/Luft-Grenzen übernehmen die Brechung.
 const glass=new THREE.MeshPhysicalMaterial({color:0xb4e9eb,roughness:.12,transparent:true,opacity:.15,side:THREE.DoubleSide,depthWrite:false});
 function glassPane(ww,hh,dd,px,py,pz){
  const m=box(ww,hh,dd,glass,px,py,pz);m.castShadow=false;m.receiveShadow=false;m.userData.laserIgnore=true;m.raycast=()=>{};rig.add(m);return m;
 }
 glassPane(w,top-bottom,.022,0,(top+bottom)/2,d/2);
 glassPane(w,top-bottom,.022,0,(top+bottom)/2,-d/2);
 for(const sign of [-1,1])glassPane(.022,top-bottom,d,sign*w/2,(top+bottom)/2,0);
 // Lesbare horizontale Wasseroberfläche; darunter eine transparente Wasserfüllung.
 const waterMaterial=new THREE.MeshPhysicalMaterial({color:0x58c9cf,transparent:true,opacity:.13,roughness:.14,depthWrite:false,side:THREE.DoubleSide});
 const fluid=new THREE.Mesh(new THREE.BoxGeometry(w-.012,level-bottom,d-.012),waterMaterial);
 fluid.position.set(0,(bottom+level)/2,0);fluid.userData.laserIgnore=true;fluid.raycast=()=>{};fluid.castShadow=false;rig.add(fluid);
 const surface=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshPhysicalMaterial({color:0x9be4e6,transparent:true,opacity:.26,roughness:.06,side:THREE.DoubleSide,depthWrite:false}));
 surface.rotation.x=-Math.PI/2;surface.position.y=level;surface.raycast=()=>{};surface.userData.laserIgnore=true;rig.add(surface);
 // Jede Grenzfläche hat eine nach aussen gerichtete Normale. Die optischen
 // Flächen sind unsichtbar für die Mausauswahl, aber real für alle Laser.
 function boundary(ww,hh,px,py,pz,rx=0,ry=0,surfaceFlag=false){
  const m=new THREE.Mesh(new THREE.PlaneGeometry(ww,hh),new THREE.MeshBasicMaterial({side:THREE.DoubleSide,colorWrite:false,depthWrite:false}));
  m.position.set(px,py,pz);m.rotation.set(rx,ry,0);m.userData.noCollider=true;
  m.userData.laserBoundary={nInside:1.333,nOutside:1,waterSurface:surfaceFlag};
  m.raycast=function(ray,hits){if(ray.isLevel5Laser)THREE.Mesh.prototype.raycast.call(this,ray,hits);};
  rig.add(m);return m;
 }
 const upper=boundary(w,d,0,level,0,-Math.PI/2,0,true);
 for(const side of [-1,1]){
  boundary(d,level-bottom,side*w/2,(level+bottom)/2,0,0,side*Math.PI/2);
  boundary(w,level-bottom,0,(level+bottom)/2,side*d/2,0,side===1?0:Math.PI);
 }
 // Dünne, dunkle Kanten definieren das tatsächliche rechteckige Glasbecken.
 for(const yy of [bottom,top]){for(const side of [-1,1]){rig.add(box(w+.045,.026,.023,dark,0,yy,side*d/2),box(.023,.026,d+.045,dark,side*w/2,yy,0));}}
 // Laser 1 strahlt aus der Luft ins Wasser. Laser 2 strahlt aus dem Wasser zur Luft und ermöglicht Totalreflexion.
 // Die Achsen werden in Einfallswinkeln gegen das Lot eingestellt.
 const configs=[
  {name:'Laser 1 · Luft → Wasser',y:1.55,z:.23,dy:-1,angle:30,color:0x45ff62},
  {name:'Laser 2 · Wasser → Luft',y:1.16,z:-.23,dy:1,angle:40,color:0x55e7ff}
 ],lasers=[];
 for(const c of configs){
  const p=V(x-1.83,c.y,z+c.z),dir=()=>V(Math.sin(c.angle*RAD),c.dy*Math.cos(c.angle*RAD),0);
  let laser;
  function turn(mode){if(!['Q','E'].includes(mode))return false;c.angle=THREE.MathUtils.clamp(c.angle+(mode==='Q'?-1:1),10,82);laser.g.quaternion.setFromUnitVectors(Z,dir());laser.g.updateMatrixWorld(true);return true;}
  laser=emitter(engine,p,dir(),c.color,{turn,hover:`${c.name} · Q/E ±1° · Rechtsklick Laser`});
  laser.g.scale.setScalar(.56);laser.g.name=c.name+' – Winkellaser';
  engine.objects.get(laser.g).rotationStep=1;
  // Kleine Gehäuse sind fest im Becken angeordnet, nicht in einer Lösungshalterung.
  const source=world.addSource(c.color,()=>laser.emit(0,.024),()=>laser.on);
  lasers.push({c,laser,source});
 }
 // Messwerte direkt am realen Versuch; kein Code und kein Prüftaster.
 const panel=new THREE.Group();panel.position.set(x,.805,z+.635);engine.add(panel,{solid:false});
 panel.add(box(2.86,.026,.29,dark,0,.013,0));
 const cv=document.createElement('canvas');cv.width=1200;cv.height=160;
 const ctx=cv.getContext('2d'),tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;
 const face=new THREE.Mesh(new THREE.PlaneGeometry(2.80,.265),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));
 face.rotation.x=-Math.PI/2;face.position.y=.027;face.userData.laserIgnore=true;panel.add(face);
 const proofLED=cylinder(.042,.023,M(0x995a24,{emissive:0xff9d3b,emissiveIntensity:.25}));proofLED.position.set(1.47,.029,0);panel.add(proofLED);
 // Lot am tatsächlichen Auftreffpunkt der jeweiligen Oberfläche.
 const normalLines=lasers.map(()=>{const m=new THREE.Mesh(new THREE.CylinderGeometry(.0025,.0025,.59,8),new THREE.MeshBasicMaterial({color:0xe0e7e6,transparent:true,opacity:.65,toneMapped:false}));m.visible=false;m.userData.laserIgnore=true;m.raycast=()=>{};engine.add(m,{solid:false});return m;});
 const title=plate('LICHTBRECHUNG & TOTALREFLEXION',2.56,.115,{font:45});title.position.set(x,1.81,z-d/2-.012);engine.add(title,{solid:false});
 // Das Titelschild sitzt auf der oberen Beckenkante, nicht im Raum schwebend.
 const header=box(2.64,.145,.043,dark,x,1.796,z-d/2-.036);engine.add(header,{solid:false});
 for(const sign of [-1,1])engine.add(box(.045,.085,.045,dark,x+sign*1.20,1.725,z-d/2-.036),{solid:false});
 // Flach auf dem Tisch liegendes Fragezeichen wie in den anderen Laboren.
 let completed=null,solved=false,refractionSeen=false;
 const quiz=new THREE.Group();quiz.name='Quiz · Lichtbrechung und Totalreflexion';quiz.position.set(x+1.94,.8,z+1.02);
 const base=cylinder(.145,.024,M(0x233f48,{metalness:.25}));base.position.y=.012;quiz.add(base);
 const quizTex=canvasTexture(256,256,(c,W,H)=>{
  c.clearRect(0,0,W,H);c.fillStyle='#14383f';c.beginPath();c.arc(128,128,121,0,2*Math.PI);c.fill();
  c.strokeStyle='#83e8d8';c.lineWidth=7;c.stroke();c.fillStyle='#e6fff7';c.font='bold 176px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText('?',128,130);
 });
 const quizFace=new THREE.Mesh(new THREE.CircleGeometry(.134,48),new THREE.MeshBasicMaterial({map:quizTex,transparent:true,toneMapped:false}));
 quizFace.rotation.x=-Math.PI/2;quizFace.position.y=.025;quiz.add(quizFace);
 const quizRing=new THREE.Mesh(new THREE.RingGeometry(.145,.153,48),new THREE.MeshBasicMaterial({color:0x7ce7d0,transparent:true,opacity:.75,depthWrite:false,toneMapped:false}));
 quizRing.rotation.x=-Math.PI/2;quizRing.position.y=.027;quizRing.raycast=()=>{};quiz.add(quizRing);quiz.userData.laserIgnore=true;
 const items=WATER_STATEMENTS.map(s=>({prompt:s.prompt,options:[{id:'true',label:'Richtig'},{id:'false',label:'Falsch'}]}));
 engine.register(quiz,{interactive:true,solid:false,hoverHint:'Quiz · Lichtbrechung und Totalreflexion',onClick(){
  engine.requestQuiz({title:'Lichtbrechung & Totalreflexion',description:'Beurteile die Aussagen mit Richtig oder Falsch.',source:quiz,items,completed,
   check(answers){const result=checkWaterQuiz(answers);if(result.ok)completed=result;return result;}});
 }});
 let last='';
 function update(){
  const pulse=.5+.5*Math.sin(performance.now()*.0036);
  quizRing.scale.setScalar(completed?1:1+.25*pulse);quizRing.material.opacity=completed?.8:.25+.65*(1-pulse);quizRing.material.color.setHex(completed?0x82f993:0x7ce7d0);
  const values=lasers.map(({c,laser,source},i)=>{
   const boundary=source.result?.boundaries.find(b=>b.object===upper),lot=normalLines[i];
   lot.visible=!!(laser.on&&boundary);
   if(lot.visible){lot.position.copy(boundary.point);if(i===0&&!boundary.total&&boundary.refracted!=null)refractionSeen=true;if(i===1&&boundary.total&&boundary.n1>boundary.n2&&!solved){solved=true;proofLED.material.color.setHex(0x85ff9d);proofLED.material.emissive.setHex(0x33ff69);proofLED.material.emissiveIntensity=1.6;engine.audio.play('confirm');}}
   if(!laser.on)return [c.name,`Einfall ${c.angle}°`,'Laser aus'];
   if(!boundary)return [c.name,`Einfall ${c.angle}°`,'Kein Oberflächentreffer'];
   const a=boundary.incident.toFixed(1).replace('.',','),b=boundary.refracted?.toFixed(1).replace('.',',');
   return [c.name,`Einfall ${a}°`,boundary.total?'TOTALREFLEXION':`Brechung ${b}°`];
  });
  const state=values.flat().join('|')+solved;if(state===last)return;last=state;
  ctx.fillStyle='#101e24';ctx.fillRect(0,0,1200,160);ctx.fillStyle='#455d63';ctx.fillRect(599,10,2,140);
  values.forEach(([name,a,b],i)=>{const left=i*600+300;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#bcccd2';ctx.font='bold 34px system-ui';ctx.fillText(name,left,35,560);ctx.fillStyle='#e4f5ec';ctx.font='bold 37px system-ui';ctx.fillText(a,left,82);ctx.fillStyle=b==='TOTALREFLEXION'?'#ffce7d':'#91f9ac';ctx.font='bold 32px system-ui';ctx.fillText(b,left,131,560);});tex.needsUpdate=true;
 }
 return {near:V(x,.8,z),update,get solved(){return solved&&refractionSeen&&!!completed;}};
}

function installUV(engine){
 const x=7.32,z=-5.6;table(engine,x,z,1.55,1.0);const lamp=new THREE.Group();lamp.name='UV-Taschenlampe';lamp.position.set(x-.37,.878,z+.10);lamp.rotation.y=Math.PI/2;const dark=M(0x343d46,{metalness:.4}),cap=M(0x272d36),lens=M(0x573e84,{emissive:0x8e55ff,emissiveIntensity:0});
 for(const [r,h,p,m] of [[.055,.26,-.205,dark],[.078,.075,-.0395,cap],[.060,.006,-.003,lens]]){const q=cylinder(r,h,m);q.rotation.x=Math.PI/2;q.position.z=p;lamp.add(q);}const beam=createShadowSpotLight(lamp,{color:0x8853ff,intensity:.8,distance:5,decay:1,angle:Math.PI/8,far:5});let on=false;engine.register(lamp,{draggable:true,rotatable:true,interactive:true,compoundCollider:true,rotationStep:15,hoverHint:'UV-Taschenlampe · Rechtsklick',onRightClick(){on=!on;beam.setOn(on);lens.emissiveIntensity=on?1:0;}});engine.trackSpotLight(beam.light,null);
 const sample=box(.20,.20,.20,new THREE.MeshPhysicalMaterial({color:0xc6d0c8,transmission:.40,roughness:.22,thickness:.12,emissive:0x73ff2d,emissiveIntensity:0}),x+.37,.9,z-.08);sample.name='Glaswürfel';engine.register(sample,{draggable:true,rotatable:true,hoverHint:'Glaswürfel'});
 const tex=canvasTexture(1536,384,(c,W,H)=>{c.clearRect(0,0,W,H);c.textAlign='center';c.textBaseline='middle';c.font='italic bold 116px "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive';c.shadowColor='#fff';c.shadowBlur=22;c.fillStyle='rgba(255,255,255,.48)';c.fillText('dieses Labor ist für Maria und Carmen...',W/2,H*.34,W*.94);c.fillText('viel Spass!',W/2,H*.72,W*.94);c.shadowBlur=4;c.fillStyle='#fff';c.fillText('dieses Labor ist für Maria und Carmen...',W/2,H*.34,W*.94);c.fillText('viel Spass!',W/2,H*.72,W*.94);const data=c.getImageData(0,0,W,H).data;let seed=857;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};for(let i=0;i<12000;i++){const px=Math.floor(rnd()*W),py=Math.floor(rnd()*H);if(data[(py*W+px)*4+3]>130){const a=rnd()*Math.PI*2,rr=rnd()*28;c.fillStyle=`rgba(255,255,255,${.07+rnd()*.24})`;c.beginPath();c.arc(px+rr*Math.cos(a),py+rr*Math.sin(a),.4+rnd()*1.9,0,Math.PI*2);c.fill();}}});
 const origin=V(),direction=V();
 const ink=new THREE.Mesh(new THREE.PlaneGeometry(3.70,.925),new THREE.MeshBasicMaterial({map:tex,color:0xffb329,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));ink.position.set(8.378,1.68,-3.8);ink.rotation.y=-Math.PI/2;ink.visible=false;ink.userData.laserIgnore=true;ink.raycast=()=>{};engine.add(ink,{solid:false});
 const ray=new THREE.Raycaster();let lastCharge=-Infinity;
 function clear(p,target){const d=p.clone().sub(origin),l=d.length();if(l<.03)return true;ray.set(origin,d.normalize());ray.near=.025;ray.far=l-.02;return !ray.intersectObjects(engine.scene.children,true).some(h=>{if(!h.object.isMesh||h.object.userData.laserIgnore)return false;for(let n=h.object;n;n=n.parent)if(!n.visible||n===lamp||n===target||n.userData.laserIgnore)return false;return true;});}
 function lit(p,target){const d=p.clone().sub(origin),l=d.length();return l>.025&&l<5&&d.dot(direction)/l>Math.cos(Math.PI/8)&&clear(p,target);}
 return {update(){const now=performance.now();if(on){engine.scene.updateMatrixWorld(true);lamp.getWorldPosition(origin);direction.copy(Z).applyQuaternion(lamp.getWorldQuaternion(new THREE.Quaternion()));
  if([-1.25,-.62,0,.62,1.25].some(z=>lit(ink.position.clone().add(V(0,0,z)),ink)))lastCharge=now;
  const p=sample.getWorldPosition(V());sample.material.emissiveIntensity=lit(p,sample)?3.5*(1-p.distanceTo(origin)/5):0;
 }else sample.material.emissiveIntensity=0;
 const remaining=1-(now-lastCharge)/7000;ink.material.opacity=Math.max(0,Math.min(1,remaining));ink.visible=remaining>0;
 },dispose(){tex.dispose();}};
}
// Ein echter Wippschalter an der Wand neben der Tür. Nur das Raumlicht
// wird gedimmt, niemals Laser, Taschenlampen oder Experimentbeleuchtung.
function installRoomLight(engine){
 const lights=[engine.ambientLight,engine.mainLight,engine.fillLight],original=lights.map(l=>l.intensity),ceiling=engine.ceilingLightMaterial.emissiveIntensity;let bright=true;
 function sync(){lights.forEach((l,i)=>l.intensity=bright?original[i]:original[i]*[.22,.15,.16][i]);engine.ceilingLightMaterial.emissiveIntensity=bright?ceiling:Math.max(.15,ceiling*.18);}
 const control={get bright(){return bright;},toggle(){bright=!bright;sync();},dispose(){lights.forEach((l,i)=>l.intensity=original[i]);engine.ceilingLightMaterial.emissiveIntensity=ceiling;}};engine.roomLightMode=control;sync();return control;
}

function addPropTables(engine){
 const dark=M(0x34434c,{metalness:.28}),metal=M(0x88959e,{metalness:.6}),wood=M(0x9b7853),colors=[M(0xb74438),M(0x367b57),M(0x4267a9)];
 // Freie Materialtische im südlichen Teil des Labors. Alle Gegenstände
 // haben dieselben kollidierenden Meshes wie die eigentlichen Versuche.
 table(engine,-4.3,-4.7,2.6,1.25);table(engine,3.65,-4.7,2.6,1.25);
 function prop(name,x,z,build){const g=new THREE.Group();g.name=name;g.position.set(x,.8,z);build(g);engine.register(g,{draggable:true,rotatable:true,compoundCollider:true,lift:.12,hoverHint:name});return g;}
 function flashlight(x,z,yaw){const g=createLabFlashlight(engine,x,z,yaw);engine.objects.get(g).hoverHint='Taschenlampe · Rechtsklick ein/aus';}
 flashlight(-5.1,-4.86,Math.PI/2);flashlight(-4.55,-4.37,Math.PI/2);flashlight(3.0,-4.37,Math.PI);
 function lamp(x,z){const g=new THREE.Group();g.name='Projektionslampe';g.position.set(x,.8,z);g.add(box(.29,.055,.25,metal,0,.0275,0),box(.06,.27,.06,metal,0,.18,0));const head=new THREE.Group();head.position.set(0,.34,0);g.add(head);head.add(box(.18,.18,.25,dark,0,0,-.135));const bulb=M(0xe4dfce,{emissive:0xffe5b2,emissiveIntensity:0});head.add(box(.13,.13,.012,bulb,0,0,-.006));const spot=createShadowSpotLight(head,{intensity:5,distance:6,far:6,angle:Math.PI/6,near:.05});let on=false;engine.register(g,{draggable:true,rotatable:true,interactive:true,rotationStep:15,compoundCollider:true,hoverHint:'Projektionslampe · Rechtsklick ein/aus',onRightClick(){on=!on;spot.setOn(on);bulb.emissiveIntensity=on?2:0;}});engine.trackSpotLight(spot.light,null);}
 lamp(-3.48,-4.9);lamp(4.45,-4.91);
 prop('Holzquader',-5.1,-4.35,g=>g.add(box(.25,.31,.22,wood,0,.155,0)));
 prop('Metallzylinder',-4.2,-4.89,g=>{const m=cylinder(.12,.30,metal);m.position.y=.15;g.add(m);});
 prop('Pyramide',-3.57,-4.35,g=>{const m=new THREE.Mesh(new THREE.ConeGeometry(.18,.32,4),colors[0]);m.position.y=.16;g.add(m);});
 prop('Farbwürfel',2.65,-4.93,g=>g.add(box(.22,.22,.22,colors[2],0,.11,0)));
 prop('Metallkugel',3.45,-4.93,g=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.12,24,16),metal);m.position.y=.12;g.add(m);});
 prop('Farbfilter mit Rahmen',3.65,-4.39,g=>{g.add(box(.26,.26,.035,dark,0,.14,0),box(.20,.20,.039,M(0x30a65c),0,.14,0),box(.28,.04,.18,metal,0,.02,0));});
 prop('Optischer Block',4.45,-4.35,g=>g.add(box(.23,.23,.20,colors[1],0,.115,0)));
}

function terminal(engine,stations,water){const g=new THREE.Group();g.name='Türterminal';g.position.set(1.99,1.66,-8.16);g.add(box(.56,.75,.20,M(0x293a43)));const label=plate('PIN · 6 Ziffern',.47,.14);label.position.set(0,.23,.106);g.add(label);for(let i=0;i<12;i++){const x=(i%3-1)*.14,y=.06-Math.floor(i/3)*.125;g.add(box(.11,.09,.025,M(0x6d8087),x,y,.113));const p=plate(['1','2','3','4','5','6','7','8','9','C','0','OK'][i],.09,.07);p.position.set(x,y,.13);g.add(p);}engine.register(g,{interactive:true,hoverHint:'Sechsstelligen Türcode eingeben',onClick(){if(!water.solved){engine.setTask('lab','Untersuche mit dem oberen Laser die Lichtbrechung, erzeuge mit dem unteren Laser eine Totalreflexion und löse das Quiz am Wasserbecken.');return;}engine.requestCode({title:'Türcode · Labor 4',numeric:true,length:6,source:g,check:value=>water.solved&&stations.every(s=>s.solved)&&value===stations.map(s=>s.code).join('')});}});}
export function buildLevel(engine){
 engine.interactionReach=1.80;engine.setMainTableVisible(false);const world=createLaserWorld(engine),roomLight=installRoomLight(engine);engine.level5MirrorEnv=mirrorEnvironment();engine.level5MirrorEnv.mapping=THREE.EquirectangularReflectionMapping;addPropTables(engine);
 const lens=buildLensStation(engine,world),angle=buildAngleStation(engine,world),multi=buildMultiStation(engine,world),stations=[lens,angle,multi],water=buildWaterStation(engine,world);
 const uv=installUV(engine);terminal(engine,stations,water);
 const videos=[[-4.5,'video5a.mp4','LINSEN & BRENNWEITE'],[4.5,'video5b.mp4','REFLEXIONSGESETZ'],[0,'video5c.mp4','STRAHLENGÄNGE & SPIEGEL']].map(([x,file,title])=>installWallVideo(engine,{wallX:x,switchUnder:true,compact:true,videoSrc:`./assets/${file}`,videoTitle:title}));
 // Die Engine erwartet einen Mediencontroller; drei unabhängige Beamer werden gemeinsam aufgeräumt.
 const media={powerOff(){videos.forEach(v=>v.powerOff());},dispose(){videos.forEach(v=>v.dispose());if(engine.wallMedia===media)engine.wallMedia=null;}};engine.wallMedia=media;
 // Direkte Q/E-Steuerung beim Anvisieren, auch ohne vorherigen Auswahlklick.
 const key=e=>{if(!['KeyQ','KeyE'].includes(e.code)||e.repeat||engine.state!=='playing'||!engine.locked||engine.dialogOpen||engine.held)return;const obj=engine.pick(),o=engine.objects.get(obj);if(o?.onTurnCommand||o?.level5Lens){e.preventDefault();e.stopImmediatePropagation();engine.rotate(obj,e.code==='KeyQ'?'Q':'E');}};window.addEventListener('keydown',key,true);
 const tasks=['Lege eine Sammellinse flach auf die Messmarkierung. Richte sie mit Q/E aus und schalte den Mehrfachlaser ein. Finde die Linse, bei der alle fünf Strahlen auf dem Schirm zusammentreffen. Lies die Brennweite ab und trage sie auf dem Schild ein.','Schalte den Winkellaser ein. Verstelle ihn mit Q/E in 5°-Schritten, bis der reflektierte Strahl den Sensor trifft. Lies den Winkel an der Skala ab und trage ihn auf dem Schild ein.','Schalte die drei Farblaser ein. Räume die Kisten weg und leite die Strahlen mit den Spiegeln um die Trennwände zu den gleichfarbigen Sensoren. Versetze die Spiegel zwischen den Kreisen und drehe sie mit Q/E.','Untersuche mit dem oberen Laser die Brechung von Luft zu Wasser. Vergrössere beim unteren Laser mit Q/E den Winkel zum Lot, bis Totalreflexion auftritt. Löse auch das Quiz am Wasserbecken. Erst dann ist der Türcode freigeschaltet.'];let time=0,lastTask=-1,lastWater=false;const experiments=[...stations,water];
 engine.setUpdate(dt=>{time+=dt;world.update(time);experiments.forEach(s=>s.update());uv.update();const cam=engine.camera.position;let nearest=-1,best=3.1;for(let i=0;i<experiments.length;i++){const d=Math.min(...(experiments[i].areas||[experiments[i].near]).map(p=>Math.hypot(cam.x-p.x,cam.z-p.z)));if(d<best){best=d;nearest=i;}}if(nearest!==lastTask||nearest===3&&lastWater!==water.solved){lastTask=nearest;lastWater=water.solved;engine.setTask(nearest<0?null:'lab',nearest<0?'':nearest===3&&water.solved?'Totalreflexion nachgewiesen. Der Türcode ist jetzt freigeschaltet, sobald A, B und C gelöst sind.':tasks[nearest]);}});
 engine.setCleanup(()=>{window.removeEventListener('keydown',key,true);media.dispose();uv.dispose();world.dispose();roomLight.dispose();engine.level5MirrorEnv?.dispose();delete engine.level5MirrorEnv;});
}
