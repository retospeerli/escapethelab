// Labor 5 – Geometrische Optik. Alle Strahlen benutzen dieselbe 3D-Strahlverfolgung.
import {THREE,TABLE,box,glassMaterial,createShadowSpotLight,createLabFlashlight} from './engine.js?v=5.47';
import {installWallVideo} from './wall-video.js?v=5.47';
export const INSTRUCTIONS='Bestimme die Brennweite der passenden Sammellinse, richte den Winkellaser auf den Sensor und leite die drei Farblaser mit neun Spiegeln zu ihren Sensoren. Die drei zweistelligen Ergebnisse bilden den Türcode. Laser mit Rechtsklick schalten, Spiegel und Winkellaser mit Q/E verstellen.';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), Y=V(0,1,0), Z=V(0,0,1), X=V(1,0,0);
const M=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.66,...extra});
const EPS=.00035, RAD=Math.PI/180, BEAM_Y=.98, SCALE=10, FOCALS=[45,52,60,68,75,82,90,98];
const random=n=>{const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]%n;};
const choose=a=>a[random(a.length)];
const digits=n=>String(n).padStart(2,'0');
export function reflectDirection(d,n){return d.clone().addScaledVector(n,-2*d.dot(n)).normalize();}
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
 const ray=new THREE.Raycaster(),normalMatrix=new THREE.Matrix3();let meshes=[];
 const player=new THREE.Mesh(new THREE.CylinderGeometry(.22,.22,1.70,24),new THREE.MeshBasicMaterial());player.name='Spieler';
 const beamGeo=new THREE.CylinderGeometry(1,1,1,8,1,true),spotGeo=new THREE.PlaneGeometry(1,1);
 const haloTex=canvasTexture(96,96,(c,w,h)=>{const g=c.createRadialGradient(w/2,h/2,0,w/2,h/2,w/2);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(.22,'rgba(255,255,255,.9)');g.addColorStop(.50,'rgba(255,255,255,.27)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,w,h);});
 const sources=[];
 function part(geometry,mat){const m=new THREE.Mesh(geometry,mat);m.visible=false;m.raycast=()=>{};m.castShadow=m.receiveShadow=false;root.add(m);return m;}
 function pool(color){const base={transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false};const coreMat=new THREE.MeshBasicMaterial({...base,color,opacity:.98}),haloMat=new THREE.MeshBasicMaterial({...base,color,opacity:.20,side:THREE.DoubleSide});const spotMat=new THREE.MeshBasicMaterial({...base,map:haloTex,color,opacity:.9,side:THREE.DoubleSide});const whiteMat=new THREE.MeshBasicMaterial({...base,map:haloTex,color:0xffffff,opacity:.99,side:THREE.DoubleSide});const parts=[];
 return {parts,ensure(i){while(parts.length<=i)parts.push({core:part(beamGeo,coreMat),halo:part(beamGeo,haloMat),spot:part(spotGeo,spotMat),white:part(spotGeo,whiteMat)});return parts[i];},hide(){for(const p of parts)for(const m of Object.values(p))m.visible=false;}};}
 function addSource(color,emit,on=()=>true){const s={color,emit,on,pool:pool(color),result:null};sources.push(s);return s;}
 function prepare(){engine.scene.updateMatrixWorld(true);meshes=[];engine.scene.traverseVisible(o=>{if(!o.isMesh||o===player||o.userData.laserIgnore||o.material?.visible===false)return;for(let n=o.parent;n;n=n.parent)if(n.userData.laserIgnore)return;meshes.push(o);});player.position.set(engine.camera.position.x,.85,engine.camera.position.z);player.updateMatrixWorld(true);meshes.push(player);}
 function hitAt(p,d){ray.set(p,d);ray.near=EPS*.5;ray.far=40;return ray.intersectObjects(meshes,false).find(h=>h.face&&h.distance>=EPS*.5)||null;}
 function drawSegment(p,a,b,hit,time,radius){const delta=b.clone().sub(a),l=delta.length();if(l<EPS)return;for(const [mesh,r] of [[p.core,.0025],[p.halo,.007]]){mesh.visible=true;mesh.position.copy(a).lerp(b,.5);mesh.quaternion.setFromUnitVectors(Y,delta.clone().normalize());mesh.scale.set(r,l,r);}if(!hit)return;const n=hit.face.normal.clone().applyMatrix3(normalMatrix.getNormalMatrix(hit.object.matrixWorld)).normalize();if(n.dot(delta)>0)n.negate();const pulse=1+.08*Math.sin(time*5);for(const [m,s] of [[p.spot,radius*pulse],[p.white,radius*.30]]){m.visible=true;m.position.copy(hit.point).addScaledVector(n,m===p.white?.0018:.0012);m.quaternion.setFromUnitVectors(Z,n);m.scale.set(s,s,1);}}
 function trace(s,time){s.pool.hide();if(!s.on()){s.result=null;return;}const start=s.emit();let origin=start.origin.clone(),d=start.direction.clone().normalize(),reflections=0,lenses=0,last=null;const segments=[],mirrorHits=[];
  for(let i=0;i<13;i++){const hit=hitAt(origin,d),end=hit?hit.point:origin.clone().addScaledVector(d,40);drawSegment(s.pool.ensure(i),origin,end,hit,time,start.spotSize||.045);segments.push({from:origin.clone(),to:end.clone(),object:hit?.object||null});last=hit;if(!hit)break;
   const info=hit.object.userData;const n=hit.face.normal.clone().applyMatrix3(normalMatrix.getNormalMatrix(hit.object.matrixWorld)).normalize();
   if(info.laserMirror&&reflections<10){d=reflectDirection(d,n);reflections++;mirrorHits.push(info.laserSlotId??null);}
   else if(info.laserLens&&lenses<2){const opt=info.laserLens;d=refractThinLens(d,hit.point,opt.center(),opt.axis(),opt.f);lenses++;}
   else break;
   origin=hit.point.clone().addScaledVector(d,EPS);
  }
  s.result={hit:last,reflections,lenses,segments,mirrorHits};
 }
 return {addSource,update(time){prepare();for(const s of sources)trace(s,time);},dispose(){player.geometry.dispose();player.material.dispose();beamGeo.dispose();spotGeo.dispose();haloTex.dispose();}};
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
 const holder=new THREE.Group();holder.position.set(lx,0,z);for(const side of [-1,1])holder.add(box(.29,.045,.045,M(0x56656b),0,.823,side*.265),box(.09,.08,.035,M(0x697a80),0,.885,side*.265));fixed(engine,holder);ring(engine,p,.235);
 engine.add(flatPlate('Optische Bank · 10:1',.86,.11,lx-.85,z+.64),{solid:false});
 const laser=emitter(engine,V(-7.13,lensY,z),X,0xff0000,{multiple:true,low:true});const sources=[-.14,-.07,0,.07,.14].map(u=>world.addSource(0xff0000,()=>laser.emit(u,.027),()=>laser.on));
 const out=display(engine,lx,z+.65,.52,'A');out.set('--');let mounted=null,solved=false;
 const options=[...FOCALS,-48,-62,-77,-94],slots=[];
 options.forEach((mm,i)=>{const home=V(-3.34+(i%4)*.52,.80,z-.66+Math.floor(i/4)*.64);
  engine.add(flatPlate(`${mm<0?'−'+Math.abs(mm):mm} mm`,.30,.085,home.x,home.z+.265,.801),{solid:false});
  const g=new THREE.Group();g.name=`${mm>0?'Sammellinse':'Zerstreuungslinse'} ${mm} mm`;g.position.copy(home);
  const glass=flatLens(mm);g.add(glass);glass.userData.laserIgnore=true;
  // Die ideale optische Mittelebene ist nur für die Laserberechnung zuständig.
  // Beim Anvisieren kann sie die sichtbare Linse nicht verdecken.
  const optical=new THREE.Mesh(new THREE.PlaneGeometry(.410,.116),new THREE.MeshBasicMaterial({side:THREE.DoubleSide,colorWrite:false,depthWrite:false}));optical.rotation.y=Math.PI/2;optical.position.y=.06;
  optical.userData.noCollider=true;optical.userData.laserLens={f:mm*SCALE/1000,center:()=>optical.getWorldPosition(V()),axis:()=>X.clone().applyQuaternion(g.getWorldQuaternion(new THREE.Quaternion()))};g.add(optical);
  const slot={g,mm,home};slots.push(slot);
  engine.register(g,{draggable:true,rotatable:false,compoundCollider:true,lift:.08,hoverHint:`${g.name} · aufnehmen`,isMounted:()=>mounted===slot,
   onGrab(){if(mounted===slot)mounted=null;return true;},
   onHeldPlace(){if(mountAim(engine,p,.30)){if(mounted)return false;g.position.set(lx,.8,z);g.rotation.set(0,0,0);mounted=slot;g.updateMatrixWorld(true);return true;}
    if(mountAim(engine,home,.21)&&!slots.some(q=>q!==slot&&q.g.position.distanceTo(home)<.22)){g.position.copy(home);g.rotation.set(0,0,0);g.updateMatrixWorld(true);return true;}
   }});
 });
 return {near:V(x,.8,z),areas:[V(x,.8,z),V(-2.55,.8,z)],update(){const hits=sources.map(s=>s.result);const focused=mounted&&laser.on&&mounted.mm===target&&hits.every(r=>r?.lenses===1&&r.hit?.object===screen)&&hits.every(r=>r.hit.point.distanceTo(hits[2].hit.point)<.0006);if(focused&&!solved){solved=true;engine.audio.play('confirm');}out.set(solved?digits(target):'--',solved);},get solved(){return solved;},code:digits(target)};
}
function mirrorEnvironment(){return canvasTexture(512,256,(c,w,h)=>{const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#aeb9c4');g.addColorStop(.32,'#e5ebef');g.addColorStop(.52,'#64717b');g.addColorStop(1,'#353e46');c.fillStyle=g;c.fillRect(0,0,w,h);for(const x of [36,196,356]){c.fillStyle='#ffffff';c.fillRect(x,30,72,17);c.fillStyle='#d8e4ed';c.fillRect(x,118,10,85);}});}
function mirror(engine,p,yaw,{movable=false,findSlot=null,angleStep=false,name='Planspiegel',slotId=null,env=null}={}){
 const g=new THREE.Group();g.name=name;g.position.copy(p);g.rotation.y=yaw;
 const frame=M(0x52656e,{metalness:.45}),silver=M(0xe3eff5,{metalness:1,roughness:.075,side:THREE.DoubleSide,envMap:env||engine.level5MirrorEnv,envMapIntensity:1.1});
 g.add(box(.22,.04,.22,frame,0,.02,0),box(.035,.08,.035,frame,0,.07,0));
 const face=new THREE.Mesh(new THREE.PlaneGeometry(.28,.22),silver);face.position.y=.18;face.userData.laserMirror=true;face.userData.laserSlotId=slotId;face.name='Spiegelfläche';g.add(face);
 for(const a of [-1,1])g.add(box(.014,.245,.025,frame,a*.148,.18,0),box(.31,.014,.025,frame,0,.18+a*.116,0));
 let slot=null;const opts={solid:true,compoundCollider:true,draggable:movable,rotatable:angleStep,rotationStep:5,rotationKeys:['Q','E'],fixedPivot:true,hoverHint:angleStep?'Spiegel · Q −5° / E +5°':name,onTurnCommand(mode){if(!angleStep||!['Q','E'].includes(mode))return false;g.rotation.y+=mode==='Q'?-5*RAD:5*RAD;g.updateMatrixWorld(true);return true;}};
 if(movable){opts.isMounted=()=>!!(slot||g.userData.initialMirrorSlot);opts.onGrab=()=>{const old=slot||g.userData.initialMirrorSlot;if(old){old.occupant=null;slot=null;g.userData.initialMirrorSlot=null;face.userData.laserSlotId=null;}return true;};opts.onHeldPlace=()=>{const dest=findSlot?.();if(!dest)return;slot=dest;dest.occupant=g;face.userData.laserSlotId=dest.id;g.position.copy(dest.p);g.updateMatrixWorld(true);return true;};}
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
 const source=world.addSource(0xff0000,()=>laser.emit(0,.036),()=>laser.on);const out=display(engine,cx,4.96,.58,'B');out.set('––°');let solved=false;
 return {near:V(cx,.8,4.02),update(){const hit=source.result?.hit?.object===detector.face&&source.result.reflections===1&&angle===target;detector.set(hit);if(hit&&!solved){solved=true;engine.audio.play('confirm');}out.set(solved?`${target}°`:'––°',solved);},get solved(){return solved;},code:digits(target),laser:laser.g};
}

// Rot bleibt exakt wie in V5.49. Grün und Blau besitzen unabhängig
// wechselnde rechtwinklige Wege. Alle Sollwinkel sind Vielfache von 5°.
export const ROUTES=Object.freeze([
 {color:0xff0000,label:'Rot',center:-3.8,points:[[-1.58,-.62],[-.83,-.62],[-.83,.62],[1.48,.62]],blockers:[[.0,.02],[.22,-.62]]},
 {color:0x00ff00,label:'Grün',center:0,points:[[-1.58,-.62],[-.83,-.62],[-.83,.62],[.82,.62],[.82,-.62]],blockers:[[-.12,-.62],[1.42,.62]]},
 {color:0x0000ff,label:'Blau',center:3.8,points:[[-1.58,-.62],[-1.03,-.62],[-1.03,.62],[.02,.62],[.02,-.62],[1.48,-.62]],blockers:[[-.49,-.62],[.73,.62]]}
]);
export function routeVariant(index,variant){
 if(index===0||variant===0)return ROUTES[index];
 const base=ROUTES[index],sign=variant%2?-1:1,alt=variant>=2,a=index===1?(alt?-.64:-.95):(alt?-.89:-1.12),b=index===1?(alt?1.02:.64):(alt?.22:-.10),d=alt?.73:.62;
 const points=index===1?[[-1.58,-d],[a,-d],[a,d],[b,d],[b,-d]]:[[-1.58,-d],[a,-d],[a,d],[b,d],[b,-d],[1.48,-d]];
 // Hindernis auf der direkten Sichtlinie, aber nie auf einem Sollsegment.
 const blockers=index===1?[[(a+b)/2,-d],[1.48,d]]:[[(a+b)/2,-d],[(b+1.48)/2,d]];
 return {...base,points:points.map(([x,z])=>[x,z*sign]),blockers:blockers.map(([x,z])=>[x,z*sign])};
}
function distanceSegment(p,a,b){const dx=b[0]-a[0],dz=b[1]-a[1],t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(dx*dx+dz*dz)));return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dz);}
export function extraSlots(route){
 const pool=[];for(const x of [-1.45,-.95,-.45,.05,.55,1.05,1.45])for(const z of [-.66,0,.66]){const p=[x,z];if(route.points.slice(1).every((b,i)=>distanceSegment(p,route.points[i],b)>.36)&&route.blockers.every(q=>Math.hypot(x-q[0],z-q[1])>.42))pool.push(p);}
 return pool.sort((a,b)=>a[0]-b[0]).filter((p,i,arr)=>i===0||arr.slice(0,i).every(q=>Math.hypot(p[0]-q[0],p[1]-q[1])>.37)).slice(0,3);
}
export function mirrorYaw(a,b,c){const d=b.clone().sub(a).normalize(),out=c.clone().sub(b).normalize(),n=d.clone().sub(out).normalize();return Math.atan2(n.x,n.z);}
function buildMultiStation(engine,world){
 const z=.15,slots=[],channels=[],crateCandidates=[],extras=[],routes=[ROUTES[0],routeVariant(1,random(4)),routeVariant(2,random(4))];const code=digits(10+random(90));
 for(const route of routes){table(engine,route.center,z,3.8,2.25);const pts=route.points.map(([x,d])=>V(route.center+x,BEAM_Y,z+d)),firstSlot=slots.length;
  for(let i=1;i<pts.length-1;i++)slots.push({id:slots.length,p:V(pts[i].x,.8,pts[i].z),yaw:mirrorYaw(pts[i-1],pts[i],pts[i+1]),occupant:null});
  for(const [x,d] of route.blockers)fixed(engine,box(.25,.36,.25,M(0x52616a),route.center+x,.98,z+d));
  const start=pts[0],end=pts.at(-1),d=pts[1].clone().sub(start).normalize(),incoming=end.clone().sub(pts.at(-2)).normalize();
  const las=emitter(engine,start,d,route.color,{hover:`${route.label}-Laser · Rechtsklick: ein/aus`}),det=sensor(engine,end,incoming.clone().negate(),route.color,.09),source=world.addSource(route.color,()=>las.emit(),()=>las.on);
  channels.push({source,det,required:pts.length-2,expected:Array.from({length:pts.length-2},(_,i)=>firstSlot+i)});
  engine.add(flatPlate(`${route.label}-Laser`,.42,.12,start.x,start.z-.31),{solid:false});
  engine.add(flatPlate(`${route.label}-Sensor`,.48,.12,end.x,end.z+(end.z>z?.31:-.31)),{solid:false});
  for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];if(a.distanceTo(b)>.90)crateCandidates.push(a.clone().lerp(b,.5));}
 }
 for(const route of routes.slice(1))for(const [x,d] of extraSlots(route))extras.push({id:9+extras.length,p:V(route.center+x,.8,z+d),yaw:0,occupant:null});
 const missing=random(slots.length);
 for(let i=0;i<slots.length;i++){const s=slots[i];ring(engine,s.p,.18);if(i===missing)continue;const initial=s.yaw+choose([-30,-20,-15,15,20,30])*RAD;s.occupant=mirror(engine,s.p,initial,{angleStep:true,slotId:s.id});}
 // Leerer echter Platz und falscher Platz sind optisch identisch.
 // Zusätzliche mögliche Spiegelplätze für Grün und Blau. Je ein zusätzlicher
 // beweglicher Spiegel je Farbe; die übrigen Kreise sind alternative Aufnahmen.
 for(const s of extras)ring(engine,s.p,.18);
 const findSlot=()=>[...slots,...extras].find(s=>!s.occupant&&mountAim(engine,s.p,.21));
 for(const route of routes.slice(1)){const extra=extras.find(s=>Math.abs(s.p.x-route.center)<1.9);if(extra){const g=mirror(engine,extra.p,choose([0,45,90,135])*RAD,{movable:true,angleStep:true,findSlot,slotId:extra.id});extra.occupant=g;g.userData.initialMirrorSlot=extra;}}
 table(engine,6.85,-2.65,1.55,1.0);const spare=mirror(engine,V(6.85,.8,-2.65),0,{movable:true,angleStep:true,findSlot});
 // Zwei getrennte, tragbare Kisten auf zufällig gewählten Sollsegmenten.
 const first=random(crateCandidates.length),a=crateCandidates.splice(first,1)[0];const candidates=crateCandidates.filter(p=>p.distanceTo(a)>.55);const b=choose(candidates);for(const p of [a,b]){const g=new THREE.Group();g.name='Transportkiste';g.position.set(p.x,.8,p.z);const wood=M(0x9b7853,{roughness:.9});g.add(box(.30,.30,.30,wood,0,.15,0));for(const dx of [-.105,.105])g.add(box(.045,.025,.305,M(0x76583d),dx,.312,0));engine.register(g,{draggable:true,rotatable:false,compoundCollider:true,hoverHint:'Transportkiste wegräumen'});}
 const out=display(engine,0,z+1.0,.75,'C');out.set('0 / 3');let solved=false;
 return {near:V(0,.8,z),areas:routes.map(r=>V(r.center,.8,z)),update(){let count=0;for(const c of channels){const hit=c.source.result?.hit?.object===c.det.face&&c.source.result.reflections===c.required&&(c.required===2?c.expected.every((id,i)=>c.source.result.mirrorHits[i]===id):new Set(c.source.result.mirrorHits).size===c.required&&c.source.result.mirrorHits.every(id=>Number.isInteger(id)));c.det.set(hit);if(hit)count++;}if(count===3&&!solved){solved=true;engine.audio.play('confirm');}out.set(solved?code:`${count} / 3`,solved);},get solved(){return solved;},code,spare};
}

