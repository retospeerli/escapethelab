// LABOR 1 – DAS 3D-SCHATTENSPIEL
// Eigenständiges Modul für V5.7. Keine Codebilder: alle Schatten entstehen
// durch tatsächliche, perspektivisch konstruierte 3D-Körper und SpotLights.
import {THREE,TABLE,REACH,box,glassMaterial} from './engine.js?v=5.32';
import {installWallVideo} from './wall-video.js?v=5.28';

export const INSTRUCTIONS = "Untersuche, wie sich Schatten verändern, wenn du die Lichtquelle verschiebst oder die Skulpturen drehst. Finde vier Schattenziffern: Station A liefert die ersten zwei, Station B die letzten zwei. Nimm die Lampe per Linksklick auf und setze sie mit einem zweiten Klick ab. Schalte das Licht per Rechtsklick ein oder aus. Stelle den Standfuss genau in den Ring (er wird grün, wenn die Position stimmt). Schalte die Lampe ein und richte den Lichtkegel auf die Mitte der Projektionsfläche. Drehe danach die Skulpturen. Licht breitet sich in einem homogenen Medium geradlinig aus: Die Schatten liegen auf der Verlängerung der Strahlen vom Lichtaustritt durch die Metallstücke. Mit Q/E, R/F und T/G richtest du den Lampenkopf in 15°-Schritten aus; die Skulpturen drehen sich in 90°-Schritten. Vergleiche auch die anderen Stationen: Nicht jeder Schatten enthält einen Code. An den Wänden findest du zwei Lehrtafeln zu Schattenraum, Kernschatten und Halbschatten. Schalte den Beamer am Wandschalter ein, klicke auf die Leinwand, um das Lernvideo zu starten. Klicke erneut, um es zu pausieren oder fortzusetzen.";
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
function terminal(engine,code){const g=new THREE.Group();g.name='Zahlen-Keypad';g.position.set(1.99,1.66,-8.16);const metal=M(0x23323d,{metalness:.5});g.add(box(.56,.75,.22,metal));const display=panel('PIN  • • • •',.45,.14,'#071b1c','#91f5cb');display.position.set(0,.24,.116);g.add(display);for(let i=0;i<12;i++){const x=(i%3-1)*.14,y=.07-Math.floor(i/3)*.127;g.add(box(.105,.09,.035,M(0x72838a),x,y,.126));const label=panel(['1','2','3','4','5','6','7','8','9','C','0','OK'][i],.09,.075,'#52656b','#ffffff');label.position.set(x,y,.146);g.add(label);}engine.register(g,{interactive:true,onClick(){engine.requestCode({title:'Zahlen-Keypad · Labor 1',numeric:true,length:4,source:g,check:value=>/^\d{4}$/.test(value)&&value===code});}});}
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
export function buildLevel(engine){
 const code=randomCode();const previous={ambient:engine.ambientLight.intensity,main:engine.mainLight.intensity,fill:engine.fillLight.intensity,top:engine.tableTop.material.color.clone(),mainShadow:engine.mainLight.castShadow};
 engine.ambientLight.intensity=.40;engine.mainLight.intensity=22;engine.mainLight.castShadow=false;engine.fillLight.intensity=9;engine.tableTop.material.color.setHex(0x252b30);engine.setMainTableSize(2.50,1.45);
 engine.setCleanup(()=>{engine.wallMedia?.dispose();engine.ambientLight.intensity=previous.ambient;engine.mainLight.intensity=previous.main;engine.mainLight.castShadow=previous.mainShadow;engine.fillLight.intensity=previous.fill;engine.tableTop.material.color.copy(previous.top);});
 // Alle optischen Koordinaten sind in Metern; S ist der wirkliche Lichtaustritt.
 // Projektionsflächen stehen senkrecht zu S -> B. Keine Zifferntexturen.
 const aS=V(0,1.45,.49),aB=V(0,1.45,-.66),aR=X,aFace=aB.clone().add(V(0,0,.0225));
 screen(engine,aB,1.92,.94);sign(engine,'A · OPTIKBANK',V(0,2.03,-.63),1.36,.15);
 [-.57,.57].forEach((u,i)=>sculpture(engine,{source:aS,board:aFace,right:aR,digits:[{digit:code[i],u,w:.39,h:.68}],centerU:u,t:.54,initial:i?-90:90,name:`Skulptur ${i+1}`}));
 const la=lamp(engine,aS,aFace,-30,'Lampe A',36,46,X,V(.24,0,0));sign(engine,'A · OPTIKBANK',V(0,.72,.731),.85,.11);
 // B und C: frei erreichbare schmale Tische, mit Durchgang auf der Rückseite.
 table(engine,-4.30,-1.8,1.45,2.60,true);
 const bS=V(-3.81,1.45,-1.8),bB=V(-4.96,1.45,-1.8),bR=V(0,0,-1),bFace=bB.clone().add(V(.0225,0,0));
 screen(engine,bB,1.54,.94,Math.PI/2);sign(engine,'B · WERKBANK',V(-4.93,2.03,-1.8),1.33,.15,Math.PI/2);
 sculpture(engine,{source:bS,board:bFace,right:bR,digits:[{digit:code[2],u:-.33,w:.35,h:.68},{digit:code[3],u:.33,w:.35,h:.68}],t:.54,initial:90,name:'Metallskulptur B'});
 const lb=lamp(engine,bS,bFace,30,'Lampe B',36,43,Z,V(0,0,.24));sign(engine,'B · WERKBANK',V(-3.569,.72,-1.8),.85,.11,Math.PI/2);
 microscope(engine,-4.48,-2.85);testTubes(engine,-4.02,-2.76);const trace=oscilloscope(engine,-4.55,-.77);
 table(engine,4.30,-1.8,1.45,2.60,false,true);
 const cS=V(3.81,1.45,-1.8),cB=V(4.96,1.45,-1.8),cR=Z,cFace=cB.clone().add(V(-.0225,0,0));
 screen(engine,cB,1.20,.94,-Math.PI/2);sign(engine,'C · MATERIALTEST',V(4.93,2.03,-1.8),1.15,.15,-Math.PI/2);
 const ring=[];for(let i=0;i<24;i++){const a=i*Math.PI/12;ring.push(rect(.29*Math.cos(a),.29*Math.sin(a),.10,.075,a+Math.PI/2));}ring.push(rect(0,0,.74,.08,Math.PI/4));
 sculpture(engine,{source:cS,board:cFace,right:cR,polys:ring,t:.54,initial:0,name:'Zahnrad-Warnskulptur',rotatable:false});
 const lc=lamp(engine,cS,cFace,-30,'Lampe C',36,40,Z,V(0,0,-.24));sign(engine,'C · MATERIALTEST',V(3.569,.72,-1.8),.90,.11,-Math.PI/2);const spin=fan(engine,4.45,-2.81);
 // D: schmaler, beidseitig erreichbarer Versuchstisch.
 table(engine,0,4.35,2.80,1.25,true);sign(engine,'D · EXPERIMENTIERTISCH',V(0,.72,3.719),1.56,.11,Math.PI);
 const ld=lamp(engine,V(0,1.45,4.05),V(0,1.45,5.6),30,'Lampe D',30,36,X,V(),false);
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
 installWallVideo(engine,{videoSrc:'./assets/video1.mp4'});terminal(engine,code);
 engine.setUpdate(dt=>{trace(dt);spin(dt);});
}
