// Modellraum 3A – bewegliche optische Körper, echte Strahlverfolgung.
import {THREE,V,M,L,TAU,mod,mesh,luminousSphere,station,stand,source,startRoom,modelControls,dial,experimentProgress,H} from './model-common.js?v=5.83';
import {box} from './engine.js?v=5.83';
import {lamp as level1Lamp} from './level1.js?v=5.83';
import {createMirrorLighting} from './model-reflection.js?v=5.83';
export const INSTRUCTIONS='Erkunde Lichtausbreitung, Randstrahlen und Laserbündel. Nimm Spiegel und Hindernisse auf, verschiebe sie und beobachte die Lichtwege. Q/E dreht den Spiegel. Mit dem blauen i erfährst du mehr.';
const Y=0xffd53c,RED=0xff2626,UP=V(0,1,0),Z=V(0,0,1),EPS=.002;
function spotTexture(halo=false,red=false){
 const c=document.createElement('canvas');c.width=c.height=96;const ctx=c.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48);
 g.addColorStop(0,'rgba(255,255,245,1)');g.addColorStop(.2,red?'rgba(255,155,135,1)':'rgba(255,248,168,1)');
 g.addColorStop(.52,red?'rgba(255,36,24,.85)':'rgba(255,190,15,.85)');g.addColorStop(1,red?'rgba(188,0,0,0)':'rgba(189,106,0,0)');
 ctx.fillStyle=g;ctx.fillRect(0,0,96,96);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
