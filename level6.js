// Level 6 – Begehbare Camera obscura. Alle Distanzen in Metern.
import {THREE,box,EYE} from './engine.js?v=5.83';
import {installWallVideo} from './wall-video.js?v=5.83';
export const INSTRUCTIONS='Erkunde die Camera obscura und beantworte ihr Quiz. Lade die Lochkamera, mische je 2 Liter der drei Fotobäder (Mengen in cl), belichte, entwickle und trockne dein Negativ. Stelle im hellen Labor ein Positiv her, hänge beide Bilder nebeneinander und löse das Abschlussquiz.';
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
 const frontMat=shell.clone();const face=new THREE.Mesh(frontGeo,frontMat);face.position.set(C.x,0,front);face.castShadow=face.receiveShadow=true;root.add(face);face.updateWorldMatrix(true,false);
 const frontBounds=new THREE.Box3().setFromObject(face);engine.furniture.push(frontBounds);engine.furnitureParts.push(frontBounds);
 const ring=new THREE.Mesh(new THREE.RingGeometry(C.aperture,.065,48),new THREE.MeshStandardMaterial({color:0x768087,metalness:.45,roughness:.6,side:THREE.DoubleSide}));ring.position.set(C.x,C.y,front-.022);root.add(ring);
 wall(th,H,rear-front,right,H/2,(front+rear)/2);decor(right-left+th,.12,rear-front+.15,C.x,H+.06,(front+rear)/2,shell);
 const doorMin=-2.00,doorMax=-.58,doorW=doorMax-doorMin,doorCenter=(doorMin+doorMax)/2;
 wall(th,H,doorMin-front,left,H/2,(doorMin+front)/2);
 wall(th,H,rear-doorMax,left,H/2,(rear+doorMax)/2);
 // Der Sturz liegt über Kopfhöhe: kein Bodenkollisionskörper.
 const lintel=decor(th,H-2.48,doorW,left,(H+2.48)/2,doorCenter,shell);lintel.updateWorldMatrix(true,false);engine.furnitureParts.push(new THREE.Box3().setFromObject(lintel));
 // Die Rückwand bleibt eine echte Kollisionswand. Für die Demonstration
 // können Rückwand und Bildschirm optisch durchscheinend werden.
 const rearMat=M(0x24292e,{roughness:.88});
 wall(right-left+th,H,th,C.x,H/2,rear+.075,rearMat);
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
 const loader=new THREE.TextureLoader(),textures=[];let projectionTexture=null,alive=true,photo=0,slideTime=0,open=false,travel=0,raysOn=false;const rayItems=[];
 function setPhoto(i){
  if(!textures.length)return;photo=(i+textures.length)%textures.length;
  const originalTexture=textures[photo];originalMat.map=originalTexture;
  projectionTexture?.dispose();projectionTexture=null;
  try{projectionTexture=pinholeProjectionTexture(originalTexture.image);}catch(error){console.warn('Camera obscura: Bildfilter:',error);}
  screenMat.map=projectionTexture||originalTexture;
  originalMat.needsUpdate=screenMat.needsUpdate=true;updatePhotoRays(originalTexture.image);slideTime=0;
 }
 function loadNext(n){if(!alive)return;let pending;pending=loader.load(photoURL(n),tex=>{if(!alive){tex.dispose();return;}tex.colorSpace=THREE.SRGBColorSpace;textures.push(tex);lab.addGalleryPhoto(tex.image);if(textures.length===1)setPhoto(0);loadNext(n+1);},undefined,()=>{pending?.dispose();});}
 // Der Ladevorgang beginnt nach dem Aufbau des Fotolabors.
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
  button('Frontwand transparent',x,2.15,-2.37,yaw,toggleFront);
 }
 let translucent=false;
 function toggleFront(){
  translucent=!translucent;frontMat.transparent=translucent;frontMat.opacity=translucent?.23:1;frontMat.depthWrite=!translucent;frontMat.needsUpdate=true;face.castShadow=!translucent;
 }
 const obscuraQuiz=quizSign(engine,root,V(left+.085,1.19,-2.92),'Camera obscura',CAMERA_QUIZ,{vertical:true,yaw:Math.PI/2});
 const lights=[engine.ambientLight,engine.mainLight,engine.fillLight],saved=lights.map(l=>l.intensity),ceiling=engine.ceilingLightMaterial.emissiveIntensity;let dim=false,bright=true;
 let raysSeen=false;const lab=buildPhotoLab(engine,()=>obscuraQuiz.solved&&raysSeen,inside);
 loadNext(1);
 const videos=[
  // Aussen an der Rückwand der begehbaren Camera obscura.
  {wallX:C.x,wallZ:rear+.22,wallYaw:0,switchUnder:true,videoSrc:'./assets/video6a.mp4',videoTitle:'CAMERA OBSCURA'},
  {wallX:.95,switchUnder:true,videoSrc:'./assets/video6b.mp4',videoTitle:'LOCHKAMERA'},
  // Aussen an der rechten Seitenwand der Dunkelkammer, zum Gang hin.
  {wallX:-1.65+DARKROOM_OFFSET.x+.15,wallZ:.025+DARKROOM_OFFSET.z,wallYaw:Math.PI/2,centerY:1.75,projectorY:2.70,switchSide:1,videoSrc:'./assets/video6c.mp4',videoTitle:'FOTOLABOR'}
 ].map(opts=>installWallVideo(engine,{compact:true,...opts}));
 const media={powerOff(){videos.forEach(v=>v.powerOff());},dispose(){videos.forEach(v=>v.dispose());if(engine.wallMedia===media)engine.wallMedia=null;}};engine.wallMedia=media;
 function apply(){lights.forEach((l,i)=>{l.intensity=dim?(i===0?.025:0):bright?saved[i]:saved[i]*[.28,.17,.18][i];});engine.ceilingLightMaterial.emissiveIntensity=dim?.08:bright?ceiling:.16;}
 function setDim(on){if(on===dim)return;dim=on;apply();}
 engine.roomLightMode={get bright(){return lab.isInside()?lab.whiteOn:bright;},toggle(){if(lab.isInside())lab.toggleWhite();else{bright=!bright;apply();}}};
 engine.setCleanup(()=>{alive=false;media.dispose();lab.dispose();bright=true;dim=false;apply();projectionTexture?.dispose();textures.forEach(t=>t.dispose());});
 engine.setUpdate(dt=>{
  const target=open?1:0;if(!open&&travel>.001&&nearDoor())open=true;
  const goal=open?1:target;travel=THREE.MathUtils.clamp(travel+Math.sign(goal-travel)*Math.min(Math.abs(goal-travel),dt*1.7),0,1);syncDoor();
  const closed=travel<.001&&!open;
  if(raysOn&&inside())raysSeen=true;obscuraQuiz.update(dt);const finishing=lab.update(dt);
  setDim(!finishing&&(inside()&&closed||lab.darkInside()));
  screenMat.color.setScalar(translucent?.82:closed?.66:.36);
  if(textures.length){slideTime+=dt;if(slideTime>=9)setPhoto(photo+1);}
  if(finishing){bright=true;dim=false;apply();engine.completeLevel();}
 });
}

