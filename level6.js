// Level 6 – Begehbare Camera obscura. Alle Distanzen in Metern.
import {THREE,box,EYE} from './engine.js?v=5.52';
export const INSTRUCTIONS='Betritt die Lochkamera, schliesse die Tür und beobachte das Bild. Schalte die Lichtstrahlen ein und vergleiche das Original mit dem Bild auf dem Schirm. Verlasse die Kamera und schliesse das Experiment ab.';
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
 // Rückwand: lichtdurchlässiger Schirm, von innen und von der Rückseite sichtbar.
 const border=(right-left-iw)/2,lower=C.y-ih/2,upper=C.y+ih/2;
 wall(border,H,th,left+border/2,H/2,rear+.06);
 wall(border,H,th,right-border/2,H/2,rear+.06);
 wall(iw,lower,th,C.x,lower/2,rear+.06);
 wall(iw,H-upper,th,C.x,(upper+H)/2,rear+.06);
 // Der Schirm ist keine offene Tür.
 const screenBounds=new THREE.Box3(V(C.x-iw/2,lower,rear-.005),V(C.x+iw/2,upper,rear+.005));engine.furniture.push(screenBounds);engine.furnitureParts.push(screenBounds);
 const originalMat=new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false});
 const screenMat=new THREE.MeshBasicMaterial({color:0xffffff,side:THREE.DoubleSide,toneMapped:false});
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
 const loader=new THREE.TextureLoader(),textures=[];let alive=true,photo=0,slideTime=0,open=false,travel=0,raysOn=false,observed=false;
 function setPhoto(i){if(!textures.length)return;photo=(i+textures.length)%textures.length;originalMat.map=screenMat.map=textures[photo];originalMat.needsUpdate=screenMat.needsUpdate=true;slideTime=0;}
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
 const examples=[[-.40,.37,0xff5252],[.40,.37,0x3aefff],[-.40,-.37,0x53ff61],[.40,-.37,0xffd447],[0,0,0xc78aff]];
 for(const [u,v,color] of examples){const p=V(C.x+u*C.width,C.y+v*C.height,C.objectZ),q=projectPoint(p,hole,C.imageZ),end=V(q.x,q.y,q.z);
  const line=new THREE.Line(new THREE.BufferGeometry().setFromPoints([p,hole,end]),new THREE.LineBasicMaterial({color,toneMapped:false,depthTest:true}));line.raycast=()=>{};rays.add(line);
  for(const pos of [p,end]){const dot=new THREE.Mesh(new THREE.SphereGeometry(.026,16,12),new THREE.MeshBasicMaterial({color,toneMapped:false}));dot.position.copy(pos);dot.raycast=()=>{};rays.add(dot);}
 }
 const inside=()=>{const p=engine.camera.position;return p.x>left+.16&&p.x<right-.16&&p.z>front+.15&&p.z<rear-.15;};
 function toggleRays(){raysOn=!raysOn;rays.visible=raysOn;}
 for(const side of [-1,1]){const x=left+side*.105,yaw=side*Math.PI/2;
  button('Kameratür',x,1.40,-2.37,yaw,toggleDoor);
  button('Lichtstrahlen',x,1.65,-2.37,yaw,toggleRays);
  button('Nächstes Foto',x,1.90,-2.37,yaw,()=>setPhoto(photo+1));
 }
 button('Experiment abschliessen',left-.105,1.65,-.05,-Math.PI/2,()=>{
  if(!observed){engine.showInteractionNotice('Betritt die Kamera, schliesse die Tür und schalte die Lichtstrahlen ein.');return;}
  if(inside()){engine.showInteractionNotice('Verlasse zuerst die Kamera.');return;}
  engine.completeLevel();
 });
 const lights=[engine.ambientLight,engine.mainLight,engine.fillLight],saved=lights.map(l=>l.intensity),ceiling=engine.ceilingLightMaterial.emissiveIntensity;let dim=false,bright=true;
 function apply(){lights.forEach((l,i)=>{l.intensity=dim?(i===0?.025:0):bright?saved[i]:saved[i]*[.28,.17,.18][i];});engine.ceilingLightMaterial.emissiveIntensity=bright?ceiling:.16;}
 function setDim(on){if(on===dim)return;dim=on;apply();}
 engine.roomLightMode={get bright(){return bright;},toggle(){bright=!bright;apply();}};
 engine.setCleanup(()=>{alive=false;bright=true;dim=false;apply();textures.forEach(t=>t.dispose());});
 engine.setUpdate(dt=>{
  const target=open?1:0;if(!open&&travel>.001&&nearDoor())open=true;
  const goal=open?1:target;travel=THREE.MathUtils.clamp(travel+Math.sign(goal-travel)*Math.min(Math.abs(goal-travel),dt*1.7),0,1);syncDoor();
  const closed=travel<.001&&!open;setDim(inside()&&closed);
  screenMat.color.setScalar(closed?.66:.36); // didaktische Helligkeit, kein radiometrisches Modell
  if(inside()&&closed&&raysOn)observed=true;
  if(textures.length){slideTime+=dt;if(slideTime>=9)setPhoto(photo+1);}
 });
}
