// Level 6 – Begehbare Camera obscura. Alle Distanzen in Metern.
import {THREE,box,EYE} from './engine.js?v=5.52';
export const INSTRUCTIONS='Beobachte die begehbare Camera obscura. Nimm dann die kleine Lochkamera, fotografiere das Labor und entwickle das Fotopapier in der Dunkelkammer. Vier Bäder à 10 Sekunden lösen den Raum.';
export const CAMERA6=Object.freeze({x:3.70,y:1.85,objectZ:-8.36,holeZ:-3.65,imageZ:1.05,width:4.05,height:2.70,halfWidth:2.35,roomHeight:3.70,aperture:.035});
export const photoURL=n=>`./assets/camera6_${n}.jpg`;
export function projectPoint(point,hole,imageZ){
 const t=(imageZ-hole.z)/(hole.z-point.z);
 if(!Number.isFinite(t)||t<=0)throw new RangeError('Objekt und Bild müssen auf gegenüberliegenden Seiten des Lochs liegen.');
 return {x:hole.x+t*(hole.x-point.x),y:hole.y+t*(hole.y-point.y),z:imageZ};
}
const C=CAMERA6, V=(x,y,z)=>new THREE.Vector3(x,y,z), M=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.82,...extra});
export function buildLevel(engine){
 engine.interactionReach=1.80;engine.setMainTableVisible(false);
 engine.camera.position.set(0,EYE,3.4);engine.yaw=0;engine.pitch=0;engine.applyView();
 const root=new THREE.Group();root.name='Camera obscura';engine.add(root,{solid:false});
 const hole=V(C.x,C.y,C.holeZ),magnification=(C.imageZ-C.holeZ)/(C.holeZ-C.objectZ),iw=C.width*magnification,ih=C.height*magnification;
 const left=C.x-C.halfWidth,right=C.x+C.halfWidth,front=C.holeZ,rear=C.imageZ,H=C.roomHeight,th=.12;
 const shell=M(0x24292e,{roughness:.88}),edge=M(0x11161a),frame=M(0x49545b,{metalness:.35}),doorMat=M(0x354048);
 // Einzelne Wandsegmente als Kollisionskörper, niemals den ganzen Raum als AABB.
 function wall(w,h,d,x,y,z,material=shell){const o=box(w,h,d,material,x,y,z);root.add(o);o.updateWorldMatrix(true,false);const b=new THREE.Box3().setFromObject(o);engine.furniture.push(b);engine.furnitureParts.push(b);return o;}
 function decor(w,h,d,x,y,z,material=frame){const o=box(w,h,d,material,x,y,z);root.add(o);return o;}
 // Ein echtes, kreisrundes Loch in der dünnen Frontwand. Der Kollisionskörper
 // deckt die Front ab (das Loch ist zu klein für den Spieler, aber frei für Strahlen).
 const shape=new THREE.Shape();shape.moveTo(-C.halfWidth,0);shape.lineTo(C.halfWidth,0);shape.lineTo(C.halfWidth,H);shape.lineTo(-C.halfWidth,H);shape.closePath();
 const opening=new THREE.Path();opening.absarc(0,C.y,C.aperture,0,Math.PI*2,true);shape.holes.push(opening);
 const frontGeo=new THREE.ExtrudeGeometry(shape,{depth:.04,bevelEnabled:false,curveSegments:32});frontGeo.translate(0,0,-.02);
 const face=new THREE.Mesh(frontGeo,shell);face.position.set(C.x,0,front);face.castShadow=face.receiveShadow=true;root.add(face);face.updateWorldMatrix(true,false);
 const frontBounds=new THREE.Box3().setFromObject(face);engine.furniture.push(frontBounds);engine.furnitureParts.push(frontBounds);
 const ring=new THREE.Mesh(new THREE.RingGeometry(C.aperture,.065,48),new THREE.MeshStandardMaterial({color:0x768087,metalness:.45,roughness:.6,side:THREE.DoubleSide}));ring.position.set(C.x,C.y,front-.022);root.add(ring);
 wall(th,H,rear-front,right,H/2,(front+rear)/2);decor(right-left+th,.12,rear-front+.15,C.x,H+.06,(front+rear)/2,shell);
 const doorMin=-2.00,doorMax=-.58,doorW=doorMax-doorMin,doorCenter=(doorMin+doorMax)/2;
 wall(th,H,doorMin-front,left,H/2,(doorMin+front)/2);
 wall(th,H,rear-doorMax,left,H/2,(rear+doorMax)/2);
 // Der Sturz liegt über Kopfhöhe: kein Bodenkollisionskörper.
 const lintel=decor(th,H-2.48,doorW,left,(H+2.48)/2,doorCenter,shell);lintel.updateWorldMatrix(true,false);engine.furnitureParts.push(new THREE.Box3().setFromObject(lintel));
 // Geschlossene, lichtundurchlässige Rückwand. Der Schirm sitzt
 // ausschliesslich an der Innenseite; keine durchsichtige Projektionswand.
 wall(right-left+th,H,th,C.x,H/2,rear+.075);
 const originalMat=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false});
 const screenMat=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.BackSide,toneMapped:false});
 const original=new THREE.Mesh(new THREE.PlaneGeometry(C.width,C.height),originalMat);original.position.set(C.x,C.y,C.objectZ);root.add(original);
 const screenGeo=new THREE.PlaneGeometry(iw,ih);const uv=screenGeo.getAttribute('uv');
 // Original und Schirm verwenden die gleichen Weltachsen: x und y werden
 // durch die Zentralprojektion invertiert, nicht bloss ein UV gespiegelt.
 for(let i=0;i<uv.count;i++)uv.setXY(i,1-uv.getX(i),1-uv.getY(i));uv.needsUpdate=true;
 const screen=new THREE.Mesh(screenGeo,screenMat);screen.position.set(C.x,C.y,rear);root.add(screen);
 for(const s of [-1,1]){
  decor(C.width+.16,.07,.055,C.x,C.y+s*(C.height/2+.035),C.objectZ-.014);
  decor(.07,C.height,.055,C.x+s*(C.width/2+.035),C.y,C.objectZ-.014);
 }
 // Fortlaufende Fotos: erste fehlende oder nicht lesbare Datei beendet die Liste.
 // Erste Aufnahme sofort anzeigen; ein laufender Ladevorgang verhindert keine Bedienung.
 const loader=new THREE.TextureLoader(),textures=[];let alive=true,photo=0,slideTime=0,open=false,travel=0,raysOn=false;const rayItems=[];
 function setPhoto(i){if(!textures.length)return;photo=(i+textures.length)%textures.length;originalMat.map=screenMat.map=textures[photo];originalMat.needsUpdate=screenMat.needsUpdate=true;updatePhotoRays(textures[photo].image);slideTime=0;}
 function loadNext(n){if(!alive)return;let pending;pending=loader.load(photoURL(n),tex=>{if(!alive){tex.dispose();return;}tex.colorSpace=THREE.SRGBColorSpace;textures.push(tex);if(textures.length===1)setPhoto(0);loadNext(n+1);},undefined,()=>{pending?.dispose();});}
 loadNext(1);
 const slider=new THREE.Group();slider.name='Kameratür';slider.position.set(left-.09,0,doorCenter);root.add(slider);
 slider.add(box(.08,2.46,doorW,doorMat,0,1.23,0));
 for(const side of [-1,1])slider.add(box(.095,.075,.26,frame,side*.06,1.15,.42));
 const doorBounds=new THREE.Box3();engine.furniture.push(doorBounds);engine.furnitureParts.push(doorBounds);
 function syncDoor(){slider.position.z=doorCenter+travel*(doorW+.08);slider.updateWorldMatrix(true,true);doorBounds.setFromObject(slider);}
 syncDoor();
 function nearDoor(){const p=engine.camera.position;return Math.abs(p.x-left)<.36&&p.z>doorMin-.25&&p.z<doorMax+.25;}
 function toggleDoor(){if(open&&nearDoor()){engine.showInteractionNotice('Tritt aus der Türöffnung.');return;}open=!open;}
 engine.register(slider,{interactive:true,solid:false,hoverHint:'Kameratür öffnen / schliessen',onClick:toggleDoor});
 decor(.22,.08,doorW*2+.22,left-.09,2.52,doorCenter+(doorW+.08)/2,frame);
 // Kompakte Schalter an der Seitenwand, von beiden Seiten erreichbar.
 function button(text,x,y,z,yaw,action){
  const g=new THREE.Group();g.name=text;g.position.set(x,y,z);g.rotation.y=yaw;root.add(g);
  g.add(box(.55,.15,.055,frame));const c=document.createElement('canvas');c.width=880;c.height=240;const ctx=c.getContext('2d');ctx.fillStyle='#26343e';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#e5eff2';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='600 67px system-ui';ctx.fillText(text,440,120,830);
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const f=new THREE.Mesh(new THREE.PlaneGeometry(.53,.135),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));f.position.z=.029;g.add(f);engine.register(g,{interactive:true,solid:false,hoverHint:text,onClick:action});return g;
 }
 const rays=new THREE.Group();rays.name='Fünf Lichtstrahlen';root.add(rays);rays.visible=false;
 // Die fünf ausgewählten Strahlen gehen von tatsächlichen Bildpunkten
 // durch dasselbe Loch zum mathematisch projizierten Bildpunkt.
 for(let i=0;i<5;i++){
  const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([hole,hole,hole]),new THREE.LineBasicMaterial({color:0xffffff,toneMapped:false,depthTest:true}));
  line.raycast=()=>{};rays.add(line);
  const dots=Array.from({length:2},()=>{const dot=new THREE.Mesh(new THREE.SphereGeometry(.026,16,12),new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}));dot.raycast=()=>{};rays.add(dot);return dot;});
  rayItems.push({line,dots});
 }
 function updatePhotoRays(image){
  if(!image||!rayItems.length)return;
  const canvas=document.createElement('canvas');canvas.width=400;canvas.height=267;
  const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(image,0,0,canvas.width,canvas.height);
  const points=samplePhotoPoints(ctx.getImageData(0,0,canvas.width,canvas.height));
  points.forEach(({u,v,color},i)=>{
   const p=V(C.x+(u-.5)*C.width,C.y+(.5-v)*C.height,C.objectZ),q=projectPoint(p,hole,C.imageZ),end=V(q.x,q.y,q.z),{line,dots}=rayItems[i];
   line.geometry.setFromPoints([p,hole,end]);line.geometry.computeBoundingSphere();
   line.material.color.setHex(color,THREE.SRGBColorSpace);
   dots[0].position.copy(p);dots[1].position.copy(end);
   dots.forEach(dot=>dot.material.color.setHex(color,THREE.SRGBColorSpace));
  });
 }
 if(textures.length)updatePhotoRays(textures[photo].image);
 const inside=()=>{const p=engine.camera.position;return p.x>left+.16&&p.x<right-.16&&p.z>front+.15&&p.z<rear-.15;};
 function toggleRays(){raysOn=!raysOn;rays.visible=raysOn;}
 for(const side of [-1,1]){const x=left+side*.105,yaw=side*Math.PI/2;
  button('Kameratür',x,1.40,-2.37,yaw,toggleDoor);
  button('Lichtstrahlen',x,1.65,-2.37,yaw,toggleRays);
  button('Nächstes Foto',x,1.90,-2.37,yaw,()=>setPhoto(photo+1));
 }
 const lights=[engine.ambientLight,engine.mainLight,engine.fillLight],saved=lights.map(l=>l.intensity),ceiling=engine.ceilingLightMaterial.emissiveIntensity;let dim=false,bright=true;
 const lab=buildPhotoLab(engine);
 function apply(){lights.forEach((l,i)=>{l.intensity=dim?(i===0?.025:0):bright?saved[i]:saved[i]*[.28,.17,.18][i];});engine.ceilingLightMaterial.emissiveIntensity=dim?.08:bright?ceiling:.16;}
 function setDim(on){if(on===dim)return;dim=on;apply();}
 engine.roomLightMode={get bright(){return lab.isInside()?lab.whiteOn:bright;},toggle(){if(lab.isInside())lab.toggleWhite();else{bright=!bright;apply();}}};
 engine.setCleanup(()=>{alive=false;lab.dispose();bright=true;dim=false;apply();textures.forEach(t=>t.dispose());});
 engine.setUpdate(dt=>{
  const target=open?1:0;if(!open&&travel>.001&&nearDoor())open=true;
  const goal=open?1:target;travel=THREE.MathUtils.clamp(travel+Math.sign(goal-travel)*Math.min(Math.abs(goal-travel),dt*1.7),0,1);syncDoor();
  const closed=travel<.001&&!open;
  const finishing=lab.update(dt);
  setDim(!finishing&&(inside()&&closed||lab.darkInside()));
  screenMat.color.setScalar(closed?.66:.36);
  if(textures.length){slideTime+=dt;if(slideTime>=9)setPhoto(photo+1);}
  if(finishing){bright=true;dim=false;apply();engine.completeLevel();}
 });
}