// Die Lochblende erzeugt keine selektive Linsen-Unschärfe: ein gleichmässig
// weiches Bild über die gesamte Tiefe, mit deutlich dunkleren Bildrändern.
// Das Motiv ausserhalb der Kammer und seine Strahlen bleiben unverändert.
function pinholeProjectionTexture(image){
 const c=document.createElement('canvas');c.width=1200;c.height=800;const ctx=c.getContext('2d');
 ctx.drawImage(image,0,0,c.width,c.height);
 ctx.filter='blur(1.35px)';ctx.drawImage(image,0,0,c.width,c.height);ctx.filter='none';
 ctx.save();ctx.translate(c.width/2,c.height/2);ctx.scale(c.width/2,c.height/2);
 const vignette=ctx.createRadialGradient(0,0,0,0,0,Math.SQRT2);
 for(const [radius,opacity] of [[0,0],[.28,.015],[.52,.10],[.72,.34],[.88,.62],[1,.83]])vignette.addColorStop(radius,'rgba(0,0,0,'+opacity+')');
 ctx.fillStyle=vignette;ctx.fillRect(-1,-1,2,2);ctx.restore();
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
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

export const PHOTO_TIMES=Object.freeze({exposure:3000,bath:10000,reveal:8000,dry:10000,drain:2200,copy:4800});
export const PHOTO_BATHS=Object.freeze(['Entwickler','Stoppbad','Fixierer','Wässerung']);
export const PHOTO_SIZE=Object.freeze({width:.52,height:.39});
export const DARKROOM_OFFSET=Object.freeze({x:-.675,z:-5.375});
// Lichtdichte Papierentnahme, Belichtung, Entwicklung und Präsentation.
export class PhotoWorkflow{
 constructor(){this.issued=false;this.loaded=false;this.cameraClosed=true;this.lightReady=false;this.exposureStart=null;this.exposed=false;this.unloaded=false;this.bath=null;this.completedBaths=0;this.dryingStart=null;this.dried=false;this.hung=false;this.restored=false;this.copied=false;this.negativePinned=false;this.positivePinned=false;}
 issue(safe){if(!safe||this.issued)return false;this.issued=true;return true;}
 insert(safe){if(!safe||!this.issued||this.loaded)return false;this.loaded=true;this.cameraClosed=false;return true;}
 close(safe){if(!safe||!this.loaded||this.cameraClosed||this.exposed)return false;this.cameraClosed=true;return true;}
 whiteLight(on){if(on&&this.loaded&&this.cameraClosed&&!this.exposed)this.lightReady=true;}
 startExposure(now){if(!this.loaded||!this.cameraClosed||!this.lightReady||this.exposureStart!==null||this.exposed)return false;this.exposureStart=now;return true;}
 cancelExposure(){this.exposureStart=null;}
 finishExposure(now){if(this.exposureStart===null||now-this.exposureStart<PHOTO_TIMES.exposure)return false;this.exposureStart=null;this.exposed=true;return true;}
 unload(safe,onDryTable){if(!this.exposed||this.unloaded||!safe||!onDryTable)return false;this.unloaded=true;this.cameraClosed=false;return true;}
 immerse(index,now,safe){if(!this.unloaded||this.bath||index!==this.completedBaths||index>=PHOTO_BATHS.length||!safe)return false;this.bath={index,start:now};return true;}
 reveal(now){if(this.completedBaths>0)return 1;if(this.bath?.index!==0)return 0;return Math.max(0,Math.min(1,(now-this.bath.start)/PHOTO_TIMES.reveal));}
 tick(now){if(!this.bath||now-this.bath.start<PHOTO_TIMES.bath)return false;this.completedBaths++;this.bath=null;return true;}
 get washed(){return this.completedBaths===PHOTO_BATHS.length;}
 startDry(now,safe){if(!this.washed||!safe||this.dryingStart!==null||this.dried)return false;this.dryingStart=now;return true;}
 tickDry(now){if(this.dryingStart===null||now-this.dryingStart<PHOTO_TIMES.dry)return false;this.dryingStart=null;this.dried=true;return true;}
 hang(safe){if(!this.dried||!safe||this.hung)return false;this.hung=true;return true;}
 restore(white,red){if(this.hung&&white&&!red)this.restored=true;}
 get done(){return this.restored&&this.copied&&this.negativePinned&&this.positivePinned;}
}
function buildPhotoLab(engine,obscuraSolved=()=>true,obscuraInside=()=>false){
 const state=new PhotoWorkflow(),root=new THREE.Group();root.name='Fotolabor und Dunkelkammer';engine.add(root,{solid:false});
 const steel=M(0x4f5960,{metalness:.38}),dark=M(0x20272a),offwhite=M(0xd6d2c6),walls=M(0x2d3337,{roughness:.95});
 const {x:DX,z:DZ}=DARKROOM_OFFSET,P=(x,y,z)=>V(x+DX,y,z+DZ);
 // Die äusseren Kabinenwände schliessen direkt an die beiden Laborwände an.
 const L=-7.65+DX,R=-1.65+DX,N=-2.95+DZ,S=3.0+DZ,H=2.85,doorL=-3.8+DX,doorR=-2.25+DX,doorW=doorR-doorL,doorX=(doorL+doorR)/2;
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
 let doorOpen=false,travel=0,whiteOn=false,redOn=false,finishing=false;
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
 for(const side of [-1,1])switchButton('Tür',-1.95+DX,1.40,S+side*.105,side===1?0:Math.PI,toggleDoor);
 label('DUNKELKAMMER',1.65,.20,doorX,2.57,S+.071);
 const redButton=switchButton('Rotlicht',R-.105,1.58,2.08+DZ,-Math.PI/2,()=>{redOn=!redOn;});
 const whiteButton=switchButton('Weisslicht',R-.105,1.31,2.08+DZ,-Math.PI/2,toggleWhite);
 function toggleWhite(){whiteOn=!whiteOn;state.whiteLight(whiteOn);updateLights();}
 const whiteLights=[],redLights=[],lamps=[];
 for(const z of [-1.20,1.35]){
  // Lokale Lichtquellen beidseits der Kabine. Die globalen Raumlichter
  // werden beim Betreten der geschlossenen Kabine unabhängig gedämpft.
  const white=new THREE.PointLight(0xfff7e6,0,7,2),red=new THREE.PointLight(0xff1b0b,0,7,2);
  white.position.set(-4.70+DX,2.62,z+DZ);red.position.copy(white.position);root.add(white,red);whiteLights.push(white);redLights.push(red);
  const led=M(0xffffff,{emissive:0xffffff,emissiveIntensity:0});
  geom(.75,.075,.22,-4.70+DX,2.72,z+DZ,led);lamps.push(led);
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
 desk(-6.30+DX,1.23+DZ,2.20,1.30);
 label('Trockenarbeit',1.40,.10,-6.30+DX,.804,1.82+DZ,-Math.PI/2);
 const drySpot=P(-6.64,.80,1.11),paperSpot=P(-5.92,.80,1.60),boxSpot=P(-5.92,.80,.95);
 let pad=new THREE.Mesh(new THREE.RingGeometry(.34,.352,48),new THREE.MeshBasicMaterial({color:0x75828b,side:THREE.DoubleSide}));pad.rotation.x=-Math.PI/2;pad.position.set(drySpot.x,.804,drySpot.z);pad.raycast=()=>{};root.add(pad);
 desk(-4.65+DX,-2.18+DZ,5.45,1.13);label('Nassarbeit',1.22,.105,-4.65+DX,.804,-1.685+DZ,-Math.PI/2);
 const trays=[],trayDefs=[
  {x:-6.70,w:.92,d:.70,c:0xe9e8df,water:0xbed1c2},
  {x:-5.53,w:.92,d:.70,c:0xb63129,water:0xd8d2c4},
  {x:-4.36,w:.92,d:.70,c:0x25292c,water:0xced3cc},
  {x:-2.88,w:1.36,d:.76,c:0x657a82,water:0xa4d4e3}
 ];
 for(let i=0;i<4;i++){
  const d=trayDefs[i],g=new THREE.Group();g.name=PHOTO_BATHS[i];g.position.set(d.x+DX,.8,-2.24+DZ);root.add(g);
  const m=M(d.c,{roughness:.5}),t=.045,h=.115;
  g.add(box(d.w,.035,d.d,m,0,.0175,0));
  for(const a of [-1,1])g.add(box(t,h,d.d,m,a*(d.w-t)/2,h/2,0),box(d.w-2*t,h,t,m,0,h/2,a*(d.d-t)/2));
  const fluid=new THREE.Mesh(new THREE.PlaneGeometry(d.w-2*t,d.d-2*t),new THREE.MeshPhysicalMaterial({color:d.water,transparent:true,opacity:.19,roughness:.20,depthWrite:false,side:THREE.DoubleSide}));fluid.rotation.x=-Math.PI/2;fluid.position.y=.071;fluid.raycast=()=>{};g.add(fluid);
  const trayLabel=label(PHOTO_BATHS[i],d.w-.05,.092,d.x+DX,.804,-1.77+DZ,-Math.PI/2);
  trayLabel.raycast=()=>{};engine.register(g,{interactive:true,solid:false,hoverHint:PHOTO_BATHS[i]+' · Fotopapier hineinlegen'});trays.push({g,p:P(d.x,.8+.058,-2.24),w:d.w,d:d.d,fluid});
 }
 // Trockengestell und separater Aufhängeplatz an der Wand.
 const dryRackSpot=P(-2.67,.8,-.04);
 desk(dryRackSpot.x,dryRackSpot.z,1.38,1.13);
 const rack=new THREE.Group();rack.name='Trockengestell';rack.position.copy(dryRackSpot);root.add(rack);
 rack.add(box(.75,.025,.58,steel,0,.0125,0));
 for(let i=-4;i<=4;i++)rack.add(box(.69,.026,.023,steel,0,.058,i*.058));
 for(const a of [-1,1])rack.add(box(.025,.055,.58,steel,a*.365,.038,0));
 label('Trocknen · 10 s',.90,.105,dryRackSpot.x,.804,dryRackSpot.z+.49,-Math.PI/2);
 engine.register(rack,{interactive:true,solid:false,hoverHint:'Trockengestell · Foto ablegen'});
 const hanger=new THREE.Group();hanger.name='Foto-Aufhängung';hanger.position.set(R-.12,1.57,-1.02+DZ);hanger.rotation.y=-Math.PI/2;root.add(hanger);
 hanger.add(box(.78,.63,.035,dark),box(.70,.55,.012,M(0x676f73),0,0,.023),box(.29,.045,.048,steel,0,.207,.063));
 engine.register(hanger,{interactive:true,solid:false,hoverHint:'Aufhängung · trockenes Foto befestigen'});
 const hangSpot=V(R-.185,1.57,-1.02+DZ);

 // Chemielabor ausserhalb der Dunkelkammer, mit echter Portionierung.
 const chemistry=buildMixLab(engine,root,desk,label);
 const gallery=buildGallery(root);
 const output=buildCopyStation(engine,root,desk,label);
 const board=buildComparisonBoard(engine,root,label);
 const finalQuiz=quizSign(engine,root,V(-8.235,1.15,5.68),'Fotolabor',PHOTO_QUIZ,{vertical:true,yaw:Math.PI/2,enabled:()=>state.done});
 let drain=null,copyAnim=null,positive=null,positiveMounted=false,positiveGeometry=null,positiveRest=null;const looseDrops=new Map();
 const droplets=Array.from({length:20},()=>{const m=new THREE.Mesh(new THREE.SphereGeometry(.009,10,8),new THREE.MeshPhysicalMaterial({color:0xb2e2ed,roughness:.07,transparent:true,opacity:.80,metalness:.12}));m.visible=false;m.raycast=()=>{};root.add(m);return m;});
 // Lichtdichte Vorratsbox mit beweglichem Deckel. Eine einzelne Papierbahn
 // wird aus der offenen Box herausgeführt, dann schliesst die Vorratsbox wieder.
 const stock=new THREE.Group();stock.name='Fotopapierbox';stock.position.copy(boxSpot);root.add(stock);
 const stockMat=M(0x31393e),stockLidMat=M(0x505b60),SW=.63,SD=.51,SH=.105,ST=.015;
 stock.add(box(SW,ST,SD,stockMat,0,ST/2,0));
 for(const a of [-1,1])stock.add(box(ST,SH,SD,stockMat,a*(SW-ST)/2,SH/2,0),box(SW-2*ST,SH,ST,stockMat,0,SH/2,a*(SD-ST)/2));
 const stockHinge=new THREE.Group();stockHinge.position.set(0,SH,-SD/2);stock.add(stockHinge);
 stockHinge.add(box(SW+.02,.019,SD+.02,stockLidMat,0,.009,SD/2));
 label('Fotopapier',.57,.11,boxSpot.x,.804,boxSpot.z-.23,-Math.PI/2);
 let stockAngle=0,stockGoal=0;
 engine.register(stock,{interactive:true,solid:false,hoverHint:'Fotopapierbox · Papier entnehmen',onClick:issuePaper});
 // Hohle, vergrösserte Lochkamera. Das 52 × 39 cm grosse Papier passt
 // wirklich senkrecht an ihre Rückwand und wird vom Gehäuse verdeckt.
 const camera=new THREE.Group();camera.name='Kleine Lochkamera';camera.position.set(-.18,.80,4.68);root.add(camera);
 const cameraBody=M(0x242b30,{roughness:.9}),capMat=M(0x4f5b61),CW=.62,CH=.46,CD=.50,CT=.018;
 camera.add(box(CW,CT,CD,cameraBody,0,CT/2,0),box(CW,CT,CD,cameraBody,0,CH-CT/2,0));
 for(const a of [-1,1])camera.add(box(CT,CH-2*CT,CD,cameraBody,a*(CW-CT)/2,CH/2,0));
 camera.add(box(CW-2*CT,CH-2*CT,CT,cameraBody,0,CH/2,-CD/2+CT/2));
 const aperture=new THREE.Mesh(new THREE.RingGeometry(.007,.032,32),new THREE.MeshStandardMaterial({color:0x949b9b,metalness:.52,roughness:.48,side:THREE.DoubleSide}));aperture.position.set(0,CH/2,-CD/2-.002);aperture.rotation.y=Math.PI;camera.add(aperture);
 const pin=new THREE.Mesh(new THREE.CircleGeometry(.007,20),new THREE.MeshBasicMaterial({color:0x030303,side:THREE.DoubleSide}));pin.position.set(0,CH/2,-CD/2-.003);camera.add(pin);
 const shutter=box(.068,.068,.013,capMat,0,CH/2,-CD/2-.01);camera.add(shutter);
 const lid=new THREE.Group();lid.position.set(0,CH,CD/2);camera.add(lid);lid.add(box(CW,CH,.018,capMat,0,-CH/2,0),box(.14,.025,.035,steel,0,-CH+.045,.018));
 let lidAngle=0,lidGoal=0,cameraOffset=0;
 const openLid=()=>{lidGoal=-Math.PI/2;state.cameraClosed=false;},closeLid=()=>{lidGoal=0;};
 const lidShut=()=>Math.abs(lidAngle)<.005&&lidGoal===0;
 const lidOpened=()=>Math.abs(lidAngle+Math.PI/2)<.005;
 // Timerbalken ohne Dialog oder Bestätigung.
 const timer=document.createElement('div');timer.setAttribute('role','progressbar');timer.setAttribute('aria-valuemin','0');timer.setAttribute('aria-valuemax','100');
 Object.assign(timer.style,{position:'fixed',left:'50%',bottom:'82px',transform:'translateX(-50%)',width:'min(430px, calc(100% - 36px))',padding:'12px 15px',background:'#101e27ef',border:'1px solid #87b2b9',borderRadius:'8px',color:'#f2f4f3',font:'600 15px system-ui',textAlign:'center',zIndex:'6',pointerEvents:'none',display:'none'});
 const timerText=document.createElement('div'),track=document.createElement('div'),fill=document.createElement('div');
 Object.assign(track.style,{height:'9px',background:'#38505a',borderRadius:'4px',marginTop:'8px',overflow:'hidden'});
 Object.assign(fill.style,{background:'#87dec3',height:'100%',width:'0%'});track.append(fill);timer.append(timerText,track);document.body.append(timer);
 function progress(name,elapsed,total){const fraction=Math.max(0,Math.min(1,elapsed/total));timer.style.display='block';timerText.textContent=name+' · '+(Math.min(total,elapsed)/1000).toFixed(1).replace('.',',')+' / '+total/1000+' s';fill.style.width=(fraction*100)+'%';timer.setAttribute('aria-valuenow',String(Math.round(fraction*100)));}
 function hideTimer(){timer.style.display='none';}
 let sampleCanvas=null,accum=null,samples=0,nextSample=0,negative=null,paper=null,paperMounted=false,paperTex=null,paperContext=null,previousReveal=-1,task='',hint='',hintUntil=0,anim=null,paperGeo=null,paperRest=null;
 const W=640,PH=480;
 function notice(text){hint=text;hintUntil=performance.now()+2200;}
 function setTask(text){if(task===text)return;task=text;engine.setTask('lab',text);}
 function captureSample(){
  const old=camera.visible,helper=engine.selectionBox,helperOld=helper?.visible;
  try{
   camera.visible=false;if(helper)helper.visible=false;
   const view=engine.camera.clone();
   // Der Blick folgt der geschwenkten Lochkamera; der Ausschnitt bleibt die Spielerperspektive.
   view.rotation.y+=cameraOffset;view.updateMatrixWorld(true);engine.renderer.render(engine.scene,view);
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
  if(!state.loaded||!state.cameraClosed||!state.lightReady||!lidShut()){notice('Zuerst Fotopapier laden, Kamera schliessen und Weisslicht einschalten.');return;}
  hint='';const now=performance.now();if(!state.startExposure(now))return;
  sampleCanvas=document.createElement('canvas');sampleCanvas.width=W;sampleCanvas.height=PH;accum=new Float32Array(W*PH);samples=0;nextSample=now;
  shutter.position.x=.09;
  try{captureSample();nextSample=now+250;progress('Belichtung',0,PHOTO_TIMES.exposure);}catch{cancelExposure();}
 }
 function aimedWithoutHeld(obj){const old=obj.visible;obj.visible=false;try{return engine.pick();}finally{obj.visible=old;}}
 function operateWhileCarrying(obj){const target=aimedWithoutHeld(obj),action=controls.get(target);if(!action)return false;action();return true;}
 function aimedPoint(p,r){engine.setRay();const ray=engine.ray.ray,t=p.clone().sub(ray.origin).dot(ray.direction);return t>0&&t<=engine.interactionReach&&ray.at(t,V(0,0,0)).distanceTo(p)<r;}
 function atDry(){return Math.hypot(camera.position.x-drySpot.x,camera.position.z-drySpot.z)<.32&&Math.abs(camera.position.y-.80)<.05&&engine.held!==camera;}
 // Die Papierfläche besteht aus vielen verbundenen Dreiecken, nicht aus einem
 // starren Quader. Beim Schieben und Tragen biegt sie sich sichtbar, im Bad
 // liegt sie flach. Die Rückseite bleibt auch beim Wenden unbedruckt.
 function flexPaper(now,amount,geo=paperGeo,rest=paperRest){
  if(!geo)return;
  const attr=geo.getAttribute('position'),t=now*.004;
  for(let i=0;i<attr.count;i++){
   const x=rest[i*3],z=rest[i*3+2],u=x/(PHOTO_SIZE.width/2),v=z/(PHOTO_SIZE.height/2);
   const bend=amount*(.58*v*v+.12*u*u+.20*Math.sin(t+u*1.6+v*2.1)*(.7+.3*Math.abs(v)));
   attr.setXYZ(i,x,.004+bend,z);
  }
  attr.needsUpdate=true;geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
 }
 // Dünnes flexibles Papier darf nicht unter dem Tisch, in der Box oder
 // in einem anderen Gerät landen. Freies Ablegen bleibt möglich; der
 // Belichtungs-/Badzustand wird niemals verändert.
 function setLooseMounted(obj,on){if(obj===paper)paperMounted=on;else if(obj===positive)positiveMounted=on;}
 function safeLooseLanding(obj,from){
  const player=engine.camera.position,tables=engine.tableSurfaces(),limits=engine.roomLimits(),padX=PHOTO_SIZE.width/2+.025,padZ=PHOTO_SIZE.height/2+.025;
  const inCabin=(x,z)=>x>L+.07&&x<R-.07&&z>N+.07&&z<S-.07;
  const cabin=inCabin(player.x,player.z);
  const objects=[];for(const other of new Set([...engine.objects.keys(),...engine.solids])){
   if(other===obj||engine.related(obj,other)||!other.visible)continue;
   const b=engine.bounds(other);if(!b.isEmpty()&&b.max.y-b.min.y>.012)objects.push(b);
  }
  const horizontal=(b,x,z)=>x+padX>b.min.x&&x-padX<b.max.x&&z+padZ>b.min.z&&z-padZ<b.max.z;
  function at(x,z){
   if(x-padX<limits.min.x||x+padX>limits.max.x||z-padZ<limits.min.z||z+padZ>limits.max.z||inCabin(x,z)!==cabin)return null;
   const touching=tables.filter(t=>horizontal(t,x,z)),table=touching.find(t=>x-padX>=t.min.x&&x+padX<=t.max.x&&z-padZ>=t.min.z&&z+padZ<=t.max.z);
   if(touching.length&&!table)return null;
   const y=table?table.max.y+.014:.014;
   if(!table&&engine.furniture.some(b=>horizontal(b,x,z)))return null;
   const slab=new THREE.Box3(V(x-padX,y-.006,z-padZ),V(x+padX,y+.065,z+padZ));
   if([...engine.furnitureParts,...objects].some(b=>engine.overlaps(slab,b)))return null;
   // Kein Blatt in einer Wandecke, durch die es selbst beim Annähern
   // nicht erreichbar wäre. Auf dem Tisch müssen die Seiten frei sein.
   if(!table){
    const walkable=[[.43,0],[-.43,0],[0,.43],[0,-.43]].some(([dx,dz])=>{
     const px=x+dx,pz=z+dz;if(inCabin(px,pz)!==cabin||px<limits.min.x+.23||px>limits.max.x-.23||pz<limits.min.z+.23||pz>limits.max.z-.23)return false;
     return !engine.furniture.some(b=>Math.hypot(px-Math.max(b.min.x,Math.min(px,b.max.x)),pz-Math.max(b.min.z,Math.min(pz,b.max.z)))<.23);
    });if(!walkable)return null;
   }
   return V(x,y,z);
  }
  // Zuerst möglichst genau unter dem getragenen Blatt. Dann eine nahe
  // freie Stelle, und erst zuletzt ein bekanntes sicheres Ablagefeld.
  for(const center of [from,player])for(const radius of [0,.11,.22,.35,.49,.66,.84]){
   for(let k=0;k<(radius?16:1);k++){
    const a=k*Math.PI/8,x=center.x+radius*Math.cos(a),z=center.z+radius*Math.sin(a);
    const target=at(x,z);if(target&&Math.hypot(x-player.x,z-player.z)<1.8)return target;
   }
  }
  if(cabin){
   const preferred=at(paperSpot.x,paperSpot.z);if(preferred)return preferred;
   // Ist der Trockenarbeitsplatz besetzt, eine andere wirklich freie
   // Stelle in der Kabine suchen; insbesondere niemals in die Kamera.
   let best=null,bestDistance=Infinity;
   for(let x=L+.32;x<R-.32;x+=.23)for(let z=N+.29;z<S-.29;z+=.23){
    const distance=Math.hypot(x-player.x,z-player.z);if(distance>=bestDistance)continue;
    const target=at(x,z);if(target){best=target;bestDistance=distance;}
   }
   if(best)return best;
   return V(paperSpot.x,.83,paperSpot.z);
  }
  // Im restlichen Labor auf einer erreichbaren Bodenfläche oder am
  // Kopierplatz ablegen; keine neue Kopie des Bilds erzeugen.
  for(const radius of [1.05,1.30,1.55,1.8,2.1])for(let k=0;k<20;k++){
   const a=k*Math.PI/10,target=at(player.x+radius*Math.cos(a),player.z+radius*Math.sin(a));if(target)return target;
  }
  return output.feedEnd.clone().add(V(0,.025,0));
 }
 function releaseLoose(obj){
  if(!obj)return false;root.attach(obj);obj.visible=true;
  const from=obj.position.clone(),target=safeLooseLanding(obj,from);obj.rotation.set(0,0,0,'XYZ');
  engine.falling.delete(obj);setLooseMounted(obj,true);
  if(![from.x,from.y,from.z].every(Number.isFinite)||from.distanceTo(target)>1.6||target.y>from.y+.10){
   obj.position.copy(target);obj.updateMatrixWorld(true);looseDrops.delete(obj);return true;
  }
  looseDrops.set(obj,{from,target,start:performance.now(),duration:Math.max(220,Math.min(650,Math.sqrt(2*Math.max(.02,from.y-target.y)/9.81)*1000+120))});return true;
 }
 function updateLooseDrops(now){
  for(const [obj,a] of looseDrops){
   const t=Math.min(1,(now-a.start)/a.duration),slide=t*t*(3-2*t);
   obj.position.copy(a.from).lerp(a.target,slide);obj.position.y=a.from.y+(a.target.y-a.from.y)*t*t;
   obj.updateMatrixWorld(true);if(t>=1){obj.position.copy(a.target);obj.updateMatrixWorld(true);looseDrops.delete(obj);}
  }
  // Pointer-Lock-Verlust oder ein alter Schwerkraftzustand darf das
  // einzige Foto nicht unerreichbar machen.
  if(paper&&!paperMounted&&engine.held!==paper&&!anim&&!drain&&!state.bath&&!(state.loaded&&!state.unloaded))releaseLoose(paper);
  if(positive&&!positiveMounted&&engine.held!==positive&&!copyAnim)releaseLoose(positive);
 }
 function makePaper(){
  paper=new THREE.Group();paper.name='Fotopapier';root.add(paper);
  const c=document.createElement('canvas');c.width=W;c.height=PH;paperContext=c.getContext('2d',{willReadFrequently:true});paperContext.fillStyle='#f4f0e4';paperContext.fillRect(0,0,W,PH);paperTex=new THREE.CanvasTexture(c);paperTex.colorSpace=THREE.SRGBColorSpace;
  paperGeo=new THREE.PlaneGeometry(PHOTO_SIZE.width,PHOTO_SIZE.height,24,18);paperGeo.rotateX(-Math.PI/2);paperRest=new Float32Array(paperGeo.getAttribute('position').array);
  const face=new THREE.Mesh(paperGeo,new THREE.MeshStandardMaterial({map:paperTex,roughness:.82,side:THREE.FrontSide}));
  const back=new THREE.Mesh(paperGeo,new THREE.MeshStandardMaterial({color:0xe4dfd2,roughness:.88,side:THREE.BackSide}));paper.add(face,back);
  face.castShadow=back.castShadow=true;face.receiveShadow=back.receiveShadow=true;flexPaper(performance.now(),.001);
  engine.register(paper,{draggable:true,surface:'both',solid:false,lift:.12,hoverHint:'Fotopapier aufnehmen / ablegen',
   isMounted:()=>paperMounted,onCarryLost:()=>releaseLoose(paper),
   onGrab(){
    if(looseDrops.has(paper))return false;
    if(drain){notice('Lasse das Fotopapier über dem Bad abtropfen.');return false;}if(copyAnim){notice('Warte, bis das Positiv ausgegeben wurde.');return false;}if(anim||state.loaded&&!state.unloaded){notice('Warte, bis das Papier aus der Box entnommen ist.');return false;}
    if(state.bath){notice('Das Papier bleibt 10 Sekunden im Bad.');return false;}
    if(state.dryingStart!==null){notice('Das Foto trocknet noch.');return false;}
    if(state.hung&&!state.restored){state.hung=false;}
    if(state.negativePinned)state.negativePinned=false;
    paper.rotation.set(0,0,0,'XYZ');
    paperMounted=false;hint='';return true;
   },
   onHeldPlace(){
    if(operateWhileCarrying(paper))return false;
    const target=aimedWithoutHeld(paper);
    if(!state.loaded&&target===camera){
     if(!atDry()||!safe()||!state.insert(true)){notice('Kamera am Trockenarbeitstisch ablegen und unter Rotlicht laden.');return false;}
     camera.rotation.set(0,0,0);camera.updateMatrixWorld(true);openLid();paperMounted=true;hint='';animatePaper('insert',paper.position.clone(),cameraPoint(.34),cameraPoint(CD/2-.045),paper.rotation.x,-Math.PI/2,1250,400);return true;
    }
    if(target===output.machine){
     if(!state.restored||inside()){notice('Entwickle, trockne und hänge das Negativ zuerst in der Dunkelkammer auf.');return false;}
     if(state.copied){notice('Das Positiv ist bereits hergestellt. Hänge beide Fotos nebeneinander auf.');return false;}
     placePaper(output.input);copyAnim={start:performance.now()};hint='';return true;
    }
    if(target===board.neg){
     if(!state.restored||!state.copied){notice('Stelle zuerst das Positiv am Kopiergerät her.');return false;}
     pinPaper(paper,board.negSpot);state.negativePinned=true;paperMounted=true;hint='';return true;
    }
    if(target===rack){
     if(!state.startDry(performance.now(),safe())){notice(!state.washed?'Zuerst alle vier Bäder abschliessen.':state.dried?'Das Foto ist bereits trocken.':'Schliesse die Tür und arbeite unter Rotlicht.');return false;}
     placePaper(V(dryRackSpot.x,.8+.071,dryRackSpot.z));hint='';return true;
    }
    if(target===hanger){
     if(!state.hang(safe())){notice(state.dried?'Das Foto unter Rotlicht aufhängen.':'Lasse das Foto zuerst 10 Sekunden auf dem Trockengestell trocknen.');return false;}
     paper.position.copy(hangSpot);paper.rotation.set(Math.PI/2,-Math.PI/2,0,'YXZ');paper.updateMatrixWorld(true);paperMounted=true;hint='';engine.audio.play('confirm');return true;
    }
    const i=trays.findIndex(t=>t.g===target);
    if(i<0)return releaseLoose(paper);
    if(i<3&&!chemistry.stations[i].ready){notice('Mische zuerst das '+PHOTO_BATHS[i]+'-Bad im Chemielabor.');return false;}
    if(!state.immerse(i,performance.now(),safe())){notice(!safe()?'Tür schliessen, Rotlicht ein und Weisslicht aus.':state.washed?'Das Foto auf das Trockengestell legen.':!state.unloaded?'Zuerst die Kamera laden, belichten und entladen.':'Als Nächstes: '+PHOTO_BATHS[state.completedBaths]+'.');return false;}
    hint='';placePaper(trays[i].p);engine.audio.play('drop');return true;
   }
  });
 }
 function placePaper(p){paper.position.copy(p);paper.rotation.set(0,0,0,'XYZ');paper.updateMatrixWorld(true);paperMounted=true;}
 function cameraPoint(z){return V(camera.position.x,camera.position.y+CH/2,camera.position.z+z);}
 function animatePaper(kind,from,mid,to,rx0,rx1,duration,delay=0){
  anim={kind,from,mid,to,rx0,rx1,start:performance.now()+delay,duration};paperMounted=true;paper.visible=true;
  paper.position.copy(from);paper.rotation.set(rx0,0,0,'XYZ');
 }
 function updateAnimation(now){
  if(!anim)return;
  const a=anim;
  // Papier erst bewegen, wenn der Deckel auch sichtbar geöffnet ist.
  if((a.kind==='issue'&&Math.abs(stockAngle-stockGoal)>.01)||(a.kind!=='issue'&&!lidOpened())){
   a.start=Math.max(a.start,now+40);return;
  }
  const t=Math.max(0,Math.min(1,(now-a.start)/a.duration)),u=t<.54?t/.54:(t-.54)/.46;
  const smooth=u*u*(3-2*u),p=(t<.54?a.from:a.mid).clone().lerp(t<.54?a.mid:a.to,smooth);
  paper.position.copy(p);
  let k=a.kind==='insert'?Math.min(1,t/.54):a.kind==='extract'?Math.max(0,(t-.38)/.62):t;
  k=k*k*(3-2*k);paper.rotation.set(a.rx0+(a.rx1-a.rx0)*k,0,0,'XYZ');
  paper.updateMatrixWorld(true);
  if(t<1)return;
  anim=null;
  if(a.kind==='insert'){
   // Das eingelegte Blatt bewegt sich anschliessend mit der Kamera.
   camera.attach(paper);paper.position.set(0,CH/2,CD/2-.045);paper.rotation.set(-Math.PI/2,0,0,'XYZ');paper.updateMatrixWorld(true);
  }else{
   placePaper(a.to);if(a.kind==='issue')stockGoal=0;
  }
  engine.audio.play('confirm');
 }
 function issuePaper(){
  if(!safe()||!atDry()){notice('Kamera ablegen, Tür schliessen, Rotlicht ein und Weisslicht aus.');return;}
  if(!state.issue(true))return;
  hint='';makePaper();stockGoal=-Math.PI*.46;
  const from=V(boxSpot.x,boxSpot.y+.040,boxSpot.z),mid=V(boxSpot.x,boxSpot.y+.19,boxSpot.z+.36);
  animatePaper('issue',from,mid,paperSpot,0,0,1250,450);
 }
 function unload(){
  if(!chemistry.ready){notice('Mische zuerst alle drei Fotobäder im Chemielabor.');return;}
  if(anim||!state.exposed||state.unloaded||!atDry()){notice('Lege die belichtete Lochkamera auf die Markierung am Trockenarbeitstisch.');return;}
  if(!state.unload(safe(),true)){notice('Tür schliessen, Rotlicht einschalten, Weisslicht ausschalten.');return;}
  hint='';camera.rotation.set(0,0,0);camera.updateMatrixWorld(true);openLid();root.attach(paper);paper.name='Belichtetes Fotopapier';
  animatePaper('extract',cameraPoint(CD/2-.045),cameraPoint(CD/2+.27),paperSpot,-Math.PI/2,0,1350,450);
 }
 engine.register(camera,{draggable:true,interactive:true,rotatable:true,rotationStep:15,rotationKeys:['Q','E'],compoundCollider:true,lift:.08,hoverHint:'Lochkamera · Q/E schwenken · Rechtsklick belichten / öffnen / schliessen',
  onTurnCommand(mode){if(!['Q','E'].includes(mode)||anim||state.exposureStart!==null)return false;const d=(mode==='Q'?1:-1)*Math.PI/12;if(engine.held===camera){cameraOffset+=d;camera.rotation.y=engine.yaw+cameraOffset;}else if(!state.loaded||state.cameraClosed){camera.rotation.y+=d;}else return false;camera.updateMatrixWorld(true);return true;},
  onMove(){camera.rotation.y=engine.yaw+cameraOffset;camera.updateMatrixWorld(true);},
  onGrab(){if(anim){notice('Warte, bis das Papier eingelegt oder entnommen ist.');return false;}if(!state.unloaded&&(!state.cameraClosed||!lidShut())){notice('Schliesse zuerst die Kamera.');return false;}cameraOffset=0;return true;},
  onRightClick(){
   if(engine.held===camera){if(!state.exposed)takePhoto();else notice('Belichtet. Bringe die Kamera zum Trockenarbeitstisch.');return;}
   if(state.exposed&&!state.unloaded){unload();return;}
   if(!atDry()||!safe()||anim){notice('Dunkelkammer: Kamera am Trockenarbeitstisch unter Rotlicht öffnen.');return;}
   if(state.loaded&&!state.cameraClosed&&!state.exposed){if(state.close(true)){closeLid();hint='';}return;}
   if(!state.loaded&&!state.exposed){if(lidGoal===0)openLid();else{closeLid();state.cameraClosed=true;}}
  },
  onHeldPlace(){
   if(operateWhileCarrying(camera))return false;
   if(state.exposureStart!==null)return false;
   if(inside()&&aimedPoint(drySpot,.36)){camera.position.copy(drySpot);camera.rotation.set(0,0,0);camera.updateMatrixWorld(true);hint='';return true;}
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
 function pinPaper(obj,p){obj.position.copy(p);obj.rotation.set(Math.PI/2,Math.PI/2,0,'YXZ');obj.updateMatrixWorld(true);}
 function startDrain(i,now){const t=trays[i];drain={start:now,tray:t,from:paper.position.clone(),end:V(t.p.x,t.p.y+.32,t.p.z)};paperMounted=true;}
 function updateDrain(now){
  if(!drain)return;
  const elapsed=now-drain.start,f=Math.min(1,elapsed/500),smooth=f*f*(3-2*f);
  paper.position.copy(drain.from).lerp(drain.end,smooth);
  // Zwei Achsen neigen: das Wasser läuft zur tiefsten Ecke.
  paper.rotation.set(.58*smooth,0,.28*smooth,'XYZ');paper.updateMatrixWorld(true);
  const corner=paper.localToWorld(V(-PHOTO_SIZE.width/2,0,PHOTO_SIZE.height/2)),floor=drain.tray.p.y+.014;
  droplets.forEach((d,i)=>{const age=elapsed-490-i*65;const flight=Math.sqrt(Math.max(0,2*(corner.y-floor)/9.81))*1000;
   d.visible=age>=0&&age<flight; if(d.visible)d.position.set(corner.x,corner.y-4.905*(age/1000)**2,corner.z);
  });
  if(elapsed>=PHOTO_TIMES.drain){droplets.forEach(d=>d.visible=false);drain=null;hideTimer();engine.audio.play('confirm');}
  else progress('Abtropfen',elapsed,PHOTO_TIMES.drain);
 }
 function makePositive(){
  const c=document.createElement('canvas');c.width=W;c.height=PH;const ctx=c.getContext('2d'),im=ctx.createImageData(W,PH);
  // Schwarzweiss-Negativ wird durch Tonwertumkehr zum Schwarzweiss-Positiv.
  for(let i=0,j=0;i<im.data.length;i+=4,j++){const v=255-negative[j];im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255;}
  ctx.putImageData(im,0,0);const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
  positive=new THREE.Group();positive.name='Positiv';positiveGeometry=new THREE.PlaneGeometry(PHOTO_SIZE.width,PHOTO_SIZE.height,24,18);positiveGeometry.rotateX(-Math.PI/2);
  positiveRest=new Float32Array(positiveGeometry.getAttribute('position').array);
  positive.add(new THREE.Mesh(positiveGeometry,new THREE.MeshStandardMaterial({map:tex,side:THREE.FrontSide,roughness:.82})),new THREE.Mesh(positiveGeometry,new THREE.MeshStandardMaterial({color:0xe4dfd2,side:THREE.BackSide})));
  root.add(positive);positive.position.copy(output.feedStart);positiveMounted=true;
  engine.register(positive,{draggable:true,solid:false,lift:.12,surface:'both',hoverHint:'Positiv aufnehmen / aufhängen',isMounted:()=>positiveMounted,
   onCarryLost:()=>releaseLoose(positive),
   onGrab(){if(copyAnim||looseDrops.has(positive))return false;positiveMounted=false;state.positivePinned=false;positive.rotation.set(0,0,0,'XYZ');return true;},
   onHeldPlace(){if(aimedWithoutHeld(positive)!==board.pos)return releaseLoose(positive);pinPaper(positive,board.posSpot);positiveMounted=true;state.positivePinned=true;hint='';return true;}
  });
 }
 function updateCopy(now){
  if(!copyAnim)return;
  const elapsed=now-copyAnim.start;
  output.animate(Math.min(1,elapsed/PHOTO_TIMES.copy));
  if(elapsed>=2800&&!positive)makePositive();
  if(positive){const t=Math.min(1,Math.max(0,(elapsed-2800)/1800));positive.position.copy(output.feedStart).lerp(output.feedEnd,t);positive.updateMatrixWorld(true);}
  progress('Tonwertumkehr · Positiv',elapsed,PHOTO_TIMES.copy);
  if(elapsed>=PHOTO_TIMES.copy){copyAnim=null;state.copied=true;output.finish();hideTimer();hint='';engine.audio.play('confirm');}
 }
 function stepAngle(now,goal,dt){return now+Math.sign(goal-now)*Math.min(Math.abs(goal-now),dt*4.5);}
 function update(dt){
  const now=performance.now();if(!doorOpen&&travel>.001&&nearDoor())doorOpen=true;
  const goal=doorOpen?1:0;travel+=Math.sign(goal-travel)*Math.min(Math.abs(goal-travel),dt*1.8);syncDoor();updateLights();
  stockAngle=stepAngle(stockAngle,stockGoal,dt);stockHinge.rotation.x=stockAngle;
  lidAngle=stepAngle(lidAngle,lidGoal,dt);lid.rotation.x=lidAngle;
  updateAnimation(now);chemistry.update(now);chemistry.stations.forEach((s,i)=>{if(s.ready)trays[i].fluid.material.color.setHex(s.color);});finalQuiz.update(dt);updateDrain(now);updateCopy(now);updateLooseDrops(now);
  if(paper){
   let bend=.004;
   if(anim){
    const t=Math.max(0,Math.min(1,(now-anim.start)/anim.duration));
    bend=.003+.065*Math.sin(Math.PI*t);
   }else if(engine.held===paper)bend=.047;
   else if(state.hung)bend=.013;
   else if(state.bath||state.loaded&&!state.unloaded)bend=.001;
   else if(state.washed&&!state.dried)bend=.008;
   flexPaper(now,bend);
  }
  if(positive)flexPaper(now,engine.held===positive?.047:copyAnim?.035:.009,positiveGeometry,positiveRest);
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
   const i=state.bath.index;if(state.tick(now)){paintPhoto(state.reveal(now));startDrain(i,now);hint='';}
  }
  if(state.dryingStart!==null){
   progress('Trocknen',now-state.dryingStart,PHOTO_TIMES.dry);
   if(state.tickDry(now)){hideTimer();hint='';engine.audio.play('confirm');}
  }
  state.restore(whiteOn,redOn);
  if(state.restored&&!finishing){finishing=true;doorOpen=true;hideTimer();}
  if(state.done&&finalQuiz.solved&&obscuraSolved())return true;
  if(state.exposureStart!==null)setTask('Belichtung läuft – halte die Kamera ruhig.');
  else if(anim)setTask(anim.kind==='issue'?'Das Fotopapier gleitet aus der lichtdichten Box.':anim.kind==='insert'?'Fotopapier wird in die Kamera eingelegt.':'Fotopapier wird aus der Kamera entnommen.');
  else if(drain)setTask('Das Papier über dem Bad abtropfen lassen.');
  else if(copyAnim)setTask('Das Kopiergerät stellt ein Schwarzweiss-Positiv her.');
  else if(state.bath)setTask('Fotopapier im '+PHOTO_BATHS[state.bath.index]+' belassen.');
  else if(state.dryingStart!==null)setTask('Foto 10 Sekunden auf dem Trockengestell trocknen lassen.');
  else if(hint&&now<hintUntil)setTask(hint);
  else if(obscuraInside()&&!obscuraSolved())setTask('Betrachte das Bild, schalte die Lichtstrahlen und die Frontwand um. Beantworte die drei Fragen beim Fragezeichen.');
  else if(state.restored){
   if(!state.copied)setTask('Nimm das Negativ wieder ab und bringe es zum Kopiergerät ausserhalb der Dunkelkammer.');
   else if(!state.negativePinned||!state.positivePinned)setTask('Hänge Negativ und Positiv nebeneinander an die Pinnwand im hellen Labor.');
   else if(!finalQuiz.solved)setTask('Vergleiche beide Fotos und löse das Quiz an der Pinnwand.');
   else if(!obscuraSolved())setTask('Beantworte noch das Quiz in der Camera obscura.');
  }
  else if(state.hung)setTask(!whiteOn?'Schalte jetzt selbst das Weisslicht ein.':'Schalte jetzt selbst das Rotlicht aus.');
  else if(state.dried)setTask('Nimm das trockene Foto und befestige es an der Aufhängung an der Wand.');
  else if(state.washed)setTask('Nimm das Foto aus dem Wasserbad und lege es auf das Trockengestell.');
  else if(!state.loaded){
   if(!inside())setTask('Nimm die kleine Lochkamera vom Ausrüstungstisch und bringe sie in die Dunkelkammer in der hinteren linken Ecke.');
   else if(doorOpen||travel>.001)setTask('Schliesse die Dunkelkammertür.');
   else if(!redOn)setTask('Schalte das Rotlicht ein.');
   else if(whiteOn)setTask('Schalte das Weisslicht aus.');
   else if(!atDry())setTask('Lege die leere Kamera auf die Markierung am Trockenarbeitstisch.');
   else if(!state.issued)setTask('Öffne die lichtdichte Fotopapierbox und entnimm ein Blatt Fotopapier.');
   else setTask('Nimm das Fotopapier und lege es in die Lochkamera.');
  }else if(!state.exposed){
   if(!state.cameraClosed||!lidShut())setTask('Rechtsklick auf die Lochkamera: Box lichtdicht schliessen.');
   else if(!state.lightReady)setTask('Schalte das Weisslicht ein.');
   else if(inside())setTask('Nimm die geschlossene Kamera und verlasse die Dunkelkammer.');
   else setTask('Richte den Blick auf dein Motiv. Q/E schwenkt die Lochkamera; Rechtsklick belichtet 3 Sekunden.'+(chemistry.ready?'':' Mische auch die Fotobäder am Chemielabor.'));
  }else if(!state.unloaded){
   if(!chemistry.ready)setTask('Mische je 2 Liter: Entwickler 1:'+chemistry.ratios[0]+', Stoppbad 1:'+chemistry.ratios[1]+' und Fixierer 1:'+chemistry.ratios[2]+'. Klicke auf die Flaschen und gib die Mengen in cl ein.');
   else if(!inside())setTask('Bringe die belichtete Lochkamera in die Dunkelkammer.');
   else if(doorOpen||travel>.001)setTask('Schliesse die Dunkelkammertür.');
   else if(!redOn)setTask('Schalte das Rotlicht ein.');
   else if(whiteOn)setTask('Schalte das Weisslicht aus.');
   else if(!atDry())setTask('Lege die Kamera auf die Markierung am Trockenarbeitstisch.');
   else setTask('Rechtsklick auf die abgelegte Kamera: belichtetes Fotopapier entnehmen.');
  }else if(state.completedBaths<3&&!chemistry.stations[state.completedBaths].ready)setTask('Mische zuerst '+PHOTO_BATHS[state.completedBaths]+' im Chemielabor.');
  else if(!safe())setTask('Tür schliessen, Rotlicht ein, Weisslicht aus.');
  else setTask('Fotopapier aufnehmen und ins '+PHOTO_BATHS[state.completedBaths]+' legen (10 Sekunden).');
  return false;
 }
 return {update,addGalleryPhoto:gallery.add,isInside:inside,get whiteOn(){return whiteOn;},toggleWhite,darkInside:()=>inside()&&!doorOpen&&travel<.001,dispose(){timer.remove();accum=null;negative=null;sampleCanvas=null;}};
}

// Beide Quiz benutzen das bestehende Lernterminal, mit Abschlussauswertung.
const choice=(prompt,correct,labels)=>({prompt,correct,options:labels.map((label,i)=>({id:String(i),label}))});
const CAMERA_QUIZ=[
 choice('Warum steht das Bild in der Camera obscura auf dem Kopf?','1',['Das Loch dreht die Farben beim Eintritt um.','Die geraden Strahlen von oben und unten kreuzen sich im Loch.','Die Rückwand spiegelt das Licht nach unten.']),
 choice('Warum sind links und rechts auf dem Schirm vertauscht?','2',['Das Licht wird an der Luft seitlich gespiegelt.','Die linke und rechte Hälfte haben verschiedene Helligkeiten.','Die geraden Strahlen von links und rechts kreuzen sich im Loch.']),
 choice('Warum ist das projizierte Bild farbig?','0',['Die Gegenstände senden oder reflektieren ihr farbiges Licht.','Die Lochöffnung erzeugt eigenständig farbige Lichtstrahlen.','Die Rückwand färbt das ankommende weisse Licht ein.'])
];
const PHOTO_QUIZ=[
 choice('Warum wird bei geeignetem Schwarzweiss-Fotopapier Rotlicht verwendet?','2',['Rotes Licht macht das Fotopapier besonders stark lichtempfindlich.','Rotes Licht kehrt die hellen und dunklen Stellen des Bildes um.','Geeignetes Fotopapier ist für das rote Sicherheitslicht kaum empfindlich.']),
 {prompt:'Ordne die vier Bäder in der richtigen Reihenfolge an.',type:'order',correct:['dev','stop','fix','wash'],options:[{id:'wash',label:'Wasserbad'},{id:'fix',label:'Fixierbad'},{id:'dev',label:'Entwicklerbad'},{id:'stop',label:'Stoppbad'}]},
 choice('Warum wird unser Foto schwarzweiss?','1',['Die Lochkamera lässt kein Licht mit Farben eintreten.','Das verwendete Fotopapier registriert die Lichtmenge, nicht die Farbe.','Das Fixierbad entfernt die Farben aus dem fertigen Bild.']),
 choice('Warum entsteht auf dem belichteten Fotopapier zuerst ein Negativ?','0',['Stark belichtete Stellen werden beim Entwickeln stärker geschwärzt.','Stark belichtete Stellen werden beim Entwickeln stärker aufgehellt.','Stark belichtete Stellen werden beim Fixieren besonders durchsichtig.'])
];
function quizSign(engine,root,p,title,questions,{vertical=false,yaw=0,enabled=()=>true}={}){
 const g=new THREE.Group();g.name='Quiz · '+title;g.position.copy(p);g.rotation.set(vertical?0:-Math.PI/2,yaw,0,'YXZ');root.add(g);
 const base=new THREE.Mesh(new THREE.CylinderGeometry(.155,.155,.035,48),M(0x23383d,{metalness:.35}));base.rotation.x=Math.PI/2;g.add(base);
 const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d');ctx.fillStyle='#183239';ctx.beginPath();ctx.arc(128,128,125,0,Math.PI*2);ctx.fill();ctx.fillStyle='#e2fff4';ctx.font='bold 190px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('?',128,130);
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
 const face=new THREE.Mesh(new THREE.CircleGeometry(.142,48),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));face.position.z=.021;g.add(face);
 const halo=new THREE.Mesh(new THREE.RingGeometry(.157,.169,48),new THREE.MeshBasicMaterial({color:0x73e7c0,transparent:true,opacity:.8,depthWrite:false,toneMapped:false}));halo.position.z=.023;halo.raycast=()=>{};g.add(halo);
 let completed=null;
 engine.register(g,{interactive:true,solid:false,hoverHint:'Quiz · '+title,onClick(){
  if(!enabled()){engine.setTask('lab','Hänge zuerst Negativ und Positiv nebeneinander auf.');return;}
  engine.requestQuiz({title,description:'Beantworte die Fragen und überprüfe am Schluss.',source:g,completed,items:questions.map(({correct,...q})=>q),check(answers){
   const right=questions.every((q,i)=>Array.isArray(q.correct)?JSON.stringify(answers[i])===JSON.stringify(q.correct):answers[i]===q.correct);
   const result={ok:right,message:right?'Alle Antworten richtig.':'Noch nicht alle Antworten stimmen. Versuche es nochmals.'};if(right)completed=result;return result;
  }});
 }});
 return {get solved(){return !!completed;},update(){const p=.5+.5*Math.sin(performance.now()*.004);halo.scale.setScalar(completed?1:1+.22*p);halo.material.opacity=completed?.85:.4+.5*p;halo.material.color.setHex(completed?0x8eff93:0x73e7c0);}};
}

export const MIX_RATIOS=Object.freeze([3,4,7,9,19]);
export function chooseMixRatios(rng=Math.random){
 const pool=[...MIX_RATIOS],chosen=[];
 for(let i=0;i<3;i++){const j=Math.max(0,Math.min(pool.length-1,Math.floor(rng()*pool.length)));chosen.push(pool.splice(j,1)[0]);}
 return chosen;
}
export const MIX_TOTAL_CL=200;
export const MEASURE_CAPACITY_CL=100;
// Mengen in Hundertstel cl speichern, damit die Gesamtmenge exakt 200 cl ergibt.
export function parseMeasureCl(text){
 const s=String(text).trim().replace(',','.');
 if(!/^\d+(?:\.\d{1,2})?$/.test(s))return null;
 const n=Math.round(Number(s)*100);
 return Number.isSafeInteger(n)&&n>=0&&n<=MIX_TOTAL_CL*100?n:null;
}
export function correctMix(concentrate,water,ratio){
 if(!Number.isFinite(concentrate)||!Number.isFinite(water)||concentrate<=0||water<=0)return false;
 const c=Math.round(concentrate*100),w=Math.round(water*100);
 if(Math.abs(concentrate*100-c)>1e-6||Math.abs(water*100-w)>1e-6||c+w!==MIX_TOTAL_CL*100)return false;
 // Alle fünf vorgegebenen Verhältnisse ergeben ganze cl bei 200 cl.
 return MIX_RATIOS.includes(ratio)&&c*(1+ratio)===MIX_TOTAL_CL*100;
}
export function measureBatches(hundredths){
 const chunks=[];let rest=hundredths;
 while(rest>0){const amount=Math.min(MEASURE_CAPACITY_CL*100,rest);chunks.push(amount);rest-=amount;}
 return chunks;
}
const clText=n=>(n/100).toLocaleString('de-CH',{maximumFractionDigits:2,useGrouping:false}).replace('.',',');
function requestMeasure(engine,bottle,{name,ratio,component,value,other,submit}){
 if(engine.state!=='playing'||engine.dialogOpen||engine.held||!engine.withinReach(bottle))return;
 engine.dialogOpen=true;engine.keys?.clear();engine.releaseMouse();engine.syncHUD();
 const d=document.createElement('dialog');d.setAttribute('aria-label',name+' · '+component);
 Object.assign(d.style,{width:'min(430px,88vw)',maxWidth:'88vw',padding:'24px',border:'1px solid #6f929b',borderRadius:'14px',color:'#ecf7f7',background:'#1b3038',boxShadow:'0 20px 65px #0009'});
 const title=document.createElement('h2');title.textContent=component+' abmessen';title.style.margin='0 0 8px';
 const task=document.createElement('p');task.textContent=name+' · Mischverhältnis 1 : '+ratio+' (Konzentrat : Wasser). Ziel: 2 Liter fertige Lösung.';
 const f=document.createElement('form');f.noValidate=true;
 const l=document.createElement('label');l.htmlFor='mixAmountCl';l.textContent='Menge in Zentilitern (cl)';l.style.display='block';l.style.fontWeight='650';
 const input=document.createElement('input');input.id='mixAmountCl';input.type='text';input.inputMode='decimal';input.autocomplete='off';input.value=value===null?'':clText(value);input.placeholder='Menge eingeben';
 Object.assign(input.style,{width:'100%',boxSizing:'border-box',marginTop:'8px',background:'#10232b',color:'white',border:'1px solid #718c95',fontSize:'1.4rem'});
 const note=document.createElement('p');note.style.fontSize='.9rem';note.style.color='#bcd1d6';
 note.textContent=(other!==null?'Andere Flüssigkeit: '+clText(other)+' cl. ':'')+(value!==null?'Eine geänderte Menge setzt die Mischung neu an.':'');
 const error=document.createElement('p');error.setAttribute('aria-live','polite');error.style.color='#ffc39c';error.style.minHeight='1.2em';error.style.margin='8px 0';
 const row=document.createElement('div');Object.assign(row.style,{display:'flex',gap:'10px',justifyContent:'flex-end'});
 const cancel=document.createElement('button');cancel.type='button';cancel.className='secondary';cancel.textContent='Abbrechen';
 const go=document.createElement('button');go.type='submit';go.textContent='Abmessen';
 row.append(cancel,go);f.append(l,input,note,error,row);d.append(title,task,f);document.body.append(d);
 const close=(resume=true)=>{if(engine.interactionNoticeClose!==close)return;engine.interactionNoticeClose=null;d.remove();engine.dialogOpen=false;engine.syncHUD();if(resume&&engine.state==='playing')engine.captureMouse();};
 engine.interactionNoticeClose=close;
 cancel.onclick=()=>close();d.addEventListener('cancel',e=>{e.preventDefault();close();});
 f.addEventListener('submit',e=>{
  e.preventDefault();const amount=parseMeasureCl(input.value);
  if(amount===null){error.textContent='Gib eine Menge von 0 bis 200 cl ein (maximal zwei Dezimalstellen).';input.focus();return;}
  if(!engine.withinReach(bottle)){close();return;}
  submit(amount);close();
 });
 try{d.showModal();input.focus();input.select();}catch{close(false);}
}
// Visuelles Flüssigkeitsmodell: rotationssymmetrisches Gefäss, Füllvolumen
// durch horizontale Ebene unter Schwerkraft begrenzt. Profile in Metern.
// Die Ebene bleibt in der Welt waagrecht, auch wenn das Glas gekippt wird.
export function liquidDiskArea(r,cut){
 if(r<=0||cut<=-r)return 0;if(cut>=r)return Math.PI*r*r;
 return r*r*(Math.asin(cut/r)+Math.PI/2)+cut*Math.sqrt(Math.max(0,r*r-cut*cut));
}
export function liquidVolumeBelow(profile,angle,level){
 const si=Math.abs(Math.sin(angle)),co=Math.cos(angle);let volume=0;
 for(let i=1;i<profile.length;i++){
  const [a,ra]=profile[i-1],[b,rb]=profile[i];
  // Waagrechte lokale Querschnitte, mit der Schwerkraftebene geschnitten.
  const n=24,dy=(b-a)/n;
  for(let j=0;j<n;j++){
   const f=(j+.5)/n,y=a+(b-a)*f,r=ra+(rb-ra)*f;
   volume+=dy*(si<1e-8?(co*y<=level?Math.PI*r*r:0):liquidDiskArea(r,(level-co*y)/si));
  }
 }
 return volume;
}
export function liquidPlaneLevel(profile,angle,volume){
 const si=Math.abs(Math.sin(angle)),co=Math.cos(angle);
 let lo=Infinity,hi=-Infinity;
 for(const [y,r] of profile){lo=Math.min(lo,co*y-si*r);hi=Math.max(hi,co*y+si*r);}
 // Für aufrechte Gefässe den exakten Frustum-Füllstand interpolieren,
 // statt des bei geraden Röhren sichtbaren numerischen Stufenrasters.
 if(si<1e-8&&co>0){
  let left=volume;
  for(let i=1;i<profile.length;i++){
   const [a,ra]=profile[i-1],[b,rb]=profile[i],h=b-a,full=Math.PI*h*(ra*ra+ra*rb+rb*rb)/3;
   if(left>=full){left-=full;continue;}
   let l=0,u=1;
   for(let k=0;k<25;k++){const f=(l+u)/2,r=ra+(rb-ra)*f;if(Math.PI*h*f*(ra*ra+ra*r+r*r)/3<left)l=f;else u=f;}
   return a+h*(l+u)/2;
  }
  return profile.at(-1)[0];
 }
 for(let k=0;k<21;k++){const mid=(lo+hi)/2;if(liquidVolumeBelow(profile,angle,mid)<volume)lo=mid;else hi=mid;}
 return (lo+hi)/2;
}
function liquidModel(obj,profile,capacity,fullVolume,col){
 const shell=new THREE.BufferGeometry(),surface=new THREE.BufferGeometry();
 const sideMat=new THREE.MeshPhysicalMaterial({color:col,transparent:true,opacity:.49,roughness:.075,metalness:0,ior:1.333,clearcoat:.72,clearcoatRoughness:.07,side:THREE.DoubleSide,depthWrite:false});
 const surfaceMat=new THREE.MeshPhysicalMaterial({color:col,transparent:true,opacity:.62,roughness:.055,metalness:0,ior:1.333,clearcoat:1,clearcoatRoughness:.045,side:THREE.DoubleSide,depthWrite:false});
 const body=new THREE.Mesh(shell,sideMat),top=new THREE.Mesh(surface,surfaceMat);body.renderOrder=2;top.renderOrder=2.2;body.raycast=top.raycast=()=>{};obj.add(body,top);
 const N=56,rings=profile.map(([y,r])=>Array.from({length:N},(_,i)=>V(r*Math.cos(i*2*Math.PI/N),y,r*Math.sin(i*2*Math.PI/N)))),tris=[];
 for(let j=1;j<rings.length;j++)for(let k=0;k<N;k++){const q=(k+1)%N,a=rings[j-1][k],b=rings[j-1][q],c=rings[j][q],d=rings[j][k];tris.push([a,c,b],[a,d,c]);}
 for(const [ring,reverse] of [[rings[0],false],[rings.at(-1),true]]){
  const center=V(0,ring[0].y,0);for(let k=0;k<N;k++){const a=ring[k],b=ring[(k+1)%N];tris.push(reverse?[center,b,a]:[center,a,b]);}
 }
 let lastAmount=-1,lastAngle=NaN,lastCol=null,lastLevel=profile[0][0];
 const volume=amount=>Math.max(0,Math.min(capacity,amount))/capacity*fullVolume;
 function setGeometry(geo,vertices){
  // Wiederverwendete GPU-Puffer statt neuer Geometrie pro Animationsbild.
  let attr=geo.getAttribute('position');
  if(!attr){attr=new THREE.BufferAttribute(new Float32Array(tris.length*18),3);attr.setUsage(THREE.DynamicDrawUsage);geo.setAttribute('position',attr);}
  attr.array.fill(0);attr.array.set(vertices);attr.needsUpdate=true;geo.setDrawRange(0,vertices.length/3);
  geo.computeVertexNormals();geo.computeBoundingSphere();
 }
 function fill(amount,color=col){
  const angle=obj.rotation.z||0;amount=Math.max(0,Math.min(capacity,amount));
  body.visible=top.visible=amount>.05;
  if(color!==lastCol){sideMat.color.setHex(color);surfaceMat.color.setHex(color);lastCol=color;}
  if(!body.visible)return;
  if(Math.abs(lastAmount-amount)<.18&&Math.abs(angle-lastAngle)<.00015)return;
  lastAmount=amount;lastAngle=angle;
  const si=Math.sin(angle),co=Math.cos(angle),level=liquidPlaneLevel(profile,angle,volume(amount));lastLevel=level;
  const vertices=[],edge=[],push=(arr,p)=>arr.push(p.x,p.y,p.z);
  function distance(p){return p.x*si+p.y*co-level;}
  for(const tri of tris){
   const clipped=[];
   for(let k=0;k<3;k++){
    const a=tri[k],b=tri[(k+1)%3],da=distance(a),db=distance(b);
    if(da<=0)clipped.push(a);
    if((da<=0)!==(db<=0)){const p=a.clone().lerp(b,da/(da-db));clipped.push(p);edge.push(p);}
   }
   for(let k=1;k<clipped.length-1;k++){push(vertices,clipped[0]);push(vertices,clipped[k]);push(vertices,clipped[k+1]);}
  }
  setGeometry(shell,vertices);
  // Der freie Spiegel ist eine echte Fläche im Schnitt durch die
  // Gefässwand (auch im Flaschenhals), nicht ein mitgekippter Deckel.
  const cap=[];
  if(edge.length>2){
   const center=V(0,0,0);edge.forEach(p=>center.add(p));center.multiplyScalar(1/edge.length);
   const order=p=>Math.atan2(p.z-center.z,(p.x-center.x)*co-(p.y-center.y)*si);
   edge.sort((a,b)=>order(a)-order(b));
   for(let k=0;k<edge.length;k++){push(cap,center);push(cap,edge[(k+1)%edge.length]);push(cap,edge[k]);}
  }
  top.visible=cap.length>0;setGeometry(surface,cap);
 }
 // Vor dem Giessen diejenige Neigung bestimmen, bei der der
 // Flüssigkeitsspiegel den jeweils unteren Rand des Gefässes erreicht.
 function pourAngle(amount,sign){
  const target=volume(amount),[lip,rim]=profile.at(-1);let lo=.15,hi=2.76;
  for(let k=0;k<14;k++){const a=(lo+hi)/2,level=lip*Math.cos(a)-rim*Math.sin(a);
   if(liquidVolumeBelow(profile,a,level)>target)lo=a;else hi=a;
  }
  return sign*Math.min(2.76,(lo+hi)/2+.018);
 }
 return {fill,pourAngle,get level(){return lastLevel;}};
}

function buildMixLab(engine,root,desk,label){
 const ox=-7.53,oz=.65;desk(ox,oz,1.42,5.18);
 const dark=M(0x26363e,{metalness:.32}),steel=M(0x798b90,{metalness:.6,roughness:.35});
 const glass=new THREE.MeshPhysicalMaterial({color:0xe0f5fa,transparent:true,opacity:.23,depthWrite:false,side:THREE.DoubleSide,roughness:.09,metalness:.02});
 const waterColor=0xaddceb;
 const ratios=chooseMixRatios(),defs=[['Entwickler',ratios[0],0xe2ae36],['Stoppbad',ratios[1],0xdb5d66],['Fixierer',ratios[2],0x6a8dc8]];
 const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n));
 const smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
 const stations=defs.map(([name,ratio,color],i)=>{
  const g=new THREE.Group();g.name='Mischstation '+name;g.position.set(ox,.80,oz+(i-1)*1.62);g.rotation.y=Math.PI/2;root.add(g);
  g.add(box(1.46,.04,1.22,dark,0,.023,0));
  const glassTube=(r,h)=>new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,64,1,true),glass);
  const cylinder=(rt,rb,h,mat,n=48)=>new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,n),mat);
  function liquidVessel({radius,height,capacity,rest,foot=false}){
   const obj=new THREE.Group();obj.position.copy(rest);g.add(obj);
   const wall=glassTube(radius,height);wall.position.y=height/2+.012;wall.renderOrder=3;obj.add(wall);
   const base=cylinder(radius,radius,.012,glass);base.position.y=.006;obj.add(base);
   const rim=new THREE.Mesh(new THREE.TorusGeometry(radius,.0035,12,64),glass);rim.rotation.x=Math.PI/2;rim.position.y=height+.012;rim.renderOrder=4;obj.add(rim);
   if(foot){const feet=cylinder(radius*1.55,radius*1.7,.012,glass,6);feet.position.y=.006;obj.add(feet);}
   const usable=height-.014,inner=radius-.003,profile=[[.012,inner],[height+.010,inner]];
   const liquid=liquidModel(obj,profile,capacity,Math.PI*inner*inner*usable,waterColor);
   const ripples=Array.from({length:3},()=>{
    const ripple=new THREE.Mesh(new THREE.TorusGeometry(1,.014,8,48),new THREE.MeshBasicMaterial({color:0xe3fcfc,transparent:true,opacity:0,depthWrite:false,toneMapped:false}));
    ripple.rotation.x=-Math.PI/2;ripple.visible=false;ripple.renderOrder=4;ripple.raycast=()=>{};obj.add(ripple);return ripple;
   });
   let lastSplash=-10000;
   function fill(amount,col,agitate=0,now=0){
    liquid.fill(amount,col);if(agitate>0)lastSplash=now;
    const age=now-lastSplash,fade=Math.max(0,1-age/550);
    ripples.forEach((r,i)=>{
     const fraction=((now/520+i/3)%1+1)%1,rad=radius*(.11+.79*fraction);
     r.visible=amount>1&&fade>0&&Math.abs(obj.rotation.z)<.01;
     if(r.visible){r.position.y=liquid.level+.0014;r.scale.setScalar(rad);r.material.opacity=.38*fade*(1-fraction);}
    });
   }
   return {obj,rest,height,radius,capacity,fill,lip:height+.012,
    pourAngle:liquid.pourAngle,surface:amount=>.012+usable*clamp(amount/capacity)};
  }
  // 100 cl Messzylinder: hoher, schlanker Glaskörper mit geprägtem Fuss.
  // 1 l entspricht ungefähr pi * (3,4 cm)^2 * 27,5 cm.
  const measure=liquidVessel({radius:.037,height:.294,capacity:10000,rest:V(-.19,.046,.145),foot:true});
  // Grössere Mischkanne fasst auch zwei versehentlich zu gross eingegebene Mengen.
  const cup=liquidVessel({radius:.096,height:.171,capacity:40000,rest:V(.25,.046,.145)});
  // Die Messstriche liegen als gekrümmte, transparente Skala DIREKT auf
  // dem Glas. Keine rechteckige Etikette / keine Zusatzbeschriftung.
  function graduated(v,step,major){
   const width=512,height=1024,c=document.createElement('canvas');c.width=width;c.height=height;const ctx=c.getContext('2d');
   ctx.clearRect(0,0,width,height);ctx.strokeStyle='#273943';ctx.fillStyle='#273943';ctx.lineCap='round';ctx.textAlign='left';ctx.textBaseline='middle';ctx.font='37px system-ui';
   for(let cl=step;cl<=v.capacity/100;cl+=step){
    const y=height*(1-(v.surface(cl*100)-.012)/v.height);const long=cl%major===0;
    ctx.lineWidth=long?5:2.4;ctx.beginPath();ctx.moveTo(80,y);ctx.lineTo(long?252:164,y);ctx.stroke();
    if(long)ctx.fillText(String(cl),266,y);
   }
   // Einheiten stehen nur an der Messskala, wie bei einem echten Messgerät.
   ctx.font='32px system-ui';ctx.fillText('cl',266,16);
   const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
   const arc=1.72,m=new THREE.Mesh(new THREE.CylinderGeometry(v.radius+.0006,v.radius+.0006,v.height,48,1,true,-arc/2,arc),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false,side:THREE.FrontSide}));
   m.position.y=.012+v.height/2;m.renderOrder=5;v.obj.add(m);
  }
  graduated(measure,2,10);graduated(cup,20,100);
  // Kleiner, fest eingebauter Ablauf fürs erneute Ansetzen einer Falschmischung.
  const drainPos=V(0,.065,-.39);
  const drain=cylinder(.109,.085,.027,steel);drain.position.copy(drainPos);g.add(drain);
  const inset=cylinder(.085,.085,.004,M(0x25343a,{roughness:.45}));inset.position.copy(drainPos).add(V(0,.014,0));g.add(inset);
  for(let k=0;k<9;k++){const slit=box(.091,.003,.003,steel,0,0,0);slit.position.copy(drainPos).add(V(0,.017,(k-4)*.014));g.add(slit);}
  // Messflaschen mit rundum angeschmiegten Etiketten, Glas, Flaschenhals
  // und sichtbarem, halbtransparentem Inhalt.
  const bottles=[color,waterColor].map((col,j)=>{
   const b=new THREE.Group();b.name=name+' · '+(j?'Wasser':'Konzentrat');const rest=V(j?.52:-.52,.046,-.21);b.position.copy(rest);g.add(b);
   const r=.074,bh=.265;
   const body=glassTube(r,bh);body.position.y=bh/2+.009;body.renderOrder=3;b.add(body);
   const bottom=cylinder(r,r,.012,glass);bottom.position.y=.006;b.add(bottom);
   const shoulder=new THREE.Mesh(new THREE.CylinderGeometry(.030,r,.075,48,1,true),glass);shoulder.position.y=bh+.009+.0375;shoulder.renderOrder=3;b.add(shoulder);
   const neck=glassTube(.030,.058);neck.position.y=bh+.009+.075+.029;neck.renderOrder=3;b.add(neck);
   const lipY=bh+.009+.075+.058;
   const brim=new THREE.Mesh(new THREE.TorusGeometry(.030,.003,8,40),glass);brim.rotation.x=Math.PI/2;brim.position.y=lipY;b.add(brim);
   const cap=new THREE.Group();cap.position.y=lipY+.006;b.add(cap);
   cap.add(cylinder(.035,.036,.025,M(j?0x5296b0:0x394754,{roughness:.48})));
   for(let a=0;a<24;a++){const t=2*Math.PI*a/24,groove=box(.003,.020,.003,M(0x6d818a));groove.position.set(.035*Math.sin(t),0,.035*Math.cos(t));cap.add(groove);}
   const inner=r-.004,profile=[[.012,inner],[bh+.009,inner],[bh+.009+.075,.026],[lipY-.002,.026]];
   const bottleLiquid=liquidModel(b,profile,30000,Math.PI*inner*inner*.235,col);
   const tagCanvas=document.createElement('canvas');tagCanvas.width=600;tagCanvas.height=310;const tag=tagCanvas.getContext('2d');
   tag.fillStyle='#f3f1e7';tag.fillRect(0,0,600,310);tag.fillStyle='#243a44';tag.fillRect(0,0,600,30);
   tag.fillStyle=j?'#8bbad0':'#'+color.toString(16).padStart(6,'0');tag.fillRect(0,250,600,60);
   tag.fillStyle='#213940';tag.textAlign='center';tag.textBaseline='middle';tag.font='bold 65px system-ui';tag.fillText(j?'WASSER':name.toUpperCase(),300,112,565);tag.font='42px system-ui';tag.fillText(j?'H₂O':'KONZENTRAT',300,190,560);
   const tagTex=new THREE.CanvasTexture(tagCanvas);tagTex.colorSpace=THREE.SRGBColorSpace;
   const arc=2.38,tagMesh=new THREE.Mesh(new THREE.CylinderGeometry(r+.0007,r+.0007,.105,48,1,true,-arc/2,arc),new THREE.MeshStandardMaterial({map:tagTex,roughness:.87,side:THREE.FrontSide}));tagMesh.position.y=.146;tagMesh.renderOrder=4;b.add(tagMesh);
   function setFill(amount){bottleLiquid.fill(amount,col);}
   setFill(28000);
   return {g:b,rest,cap,col,lip:lipY,radius:.03,setFill,pourAngle:bottleLiquid.pourAngle,remaining:28000};
  });
  let desired=[null,null],actual=[0,0],queue=[],active=null,emptying=null,ready=false,last='',clock=0;
  const stream=new THREE.Mesh(new THREE.BufferGeometry(),new THREE.MeshPhysicalMaterial({color,transparent:true,opacity:.75,roughness:.065,ior:1.333,clearcoat:1,clearcoatRoughness:.045,depthWrite:false,side:THREE.DoubleSide}));stream.visible=false;stream.renderOrder=6;stream.raycast=()=>{};g.add(stream);
  const splash=Array.from({length:13},()=>{const m=new THREE.Mesh(new THREE.SphereGeometry(1,10,8),new THREE.MeshPhysicalMaterial({color,transparent:true,opacity:.72,roughness:.06,clearcoat:1,depthWrite:false}));m.visible=false;m.renderOrder=7;m.raycast=()=>{};g.add(m);return m;});
  const plumes=Array.from({length:4},()=>{const m=new THREE.Mesh(new THREE.SphereGeometry(1,16,12),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.07,depthWrite:false}));m.visible=false;m.renderOrder=2.1;m.raycast=()=>{};cup.obj.add(m);return m;});

  const displayCanvas=document.createElement('canvas');displayCanvas.width=1024;displayCanvas.height=270;const ctx=displayCanvas.getContext('2d'),tex=new THREE.CanvasTexture(displayCanvas);tex.colorSpace=THREE.SRGBColorSpace;
  const display=new THREE.Mesh(new THREE.PlaneGeometry(1.02,.27),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));display.rotation.x=-Math.PI/2;display.position.set(0,.044,.455);g.add(display);
  const status=new THREE.Mesh(new THREE.SphereGeometry(.026,16,12),new THREE.MeshStandardMaterial({color:0x9c6c31,emissive:0x7b3c00,emissiveIntensity:.25}));status.position.set(.61,.071,.455);g.add(status);
  const total=()=>actual[0]+actual[1];
  const mixedColor=(c,w)=>new THREE.Color(waterColor).lerp(new THREE.Color(color),c+w?Math.min(1,c/(c+w)*3.4):0).getHex();
  function enqueue(j,amount){measureBatches(amount).forEach(part=>queue.push({j,amount:part}));}
  function accept(j,amount){
   if(ready||active||queue.length||emptying!==null||desired[j]===amount)return;
   const replacing=desired[j]!==null;
   desired[j]=amount;
   if(replacing){
    // Chemische Mischung lässt sich nicht nach Komponenten trennen.
    // Beim Ändern zuerst in den Ablauf entleeren, danach beide Mengen neu messen.
    if(total()>0)emptying={start:clock,amount:total(),col:mixedColor(...actual)};
    else actual=[0,0];
    enqueue(0,desired[0]??0);enqueue(1,desired[1]??0);
   }else enqueue(j,amount);
  }
  bottles.forEach((b,j)=>{
   engine.register(b.g,{solid:false,interactive:true,hoverHint:name+' · '+(j?'Wasser':'Konzentrat')+' · Menge in cl eingeben',onClick(){
    if(ready){engine.setTask('lab',name+': Mischung fertig (200 cl).');return;}
    if(active||queue.length||emptying!==null){engine.setTask('lab','Warte, bis der Messzylinder wieder leer ist.');return;}
    requestMeasure(engine,b.g,{name,ratio,component:j?'Wasser':'Konzentrat',value:desired[j],other:desired[1-j],submit:amount=>accept(j,amount)});
   }});
  });
  function setStream(from,to,col,flux=1){
   const delta=to.clone().sub(from),drop=Math.max(.015,from.y-to.y);
   if(delta.length()<.005||flux<=0)return;
   stream.visible=true;stream.material.color.setHex(col);
   const positions=[],indices=[],N=22,R=12;
   for(let k=0;k<=N;k++){
    const t=k/N,p=from.clone().lerp(to,t);
    // Ballistische Krümmung statt eines starren geraden Zylinders.
    p.y=from.y+(to.y-from.y)*t+drop*.59*t*(1-t);
    const tangent=V(delta.x,delta.y+drop*.59*(1-2*t),delta.z).normalize();
    const u=V(1,0,0);if(Math.abs(u.dot(tangent))>.92)u.set(0,0,1);u.addScaledVector(tangent,-u.dot(tangent)).normalize();
    const v=new THREE.Vector3().crossVectors(tangent,u).normalize();
    const radius=(.0022+.0046*Math.sqrt(flux))*(1-.32*t)*(1+.10*Math.sin(k*.73-clock*.024));
    for(let j=0;j<R;j++){const a=j*2*Math.PI/R,q=p.clone().addScaledVector(u,radius*Math.cos(a)).addScaledVector(v,radius*Math.sin(a));positions.push(q.x,q.y,q.z);}
    if(k<N)for(let j=0;j<R;j++){const a=k*R+j,b=k*R+(j+1)%R;indices.push(a,b,b+R,a,b+R,a+R);}
   }
   let attr=stream.geometry.getAttribute('position');
   if(!attr){attr=new THREE.Float32BufferAttribute(positions,3);attr.setUsage(THREE.DynamicDrawUsage);stream.geometry.setAttribute('position',attr);stream.geometry.setIndex(indices);}
   else{attr.array.set(positions);attr.needsUpdate=true;}
   stream.geometry.computeVertexNormals();stream.geometry.computeBoundingSphere();
   splash.forEach((m,i)=>{
    const t=((clock/420+i*.173)%1+1)%1,a=i*2.39996+clock*.006;
    const rad=(.006+.041*t)*Math.sqrt(flux),height=.021*Math.sqrt(flux)*4*t*(1-t);
    m.visible=true;m.material.color.setHex(col);m.material.opacity=.70*(1-t);m.position.set(to.x+rad*Math.cos(a),to.y+.002+height,to.z+rad*Math.sin(a));m.scale.setScalar((.0018+.0016*(i%3)/2)*Math.sqrt(flux));
   });
  }
  function lipAt(obj,lip,radius){
   const sign=Math.sign(obj.rotation.z)||1;
   return g.worldToLocal(obj.localToWorld(V(-sign*radius,lip,0)));
  }
  function pose(obj,rest,lip,radius,dest,angle,lift){
   // Pivot am jeweils tiefsten Rand; dort tritt die Flüssigkeit aus.
   const a=angle*lift,edgeX=-(Math.sign(angle)||1)*radius,dx=Math.cos(a)*edgeX-Math.sin(a)*lip,dy=Math.sin(a)*edgeX+Math.cos(a)*lip;
   const target=dest.clone().sub(V(dx,dy,0));obj.position.copy(rest).lerp(target,lift);obj.rotation.z=a;obj.updateMatrixWorld(true);
  }
  function flux(amount,t,begin,end){
   const u=clamp((t-begin)/(end-begin));return Math.min(1.25,Math.max(.08,amount/10000)*4*u*(1-u));
  }
  function resting(v){v.obj.position.copy(v.rest);v.obj.rotation.z=0;}
  function update(now){
   clock=now;stream.visible=false;splash.forEach(m=>m.visible=false);plumes.forEach(m=>m.visible=false);
   if(!active&&queue.length&&!ready&&emptying===null)active={...queue.shift(),start:now,phase:'measure'};
   let measured=0,measureCol=waterColor,cupAmount=total(),cupCol=mixedColor(...actual),ripMeasure=0,ripCup=0;
   if(emptying!==null){
    const t=clamp((now-emptying.start)/1850),lift=smooth(Math.min(t/.22,(1-t)/.20)),flow=smooth((t-.26)/.48);
    cupAmount=emptying.amount*(1-flow);cupCol=emptying.col;
    pose(cup.obj,cup.rest,cup.lip,cup.radius,V(drainPos.x,.23,drainPos.z),cup.pourAngle(Math.max(1,cupAmount),-1),lift);
    if(t>.26&&t<.74)setStream(lipAt(cup.obj,cup.lip,cup.radius),drainPos.clone().add(V(0,.022,0)),cupCol,flux(emptying.amount,t,.26,.74));
    if(t>=1){resting(cup);actual=[0,0];cupAmount=0;emptying=null;bottles.forEach(b=>{b.remaining=28000;b.setFill(b.remaining);});}
   }else if(active){
    const {j,amount,start,phase}=active,b=bottles[j];measureCol=b.col;
    if(phase==='measure'){
     // Erst eine genau dosierte Teilmenge in den Messzylinder füllen.
     const t=clamp((now-start)/2050),lift=smooth(Math.min(t/.20,(1-t)/.20)),f=smooth((t-.25)/.50);
     measured=amount*f;
     pose(b.g,b.rest,b.lip,b.radius,V(measure.rest.x,measure.rest.y+measure.lip+.076,measure.rest.z),b.pourAngle(Math.max(1,b.remaining-measured),j?1:-1),lift);
     b.cap.visible=t<.14||t>.88;b.setFill(b.remaining-measured);
     if(t>.25&&t<.75){setStream(lipAt(b.g,b.lip,b.radius),measure.rest.clone().add(V(0,measure.surface(measured),0)),b.col,flux(amount,t,.25,.75));ripMeasure=now;}
     if(t>=1){b.g.position.copy(b.rest);b.g.rotation.z=0;b.cap.visible=true;b.remaining-=amount;b.setFill(b.remaining);active.phase='settle';active.start=now;measured=amount;}
    }else if(phase==='settle'){
     // Kurz lesbarer Füllstand auf der echten Messskala.
     measured=amount;if(now-start>=700){active.phase='transfer';active.start=now;}
    }else{
     // Danach den Inhalt des Messzylinders in die Mischkanne umgiessen.
     const t=clamp((now-start)/1900),lift=smooth(Math.min(t/.23,(1-t)/.22)),f=smooth((t-.28)/.45);
     measured=amount*(1-f);cupAmount=total()+amount*f;cupCol=mixedColor(actual[0]+(j===0?amount*f:0),actual[1]+(j===1?amount*f:0));
     pose(measure.obj,measure.rest,measure.lip,measure.radius,V(cup.rest.x,cup.rest.y+cup.lip+.065,cup.rest.z),measure.pourAngle(Math.max(1,measured),-1),lift);
     if(t>.28&&t<.73){
      setStream(lipAt(measure.obj,measure.lip,measure.radius),cup.rest.clone().add(V(0,cup.surface(cupAmount),0)),b.col,flux(amount,t,.28,.73));ripCup=now;
      const h=cup.surface(cupAmount)-.012;
      plumes.forEach((m,i)=>{const a=clock*.007+i*2.1,f=((clock*.0015+i*.23)%1+1)%1;m.visible=h>.008;m.material.color.setHex(b.col);m.material.opacity=.073*(1-f);const rr=.014+.035*f;m.position.set(rr*Math.cos(a),.012+h*(.90-.75*f),rr*Math.sin(a));m.scale.set(.013+.015*f,Math.min(h*.13,.018),.013+.015*f);});
     }
     if(t>=1){resting(measure);actual[j]+=amount;cupAmount=total();measured=0;active=null;}
    }
   }
   measure.fill(measured,measureCol,ripMeasure,now);cup.fill(cupAmount,cupCol,ripCup,now);
   const busy=!!active||queue.length>0||emptying!==null;
   if(!ready&&!busy&&desired.every(x=>x!==null)&&correctMix(actual[0]/100,actual[1]/100,ratio)){ready=true;engine.audio.play('confirm');}
   status.material.color.setHex(ready?0x7bffb1:0xf0b457);status.material.emissive.setHex(ready?0x2fff87:0x7b3c00);status.material.emissiveIntensity=ready?.85:.2;
   const stage=ready?'MISCHUNG FERTIG · 200 cl':emptying!==null?'Mischung neu ansetzen':active?.phase==='measure'?'Messzylinder füllen':active?.phase==='settle'?'Menge abgelesen':busy?'In die Mischkanne umgiessen':desired.every(x=>x!==null)?'Noch nicht korrekt · Menge ändern':'Flasche anklicken · Menge in cl eingeben';
   const line=[...actual,ready,stage].join(':');if(last===line)return;last=line;
   ctx.fillStyle='#121f25';ctx.fillRect(0,0,1024,270);ctx.textAlign='center';ctx.fillStyle='#eafff8';ctx.font='bold 55px system-ui';ctx.fillText(name+'  1 : '+ratio+'  ·  2 Liter',512,70);
   ctx.font='bold 42px system-ui';ctx.fillStyle=ready?'#98ffc2':'#f4e3bc';ctx.fillText('K: '+clText(actual[0])+' cl  ·  W: '+clText(actual[1])+' cl  ·  Σ '+clText(total())+' cl',512,151,985);
   ctx.font='35px system-ui';ctx.fillStyle=ready?'#98ffc2':'#adc4ca';ctx.fillText(stage,512,230,980);tex.needsUpdate=true;
  }
  return {update,get ready(){return ready;},color};
 });
 // Animationen bleiben nach einem Eingabedialog sichtbar und springen nicht
 // über ganze Phasen, wenn währenddessen die Spieluhr kurz pausiert.
 let lastNow=null,clock=0;
 return {stations,ratios,get ready(){return stations.every(s=>s.ready);},update(now){if(lastNow!==null)clock+=Math.max(0,Math.min(50,now-lastNow));lastNow=now;stations.forEach(s=>s.update(clock));}};
}
function buildGallery(root){
 const group=new THREE.Group();group.position.set(-8.345,2.20,.65);group.rotation.y=Math.PI/2;root.add(group);
 const frames=[];
 function add(image){
  if(!image)return;const c=document.createElement('canvas');c.width=360;c.height=240;const ctx=c.getContext('2d',{willReadFrequently:true});
  try{ctx.drawImage(image,0,0,360,240);const im=ctx.getImageData(0,0,360,240);for(let i=0;i<im.data.length;i+=4){const v=.2126*im.data[i]+.7152*im.data[i+1]+.0722*im.data[i+2];im.data[i]=im.data[i+1]=im.data[i+2]=v;}ctx.putImageData(im,0,0);}catch{return;}
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
  const g=new THREE.Group();g.add(box(1.05,.72,.035,M(0x33383c)),box(1.01,.68,.012,M(0xeeeae0),0,0,.024));const m=new THREE.Mesh(new THREE.PlaneGeometry(.93,.62),new THREE.MeshBasicMaterial({map:t,toneMapped:false}));m.position.z=.032;g.add(m);group.add(g);frames.push(g);
  const cols=Math.min(6,frames.length),rows=Math.ceil(frames.length/cols),w=Math.min(.83,4.8/cols),scale=Math.min(w,1.20/rows/(.77));
  frames.forEach((o,i)=>{o.scale.setScalar(scale);o.position.set((i%cols-(cols-1)/2)*w,.26-(Math.floor(i/cols)-(rows-1)/2)*scale*.78,0);});
 }
 return {add};
}
function buildCopyStation(engine,root,desk,label){
 const p=V(-4.65,.80,4.53);desk(p.x,p.z,2.15,1.52);
 const machine=new THREE.Group();machine.name='Fotokopiergerät · Negativ einlegen';machine.position.copy(p);root.add(machine);
 const shell=M(0x3e4d54,{metalness:.30,roughness:.39}),trim=M(0x1d272b),glass=new THREE.MeshPhysicalMaterial({color:0x9adeee,transparent:true,opacity:.23,roughness:.09,depthWrite:false});
 machine.add(box(1.15,.17,.75,shell,0,.085,-.16),box(1.08,.024,.62,trim,0,.18,-.16));
 const bed=box(.75,.008,.54,glass,0,.197,-.16);machine.add(bed);
 const hinge=new THREE.Group();hinge.position.set(0,.211,-.52);machine.add(hinge);hinge.add(box(.99,.065,.67,shell,0,.035,.335));hinge.rotation.x=-Math.PI*.42;
 const scanner=box(.70,.018,.027,new THREE.MeshBasicMaterial({color:0x70f9c1,toneMapped:false}),0,.206,-.40);scanner.visible=false;machine.add(scanner);
 const led=new THREE.Mesh(new THREE.SphereGeometry(.025,16,10),new THREE.MeshStandardMaterial({color:0x6896a0,emissive:0x3399aa,emissiveIntensity:1}));led.position.set(.47,.18,.205);machine.add(led);
 machine.add(box(.77,.043,.04,trim,0,.114,.237),box(.72,.021,.43,shell,0,.059,.45));
 engine.register(machine,{solid:false,interactive:true,hoverHint:'Negativ auf die Glasfläche legen'});
 label('NEGATIV → POSITIV',1.0,.10,p.x,.804,p.z-.665,-Math.PI/2);
 const input=V(p.x,p.y+.209,p.z-.16),feedStart=V(p.x,p.y+.102,p.z+.10),feedEnd=V(p.x,p.y+.081,p.z+.56);
 return {machine,input,feedStart,feedEnd,animate(t){const k=Math.min(1,t/.15,(1-t)/.16);hinge.rotation.x=-Math.PI*.42*(1-Math.max(0,k));scanner.visible=t>.17&&t<.59;scanner.position.z=-.40+.48*Math.min(1,Math.max(0,(t-.17)/.42));led.material.emissive.setHex(0x8cffe9);},finish(){hinge.rotation.x=-Math.PI*.42;scanner.visible=false;led.material.emissive.setHex(0x45ff7d);}};
}
function buildComparisonBoard(engine,root,label){
 const x=-8.32,z=4.95,y=1.50;
 const board=new THREE.Group();board.position.set(x,y,z);board.rotation.y=Math.PI/2;root.add(board);
 board.add(box(1.86,.95,.065,M(0x505b61)),box(1.79,.89,.028,M(0xa88864,{roughness:1}),0,0,.046));
 const targets=[-.44,.44].map((u,i)=>{
  const g=new THREE.Group();g.name=i?'Positiv befestigen':'Negativ befestigen';g.position.set(u,0,.069);board.add(g);
  g.add(box(.57,.44,.013,M(0xd2c6ac),0,0,0),box(.12,.028,.045,M(0x68767c,{metalness:.7}),0,.217,.025));
  engine.register(g,{interactive:true,solid:false,hoverHint:g.name});return g;
 });
 label('NEGATIV',.58,.105,x+.090,y-.34,z+.44,0,Math.PI/2);
 label('POSITIV',.58,.105,x+.090,y-.34,z-.44,0,Math.PI/2);
 return {neg:targets[0],pos:targets[1],negSpot:V(x+.099,y,z+.44),posSpot:V(x+.099,y,z-.44)};
}