// Exakte Mesh-Normale in Weltkoordinaten; keine Winkel- oder Platzhalterlogik.
export function traceRay(ray,colliders,origin,direction,maxDistance=30,maxReflections=8){
 const segments=[];let a=origin.clone(),d=direction.clone().normalize(),left=maxDistance;
 const nm=new THREE.Matrix3();
 for(let i=0;i<=maxReflections&&left>EPS;i++){
  ray.set(a,d);ray.near=EPS;ray.far=left;
  const hit=ray.intersectObjects(colliders,false).find(h=>h.face&&h.distance>=EPS);
  const b=hit?hit.point.clone():a.clone().addScaledVector(d,left);
  const normal=hit?hit.face.normal.clone().applyMatrix3(nm.getNormalMatrix(hit.object.matrixWorld)).normalize():null;
  if(normal&&normal.dot(d)>0)normal.negate();
  segments.push({a:a.clone(),b,normal,object:hit?.object||null,bounce:i});
  if(!hit||!hit.object.userData.rayMirror)break;
  left-=hit.distance;d.reflect(normal).normalize();a=b.clone().addScaledVector(d,EPS*2);left-=EPS*2;
 }
 return segments;
}
function rayBatch(root,color,{r=.0017,spacing=.78,speed=1.06,arrowR=.005,alpha=.72,spots=true}={}){
 const max=900,maxArrows=3600,dummy=new THREE.Object3D(),red=color===RED;
 function inst(geo,mat,n){const o=new THREE.InstancedMesh(geo,mat,n);o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);o.frustumCulled=false;o.count=0;o.raycast=()=>{};root.add(o);return o;}
 const beams=inst(new THREE.CylinderGeometry(r,r,1,7,1,true),L(color,alpha),max);
 const shaft=inst(new THREE.CylinderGeometry(arrowR*.46,arrowR*.46,1,6),L(color),maxArrows);
 const tip=inst(new THREE.ConeGeometry(arrowR*1.45,1,8),L(color),maxArrows);
 const spot=inst(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:spotTexture(false,red),transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false}),max);
 const flash=inst(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:spotTexture(true,red),transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,toneMapped:false}),max);
 let segs=[];
 function set(paths){segs=paths.slice(0,max);let n=0,s=0;for(const p of segs){
  const delta=p.b.clone().sub(p.a),len=delta.length();if(len<EPS)continue;
  p.dir=delta.clone().divideScalar(len);p.len=len;p.rot=new THREE.Quaternion().setFromUnitVectors(UP,p.dir);
  dummy.position.copy(p.a).lerp(p.b,.5);dummy.quaternion.copy(p.rot);dummy.scale.setScalar(1);dummy.scale.y=len;dummy.updateMatrix();beams.setMatrixAt(n++,dummy.matrix);
  if(spots&&p.normal){dummy.position.copy(p.b).addScaledVector(p.normal,.0014);dummy.quaternion.setFromUnitVectors(Z,p.normal);dummy.scale.set(.029,.029,1);dummy.updateMatrix();spot.setMatrixAt(s++,dummy.matrix);}
 }beams.count=n;spot.count=s;beams.instanceMatrix.needsUpdate=spot.instanceMatrix.needsUpdate=true;}
 function update(t){let n=0,s=0;for(const p of segs){if(!p.len)continue;const count=Math.max(1,Math.floor(p.len/spacing)),interval=p.len/count,len=Math.min(.10,interval*.55);
  for(let j=0;j<count&&n<maxArrows;j++){const x=mod(t*speed+j*interval,p.len);if(x+len>p.len)continue;dummy.quaternion.copy(p.rot);dummy.position.copy(p.a).addScaledVector(p.dir,x+len*.32);dummy.scale.set(1,len*.64,1);dummy.updateMatrix();shaft.setMatrixAt(n,dummy.matrix);dummy.position.copy(p.a).addScaledVector(p.dir,x+len*.82);dummy.scale.y=len*.36;dummy.updateMatrix();tip.setMatrixAt(n++,dummy.matrix);}
  if(spots&&p.normal){const age=mod(t*speed+len,interval)/speed,bright=Math.exp(-age*32);dummy.position.copy(p.b).addScaledVector(p.normal,.0025);dummy.quaternion.setFromUnitVectors(Z,p.normal);dummy.scale.set(.014+.086*bright,.014+.086*bright,1);dummy.updateMatrix();flash.setMatrixAt(s++,dummy.matrix);}
 }shaft.count=tip.count=n;flash.count=s;shaft.instanceMatrix.needsUpdate=tip.instanceMatrix.needsUpdate=flash.instanceMatrix.needsUpdate=true;}
 return {set,update};
}
function movable(engine,station,name,x,z,build,yaw=0){
 const g=new THREE.Group();g.name=name;g.position.set(x,H,z);g.rotation.y=yaw;station.add(g);build(g);g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.userData.rayExperimentBody=true;}});
 engine.register(g,{draggable:true,rotatable:true,rotationStep:5,rotationKeys:['Q','E'],compoundCollider:true,surface:'both',lift:.13,hoverHint:name+' · aufnehmen / ablegen · Q/E drehen'});
 return g;
}
function mirror(engine,g,x,z,yaw=0){
 return movable(engine,g,'Planspiegel',x,z,m=>{
  const frame=M(0x464f56,{metalness:.63,roughness:.36});m.add(box(.42,.046,.32,frame,0,.023,0),box(.046,.14,.055,frame,0,.103,0));
  // Metallspiegel mit zweiseitiger optischer Fläche. Nur die Fläche reflektiert.
  const face=mesh(m,new THREE.PlaneGeometry(.56,.59),new THREE.MeshStandardMaterial({color:0xcfdfea,metalness:.92,roughness:.12,side:THREE.DoubleSide,envMap:engine.modelMirrorEnv,envMapIntensity:1.1}),0,.46,0);
  face.userData.rayMirror=true;face.name='Spiegelfläche';
  for(const s of [-1,1])m.add(box(.018,.63,.04,frame,s*.289,.46,0),box(.60,.018,.04,frame,0,.46+s*.304,0));
 },yaw);
}
function object(engine,g,name,x,z,type='cube',wide=.47){
 return movable(engine,g,name,x,z,m=>{
  const mat=M(type==='sphere'?0xbcbeb5:type==='cylinder'?0xc0b8a6:0xb8b9b5,{roughness:.96,metalness:0});
  if(type==='sphere')mesh(m,new THREE.SphereGeometry(wide*.5,32,24),mat,0,wide*.5+0.02,0);
  else if(type==='cylinder')mesh(m,new THREE.CylinderGeometry(wide*.44,wide*.44,.69,32),mat,0,.345,0);
  else m.add(box(type==='wall'?.13:wide,.82,type==='wall'?wide:wide,mat,0,.41,0));
 });
}
function receiver(engine,g,x,y,z,w,h,name){
 const back=box(.055,h,w,M(0xe8e7df,{roughness:1}),x+.0275,y,z);back.name=name;
 const foot=box(.18,.035,w+.08,M(0x656a6c),x,H+.0175,z);g.add(back,foot);engine.register(back,{solid:true});engine.register(foot,{solid:true});return back;
}
function bulbStation(engine){
 const g=station(engine,{x:-4.25,z:-3.85,d:1.70,title:'Licht breitet sich aus'}),a=V(0,1.08,0);
 stand(g,0,0,.37);const bulb=luminousSphere(g,.092,0xfff4c5,...a.toArray());mesh(g,new THREE.CylinderGeometry(.074,.087,.105,20),M(0x777e83,{metalness:.6}),0,.947,0);
 const light=new THREE.PointLight(0xffed8a,25,26,1);light.position.copy(a);light.castShadow=true;light.shadow.mapSize.set(1024,1024);light.shadow.camera.near=.10;light.shadow.camera.far=26;light.shadow.bias=-.0007;g.add(light);
 mirror(engine,g,-1.33,.46,.6);object(engine,g,'Kugel · undurchsichtig',1.62,.38,'sphere',.63);object(engine,g,'Quader · undurchsichtig',-1.43,-.46,'cube',.45);
 let density=.44;dial(engine,g,-.70,.62,{value:density,step:.09,hint:'Strahlendichte · Q/E',change:v=>density=v});
 let on=false;bulb.visible=light.visible=false;modelControls(engine,g,'Lichtausbreitung','Eine Lichtquelle strahlt in viele Richtungen. Licht breitet sich geradlinig aus, bis es auf ein Hindernis trifft. Ein Planspiegel reflektiert den Strahl mit Einfallswinkel = Ausfallswinkel; ein undurchsichtiger Körper absorbiert bzw. streut Licht und erzeugt einen Schatten. Die Pfeile sind stark verlangsamte Modellstrahlen. Am Drehknopf änderst du die Strahlendichte, nicht die physikalische Helligkeit.',{active:()=>on,toggle(){on=!on;bulb.visible=light.visible=on;}});
 return {g,color:Y,on:()=>on,origin:a,options:{spacing:1.35,alpha:.47,r:.0014},rays(){const n=Math.round(24+156*density);return Array.from({length:n},(_,i)=>{const v=1-2*(i+.5)/n,phi=i*Math.PI*(3-Math.sqrt(5)),k=Math.sqrt(1-v*v),dir=V(k*Math.cos(phi),v,k*Math.sin(phi));return {a:a.clone().addScaledVector(dir,.10),d:dir};});}};
}
function shadowStation(engine){
 const g=station(engine,{x:4.25,z:-3.85,d:1.72,title:'Randstrahlen'}),a=V(-2.48,1.10,0),sx=2.53,axis=V(1,0,0),angle=18*Math.PI/180;
 // Exact articulated lamps from level 1, adapted only to the low model table.
 g.updateWorldMatrix(true,false);const A=g.localToWorld(a.clone()),B=g.localToWorld(V(sx,a.y,0));
 const fixture=level1Lamp(engine,A,B,0,'Gerichtete Labortischlampe',46,18,UP,V(),false,0);
 const opts=engine.objects.get(fixture.base);opts.draggable=false;opts.rotatable=false;opts.hoverHint='Lampe · ein/aus';
 fixture.light.color.setHex(0xffed8a);fixture.light.decay=1;fixture.light.distance=26;fixture.light.shadow.camera.far=26;fixture.light.shadow.mapSize.set(1024,1024);fixture.light.penumbra=.035;
 fixture.update();const originalToggle=opts.onRightClick;let on=false,controls;opts.onRightClick=opts.onClick=()=>{on=!on;originalToggle();controls?.on.refresh();};
 const blocker=movable(engine,g,'Quader · Schattenkörper',-.13,0,m=>{m.add(box(.065,.035,.32,M(0x65696b),0,.0175,0),box(.04,.23,.043,M(0x61676b),0,.145,0),box(.075,.41,.64,M(0xc4c2b9,{roughness:1}),0,.52,0));});
 object(engine,g,'Zylinder · Schattenkörper',-.82,-.46,'cylinder',.42);mirror(engine,g,.85,.44,0);
 receiver(engine,g,sx,a.y,0,1.50,.97,'Schatten-Auffangschirm');
 let density=.46;dial(engine,g,-1.50,.63,{value:density,step:.09,hint:'Strahlendichte · Q/E',change:v=>density=v});
 controls=modelControls(engine,g,'Randstrahlen und Schatten','Die gerichtete Lampe besitzt einen Schirm. Die gelben Strahlen zeigen den Lichtweg. Randstrahlen begrenzen Lichtbündel und Schattenräume. Verschiebe die Körper und Spiegel: direktes und umgelenktes Licht beleuchten die getroffenen Flächen und werden von Hindernissen abgeschattet. Mit dem Drehknopf änderst du nur die Zahl der eingezeichneten Modellstrahlen.',{active:()=>on,toggle(){opts.onRightClick();}});
 return {g,color:Y,on:()=>on,origin:a,axis,angle,options:{spacing:1.20,r:.0018,alpha:.68},rays(){
  const n=Math.round(20+140*density),t=Math.tan(angle),paths=[];
  for(let i=0;i<n;i++){const r=t*Math.sqrt((i+.5)/n),phi=i*Math.PI*(3-Math.sqrt(5));paths.push({a:a.clone().addScaledVector(axis,.005),d:V(1,r*Math.cos(phi),r*Math.sin(phi)).normalize()});}
  // Exact silhouette of the movable rectangular obstacle, independently of ray density.
  const body=blocker.children[2];body.updateWorldMatrix(true,false);const points=[];
  for(const xx of [-.0375,.0375])for(const yy of [-.205,.205])for(const zz of [-.32,.32]){
   const p=g.worldToLocal(body.localToWorld(V(xx,yy,zz)));if(p.x<=a.x+.02)continue;
   const f=(sx-a.x)/(p.x-a.x),q=a.clone().lerp(p,f);points.push({x:q.y,y:q.z,p});
  }
  points.sort((p,q)=>p.x-q.x||p.y-q.y);const cross=(o,p,q)=>(p.x-o.x)*(q.y-o.y)-(p.y-o.y)*(q.x-o.x);
  function half(ps){const h=[];for(const p of ps){while(h.length>=2&&cross(h[h.length-2],h[h.length-1],p)<=0)h.pop();h.push(p);}h.pop();return h;}
  for(const p of [...half(points),...half([...points].reverse())]){const d=V(sx,p.x,p.y).sub(a).normalize();if(d.x>=Math.cos(angle))paths.push({a:a.clone(),d});}
  return paths;
 }};
}
function laserStation(engine){
 const g=station(engine,{x:0,z:3.65,yaw:Math.PI,w:7,d:1.67,title:'Laserstrahlen'}),a=V(-2.85,1.04,0),lamp=source(g,...a.toArray(),RED,{radius:.052,laser:true});
 receiver(engine,g,2.87,1.04,0,1.47,.86,'Laser-Auffangschirm');
 mirror(engine,g,-.85,.43,Math.PI/4);mirror(engine,g,.80,.43,-Math.PI/4);object(engine,g,'Absorbierende Blende',.20,-.46,'wall',.52);object(engine,g,'Quader · Hindernis',1.90,.46,'cube',.40);object(engine,g,'Zylinder · Hindernis',-1.95,-.46,'cylinder',.39);
 let on=false;lamp.visible=false;modelControls(engine,g,'Laserbündel','Neun enge rote Laserstrahlen zeigen ein nahezu paralleles Lichtbündel. Stelle Spiegel oder Körper in den Lichtweg und drehe die Spiegel mit Q/E. Die Strahlen werden an der tatsächlichen Oberfläche reflektiert oder gestoppt; ein heller Lichtfleck markiert den Auftreffpunkt. Auch weitere Spiegel und Hindernisse in anderen Bereichen können den Strahl treffen.',{active:()=>on,toggle(){on=!on;lamp.visible=on;}});
 return {g,color:RED,on:()=>on,options:{spacing:.68,speed:1.15,r:.0017,arrowR:.0045,alpha:.98},rays(){const paths=[];for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++)paths.push({a:V(a.x+.06,a.y+y*.026,z*.026),d:V(1,0,0)});return paths;}};
}
export function buildLevel(engine){
 engine.modelTableHeight=H;
 const cv=document.createElement('canvas');cv.width=512;cv.height=256;const cc=cv.getContext('2d'),sky=cc.createLinearGradient(0,0,0,256);sky.addColorStop(0,'#bdc4c9');sky.addColorStop(.35,'#ecedf0');sky.addColorStop(.53,'#8b949b');sky.addColorStop(1,'#4c4f4e');cc.fillStyle=sky;cc.fillRect(0,0,512,256);cc.fillStyle='#ffffff';for(const x of [36,196,356])cc.fillRect(x,40,72,19);const env=new THREE.CanvasTexture(cv);env.colorSpace=THREE.SRGBColorSpace;env.mapping=THREE.EquirectangularReflectionMapping;engine.modelMirrorEnv=env;
 const progress=experimentProgress(engine,{bulb:"Lichtausbreitung und Schattenkörper",shadow:"Randstrahlen und Schatten",laser:"Laser mit einem Spiegel umlenken"});
 const models=[bulbStation(engine),shadowStation(engine),laserStation(engine)],root=new THREE.Group();root.name='Dynamische Strahlen und Auftreffpunkte';root.userData.rayIgnore=true;engine.add(root,{solid:false});
 const ray=new THREE.Raycaster(),batches=models.map(m=>rayBatch(root,m.color,m.options));let countdown=0,t=0,reflection;
 function update(dt){
  t+=dt;countdown-=dt;
  if(countdown<=0){countdown=.072;engine.scene.updateMatrixWorld(true);const colliders=[],propMeshes=[];
   engine.scene.traverseVisible(o=>{if(!o.isMesh||o.material?.visible===false)return;for(let n=o;n;n=n.parent)if(n.userData.rayIgnore||n.userData.laserIgnore)return;colliders.push(o);});
   for(const [o,p] of engine.objects)if(p.draggable)o.traverseVisible(m=>{if(m.isMesh&&!m.userData.rayIgnore)propMeshes.push(m);});
   reflection.update(colliders,models.slice(0,2));
   models.forEach((m,i)=>{
    const segments=[];if(m.on()){const q=m.g.getWorldQuaternion(new THREE.Quaternion());for(const {a,d} of m.rays())segments.push(...traceRay(ray,colliders,m.g.localToWorld(a),d.applyQuaternion(q)));}
    if(i<2&&m.on())for(const {origin,direction} of reflection.boundaryRays(i))segments.push(...traceRay(ray,colliders,origin,direction,30,8));
    batches[i].set(segments);
    if(m.on()){
     // Opaque body receives light and interrupts at least one optical path.
     const blocked=segments.some(p=>p.object?.userData.rayExperimentBody&&!p.object.userData.rayMirror);
     if(i<2&&blocked)progress.mark(i===0?'bulb':'shadow');
     if(i===2&&segments.some(p=>p.bounce>0&&p.a.distanceTo(p.b)>.04))progress.mark('laser');
    }
   });
  }
  batches.forEach(b=>b.update(t));
 }
 startRoom(engine,[update],{exit:{canExit:progress.ready,lockedMessage:progress.lockedMessage},cleanup(){reflection?.dispose();delete engine.modelTableHeight;delete engine.modelMirrorEnv;env.dispose();}});
 reflection=createMirrorLighting(engine);progress.sync();
}