// Bildpunkte werden für jedes Foto neu bestimmt. Die Position und die Farbe
// stammen aus demselben Pixel; ein dunkler Bildpunkt ergibt einen dunklen Strahl.
export function samplePhotoPoints(image){
 const {width:w,height:h,data}=image;
 const windows=[[.07,.42,.07,.42],[.58,.93,.07,.42],[.07,.42,.58,.93],[.58,.93,.58,.93],[.42,.58,.42,.58]];
 return windows.map(([x0,x1,y0,y1])=>{
  let best=null;
  for(let y=Math.ceil(y0*h);y<Math.floor(y1*h);y+=Math.max(1,Math.floor(h/36)))for(let x=Math.ceil(x0*w);x<Math.floor(x1*w);x+=Math.max(1,Math.floor(w/36))){
   const off=(y*w+x)*4,r=data[off],g=data[off+1],b=data[off+2],hi=Math.max(r,g,b),lo=Math.min(r,g,b);
   const score=(hi-lo)*2+hi*.32+lo*.12; // sichtbarer, farbiger Motivpunkt
   if(!best||score>best.score)best={u:(x+.5)/w,v:(y+.5)/h,color:(r<<16)|(g<<8)|b,score};
  }
  if(best)return best;
  const x=Math.min(w-1,Math.floor((x0+x1)*w/2)),y=Math.min(h-1,Math.floor((y0+y1)*h/2)),off=(y*w+x)*4;
  return {u:(x+.5)/w,v:(y+.5)/h,color:(data[off]<<16)|(data[off+1]<<8)|data[off+2]};
 });
}