function installUV(engine){
 const x=7.32,z=-5.6;table(engine,x,z,1.55,1.0);const lamp=new THREE.Group();lamp.name='UV-Taschenlampe';lamp.position.set(x-.37,.878,z+.10);lamp.rotation.y=Math.PI/2;const dark=M(0x343d46,{metalness:.4}),cap=M(0x272d36),lens=M(0x573e84,{emissive:0x8e55ff,emissiveIntensity:0});
 for(const [r,h,p,m] of [[.055,.26,-.205,dark],[.078,.075,-.0395,cap],[.060,.006,-.003,lens]]){const q=cylinder(r,h,m);q.rotation.x=Math.PI/2;q.position.z=p;lamp.add(q);}const beam=createShadowSpotLight(lamp,{color:0x8853ff,intensity:.8,distance:5,decay:1,angle:Math.PI/8,far:5});let on=false;engine.register(lamp,{draggable:true,rotatable:true,interactive:true,compoundCollider:true,rotationStep:15,hoverHint:'UV-Taschenlampe · Rechtsklick',onRightClick(){on=!on;beam.setOn(on);lens.emissiveIntensity=on?1:0;}});engine.trackSpotLight(beam.light,null);
 const sample=box(.20,.20,.20,new THREE.MeshPhysicalMaterial({color:0xc6d0c8,transmission:.40,roughness:.22,thickness:.12,emissive:0x73ff2d,emissiveIntensity:0}),x+.37,.9,z-.08);sample.name='Glaswürfel';engine.register(sample,{draggable:true,rotatable:true,hoverHint:'Glaswürfel'});
 const tex=canvasTexture(1536,384,(c,W,H)=>{c.clearRect(0,0,W,H);c.textAlign='center';c.textBaseline='middle';c.font='italic bold 116px "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive';c.shadowColor='#fff';c.shadowBlur=22;c.fillStyle='rgba(255,255,255,.48)';c.fillText('dieses Labor ist für Maria und Carmen...',W/2,H*.34,W*.94);c.fillText('viel Spass!',W/2,H*.72,W*.94);c.shadowBlur=4;c.fillStyle='#fff';c.fillText('dieses Labor ist für Maria und Carmen...',W/2,H*.34,W*.94);c.fillText('viel Spass!',W/2,H*.72,W*.94);const data=c.getImageData(0,0,W,H).data;let seed=857;const rnd=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};for(let i=0;i<12000;i++){const px=Math.floor(rnd()*W),py=Math.floor(rnd()*H);if(data[(py*W+px)*4+3]>130){const a=rnd()*Math.PI*2,rr=rnd()*28;c.fillStyle=`rgba(255,255,255,${.07+rnd()*.24})`;c.beginPath();c.arc(px+rr*Math.cos(a),py+rr*Math.sin(a),.4+rnd()*1.9,0,Math.PI*2);c.fill();}}});
 const origin=V(),direction=V();
 const ink=new THREE.Mesh(new THREE.PlaneGeometry(3.70,.925),new THREE.MeshBasicMaterial({map:tex,color:0x92ff91,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));ink.position.set(8.378,1.68,-3.8);ink.rotation.y=-Math.PI/2;ink.visible=false;ink.userData.laserIgnore=true;ink.raycast=()=>{};engine.add(ink,{solid:false});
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
 const g=new THREE.Group();g.name='Raumlicht';g.position.set(2.85,1.35,-8.35);
 const housing=M(0xb6b5af,{roughness:.7}),plastic=M(0xd0cec5,{roughness:.55}),led=M(0x635347,{emissive:0xff8a22,emissiveIntensity:0});
 g.add(box(.14,.15,.025,housing,0,0,.015));const rocker=new THREE.Group();rocker.position.z=.038;rocker.add(box(.102,.112,.024,plastic),box(.034,.012,.005,led,0,-.036,.015));g.add(rocker);
 const label=plate('Raumlicht',.24,.065,{bg:'#41484c',fg:'#f1eee6'});label.position.set(0,.13,.018);g.add(label);
 function sync(){lights.forEach((l,i)=>l.intensity=bright?original[i]:original[i]*[.19,.12,.14][i]);engine.ceilingLightMaterial.emissiveIntensity=bright?ceiling:Math.max(.12,ceiling*.15);rocker.rotation.x=bright?-.10:.10;led.color.setHex(bright?0x635347:0xff9736);led.emissiveIntensity=bright?0:.85;}
 engine.register(g,{solid:false,interactive:true,hoverHint:'Raumlicht ein/aus',onClick(){bright=!bright;sync();}});sync();
 return {dispose(){lights.forEach((l,i)=>l.intensity=original[i]);engine.ceilingLightMaterial.emissiveIntensity=ceiling;}};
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

function terminal(engine,stations){const g=new THREE.Group();g.name='Türterminal';g.position.set(1.99,1.66,-8.16);g.add(box(.56,.75,.20,M(0x293a43)));const label=plate('PIN · 6 Ziffern',.47,.14);label.position.set(0,.23,.106);g.add(label);for(let i=0;i<12;i++){const x=(i%3-1)*.14,y=.06-Math.floor(i/3)*.125;g.add(box(.11,.09,.025,M(0x6d8087),x,y,.113));const p=plate(['1','2','3','4','5','6','7','8','9','C','0','OK'][i],.09,.07);p.position.set(x,y,.13);g.add(p);}engine.register(g,{interactive:true,hoverHint:'Sechsstelligen Türcode eingeben',onClick(){engine.requestCode({title:'Türcode · Labor 5',numeric:true,length:6,source:g,check:value=>stations.every(s=>s.solved)&&value===stations.map(s=>s.code).join('')});}});}
export function buildLevel(engine){
 engine.interactionReach=1.80;engine.setMainTableVisible(false);const world=createLaserWorld(engine),roomLight=installRoomLight(engine);engine.level5MirrorEnv=mirrorEnvironment();engine.level5MirrorEnv.mapping=THREE.EquirectangularReflectionMapping;addPropTables(engine);
 const lens=buildLensStation(engine,world),angle=buildAngleStation(engine,world),multi=buildMultiStation(engine,world),stations=[lens,angle,multi];
 const uv=installUV(engine);terminal(engine,stations);
 const videos=[[-4.5,'video5a.mp4','LINSEN & BRENNWEITE'],[4.5,'video5b.mp4','REFLEXIONSGESETZ'],[0,'video5c.mp4','STRAHLENGÄNGE & SPIEGEL']].map(([x,file,title])=>installWallVideo(engine,{wallX:x,switchUnder:true,compact:true,videoSrc:`./assets/${file}`,videoTitle:title}));
 // Die Engine erwartet einen Mediencontroller; drei unabhängige Beamer werden gemeinsam aufgeräumt.
 const media={powerOff(){videos.forEach(v=>v.powerOff());},dispose(){videos.forEach(v=>v.dispose());if(engine.wallMedia===media)engine.wallMedia=null;}};engine.wallMedia=media;
 // Direkte Q/E-Steuerung beim Anvisieren, auch ohne vorherigen Auswahlklick.
 const key=e=>{if(!['KeyQ','KeyE'].includes(e.code)||e.repeat||engine.state!=='playing'||!engine.locked||engine.dialogOpen||engine.held)return;const obj=engine.pick(),o=engine.objects.get(obj);if(o?.onTurnCommand){e.preventDefault();e.stopImmediatePropagation();engine.rotate(obj,e.code==='KeyQ'?'Q':'E');}};window.addEventListener('keydown',key,true);
 const tasks=['Setze eine Sammellinse ein und schalte den Mehrfachlaser ein. Finde die Linse, bei der alle fünf Strahlen auf dem Schirm zusammentreffen.','Schalte den Winkellaser ein. Verstelle ihn mit Q/E in 5°-Schritten, bis der reflektierte Strahl den Sensor trifft.','Schalte die drei Farblaser ein. Räume die Kisten weg, finde den fehlenden Spiegel und richte die Spiegel mit Q/E auf die drei Sensoren aus.'];let time=0,lastTask=-1;
 engine.setUpdate(dt=>{time+=dt;world.update(time);stations.forEach(s=>s.update());uv.update();const cam=engine.camera.position;let nearest=-1,best=3.1;for(let i=0;i<stations.length;i++){const d=Math.min(...(stations[i].areas||[stations[i].near]).map(p=>Math.hypot(cam.x-p.x,cam.z-p.z)));if(d<best){best=d;nearest=i;}}if(nearest!==lastTask){lastTask=nearest;engine.setTask(nearest<0?null:'lab',nearest<0?'':tasks[nearest]);}});
 engine.setCleanup(()=>{window.removeEventListener('keydown',key,true);media.dispose();uv.dispose();world.dispose();roomLight.dispose();engine.level5MirrorEnv?.dispose();delete engine.level5MirrorEnv;});
}
