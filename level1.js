// LABOR 1 – DAS 3D-SCHATTENSPIEL
// Eigenständiges Modul für V5.7. Keine Codebilder: alle Schatten entstehen
// durch tatsächliche, perspektivisch konstruierte 3D-Körper und SpotLights.
import {THREE,TABLE,REACH,box,glassMaterial} from './engine.js?v=5.32';
import {installWallVideo} from './wall-video.js?v=5.28';

export const INSTRUCTIONS = "Suche die Lampen für Station A und B im Raum und stelle sie auf die markierten Plätze. Richte Lampenkopf und Skulptur mit Q/E/R/F so aus, dass die Schattenziffern erscheinen. Station A liefert die ersten zwei Ziffern, Station B die nächsten zwei. Station C ist ein Materialtest ohne Code. Am Fettfleck-Fotometer E suchst du eine Taschenlampe und das Fettfleckpapier, setzt beides auf A und B und verschiebst das Papier mit Q/E auf der Schiene, bis der Fleck verschwindet. Danach kürzt du das Verhältnis A : C und erhältst die letzten zwei Ziffern. Die Beamer an der Wand zeigen ergänzende Videos.";
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const M=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.55,...extra});
const Y=V(0,1,0), X=V(1,0,0), Z=V(0,0,1), FORWARD=V(0,0,1);
const rad=THREE.MathUtils.degToRad;
const SEGMENTS={0:'abcdef',1:'bc',2:'abdeg',3:'abcdg',4:'bcfg',5:'acdfg',6:'acdefg',7:'abc',8:'abcdefg',9:'abcdfg'};
const DIGITS='0123456789';
let previousCode='';
function randomCode(){let code;do{const bytes=new Uint32Array(4);crypto.getRandomValues(bytes);code=Array.from(bytes,n=>DIGITS[n%DIGITS.length]).join('');}while(code===previousCode);previousCode=code;return code;}
function cylinder(r1,r2,h,m,x=0,y=0,z=0,n=28){const a=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,n),m);a.position.set(x,y,z);a.castShadow=a.receiveShadow=true;return a;}
function rod(a,b,r,m){const d=b.clone().sub(a),mesh=cylinder(r,r,d.length(),m);mesh.position.copy(a).lerp(b,.5);mesh.quaternion.setFromUnitVectors(Y,d.normalize());return mesh;}
function sphere(r,m,p){const mesh=new THREE.Mesh(new THREE.SphereGeometry(r,20,14),m);mesh.position.copy(p);mesh.castShadow=mesh.receiveShadow=true;return mesh;}
function noShadow(o){o.traverse(n=>{if(n.isMesh)n.castShadow=false;});return o;}
function panel(text,w,h,bg='#17282f',fg='#e5f0eb'){
 const c=document.createElement('canvas');c.width=1024;c.height=Math.max(64,Math.round(1024*h/w));const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`bold ${Math.floor(c.height*.53)}px sans-serif`;ctx.fillText(text,512,c.height/2,970);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:t}));
}
function sign(engine,text,p,w=2.0,h=.23,yaw=0){const m=panel(text,w,h);m.position.copy(p);m.rotation.y=yaw;engine.add(m,{solid:false});return m;}