export const PHOTO_TIMES=Object.freeze({exposure:3000,bath:10000,reveal:8000});
export const PHOTO_BATHS=Object.freeze(['Entwickler','Stoppbad','Fixierer','Wässerung']);
// Die Zeiten sind reale Millisekunden, unabhängig von Bildrate und Kamerafahrt.
export class PhotoWorkflow{
 constructor(){this.exposureStart=null;this.exposed=false;this.unloaded=false;this.bath=null;this.completedBaths=0;}
 startExposure(now){if(this.exposureStart!==null||this.exposed)return false;this.exposureStart=now;return true;}
 cancelExposure(){this.exposureStart=null;}
 finishExposure(now){if(this.exposureStart===null||now-this.exposureStart<PHOTO_TIMES.exposure)return false;this.exposureStart=null;this.exposed=true;return true;}
 unload(safe,onDryTable){if(!this.exposed||this.unloaded||!safe||!onDryTable)return false;this.unloaded=true;return true;}
 immerse(index,now,safe){if(!this.unloaded||this.bath||index!==this.completedBaths||index>=PHOTO_BATHS.length||!safe)return false;this.bath={index,start:now};return true;}
 reveal(now){if(this.completedBaths>0)return 1;if(this.bath?.index!==0)return 0;return Math.max(0,Math.min(1,(now-this.bath.start)/PHOTO_TIMES.reveal));}
 tick(now){if(!this.bath||now-this.bath.start<PHOTO_TIMES.bath)return false;this.completedBaths++;this.bath=null;return true;}
 get done(){return this.completedBaths===PHOTO_BATHS.length;}
}

function buildPhotoLab(engine){
 const state=new PhotoWorkflow(),root=new THREE.Group();root.name='Fotolabor und Dunkelkammer';engine.add(root,{solid:false});
 const steel=M(0x4f5960,{metalness:.38}),dark=M(0x20272a),offwhite=M(0xd6d2c6),walls=M(0x2d3337,{roughness:.95});
 const L=-7.65,R=-1.65,N=-2.95,S=3.0,H=2.85,doorL=-3.8,doorR=-2.25,doorW=doorR-doorL,doorX=(doorL+doorR)/2;
 const geom=(w,h,d,x,y,z,m=steel)=>{const o=box(w,h,d,m,x,y,z);root.add(o);return o;};
 function collidingWall(w,h,d,x,y,z){const o=geom(w,h,d,x,y,z,walls);o.updateWorldMatrix(true,false);const b=new THREE.Box3().setFromObject(o);engine.furniture.push(b);engine.furnitureParts.push(b);return o;}
 collidingWall(.13,H,S-N,L,H/2,(N+S)/2);
 collidingWall(.13,H,S-N,R,H/2,(N+S)/2);
 collidingWall(R-L+.13,H,.13,(L+R)/2,H/2,N);
 collidingWall(doorL-L,H,.13,(L+doorL)/2,H/2,S);
 collidingWall(R-doorR,H,.13,(doorR+R)/2,H/2,S);
 geom(doorW,H-2.38,.13,doorX,(H+2.38)/2,S,walls);
 geom(R-L+.15,.13,S-N+.15,(L+R)/2,H+.065,(N+S)/2,walls);
 // Einzeln registrierte Tischgrundrisse, damit der Spieler um die Tische laufen kann.
 function desk(x,z,w,d){
  const g=new THREE.Group();g.position.set(x,0,z);
  g.add(box(w,.10,d,offwhite,0,.75,0));
  for(const a of [-w/2+.11,w/2-.11])for(const b of [-d/2+.11,d/2-.11])g.add(box(.075,.70,.075,steel,a,.35,b));
  g.updateMatrixWorld(true);engine.addFurniture(g,new THREE.Box3(V(x-w/2,0,z-d/2),V(x+w/2,.8,z+d/2)));return g;
 }
 function label(text,w,h,x,y,z,rx=0,ry=0,bg='#25333a'){
  const c=document.createElement('canvas');c.width=768;c.height=Math.max(64,Math.round(768*h/w));const t=c.getContext('2d');t.fillStyle=bg;t.fillRect(0,0,c.width,c.height);
  t.fillStyle='#f2f0eb';t.font='700 '+Math.round(c.height*.56)+'px system-ui';t.textAlign='center';t.textBaseline='middle';t.fillText(text,c.width/2,c.height/2,c.width*.94);
  const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
  const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,toneMapped:false,side:THREE.DoubleSide}));m.rotation.set(rx,ry,0);m.position.set(x,y,z);root.add(m);return m;
 }
 const controls=new Map();
 function switchButton(text,x,y,z,ry,action){
  const g=new THREE.Group();g.name=text;g.position.set(x,y,z);g.rotation.y=ry;root.add(g);
  g.add(box(.58,.18,.07,steel));
  const c=document.createElement('canvas');c.width=600;c.height=180;const ctx=c.getContext('2d');ctx.fillStyle='#242f35';ctx.fillRect(0,0,600,180);ctx.fillStyle='#fff';ctx.font='600 49px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,300,90,570);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  const f=new THREE.Mesh(new THREE.PlaneGeometry(.56,.165),new THREE.MeshBasicMaterial({map:t,toneMapped:false}));f.position.z=.037;g.add(f);
  engine.register(g,{interactive:true,solid:false,onClick:action,hoverHint:text});controls.set(g,action);return g;
 }
 let doorOpen=false,travel=0,whiteOn=true,redOn=false,finishing=false;
 const door=new THREE.Group();door.position.set(doorX,0,S+.105);door.name='Dunkelkammertür';root.add(door);
 door.add(box(doorW,2.36,.075,dark,0,1.18,0));for(const side of [-1,1])door.add(box(.23,.075,.095,steel,.50,1.10,side*.085));
 const doorBounds=new THREE.Box3();engine.furniture.push(doorBounds);engine.furnitureParts.push(doorBounds);
 function syncDoor(){door.position.x=doorX-travel*(doorW+.09);door.updateWorldMatrix(true,true);doorBounds.setFromObject(door);}
 syncDoor();
 const inside=()=>{const p=engine.camera.position;return p.x>L+.15&&p.x<R-.15&&p.z>N+.15&&p.z<S-.15;};
 const nearDoor=()=>{const p=engine.camera.position;return p.x>doorL-.25&&p.x<doorR+.25&&Math.abs(p.z-S)<.42;};
 const safe=()=>inside()&&!doorOpen&&travel<.001&&redOn&&!whiteOn;
 function toggleDoor(){if(doorOpen&&nearDoor())return;doorOpen=!doorOpen;}
 engine.register(door,{interactive:true,solid:false,onClick:toggleDoor,hoverHint:'Dunkelkammertür öffnen / schliessen'});controls.set(door,toggleDoor);
 for(const side of [-1,1])switchButton('Tür',-1.95,1.40,S+side*.105,side===1?0:Math.PI,toggleDoor);
 label('DUNKELKAMMER',1.65,.20,doorX,2.57,S+.071);
 const redButton=switchButton('Rotlicht',R-.105,1.58,2.08,-Math.PI/2,()=>{redOn=!redOn;});
 const whiteButton=switchButton('Weisslicht',R-.105,1.31,2.08,-Math.PI/2,()=>{whiteOn=!whiteOn;});
 const whiteLights=[],redLights=[],lamps=[];
 for(const z of [-1.20,1.35]){
  // Lokale Lichtquellen beidseits der Kabine. Die globalen Raumlichter
  // werden beim Betreten der geschlossenen Kabine unabhängig gedämpft.
  const white=new THREE.PointLight(0xfff7e6,0,7,2),red=new THREE.PointLight(0xff1b0b,0,7,2);
  white.position.set(-4.70,2.62,z);red.position.copy(white.position);root.add(white,red);whiteLights.push(white);redLights.push(red);
  const led=M(0xffffff,{emissive:0xffffff,emissiveIntensity:0});
  geom(.75,.075,.22,-4.70,2.72,z,led);lamps.push(led);
 }
 function updateLights(){
  const visible=inside()||travel>.08;
  whiteLights.forEach(l=>l.intensity=visible&&whiteOn?24:0);
  redLights.forEach(l=>l.intensity=visible&&redOn?18:0);
  lamps.forEach(m=>{m.color.setHex(whiteOn?0xe9e4d5:redOn?0xb83a2c:0x474849);m.emissive.setHex(whiteOn?0xffeee1:0xff1609);m.emissiveIntensity=whiteOn?1.1:redOn?.9:0;});
  // Funktionsanzeige an den beiden physischen Schaltern.
  for(const [g,on,color] of [[redButton,redOn,0xe83222],[whiteButton,whiteOn,0xf1e9dd]]){
   const m=g.userData.status;if(m)m.material.color.setHex(on?color:0x605650);
  }
 }
 for(const b of [redButton,whiteButton]){const led=new THREE.Mesh(new THREE.SphereGeometry(.025,12,8),new THREE.MeshBasicMaterial({color:0x605650}));led.position.set(.25,0,.052);b.add(led);b.userData.status=led;}
 desk(-.18,4.7,1.40,.86);
 label('Lochkamera',.72,.10,-.18,.804,4.98,-Math.PI/2);
 desk(-6.30,1.23,2.20,1.07);
 label('Trockenarbeit',1.40,.13,-6.30,.804,1.65,-Math.PI/2);
 const drySpot=V(-6.64,.80,1.11),paperSpot=V(-5.92,.80,1.11);
 let pad=new THREE.Mesh(new THREE.RingGeometry(.215,.228,48),new THREE.MeshBasicMaterial({color:0x75828b,side:THREE.DoubleSide}));pad.rotation.x=-Math.PI/2;pad.position.set(drySpot.x,.804,drySpot.z);pad.raycast=()=>{};root.add(pad);
 desk(-4.65,-2.18,5.45,1.13);label('Nassarbeit',1.22,.105,-4.65,.804,-1.685,-Math.PI/2);
 const trays=[],trayDefs=[
  {x:-6.70,w:.92,d:.70,c:0xe9e8df,water:0xbed1c2},
  {x:-5.53,w:.92,d:.70,c:0xb63129,water:0xd8d2c4},
  {x:-4.36,w:.92,d:.70,c:0x25292c,water:0xced3cc},
  {x:-2.88,w:1.36,d:.76,c:0x657a82,water:0xa4d4e3}
 ];
 for(let i=0;i<4;i++){
  const d=trayDefs[i],g=new THREE.Group();g.name=PHOTO_BATHS[i];g.position.set(d.x,.8,-2.24);root.add(g);
  const m=M(d.c,{roughness:.5}),t=.045,h=.115;
  g.add(box(d.w,.035,d.d,m,0,.0175,0));
  for(const a of [-1,1])g.add(box(t,h,d.d,m,a*(d.w-t)/2,h/2,0),box(d.w-2*t,h,t,m,0,h/2,a*(d.d-t)/2));
  const fluid=new THREE.Mesh(new THREE.PlaneGeometry(d.w-2*t,d.d-2*t),new THREE.MeshPhysicalMaterial({color:d.water,transparent:true,opacity:.19,roughness:.20,depthWrite:false,side:THREE.DoubleSide}));fluid.rotation.x=-Math.PI/2;fluid.position.y=.071;fluid.raycast=()=>{};g.add(fluid);
  const trayLabel=label(PHOTO_BATHS[i],d.w-.05,.092,d.x,.804,-1.77,-Math.PI/2);
  trayLabel.raycast=()=>{};engine.register(g,{interactive:true,solid:false,hoverHint:PHOTO_BATHS[i]+' · Fotopapier hineinlegen'});trays.push({g,p:V(d.x,.8+.058,-2.24),w:d.w,d:d.d});
 }
 // Fotografieren in der echten Spielerperspektive, nicht aus einer vorgefertigten Datei.
 const camera=new THREE.Group();camera.name='Kleine Lochkamera';camera.position.set(-.18,.80,4.68);root.add(camera);
 const cameraBody=M(0x242b30,{roughness:.9}),capMat=M(0x4f5b61);
 camera.add(box(.29,.21,.36,cameraBody,0,.105,0),box(.30,.018,.37,capMat,0,.218,0));
 const aperture=new THREE.Mesh(new THREE.RingGeometry(.007,.032,32),new THREE.MeshStandardMaterial({color:0x949b9b,metalness:.52,roughness:.48,side:THREE.DoubleSide}));aperture.position.set(0,.108,-.183);aperture.rotation.y=Math.PI;camera.add(aperture);
 const pin=new THREE.Mesh(new THREE.CircleGeometry(.007,20),new THREE.MeshBasicMaterial({color:0x030303,side:THREE.DoubleSide}));pin.position.set(0,.108,-.184);camera.add(pin);
 const shutter=box(.068,.068,.013,capMat,0,.108,-.192);camera.add(shutter);
 const lid=box(.288,.20,.014,capMat,0,.105,.184);camera.add(lid);
 // Timerbalken, ohne Dialog oder Bestätigung; wird beim Levelwechsel entfernt.
 const timer=document.createElement('div');timer.setAttribute('role','progressbar');timer.setAttribute('aria-valuemin','0');timer.setAttribute('aria-valuemax','100');
 Object.assign(timer.style,{position:'fixed',left:'50%',bottom:'82px',transform:'translateX(-50%)',width:'min(430px, calc(100% - 36px))',padding:'12px 15px',background:'#101e27ef',border:'1px solid #87b2b9',borderRadius:'8px',color:'#f2f4f3',font:'600 15px system-ui',textAlign:'center',zIndex:'6',pointerEvents:'none',display:'none'});
 const timerText=document.createElement('div'),track=document.createElement('div'),fill=document.createElement('div');
 Object.assign(track.style,{height:'9px',background:'#38505a',borderRadius:'4px',marginTop:'8px',overflow:'hidden'});
 Object.assign(fill.style,{background:'#87dec3',height:'100%',width:'0%'});track.append(fill);timer.append(timerText,track);document.body.append(timer);
 function progress(name,elapsed,total){const fraction=Math.max(0,Math.min(1,elapsed/total));timer.style.display='block';timerText.textContent=name+' · '+(Math.min(total,elapsed)/1000).toFixed(1).replace('.',',')+' / '+total/1000+' s';fill.style.width=(fraction*100)+'%';timer.setAttribute('aria-valuenow',String(Math.round(fraction*100)));}
 function hideTimer(){timer.style.display='none';}
 let sampleCanvas=null,accum=null,samples=0,nextSample=0,negative=null,paper=null,paperMounted=false,paperTex=null,paperContext=null,previousReveal=-1,task='',hint='',hintUntil=0;
 const W=640,PH=480;
 function notice(text){hint=text;hintUntil=performance.now()+2200;}
 function setTask(text){if(task===text)return;task=text;engine.setTask('lab',text);}
 function captureSample(){
  const old=camera.visible,helper=engine.selectionBox,helperOld=helper?.visible;
  try{
   camera.visible=false;if(helper)helper.visible=false;
   engine.renderer.render(engine.scene,engine.camera);
   const source=engine.renderer.domElement,sw=source.width,sh=source.height;
   if(!sw||!sh)throw new Error('Kein Kamerabild');
   const cropW=Math.min(sw,sh*W/PH),cropH=cropW*PH/W;
   const ctx=sampleCanvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(source,(sw-cropW)/2,(sh-cropH)/2,cropW,cropH,0,0,W,PH);
   const data=ctx.getImageData(0,0,W,PH).data;
   for(let i=0,j=0;i<data.length;i+=4,j++)accum[j]+=.2126*data[i]+.7152*data[i+1]+.0722*data[i+2];
   samples++;
  }finally{camera.visible=old;if(helper)helper.visible=helperOld;}
 }
 function cancelExposure(){state.cancelExposure();shutter.position.x=0;sampleCanvas=null;accum=null;hideTimer();notice('Aufnahme nicht möglich. Rechtsklick für einen neuen Versuch.');}
 function takePhoto(){
  if(engine.held!==camera||inside()||state.exposed||state.exposureStart!==null)return;
  hint='';const now=performance.now();if(!state.startExposure(now))return;
  sampleCanvas=document.createElement('canvas');sampleCanvas.width=W;sampleCanvas.height=PH;accum=new Float32Array(W*PH);samples=0;nextSample=now;
  shutter.position.x=.09;
  try{captureSample();nextSample=now+250;progress('Belichtung',0,PHOTO_TIMES.exposure);}catch{cancelExposure();}
 }
 function aimedWithoutHeld(obj){const old=obj.visible;obj.visible=false;try{return engine.pick();}finally{obj.visible=old;}}
 function operateWhileCarrying(obj){const target=aimedWithoutHeld(obj),action=controls.get(target);if(!action)return false;action();return true;}
 function aimedPoint(p,r){engine.setRay();const ray=engine.ray.ray,t=p.clone().sub(ray.origin).dot(ray.direction);return t>0&&t<=engine.interactionReach&&ray.at(t,V(0,0,0)).distanceTo(p)<r;}
 function atDry(){return Math.hypot(camera.position.x-drySpot.x,camera.position.z-drySpot.z)<.32&&Math.abs(camera.position.y-.80)<.04&&engine.held!==camera;}
 function makePaper(){
  paper=new THREE.Group();paper.name='Belichtetes Fotopapier';paper.position.copy(paperSpot);root.add(paper);
  paper.add(box(.32,.007,.24,M(0xe4e0d5),0,.0035,0));
  const c=document.createElement('canvas');c.width=W;c.height=PH;paperContext=c.getContext('2d',{willReadFrequently:true});paperContext.fillStyle='#f4f0e4';paperContext.fillRect(0,0,W,PH);paperTex=new THREE.CanvasTexture(c);paperTex.colorSpace=THREE.SRGBColorSpace;
  const face=new THREE.Mesh(new THREE.PlaneGeometry(.312,.232),new THREE.MeshStandardMaterial({map:paperTex,roughness:.88,side:THREE.DoubleSide}));face.rotation.x=-Math.PI/2;face.position.y=.0075;paper.add(face);
  engine.register(paper,{draggable:true,surface:'both',solid:false,lift:.10,hoverHint:'Fotopapier aufnehmen · in das nächste Bad legen',
   isMounted:()=>paperMounted,
   onGrab(){if(state.bath){notice('Das Papier bleibt 10 Sekunden im Bad.');return false;}paperMounted=false;hint='';return true;},
   onHeldPlace(){
    if(operateWhileCarrying(paper))return false;
    const target=aimedWithoutHeld(paper),i=trays.findIndex(t=>t.g===target);
    if(i<0)return;
    if(!state.immerse(i,performance.now(),safe())){notice(!safe()?'Tür schliessen, Rotlicht ein und Weisslicht aus.':'Als Nächstes: '+PHOTO_BATHS[state.completedBaths]+'.');return false;}
    hint='';paper.position.copy(trays[i].p);paper.rotation.set(0,0,0);paper.updateMatrixWorld(true);paperMounted=true;
    engine.audio.play('drop');return true;
   }
  });
 }
 function unload(){
  if(!state.exposed||state.unloaded||!atDry()){notice('Lege die belichtete Lochkamera auf die Markierung am Trockenarbeitstisch.');return;}
  if(!state.unload(safe(),true)){notice('Tür schliessen, Rotlicht einschalten, Weisslicht ausschalten.');return;}
  hint='';lid.position.y=.235;lid.rotation.x=-Math.PI/2;makePaper();
 }
 engine.register(camera,{draggable:true,interactive:true,rotatable:false,compoundCollider:true,lift:.08,hoverHint:'Lochkamera · Rechtsklick: belichten / am Trockenarbeitstisch Papier entnehmen',
  onRightClick(){if(engine.held===camera){if(!state.exposed)takePhoto();else notice('Belichtet. Bringe die Kamera zum Trockenarbeitstisch.');}else if(state.exposed)unload();},
  onHeldPlace(){
   if(operateWhileCarrying(camera))return false;
   if(state.exposureStart!==null)return false;
   if(inside()&&aimedPoint(drySpot,.30)){camera.position.copy(drySpot);camera.rotation.set(0,0,0);camera.updateMatrixWorld(true);hint='';return true;}
  }
 });
 function paintPhoto(fraction){
  if(!paperContext||!negative||fraction===previousReveal||(Math.abs(fraction-previousReveal)<.004&&fraction!==1))return;
  previousReveal=fraction;const image=paperContext.createImageData(W,PH);
  for(let i=0,j=0;i<image.data.length;i+=4,j++){
   const v=Math.round(244+(negative[j]-244)*fraction);
   image.data[i]=image.data[i+1]=image.data[i+2]=v;image.data[i+3]=255;
  }
  paperContext.putImageData(image,0,0);paperTex.needsUpdate=true;
 }
 function update(dt){
  const now=performance.now();if(!doorOpen&&travel>.001&&nearDoor())doorOpen=true;
  const goal=doorOpen?1:0;travel+=Math.sign(goal-travel)*Math.min(Math.abs(goal-travel),dt*1.8);syncDoor();updateLights();
  if(state.exposureStart!==null){
   const elapsed=now-state.exposureStart;
   try{
    if(now>=nextSample&&elapsed<PHOTO_TIMES.exposure){captureSample();nextSample=now+250;}
    if(elapsed>=PHOTO_TIMES.exposure){
     negative=new Uint8ClampedArray(W*PH);for(let i=0;i<negative.length;i++)negative[i]=255-accum[i]/Math.max(1,samples);
     state.finishExposure(now);accum=null;sampleCanvas=null;shutter.position.x=0;hideTimer();engine.audio.play('confirm');
    }else progress('Belichtung',elapsed,PHOTO_TIMES.exposure);
   }catch{cancelExposure();}
  }
  if(state.bath){
   const elapsed=now-state.bath.start;paintPhoto(state.reveal(now));progress(PHOTO_BATHS[state.bath.index],elapsed,PHOTO_TIMES.bath);
   if(state.tick(now)){paintPhoto(state.reveal(now));hideTimer();hint='';engine.audio.play('confirm');}
  }
  if(state.done){
   if(!finishing){finishing=true;doorOpen=true;whiteOn=true;redOn=false;hideTimer();setTask('Foto entwickelt. Die Dunkelkammertür öffnet sich.');}
   return travel>=.999;
  }
  if(state.exposureStart!==null)setTask('Belichtung läuft – halte die Kamera ruhig.');
  else if(state.bath)setTask('Fotopapier im '+PHOTO_BATHS[state.bath.index]+' belassen.');
  else if(hint&&now<hintUntil)setTask(hint);
  else if(!state.exposed)setTask('Kleine Lochkamera vom Ausrüstungstisch nehmen. Richte den Blick auf das gewünschte Motiv und belichte mit Rechtsklick 3 Sekunden.');
  else if(!state.unloaded){
   if(!inside())setTask('Bringe die belichtete Lochkamera in die Dunkelkammer.');
   else if(doorOpen||travel>.001)setTask('Schliesse die Dunkelkammertür.');
   else if(!redOn)setTask('Schalte das Rotlicht ein.');
   else if(whiteOn)setTask('Schalte das Weisslicht aus.');
   else if(!atDry())setTask('Lege die Kamera auf die Markierung am Trockenarbeitstisch.');
   else setTask('Rechtsklick auf die abgelegte Kamera: belichtetes Fotopapier entnehmen.');
  }else if(!safe())setTask('Tür schliessen, Rotlicht ein, Weisslicht aus.');
  else setTask('Fotopapier aufnehmen und ins '+PHOTO_BATHS[state.completedBaths]+' legen (10 Sekunden).');
  return false;
 }
 return {update,isInside:inside,get whiteOn(){return whiteOn;},toggleWhite(){whiteOn=!whiteOn;updateLights();},darkInside:()=>inside()&&!doorOpen&&travel<.001,dispose(){timer.remove();accum=null;negative=null;sampleCanvas=null;}};
}