function wallInstruction(engine,{title='',lines=[],position,yaw=0,width=1.9,height=null,bg='#16262f',fg='#eff5f2',accent='#9cc6d2'}){
 const lineCount=Math.max(1,lines.length+(title?1:0));
 const h=height||Math.max(.42,.16*lineCount+.12);
 const c=document.createElement('canvas');c.width=1400;c.height=Math.round(1400*h/width);const ctx=c.getContext('2d');
 ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);ctx.strokeStyle=accent;ctx.lineWidth=10;ctx.strokeRect(5,5,c.width-10,c.height-10);
 ctx.fillStyle=fg;ctx.textAlign='left';ctx.textBaseline='top';let y=38;
 if(title){ctx.font='bold 52px system-ui';ctx.fillText(title,44,y,c.width-88);y+=72;}
 ctx.font='bold 34px system-ui';
 lines.forEach(line=>{ctx.fillText(line,44,y,c.width-88);y+=52;});
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(width,h),new THREE.MeshBasicMaterial({map:t,toneMapped:false}));
 mesh.position.copy(position);mesh.rotation.y=yaw;engine.add(mesh,{solid:false});return mesh;
}
function tablePlaque(engine,text,position,yaw=0,w=.84,h=.14,bg='#20333c',fg='#edf3ef'){
 const m=panel(text,w,h,bg,fg);m.position.copy(position);m.rotation.y=yaw;engine.add(m,{solid:false});return m;
}
function table(engine,cx,cz,w,d,wood=false,cart=false){
 const group=new THREE.Group();group.position.set(cx,0,cz);const steel=M(0x3c515a,{metalness:.65}),top=M(wood?0x996941:0x66767d,{metalness:wood?0:.55});
 group.add(box(w,.10,d,top,0,.75,0));for(const x of [-w/2+.13,w/2-.13])for(const z of [-d/2+.15,d/2-.15]){group.add(box(.10,.64,.10,steel,x,.40,z));if(cart){const wheel=cylinder(.085,.085,.06,M(0x24292e),x,.09,z);wheel.rotation.z=Math.PI/2;group.add(wheel);}else group.add(box(.16,.08,.16,steel,x,.04,z));}if(cart)group.add(box(w-.16,.06,d-.16,steel,0,.27,0));
 engine.addFurniture(group,new THREE.Box3(V(cx-w/2,0,cz-d/2),V(cx+w/2,.8,cz+d/2)));return group;
}
// Projektionskoordinaten: board + right*u + Y*v. Die Projektionsfläche
// liegt senkrecht zur zentralen Lichtachse. Die Lichtquelle ist ein Punkt.
function rect(u,v,w,h,angle=0){const a=Math.cos(angle),b=Math.sin(angle);return [[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(([x,y])=>[u+x*a-y*b,v+x*b+y*a]);}
function projectedSolid(source,board,right,poly,t0,t1,pivot,material){
 // Beide Stirnflächen liegen auf denselben vier Projektionsstrahlen.
 // P = S + t*(B-S); Rückprojektion auf die Leinwand ergibt exakt B.
 // Auch die endliche Balkendicke vergrössert die Schattenkontur nicht.
 const verts=[];for(const t of [t0,t1])for(const [u,v] of poly){const B=board.clone().addScaledVector(right,u).addScaledVector(Y,v);verts.push(...source.clone().lerp(B,t).sub(pivot).toArray());}
 // Gegen den Uhrzeigersinn von der Lichtquelle gesehen: Vorderseite nach aussen.
 const indices=[0,1,2,0,2,3,4,6,5,4,7,6,0,4,5,0,5,1,1,5,6,1,6,2,2,6,7,2,7,3,3,7,4,3,4,0];
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));g.setIndex(indices);g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
 const mesh=new THREE.Mesh(g,material);mesh.castShadow=mesh.receiveShadow=true;return mesh;
}
// Standard 7-Segment: a oben, b oben rechts, c unten rechts, d unten,
// e unten links, f oben links, g Mitte. Rechtecke mit kleinen Überlappungen
// an den Enden: geschlossene Kontur, keine Löcher und keine Zusatzbalken.
function digitSegments(digit,u,v,w=.54,h=.88){
 const active=SEGMENTS[String(digit)];if(!active)throw new RangeError('Ungültige Schattenziffer');
 const thick=Math.min(w,h)*.18, overlap=thick*.20;
 const top=v+h/2-thick/2,bottom=v-h/2+thick/2;
 const left=u-w/2+thick/2,right=u+w/2-thick/2;
 const upperStart=v-overlap,upperEnd=top+thick/4;
 const lowerStart=bottom-thick/4,lowerEnd=v+overlap;
 const map={a:[u,top,w,thick],g:[u,v,w,thick],d:[u,bottom,w,thick],
 f:[left,(upperStart+upperEnd)/2,thick,upperEnd-upperStart],b:[right,(upperStart+upperEnd)/2,thick,upperEnd-upperStart],
 e:[left,(lowerStart+lowerEnd)/2,thick,lowerEnd-lowerStart],c:[right,(lowerStart+lowerEnd)/2,thick,lowerEnd-lowerStart]};
 return [...active].map(key=>({key,poly:rect(...map[key])}));
}
// Ein massiver BoxGeometry-Körper je aktivem Segment, nicht fünf Fragmente.
// Die zwei Stirnflächen werden einzeln nach dem Strahlensatz skaliert.
// So bleiben selbst dicke Balken bei schrägen Randstrahlen konturtreu.
const SEGMENT_DEPTH={a:-.08,b:.08,c:-.08,d:.08,e:0,f:.08,g:0};
export function createShadowDigitSculpture(digit,{source,board,right,u=0,v=0,w=.54,h=.88,t=.54,pivot,material}){
 const group=new THREE.Group();
 const axis=board.clone().sub(source),distance=axis.length();
 if(Math.abs(axis.dot(right))>1e-6||Math.abs(axis.dot(Y))>1e-6||Math.abs(right.length()-1)>1e-6)throw new Error('Projektionsachse und Leinwand müssen orthogonal sein');
 if(!pivot){pivot=source.clone().lerp(board.clone().addScaledVector(right,u).addScaledVector(Y,v),t);group.position.copy(pivot);}
 const segments=digitSegments(digit,u,v,w,h);
 for(const {key,poly} of segments){
   const xs=poly.map(q=>q[0]),ys=poly.map(q=>q[1]);
   const left=Math.min(...xs),rightEdge=Math.max(...xs),bottom=Math.min(...ys),top=Math.max(...ys);
   const cu=(left+rightEdge)/2,cv=(bottom+top)/2;
   const depth=SEGMENT_DEPTH[key],thickness=.028;
   const geometry=new THREE.BoxGeometry(rightEdge-left,top-bottom,thickness);
   const pos=geometry.getAttribute('position');
   for(let i=0;i<pos.count;i++){
     // +Z im BoxGeometry ist die dem Licht zugewandte Seite.
     const factor=t+(depth-pos.getZ(i))/distance;
     if(factor<=0||factor>=1)throw new Error('Balken ausserhalb der optischen Strecke');
     const endpoint=board.clone().addScaledVector(right,cu+pos.getX(i)).addScaledVector(Y,cv+pos.getY(i));
     const point=source.clone().lerp(endpoint,factor).sub(pivot);
     pos.setXYZ(i,point.x,point.y,point.z);
   }
   pos.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingBox();geometry.computeBoundingSphere();
   const mesh=new THREE.Mesh(geometry,material);mesh.name='Segment '+key;mesh.castShadow=true;mesh.receiveShadow=true;group.add(mesh);
 }
 group.userData.segmentCount=segments.length;
 return group;
}
function stand(engine,pivot){const steel=M(0x45555b,{metalness:.7});const base=cylinder(.14,.17,.08,steel,pivot.x,.84,pivot.z);base.castShadow=false;engine.add(base);const shaft=noShadow(rod(V(pivot.x,.88,pivot.z),pivot,.018,glassMaterial({color:0xc9e4ed,transmission:.95,thickness:.016})));engine.add(shaft,{solid:false});}
function sculpture(engine,{source,board,right,digits=null,polys=null,centerU=0,t=.54,initial=90,name='Schattenskulptur',rotatable=true}){
 const pivot=source.clone().lerp(board.clone().addScaledVector(right,centerU),t),group=new THREE.Group();group.name=name;group.position.copy(pivot);
 const metal=M(0x53626a,{metalness:.73,roughness:.31,side:THREE.DoubleSide});
 if(digits){
   for(const spec of digits)group.add(createShadowDigitSculpture(spec.digit,{source,board,right,t,pivot,material:metal,...spec}));
 }else{
   // Station C: Warnsymbol, kein Bestandteil des Zahlencodes.
   const distance=source.distanceTo(board);for(let i=0;i<polys.length;i++){const f=t+[-.06,.05,0][i%3]/distance;group.add(projectedSolid(source,board,right,polys[i],f,f+.022/distance,pivot,metal));}
 }
 // Keine Hilfsdrähte oder Streben bei den Ziffern. Nur die Balken werfen Schatten.
 // Das Warnsymbol behält seine transparenten mechanischen Halterungen.
 if(!digits){const acrylic=glassMaterial({color:0xa9c6d2,transmission:.92,roughness:.12,thickness:.012});for(const part of group.children.slice()){const attach=part.geometry.boundingBox.getCenter(V());if(attach.length()>.025){const support=rod(V(),attach,.008,acrylic);support.castShadow=false;group.add(support);}}}
 stand(engine,pivot);
 // Keine 180°-Startstellung: bei symmetrischen Ziffern könnte diese bereits
 // lesbar sein. ±90° zeigen zunächst die tiefengestaffelte Kante.
 group.quaternion.setFromAxisAngle(Y,rad(initial));
 engine.register(group,{rotatable,rotationStep:90,fixedPivot:true,solid:true,compoundCollider:true});return group;
}
function screen(engine,center,width,height,yaw=0){
 const m=box(width,height,.045,M(0xf2f1e7,{roughness:.96}),center.x,center.y,center.z);
 m.rotation.y=yaw;m.castShadow=false;m.receiveShadow=true;engine.add(m);
 const bottom=center.y-height/2,rail=M(0x45555b,{metalness:.4});
 if(bottom>.81)for(const u of [-width/2+.045,width/2-.045]){
  const x=center.x+u*Math.cos(yaw),z=center.z-u*Math.sin(yaw);
  engine.add(box(.045,bottom-.8,.045,rail,x,(bottom+.8)/2,z));
 }return m;
}
// Die komplette Lampe ist tragbar. Nur der Kopf rotiert um Weltachsen.
// Die Sollposition des Lichtaustritts ist der optische Kalibrierpunkt, nicht
// die Kamera. Beim Verschieben wandern SpotLight und Zielpunkt tatsächlich mit.
// Bewegliche Gelenkarmlampe: der Ursprung des Kopfes ist die Spitze der Birne.
// Die offene Seite des Schirms ist lokal +Z (Object3D.lookAt richtet +Z aus).
export function lamp(engine,source,target,initialPitch,name,intensity,angle=42,pitchAxis=X,offset=V(),calibrate=true){
 const basePos=V(source.x,.8,source.z),metal=M(0x33424c,{metalness:.67,roughness:.35}),shade=M(0x2b6771,{metalness:.50,roughness:.38,side:THREE.DoubleSide});
 const base=new THREE.Group();base.name=name;base.position.copy(basePos).add(offset);
 base.add(cylinder(.15,.18,.09,metal,0,.045,0));
 // Der Rig speichert die Weltrotation; der sichtbare Kopf folgt dem echten Ziel.
 const aimRig=new THREE.Group();aimRig.position.set(0,source.y-.8,0);base.add(aimRig);
 const lampHead=new THREE.Group();lampHead.name=name+' – Lampenkopf';aimRig.add(lampHead);
 const shell=new THREE.Mesh(new THREE.CylinderGeometry(.14,.063,.17,32,1,true),shade);
 shell.rotation.x=Math.PI/2;shell.position.z=-.11;shell.castShadow=true;shell.receiveShadow=true;lampHead.add(shell);
 const cap=cylinder(.065,.065,.035,metal,0,0,-.21);cap.rotation.x=Math.PI/2;lampHead.add(cap);
 const bulbMat=M(0xffe4b4,{emissive:0xffd294,emissiveIntensity:0});
 const bulb=sphere(.035,bulbMat,V(0,0,-.035));bulb.castShadow=false;lampHead.add(bulb);
 const elbow=V(0,0,-.265);lampHead.add(rod(V(0,0,-.21),elbow,.025,metal),sphere(.040,metal,elbow));
 const arm=new THREE.Mesh(new THREE.CylinderGeometry(.027,.036,1,20),metal);arm.castShadow=arm.receiveShadow=true;base.add(arm);
 const lower=V(0,.095,0);base.add(sphere(.048,metal,lower));
 const spotLight=new THREE.SpotLight(0xfff3d9,0,5,rad(angle),.09,2);
 spotLight.castShadow=true;spotLight.visible=false;spotLight.shadow.mapSize.set(2048,2048);spotLight.shadow.camera.near=.025;spotLight.shadow.camera.far=5;
 spotLight.shadow.bias=-.000012;spotLight.shadow.normalBias=0;spotLight.shadow.radius=1;
 spotLight.target=new THREE.Object3D();
 const correct=new THREE.Quaternion().setFromUnitVectors(FORWARD,target.clone().sub(source).normalize());
 aimRig.quaternion.copy(new THREE.Quaternion().setFromAxisAngle(pitchAxis,rad(initialPitch)).multiply(correct));
 const swMat=M(0xa63228,{emissive:0x6b1715,emissiveIntensity:.5});base.add(box(.085,.055,.09,swMat,0,.095,.10));
 let on=false;function toggle(){on=!on;spotLight.visible=on;spotLight.intensity=on?intensity:0;bulbMat.emissiveIntensity=on?3:0;swMat.color.setHex(on?0x37b978:0xa63228);swMat.emissive.setHex(on?0x176638:0x6b1715);}
 let ring=null;
 if(calibrate){ring=new THREE.Mesh(new THREE.RingGeometry(.192,.216,48),new THREE.MeshBasicMaterial({color:0xb6aaa0,side:THREE.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.copy(basePos).add(V(0,.002,0));engine.add(ring,{solid:false});}
 engine.register(base,{draggable:true,interactive:true,rotatable:true,rotationTarget:aimRig,rotationStep:15,rotationLabel:'Lampenkopf',fixedPivot:true,compoundCollider:true,placementAnchor:true,footRadius:.18,lift:.12,surface:'both',onRightClick:toggle,onRotationPose:update,onMove:update,
  onDrop(obj,e){if(calibrate&&Math.abs(obj.position.y-.8)<=.025){const shift=basePos.clone().sub(obj.position);shift.y=0;
   if(shift.length()<=.22&&e.withinReach(obj)&&basePos.distanceTo(e.camera.position)<=REACH){const obstacles=e.obstacles(obj);if(e.collisionBoxes(obj).every(b=>e.validBounds(b.translate(shift),obstacles)))e.moveSolid(obj,shift);}}update();}
 });
 function update(){
   // 1. Tatsächliche Spitze der Birne in Weltkoordinaten.
   const lightPos=lampHead.getWorldPosition(V());
   const direction=FORWARD.clone().applyQuaternion(aimRig.getWorldQuaternion(new THREE.Quaternion())).normalize();
   spotLight.position.copy(lightPos);
   // 2. Eigenständiges Ziel direkt in der Hauptszene, ebenfalls World Space.
   spotLight.target.position.copy(lightPos).addScaledVector(direction,4);
   spotLight.target.updateWorldMatrix(true,false);
   // 3. Der sichtbare Schirm schaut exakt auf dasselbe Ziel (+Z-Achse).
   lampHead.lookAt(spotLight.target.position);
   lampHead.updateWorldMatrix(true,true);
   const p=base.worldToLocal(lampHead.localToWorld(elbow.clone())),delta=p.clone().sub(lower);
   arm.position.copy(lower).lerp(p,.5);arm.scale.y=delta.length();arm.quaternion.setFromUnitVectors(Y,delta.normalize());
   if(ring)ring.material.color.setHex(base.position.distanceTo(basePos)<.018?0x70d9a6:0xb6aaa0);
   // Messbarer Gleichlauf: Lampenöffnung und Lichtachse sind identisch.
   const opening=FORWARD.clone().applyQuaternion(lampHead.getWorldQuaternion(new THREE.Quaternion())).normalize();
   const ray=spotLight.target.position.clone().sub(spotLight.position).normalize();
   base.userData.lightAxisDot=opening.dot(ray);
   if(base.userData.lightAxisDot<1-1e-8)throw new Error('Lichtachse und Lampenschirm stimmen nicht überein');
 }
 // Engine fügt Licht und Target ausdrücklich per scene.add in die Hauptszene ein.
 engine.trackSpotLight(spotLight,update,{external:true});
 return {update,head:lampHead,light:spotLight,base};
}
// Taschenlampe: lokaler Nullpunkt liegt vorn an der Linse, +Z ist geradeaus.
export function createFlashlight(engine,x,z,yaw=0){
 const flashlight=new THREE.Group();flashlight.name='Taschenlampe';flashlight.position.set(x,.878,z);flashlight.rotation.y=yaw;
 const metal=M(0x465862,{metalness:.65}),dark=M(0x28333b);
 const body=cylinder(.055,.055,.26,metal,0,0,-.205);body.rotation.x=Math.PI/2;
 const cap=cylinder(.078,.07,.075,dark,0,0,-.0395);cap.rotation.x=Math.PI/2;
 const bulbMat=M(0xf1d8a8,{emissive:0xffd08a,emissiveIntensity:0});
 const lens=cylinder(.060,.060,.006,bulbMat,0,0,-.003);lens.rotation.x=Math.PI/2;lens.castShadow=false;
 flashlight.add(body,cap,lens);
 const spotLight=new THREE.SpotLight(0xffe3a4,6.0,8.0,Math.PI/5,.2,1);
 spotLight.position.set(0,0,0);spotLight.castShadow=true;spotLight.shadow.mapSize.set(2048,2048);
 spotLight.shadow.camera.near=.1;spotLight.shadow.camera.far=6.0;spotLight.shadow.bias=-.00005;spotLight.shadow.normalBias=0;
 // Three.js übernimmt bei SpotLights sonst distance als Shadow-Far-Wert.
 const updateShadow=spotLight.shadow.updateMatrices;
 spotLight.shadow.updateMatrices=function(light,...args){const distance=light.distance;try{light.distance=6.0;return updateShadow.call(this,light,...args);}finally{light.distance=distance;}};
 flashlight.add(spotLight);flashlight.add(spotLight.target);spotLight.target.position.set(0,0,1);
 let on=false;spotLight.intensity=0;spotLight.visible=false;
 function toggle(){on=!on;spotLight.visible=on;spotLight.intensity=on?6.0:0;bulbMat.emissiveIntensity=on?3:0;}
 engine.register(flashlight,{draggable:true,rotatable:true,rotationStep:15,interactive:true,compoundCollider:true,onRightClick:toggle});
 engine.trackSpotLight(spotLight,null);
 return flashlight;
}
function microscope(engine,x,z){const g=new THREE.Group();g.position.set(x,.8,z);const m=M(0xd2d7cf),dark=M(0x303a40,{metalness:.5});g.add(box(.36,.09,.40,dark,0,.045,0),box(.11,.49,.13,m,0,.30,-.12),box(.30,.05,.25,dark,0,.23,.04));const tube=cylinder(.055,.075,.30,m,0,.48,.04);tube.rotation.x=-.35;g.add(tube,cylinder(.078,.078,.055,dark,0,.63,.095),cylinder(.035,.045,.12,dark,0,.31,.0));let on=false;const light=new THREE.PointLight(0xffe6aa,0,.7);light.position.set(0,.20,.04);g.add(light);engine.register(g,{draggable:true,interactive:true,rotatable:true,onRightClick(){on=!on;light.intensity=on?2:0;}});}
function bottles(engine,x,y,z,n=4){const g=new THREE.Group();g.position.set(x,y,z);for(let i=0;i<n;i++){const col=[0x32b4c3,0x97d85d,0xe08b37,0xad77d3][i%4];const a=cylinder(.06,.072,.28,glassMaterial({color:col,transmission:.62,roughness:.18}),0,.16,i*.17);a.castShadow=false;g.add(a,cylinder(.041,.041,.055,M(col,{emissive:col,emissiveIntensity:.55}),0,.32,i*.17));}engine.add(g);}
function testTubes(engine,x,z){const g=new THREE.Group();g.position.set(x,.8,z);const wood=M(0x93693e);g.add(box(.23,.06,.60,wood,0,.03,0),box(.23,.045,.60,wood,0,.24,0),box(.04,.24,.04,wood,-.09,.12,-.26),box(.04,.24,.04,wood,.09,.12,.26));for(let i=0;i<4;i++){const dz=(i-1.5)*.13,col=[0xd14b51,0x43b9da,0x63c969,0xffbe50][i];const tube=new THREE.Mesh(new THREE.CylinderGeometry(.043,.043,.37,24,1,true),glassMaterial({color:0xe1f0f5,transmission:.85,thickness:.025}));tube.position.set(0,.24,dz);tube.castShadow=false;g.add(tube);const liquid=cylinder(.034,.034,.18,M(col,{emissive:col,emissiveIntensity:.18}),0,.16,dz);g.add(liquid,sphere(.034,M(col),V(0,.07,dz)));}engine.register(g,{draggable:true,rotatable:true});}
function oscilloscope(engine,x,z){const g=new THREE.Group();g.position.set(x,.8,z);const m=M(0x66736b);g.add(box(.48,.38,.34,m,0,.19,0),box(.04,.25,.31,M(0x17282a),.25,.22,0));const c=document.createElement('canvas');c.width=320;c.height=200;const ctx=c.getContext('2d'),tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const face=new THREE.Mesh(new THREE.PlaneGeometry(.26,.20),new THREE.MeshBasicMaterial({map:tex}));face.rotation.y=Math.PI/2;face.position.set(.272,.23,0);g.add(face);let on=true;engine.register(g,{draggable:true,rotatable:true,interactive:true,onRightClick(){on=!on;}});let phase=0;return dt=>{if(on)phase+=dt*5;ctx.fillStyle='#081e14';ctx.fillRect(0,0,320,200);if(!on){tex.needsUpdate=true;return;}ctx.strokeStyle='#204d32';ctx.lineWidth=1;for(let x=0;x<=320;x+=32){ctx.beginPath();ctx.moveTo(x,0);ctx.lineTo(x,200);ctx.stroke();}for(let y=0;y<=200;y+=25){ctx.beginPath();ctx.moveTo(0,y);ctx.lineTo(320,y);ctx.stroke();}ctx.strokeStyle='#74ff9b';ctx.lineWidth=3;ctx.beginPath();for(let x=0;x<320;x++){const y=100+53*Math.sin(x*.045+phase);x?ctx.lineTo(x,y):ctx.moveTo(x,y);}ctx.stroke();tex.needsUpdate=true;};}
function fan(engine,x,z){const g=new THREE.Group();g.position.set(x,.8,z);g.rotation.y=-Math.PI/2;const metal=M(0x455762,{metalness:.6});g.add(cylinder(.20,.23,.08,metal,0,.04,0),rod(V(0,.08,0),V(0,.38,0),.04,metal));const hub=new THREE.Group();hub.position.set(0,.40,.035);g.add(hub);const rim=new THREE.Mesh(new THREE.TorusGeometry(.23,.018,10,40),metal);rim.position.set(0,.40,.04);g.add(rim);for(let i=0;i<5;i++){const blade=new THREE.Group();blade.rotation.z=i*Math.PI*2/5;blade.add(box(.075,.16,.025,M(0xa2b4b7),.03,.11,0));hub.add(blade);}hub.add(sphere(.06,metal,V()));let on=false;engine.register(g,{draggable:true,rotatable:true,interactive:true,onRightClick(){on=!on;}});return dt=>{if(on)hub.rotation.z+=dt*17;};}
function poster(engine,position,yaw){const c=document.createElement('canvas');c.width=900;c.height=480;const ctx=c.getContext('2d');ctx.fillStyle='#e8e8dc';ctx.fillRect(0,0,900,480);ctx.fillStyle='#263942';ctx.font='bold 48px sans-serif';ctx.fillText('LICHT · SPEKTRUM',60,70);ctx.strokeStyle='#82959c';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(320,125);ctx.lineTo(215,365);ctx.lineTo(450,365);ctx.closePath();ctx.stroke();ctx.strokeStyle='#f7ffff';ctx.lineWidth=12;ctx.beginPath();ctx.moveTo(30,230);ctx.lineTo(274,230);ctx.stroke();['#cb3035','#ea842e','#e2c43d','#40b369','#3c86d9','#6859b7'].forEach((co,i)=>{ctx.strokeStyle=co;ctx.lineWidth=8;ctx.beginPath();ctx.moveTo(400,255);ctx.lineTo(855,190+i*34);ctx.stroke();});const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const mesh=new THREE.Mesh(new THREE.PlaneGeometry(2.5,1.33),new THREE.MeshBasicMaterial({map:t}));mesh.position.copy(position);mesh.rotation.y=yaw;engine.add(mesh,{solid:false});}
function terminal(engine,code,photometer){const g=new THREE.Group();g.name='Zahlen-Keypad';g.position.set(1.99,1.66,-8.16);const metal=M(0x23323d,{metalness:.5});g.add(box(.56,.75,.22,metal));const display=panel('PIN  • • • • • •',.45,.14,'#071b1c','#91f5cb');display.position.set(0,.24,.116);g.add(display);for(let i=0;i<12;i++){const x=(i%3-1)*.14,y=.07-Math.floor(i/3)*.127;g.add(box(.105,.09,.035,M(0x72838a),x,y,.126));const label=panel(['1','2','3','4','5','6','7','8','9','C','0','OK'][i],.09,.075,'#52656b','#ffffff');label.position.set(x,y,.146);g.add(label);}engine.register(g,{interactive:true,onClick(){engine.requestCode({title:'Zahlen-Keypad · Labor 1',numeric:true,length:6,source:g,check:value=>photometer.solved&&/^\d{6}$/.test(value)&&value===code+photometer.code});}});}
function prop(engine,kind,x,z,variant=0){
 if(kind==='Taschenlampe')return createFlashlight(engine,x,z,variant);
 const g=new THREE.Group();g.name=kind;g.position.set(x,.8,z);const metal=M(0x465862,{metalness:.65}),dark=M(0x28333b),colors=[0xcc5350,0x54aab4,0xe2b449,0x609f75],col=colors[variant%4];
 let toggle=null;
 if(kind==='Werkzeugkiste'){g.add(box(.38,.21,.29,M(col),0,.105,0),box(.17,.045,.055,dark,0,.233,0));}
 else if(kind==='Glasprisma'){const shape=new THREE.Shape();shape.moveTo(-.14,0);shape.lineTo(.14,0);shape.lineTo(0,.24);shape.closePath();const mesh=new THREE.Mesh(new THREE.ExtrudeGeometry(shape,{depth:.20,bevelEnabled:false}),glassMaterial({color:0xd2ecf2,transmission:.86}));mesh.position.z=-.10;mesh.castShadow=false;g.add(mesh);}
 else if(kind==='Farbfilter'||kind==='Spiegel'||kind==='Linse'){g.add(box(.29,.055,.24,dark,0,.0275,0),box(.035,.20,.035,metal,0,.13,0));const m=kind==='Spiegel'?M(0xd6e0e5,{metalness:.95,roughness:.08}):glassMaterial({color:kind==='Farbfilter'?col:0xc2e8f4,transmission:.78});const mesh=kind==='Linse'?new THREE.Mesh(new THREE.SphereGeometry(.13,28,16),m):box(.25,.25,.026,m);if(kind==='Linse')mesh.scale.z=.22;mesh.position.y=.29;mesh.castShadow=kind==='Spiegel';g.add(mesh);}
 else if(kind==='Signalgerät'){const m=M(col,{emissive:col,emissiveIntensity:0});g.add(box(.24,.09,.21,dark,0,.045,0),cylinder(.065,.09,.13,m,0,.155,0));let on=false;toggle=()=>{on=!on;m.emissiveIntensity=on?3:0;};}
 else if(kind==='Schraubenschlüssel'){g.add(box(.05,.035,.28,metal,0,.0175,0));const ring=new THREE.Mesh(new THREE.TorusGeometry(.055,.017,8,18),metal);ring.rotation.x=Math.PI/2;ring.position.set(0,.017,.14);g.add(ring);}
 else if(kind==='Messgerät'){g.add(box(.27,.27,.17,dark,0,.135,0));const m=panel('0  •  50  •  100',.23,.10,'#e0e0d7','#26333a');m.position.set(0,.20,.087);g.add(m);const pointer=box(.018,.09,.016,M(col),0,.095,.10);g.add(pointer);toggle=()=>{pointer.rotation.z+=Math.PI/4;};}
 else if(kind==='Glasflasche'){const m=glassMaterial({color:col,transmission:.72});const a=cylinder(.085,.085,.22,m,0,.11,0),b=cylinder(.032,.085,.08,m,0,.26,0),c=cylinder(.032,.032,.07,m,0,.335,0);for(const q of [a,b,c])q.castShadow=false;g.add(a,b,c,cylinder(.038,.038,.045,dark,0,.39,0));}
 else{g.add(box(.19,.19,.19,M(col),0,.095,0));}
 engine.register(g,{draggable:true,rotatable:true,rotationStep:['Spiegel','Linse','Farbfilter'].includes(kind)?15:90,interactive:!!toggle,onRightClick:toggle||undefined});return g;
}
// Original-Lehrtafeln, ohne Zuschnitt, Beschriftung oder inhaltliche Änderung.
function wallChart(engine,file,p,yaw,pixelW,pixelH,height){
 const width=height*pixelW/pixelH;const frame=new THREE.Group();frame.position.copy(p);frame.rotation.y=yaw;
 frame.add(box(width+.09,height+.09,.045,M(0x273740),0,0,-.02));
 const texture=new THREE.TextureLoader().load(new URL(`./assets/${file}`,import.meta.url).href);
 texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=Math.min(8,engine.renderer.capabilities.getMaxAnisotropy());
 const image=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));image.position.z=.015;frame.add(image);engine.add(frame,{solid:false});
}
// Station E: Bunsen-Fettfleckfotometer. Zwei einander zugewandte Lichtquellen,
// E=I/d², spiegelbildlicher Kontrast auf den beiden Papierseiten.
// Die Messskala ist eine kalibrierte gemeinsame Einheit für d², nicht für d.
export function photometerGcd(a,b){while(b){[a,b]=[b,a%b];}return a;}
export function photometerModel(a,b,k,L=2.90){
 if(![a,b,k].every(Number.isInteger)||a<1||a>9||b<1||b>9||a===b||photometerGcd(a,b)!==1||k<2||k>3)throw new RangeError('Ungültiges Lichtstärkenverhältnis');
 const target=L*Math.sqrt(a)/(Math.sqrt(a)+Math.sqrt(b));
 const unit=L*L/(k*(Math.sqrt(a)+Math.sqrt(b))**2);
 return {a,b,k,L,target,unit,ratio:`${a}${b}`,
  measure(d,on=true){const r=L-d,EA=on?6/(d*d):0,EC=(6*b/a)/(r*r);return {EA,EC,rawA:Math.round(d*d/unit),rawC:Math.round(r*r/unit),balanced:on&&Math.abs(d-target)<=.009&&Math.round(d*d/unit)===k*a&&Math.round(r*r/unit)===k*b};}};
}

function installGreasePhotometer(engine){
 const pairs=[];for(let a=1;a<=9;a++)for(let b=1;b<=9;b++)if(a!==b&&photometerGcd(a,b)===1)pairs.push([a,b]);
 const rnd=new Uint32Array(2);crypto.getRandomValues(rnd);const [a,b]=pairs[rnd[0]%pairs.length],model=photometerModel(a,b,2+rnd[1]%2);
 const AX=-4.55,CX=AX+model.L,ZR=5.55,YR=1.12,CENTRE=(AX+CX)/2;
 const steel=M(0x3c4d56,{metalness:.6}),dark=M(0x273138),pale=M(0x97a4aa);
 table(engine,CENTRE,ZR,4.20,1.30,true);
 table(engine,-6.55,4.35,2.20,1.15,true);
 wallInstruction(engine,{title:'E · FETTFLECK-FOTOMETER',lines:['1 Lampe suchen, auf A setzen, mit Rechtsklick einschalten.','2 Fettfleckpapier finden und auf B setzen.','3 Papierwagen anklicken und mit Q / E rasterweise verschieben.','4 Wenn der Fleck verschwindet: «Brüche kürzen» öffnen.'],position:V(CENTRE,1.78,7.83),yaw:Math.PI,width:3.65,height:.82});
 wallInstruction(engine,{title:'Materialtisch',lines:['Hier steht das Fettfleckpapier zwischen ähnlichen Filtern.'],position:V(-6.55,1.44,4.96),yaw:Math.PI/2,width:1.8,height:.34});
 tablePlaque(engine,'A · Lampe',V(AX-.12,.93,ZR-.42),Math.PI,.70,.12);
 tablePlaque(engine,'B · Papier',V(CENTRE,.93,ZR-.42),Math.PI,.74,.12);
 tablePlaque(engine,'C · Referenz',V(CX+.13,.93,ZR-.42),Math.PI,.82,.12);
 for(const z of [-.13,.13])engine.add(box(3.26,.055,.045,steel,CENTRE,.835,ZR+z),{solid:false});
 const scaleCanvas=document.createElement('canvas');scaleCanvas.width=1600;scaleCanvas.height=116;const sc=scaleCanvas.getContext('2d');
 sc.fillStyle='#d2d4ce';sc.fillRect(0,0,1600,116);sc.strokeStyle='#253239';sc.fillStyle='#253239';sc.font='23px system-ui';sc.textAlign='center';
 for(let n=0;n<=290;n+=5){const x=25+n/290*1550;sc.beginPath();sc.moveTo(x,0);sc.lineTo(x,n%50===0?53:n%10===0?36:20);sc.stroke();if(n%50===0||n===290)sc.fillText(String(n),x,88);}sc.fillText('cm',1520,111);
 const st=new THREE.CanvasTexture(scaleCanvas);st.colorSpace=THREE.SRGBColorSpace;
 const scaleMesh=new THREE.Mesh(new THREE.PlaneGeometry(2.99,.21),new THREE.MeshBasicMaterial({map:st,toneMapped:false}));scaleMesh.rotation.x=-Math.PI/2;scaleMesh.position.set(CENTRE,.865,ZR+.28);engine.add(scaleMesh,{solid:false});
 function cradle(x){const g=new THREE.Group();g.position.set(x,0,ZR);g.add(box(.40,.055,.33,steel,0,.855,0),box(.20,.16,.23,dark,0,.955,0),box(.30,.065,.055,pale,0,1.057,-.105),box(.30,.065,.055,pale,0,1.057,.105));engine.add(g,{solid:false});return g;}
 cradle(AX-.12);cradle(CX+.13);
 const ref=new THREE.Group();ref.position.set(CX,YR,ZR);ref.rotation.y=-Math.PI/2;
 const housing=cylinder(.09,.075,.29,dark,0,0,-.15);housing.rotation.x=Math.PI/2;
 const bulb=cylinder(.065,.065,.012,M(0xffe8c4,{emissive:0xffe8c4,emissiveIntensity:1.0}),0,0,-.003);bulb.rotation.x=Math.PI/2;ref.add(housing,bulb);engine.add(ref,{solid:false});
 const reference=new THREE.SpotLight(0xffe3a4,6*b/a,0,Math.PI/5,.18,2);reference.position.set(CX,YR,ZR);reference.target.position.set(AX,YR,ZR);reference.castShadow=false;engine.add(reference,{solid:false});engine.add(reference.target,{solid:false});
 const carriage=new THREE.Group();carriage.position.set(CENTRE,0,ZR);carriage.add(box(.20,.07,.35,steel,0,.90,0));engine.add(carriage,{solid:false});
 let mountedLamp=null,paperMounted=false,paperX=CENTRE,solved=false,dialogClose=null,lastVisual='';
 function aimNear(point,radius){engine.setRay();const ray=engine.ray.ray;const t=point.clone().sub(ray.origin).dot(ray.direction);return t>0&&t<=engine.interactionReach+.03&&ray.at(t,V()).distanceTo(point)<=radius;}
 function railAim(){engine.setRay();const ray=engine.ray.ray;if(Math.abs(ray.direction.y)<.05)return null;const t=(YR-ray.origin.y)/ray.direction.y;if(t<=0||t>engine.interactionReach+.04)return null;const p=ray.at(t,V());if(Math.abs(p.z-ZR)>.30||p.x<AX+.34||p.x>CX-.34)return null;return p.x;}
 function alignPaper(x){paperX=THREE.MathUtils.clamp(Math.round((x-AX)*100)/100+AX,AX+.36,CX-.36);paper.position.set(paperX,.935,ZR);paper.rotation.set(0,Math.PI/2,0);paper.updateMatrixWorld(true);carriage.position.x=paperX;lastVisual='';}
 for(const [lamp,opts] of engine.objects){if(lamp.name!=='Taschenlampe')continue;const light=lamp.children.find(o=>o.isSpotLight);if(!light)continue;const orig={decay:light.decay,distance:light.distance,shadow:light.castShadow,rotatable:opts.rotatable};
  const oldGrab=opts.onGrab,oldPlace=opts.onHeldPlace,oldMounted=opts.isMounted;
  opts.onHeldPlace=(obj,lab)=>{if(!mountedLamp&&aimNear(V(AX-.12,YR,ZR),.37)){mountedLamp=lamp;lamp.position.set(AX,YR,ZR);lamp.rotation.set(0,Math.PI/2,0);light.decay=2;light.distance=0;light.castShadow=false;opts.rotatable=false;lamp.updateMatrixWorld(true);lastVisual='';return true;}return oldPlace?.(obj,lab);};
  opts.onGrab=(obj,lab)=>{if(oldGrab?.(obj,lab)===false)return false;if(mountedLamp===lamp){mountedLamp=null;Object.assign(light,{decay:orig.decay,distance:orig.distance,castShadow:orig.shadow});opts.rotatable=orig.rotatable;lastVisual='';}return true;};
  opts.isMounted=(obj,lab)=>mountedLamp===lamp||!!oldMounted?.(obj,lab);
 }
 const makePaperFace=()=>{const c=document.createElement('canvas');c.width=c.height=256;const ctx=c.getContext('2d'),t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return {c,ctx,t};};
 const left=makePaperFace(),right=makePaperFace();
 function paint(face,plain,spot){const {ctx,t}=face;const grey=x=>`rgb(${x},${x},${x})`;ctx.fillStyle=grey(plain);ctx.fillRect(0,0,256,256);ctx.fillStyle=grey(spot);ctx.beginPath();ctx.arc(128,128,51,0,Math.PI*2);ctx.fill();t.needsUpdate=true;}
 paint(left,220,163);paint(right,220,163);
 const paper=new THREE.Group();paper.name='Papier mit Fettfleck';
 paper.add(box(.27,.055,.22,dark,0,.0275,0),box(.038,.055,.04,steel,0,.065,0));
 const pf=box(.31,.31,.028,steel,0,.185,0);paper.add(pf);
 const front=new THREE.Mesh(new THREE.PlaneGeometry(.275,.275),new THREE.MeshBasicMaterial({map:right.t,toneMapped:false}));front.position.set(0,.185,.016);
 const back=new THREE.Mesh(new THREE.PlaneGeometry(.275,.275),new THREE.MeshBasicMaterial({map:left.t,toneMapped:false}));back.position.set(0,.185,-.016);back.rotation.y=Math.PI;paper.add(front,back);
 const slot=rnd[1]%6;for(let i=0;i<6;i++){const x=-7.25+i*.28;if(i===slot){paper.position.set(x,.8,4.35);continue;}prop(engine,'Farbfilter',x,4.35,i);} 
 engine.register(paper,{draggable:true,rotatable:false,compoundCollider:true,surface:'both',hoverHint:'Papier mit Fettfleck',isMounted:()=>paperMounted,
  onGrab(){paperMounted=false;lastVisual='';return true;},
  onHeldPlace(){const x=railAim();if(x===null&&!aimNear(V(CENTRE,YR,ZR),.35))return;paperMounted=true;alignPaper(x??CENTRE);return true;}});
 function shift(amount){if(!paperMounted){engine.showInteractionNotice('Setze zuerst das Fettfleckpapier auf B.');return;}alignPaper(paperX+amount);}
 let movementNoticeShown=false;
 engine.register(carriage,{solid:false,interactive:true,hoverHint:'Papierwagen wählen · Q / E verschieben',onClick(){if(!movementNoticeShown){engine.showInteractionNotice('Papierwagen gewählt: mit Q / E in 1-cm-Schritten verschieben.');movementNoticeShown=true;}}});
 const onKey=e=>{if(engine.state!=='playing'||engine.dialogOpen||engine.held||!paperMounted)return;if(engine.selected!==carriage)return;if(e.repeat)return;if(e.code==='KeyQ'){e.preventDefault();shift(-.01);}if(e.code==='KeyE'){e.preventDefault();shift(.01);}};
 window.addEventListener('keydown',onKey);
 function button(text,x,w,fn){const g=new THREE.Group();g.position.set(x,.99,ZR-.46);g.add(box(w,.15,.08,dark));const label=panel(text,w-.035,.115,'#294b58','#f5f5ec');label.position.z=.043;g.add(label);engine.register(g,{solid:false,interactive:true,hoverHint:text,onClick:fn});return g;}
 button('Brüche kürzen',CENTRE,1.02,openRatio);
 const rewardCanvas=document.createElement('canvas');rewardCanvas.width=768;rewardCanvas.height=150;const rc=rewardCanvas.getContext('2d');const rt=new THREE.CanvasTexture(rewardCanvas);rt.colorSpace=THREE.SRGBColorSpace;
 const reward=new THREE.Mesh(new THREE.PlaneGeometry(1.36,.265),new THREE.MeshBasicMaterial({map:rt,toneMapped:false}));reward.position.set(CENTRE,2.32,7.17);reward.rotation.y=Math.PI;reward.visible=false;engine.add(reward,{solid:false});
 function lampOn(){return !!mountedLamp?.children.find(o=>o.isSpotLight&&o.intensity>0&&o.visible);}
 function openRatio(){if(solved){engine.showInteractionNotice('Ziffern 5 und 6: '+model.ratio);return;}if(!mountedLamp||!lampOn()||!paperMounted){engine.showInteractionNotice('Taschenlampe auf A einschalten und Fettfleckpapier auf B setzen.');return;}const m=model.measure(paperX-AX);if(!m.balanced){engine.showInteractionNotice('Verschiebe das Papier, bis der Fettfleck verschwindet.');return;}
  const dialog=document.createElement('dialog');dialog.setAttribute('aria-label','Brüche kürzen');Object.assign(dialog.style,{width:'min(92vw,520px)',padding:'24px',color:'#edf5f3',background:'#182b35',border:'1px solid #77929c',borderRadius:'10px'});
  const title=document.createElement('h2');title.textContent='Brüche kürzen';const info=document.createElement('p');info.textContent='Messwerte der quadrierten Abstände (gemeinsame Einheit, gerundet). Kürze das Verhältnis vollständig.';
  const fraction=document.createElement('div');fraction.textContent=`${m.rawA} : ${m.rawC}`;Object.assign(fraction.style,{font:'bold 36px monospace',textAlign:'center',padding:'12px'});
  const form=document.createElement('form');const label=document.createElement('label');label.textContent='Lichtstärke A : C';const input=document.createElement('input');input.placeholder='z. B. 1:6';input.maxLength=12;input.autocomplete='off';label.append(input);const check=document.createElement('button');check.textContent='Überprüfen';check.type='submit';const closeBtn=document.createElement('button');closeBtn.type='button';closeBtn.className='secondary';closeBtn.textContent='Zurück zum Fotometer';const feedback=document.createElement('p');feedback.setAttribute('role','status');form.append(label,check,closeBtn,feedback);dialog.append(title,info,fraction,form);document.body.append(dialog);engine.dialogOpen=true;engine.releaseMouse();engine.syncHUD();
  const close=(resume=true)=>{if(dialogClose!==close)return;dialogClose=null;dialog.remove();engine.dialogOpen=false;engine.syncHUD();if(resume&&engine.state==='playing')engine.captureMouse();};dialogClose=close;closeBtn.onclick=()=>close();dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
  form.onsubmit=e=>{e.preventDefault();const match=input.value.trim().match(/^([1-9])\s*[:/]\s*([1-9])$/);if(!match||Number(match[1])!==model.a||Number(match[2])!==model.b){feedback.textContent='Noch nicht richtig. Kürze beide Zahlen durch denselben gemeinsamen Teiler.';engine.audio.play('error');return;}solved=true;engine.audio.play('confirm');rc.fillStyle='#142a2b';rc.fillRect(0,0,768,150);rc.fillStyle='#a5f2c9';rc.font='bold 59px system-ui';rc.textAlign='center';rc.textBaseline='middle';rc.fillText('Ziffern 5–6: '+model.ratio,384,75,740);rt.needsUpdate=true;reward.visible=true;feedback.textContent='Richtig! Deine letzten zwei Ziffern: '+model.ratio;input.disabled=true;check.disabled=true;};
  try{dialog.showModal();input.focus();}catch{close(false);} }
 function update(){const on=lampOn(),key=`${paperMounted}:${paperX}:${on}`;if(key===lastVisual)return;lastVisual=key;carriage.position.x=paperX;if(!paperMounted){paint(left,220,163);paint(right,220,163);return;}const {EA,EC}=model.measure(paperX-AX,on);const sum=Math.max(.001,EA+EC);const shade=e=>Math.round(30+210*Math.sqrt(THREE.MathUtils.clamp(e/(.64*sum),0,1)));paint(left,shade(.60*EA+.04*EC),shade(.32*EA+.32*EC));paint(right,shade(.60*EC+.04*EA),shade(.32*EC+.32*EA));}
 update();
 return {update,dispose(){window.removeEventListener('keydown',onKey);dialogClose?.(false);},get solved(){return solved;},get code(){return model.ratio;}};
}



export function buildLevel(engine){
 const code=randomCode();
 const previous={ambient:engine.ambientLight.intensity,main:engine.mainLight.intensity,fill:engine.fillLight.intensity,top:engine.tableTop.material.color.clone(),mainShadow:engine.mainLight.castShadow};
 engine.ambientLight.intensity=.44;engine.mainLight.intensity=22;engine.mainLight.castShadow=false;engine.fillLight.intensity=9;engine.tableTop.material.color.setHex(0x252b30);engine.setMainTableSize(2.50,1.45);
 engine.setCleanup(()=>{engine.wallMedia?.dispose();engine.ambientLight.intensity=previous.ambient;engine.mainLight.intensity=previous.main;engine.mainLight.castShadow=previous.mainShadow;engine.fillLight.intensity=previous.fill;engine.tableTop.material.color.copy(previous.top);});

 // Station A – an der Südwand, Lampe muss gesucht und auf den Platz gestellt werden.
 table(engine,0,-5.95,3.10,1.32,true);
 const aS=V(0,1.45,-6.18),aB=V(0,1.45,-7.18),aR=X,aFace=aB.clone().add(V(0,0,.0225));
 screen(engine,aB,1.92,.94);tablePlaque(engine,'A · SCHATTENRÄTSEL',V(0,.93,-5.27),0,1.15,.12);
 wallInstruction(engine,{title:'Station A',lines:['Suche die Lampe im Raum und stelle sie auf den Ring.','Lampe: Q / E drehen, R / F kippen, Rechtsklick = Licht.','Skulptur drehen, bis zwei Schattenziffern sichtbar werden.'],position:V(0,1.78,-7.83),yaw:0,width:3.10,height:.62});
 [-.57,.57].forEach((u,i)=>sculpture(engine,{source:aS,board:aFace,right:aR,digits:[{digit:code[i],u,w:.39,h:.68}],centerU:u,t:.54,initial:i?-90:90,name:`Skulptur ${i+1}`}));
 const la=lamp(engine,aS,aFace,-30,'Lampe A',36,46,X,V(-1.20,0,10.25));

 // Station B – an der Westwand.
 table(engine,-6.15,-1.8,1.25,2.80,true);
 const bS=V(-6.18,1.45,-1.8),bB=V(-7.25,1.45,-1.8),bR=V(0,0,-1),bFace=bB.clone().add(V(.0225,0,0));
 screen(engine,bB,1.54,.94,Math.PI/2);tablePlaque(engine,'B · SCHATTENRÄTSEL',V(-5.47,.93,-1.8),Math.PI/2,1.15,.12);
 wallInstruction(engine,{title:'Station B',lines:['Suche auch diese Lampe und setze sie auf den Ring.','Q / E drehen, R / F kippen, Rechtsklick = Licht.','Richte Lampe und Skulptur aus und lies zwei Ziffern ab.'],position:V(-7.82,1.78,-1.8),yaw:Math.PI/2,width:2.82,height:.62});
 sculpture(engine,{source:bS,board:bFace,right:bR,digits:[{digit:code[2],u:-.33,w:.35,h:.68},{digit:code[3],u:.33,w:.35,h:.68}],t:.54,initial:90,name:'Metallskulptur B'});
 const lb=lamp(engine,bS,bFace,30,'Lampe B',36,43,Z,V(10.40,0,6.10));
 microscope(engine,-4.48,-2.85);testTubes(engine,-4.02,-2.76);const trace=oscilloscope(engine,-4.55,-.77);

 // Station C – Materialtest an der Ostwand, ohne Code.
 table(engine,6.15,-1.8,1.25,2.80,false,true);
 const cS=V(6.18,1.45,-1.8),cB=V(7.25,1.45,-1.8),cR=Z,cFace=cB.clone().add(V(-.0225,0,0));
 screen(engine,cB,1.20,.94,-Math.PI/2);tablePlaque(engine,'C · MATERIALTEST',V(5.47,.93,-1.8),-Math.PI/2,1.18,.12);
 wallInstruction(engine,{title:'Station C',lines:['Hier darfst du frei testen.','Beobachte Schattenformen und Materialwirkung.','Diese Station liefert keine Ziffer.'],position:V(7.82,1.78,-1.8),yaw:-Math.PI/2,width:2.50,height:.58});
 const ring=[];for(let i=0;i<24;i++){const a=i*Math.PI/12;ring.push(rect(.29*Math.cos(a),.29*Math.sin(a),.10,.075,a+Math.PI/2));}ring.push(rect(0,0,.74,.08,Math.PI/4));
 sculpture(engine,{source:cS,board:cFace,right:cR,polys:ring,t:.54,initial:0,name:'Zahnrad-Warnskulptur',rotatable:false});
 const lc=lamp(engine,cS,cFace,-30,'Lampe C',36,40,Z,V(-1.10,0,6.35));const spin=fan(engine,4.45,-2.81);

 // Station D – freier Experimentiertisch an der Nordwand.
 table(engine,0,4.55,2.80,1.25,true);tablePlaque(engine,'D · EXPERIMENTIERTISCH',V(0,.93,3.87),Math.PI,1.56,.12);
 wallInstruction(engine,{title:'Station D',lines:['Freier Materialtisch mit Hilfsmitteln und Lampen.','Hier stehen zusätzliche Objekte für die Schattenversuche.'],position:V(1.10,1.70,7.82),yaw:Math.PI,width:2.65,height:.44});
 const ld=lamp(engine,V(0,1.45,4.15),V(0,1.45,5.55),30,'Lampe D',30,36,X,V(),false);
 const extras=[
 ['Schraubenschlüssel',-1.07,.42,0],['Signalgerät',1.07,.42,1],['Farbfilter',-1.06,-.04,0],['Linse',1.06,-.04,1],
 ['Glasflasche',-3.79,-.75,1],['Messgerät',-3.81,-1.12,0],['Werkzeugkiste',-4.70,-2.38,2],['Schraubenschlüssel',-3.80,-2.53,0],['Taschenlampe',-4.00,-2.28,-Math.PI/2],
 ['Spiegel',3.82,-.76,0],['Signalgerät',4.42,-.72,2],['Glasprisma',4.71,-1.02,0],['Taschenlampe',4.00,-2.83,Math.PI/2],
 ['Werkzeugkiste',-1.12,4.00,0],['Glasflasche',-.66,4.00,2],['Farbfilter',.62,4.00,0],['Linse',1.10,4.00,1],
 ['Glasprisma',-1.13,4.48,0],['Messgerät',-.68,4.48,1],['Schraubenschlüssel',-.23,4.63,0],['Glasflasche',.22,4.70,3],
 ['Farbfilter',.68,4.48,2],['Metallwürfel',1.13,4.52,3],['Taschenlampe',-1.12,4.81,0],['Signalgerät',1.13,4.81,2]
 ];extras.forEach(a=>prop(engine,...a));
 for(const s of [-1,1]){const x=s*8.04;for(const y of [2.72,3.25]){engine.add(box(.52,.08,2.2,M(0x4a5557),x,y,2.1));bottles(engine,x,y+.04,1.55,4);}}
 poster(engine,V(-8.36,2.0,4.6),Math.PI/2);poster(engine,V(8.36,2.0,4.6),-Math.PI/2);wallChart(engine,'kernschatten_halbschatten.png',V(-8.35,1.98,-4.95),Math.PI/2,1095,757,1.90);
 wallChart(engine,'schattenraum.webp',V(8.35,1.98,-4.95),-Math.PI/2,427,468,1.90);

 const photometer=installGreasePhotometer(engine);
 const mediaA=installWallVideo(engine,{wallX:4.15,videoTitle:'SCHATTEN · GRUNDVIDEO',sources:[{src:'./assets/video1.mp4',label:'Video 1'},{src:'./assets/video1b.mp4',label:'Video 1b'}]});
 const mediaE=installWallVideo(engine,{wallX:-3.10,videoSrc:'./assets/video1a.mp4',videoTitle:'FETTFLECK-FOTOMETER',compact:false});
 terminal(engine,code,photometer);
 const previousCleanup=engine.levelCleanup;engine.setCleanup(()=>{photometer.dispose();mediaA?.dispose?.();mediaE?.dispose?.();previousCleanup?.();});
 engine.setUpdate(dt=>{la.update(dt);lb.update(dt);lc.update(dt);ld.update(dt);trace(dt);spin(dt);photometer.update();});
}
