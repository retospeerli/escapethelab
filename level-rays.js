// Modellraum 3A – bewegliche optische Körper, echte Strahlverfolgung.
import {THREE,V,M,L,TAU,mod,mesh,luminousSphere,station,stand,source,startRoom,modelControls,H} from './model-common.js?v=5.80';
import {box} from './engine.js?v=5.80';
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
 const g=new THREE.Group();g.name=name;g.position.set(x,H,z);g.rotation.y=yaw;station.add(g);build(g);g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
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
  const mat=M(type==='sphere'?0x4c7e92:type==='cylinder'?0x997449:0x3b4248,{roughness:.96,metalness:0});
  if(type==='sphere')mesh(m,new THREE.SphereGeometry(wide*.5,32,24),mat,0,wide*.5+0.02,0);
  else if(type==='cylinder')mesh(m,new THREE.CylinderGeometry(wide*.44,wide*.44,.69,32),mat,0,.345,0);
  else m.add(box(type==='wall'?.13:wide,.82,type==='wall'?wide:wide,mat,0,.41,0));
 });
}
function receiver(engine,g,x,y,z,w,h,name){
 const back=box(.055,h,w,M(0xe8e7df,{roughness:1}),x+.0275,y,z);back.name=name;
 const foot=box(.18,.035,w+.08,M(0x656a6c),x,H+.0175,z);g.add(back,foot);engine.register(back,{solid:true});engine.register(foot,{solid:true});return back;
}
function shadowScreen(engine,g,x,y,z,w,h){
 const back=receiver(engine,g,x,y,z,w,h,'Schatten-Auffangschirm'),canvas=document.createElement('canvas');canvas.width=120;canvas.height=60;
 const ctx=canvas.getContext('2d'),tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
 const face=mesh(g,new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}),x-.001,y,z);face.rotation.y=-Math.PI/2;face.raycast=()=>{};face.userData.rayIgnore=true;face.name='Berechnetes Schattenbild';
 let last='';
 const cast=new THREE.Raycaster(),data=ctx.createImageData(canvas.width,canvas.height);
 function draw(origin,props,on){
  // Sample the actual visible geometry, not a predetermined shadow shape.
  const a=g.worldToLocal(origin.clone()),inverse=g.matrixWorld.clone().invert();
  // Conservative light-cone broad phase avoids testing distant tabletop
  // objects thousands of times when the player moves a nearby obstacle.
  const candidates=props.filter(o=>{
   if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
   const b=o.geometry.boundingBox.clone().applyMatrix4(inverse.clone().multiply(o.matrixWorld));
   if(b.max.x<a.x||b.min.x>x)return false;
   const f=Math.min(1,Math.max(0,(b.max.x-a.x)/(x-a.x))),loY=a.y+(y-h/2-a.y)*f,hiY=a.y+(y+h/2-a.y)*f,loZ=a.z+(z-w/2-a.z)*f,hiZ=a.z+(z+w/2-a.z)*f;
   return b.max.y>=Math.min(a.y,loY)&&b.min.y<=Math.max(a.y,hiY)&&b.max.z>=Math.min(a.z,loZ)&&b.min.z<=Math.max(a.z,hiZ);
  });
  const version=String(on)+candidates.map(o=>o.uuid+o.matrixWorld.elements.map(x=>Math.round(x*1000)).join(',')).join('|');if(last===version)return;last=version;
  const W=canvas.width,Hh=canvas.height,wp=V(),d=V();
  for(let j=0;j<Hh;j++)for(let i=0;i<W;i++){
   wp.set(x-.004,y+h*(.5-(j+.5)/Hh),z+w*((i+.5)/W-.5));g.localToWorld(wp);d.copy(wp).sub(origin);const dist=d.length();
   cast.set(origin,d.divideScalar(dist));cast.near=.008;cast.far=dist-.012;
   const dark=!on||cast.intersectObjects(candidates,false).length>0,k=(j*W+i)*4;
   // Matte screen; direct illumination + dim ambient, with genuine occlusion.
   const edge=1-.12*Math.min(1,((i/W-.5)**2+(j/Hh-.5)**2)*4);
   data.data[k]=dark?52:Math.round(249*edge);data.data[k+1]=dark?57:Math.round(241*edge);data.data[k+2]=dark?60:Math.round(207*edge);data.data[k+3]=255;
  }
  ctx.putImageData(data,0,0);tex.needsUpdate=true;
 }
 return {draw,back};
}
function bulbStation(engine){
 const g=station(engine,{x:-4.25,z:-3.85,title:'Licht breitet sich aus'}),a=V(0,1.08,0);
 stand(g,0,0,.37);const bulb=luminousSphere(g,.092,0xfff4c5,...a.toArray());mesh(g,new THREE.CylinderGeometry(.074,.087,.105,20),M(0x777e83,{metalness:.6}),0,.947,0);
 const light=new THREE.PointLight(0xffe9b4,9,5,2);light.position.copy(a);light.castShadow=true;light.shadow.mapSize.set(512,512);light.shadow.camera.near=.10;light.shadow.camera.far=5;light.shadow.bias=-.0007;g.add(light);
 mirror(engine,g,-1.33,.75,.6);object(engine,g,'Kugel · undurchsichtig',1.62,.75,'sphere',.63);object(engine,g,'Quader · undurchsichtig',-1.43,-.75,'cube',.45);
 let on=true;modelControls(engine,g,'Lichtausbreitung','Eine Lichtquelle strahlt in viele Richtungen. Licht breitet sich geradlinig aus, bis es auf ein Hindernis trifft. Ein Planspiegel reflektiert den Strahl mit Einfallswinkel = Ausfallswinkel; ein undurchsichtiger Körper absorbiert bzw. streut Licht und erzeugt einen Schatten. Die Pfeile sind stark verlangsamte Modellstrahlen.',{active:()=>on,toggle(){on=!on;bulb.visible=light.visible=on;}});
 return {g,color:Y,on:()=>on,options:{spacing:1.35,alpha:.37,r:.0014},rays(){return Array.from({length:56},(_,i)=>{const v=1-2*(i+.5)/56,phi=i*Math.PI*(3-Math.sqrt(5)),k=Math.sqrt(1-v*v),dir=V(k*Math.cos(phi),v,k*Math.sin(phi));return {a:a.clone().addScaledVector(dir,.10),d:dir};});}};
}
function shadowStation(engine){
 const g=station(engine,{x:4.25,z:-3.85,title:'Randstrahlen'}),a=V(-2.48,1.10,0),sx=2.53;
 stand(g,a.x,0,a.y-H-.08);const lamp=source(g,...a.toArray(),0xfff1a4,{radius:.055});
 const light=new THREE.SpotLight(0xffeec5,12,6,Math.PI/5,.10,1);light.position.copy(a);light.target.position.set(sx,a.y,0);light.castShadow=true;light.shadow.mapSize.set(512,512);light.shadow.camera.near=.1;light.shadow.camera.far=6;light.shadow.bias=-.0006;g.add(light,light.target);
 const blocker=movable(engine,g,'Quader · Schattenkörper',-.13,0,m=>{m.add(box(.065,.035,.32,M(0x65696b),0,.0175,0),box(.04,.23,.043,M(0x61676b),0,.145,0),box(.075,.41,.64,M(0x353b40,{roughness:1}),0,.52,0));});
 object(engine,g,'Zylinder · Schattenkörper',-.70,.91,'cylinder',.5);mirror(engine,g,.83,.90,0);
 const screen=shadowScreen(engine,g,sx,a.y,0,2.40,.97);let on=true;
 modelControls(engine,g,'Randstrahlen und Schatten','Die gelben Strahlen zeigen den Lichtweg von einer Punktquelle. Die Randstrahlen begrenzen den Schattenraum. Verschiebe Quader, Zylinder und Spiegel: Das Schattenbild auf dem Schirm wird unmittelbar aus den tatsächlich getroffenen Körpern berechnet. Dunkle Bereiche erhalten kein direktes Licht.',{active:()=>on,toggle(){on=!on;lamp.visible=light.visible=on;}});
 return {g,color:Y,on:()=>on,options:{spacing:1.20,r:.002,alpha:.68},screen,origin:a,rays(){
  const paths=[];for(let iz=-4;iz<=4;iz++)for(let iy=-2;iy<=2;iy++){const b=V(sx,a.y+iy*.222,iz*.27);paths.push({a:a.clone(),d:b.sub(a).normalize()});}
  // True silhouette rim of the movable rectangular body (project all eight corners,
  // find the convex hull in the screen plane, and send rays through its extremes).
  const body=blocker.children[2];body.updateWorldMatrix(true,false);const points=[];
  for(const xx of [-.0375,.0375])for(const yy of [-.205,.205])for(const zz of [-.32,.32]){
   const p=g.worldToLocal(body.localToWorld(V(xx,yy,zz)));if(p.x<=a.x+.02||p.x>=sx)continue;
   const f=(sx-a.x)/(p.x-a.x),q=a.clone().lerp(p,f);points.push({x:q.y,y:q.z,p});
  }
  points.sort((p,q)=>p.x-q.x||p.y-q.y);const cross=(o,p,q)=>(p.x-o.x)*(q.y-o.y)-(p.y-o.y)*(q.x-o.x);
  function half(ps){const h=[];for(const p of ps){while(h.length>=2&&cross(h[h.length-2],h[h.length-1],p)<=0)h.pop();h.push(p);}h.pop();return h;}
  for(const p of [...half(points),...half([...points].reverse())]){const end=V(sx,p.x,p.y);if(Math.abs(end.y-a.y)>.53||Math.abs(end.z)>1.27)continue;paths.push({a:a.clone(),d:end.sub(a).normalize()});}
  return paths;
 }};
}
function laserStation(engine){
 const g=station(engine,{x:0,z:3.65,yaw:Math.PI,w:7,d:3.05,title:'Laserstrahlen'}),a=V(-2.85,1.04,0),lamp=source(g,...a.toArray(),RED,{radius:.052,laser:true});
 receiver(engine,g,2.87,1.04,0,1.55,.86,'Laser-Auffangschirm');
 mirror(engine,g,-.85,.93,Math.PI/4);mirror(engine,g,.80,.93,-Math.PI/4);object(engine,g,'Absorbierende Blende',.23,-.84,'wall',.68);object(engine,g,'Quader · Hindernis',1.90,.91,'cube',.40);object(engine,g,'Zylinder · Hindernis',-1.95,-.83,'cylinder',.39);
 let on=true;modelControls(engine,g,'Laserbündel','Neun enge rote Laserstrahlen zeigen ein nahezu paralleles Lichtbündel. Stelle Spiegel oder Körper in den Lichtweg und drehe die Spiegel mit Q/E. Die Strahlen werden an der tatsächlichen Oberfläche reflektiert oder gestoppt; ein heller Lichtfleck markiert den Auftreffpunkt. Auch weitere Spiegel und Hindernisse in anderen Bereichen können den Strahl treffen.',{active:()=>on,toggle(){on=!on;lamp.visible=on;}});
 return {g,color:RED,on:()=>on,options:{spacing:.68,speed:1.15,r:.0017,arrowR:.0045,alpha:.98},rays(){const paths=[];for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++)paths.push({a:V(a.x+.06,a.y+y*.026,z*.026),d:V(1,0,0)});return paths;}};
}
export function buildLevel(engine){
 engine.modelTableHeight=H;
 const cv=document.createElement('canvas');cv.width=512;cv.height=256;const cc=cv.getContext('2d'),sky=cc.createLinearGradient(0,0,0,256);sky.addColorStop(0,'#bdc4c9');sky.addColorStop(.35,'#ecedf0');sky.addColorStop(.53,'#8b949b');sky.addColorStop(1,'#4c4f4e');cc.fillStyle=sky;cc.fillRect(0,0,512,256);cc.fillStyle='#ffffff';for(const x of [36,196,356])cc.fillRect(x,40,72,19);const env=new THREE.CanvasTexture(cv);env.colorSpace=THREE.SRGBColorSpace;env.mapping=THREE.EquirectangularReflectionMapping;engine.modelMirrorEnv=env;
 const models=[bulbStation(engine),shadowStation(engine),laserStation(engine)],root=new THREE.Group();root.name='Dynamische Strahlen und Auftreffpunkte';root.userData.rayIgnore=true;engine.add(root,{solid:false});
 const ray=new THREE.Raycaster(),batches=models.map(m=>rayBatch(root,m.color,m.options));let countdown=0,t=0;
 function update(dt){
  t+=dt;countdown-=dt;
  if(countdown<=0){countdown=.072;engine.scene.updateMatrixWorld(true);const colliders=[],propMeshes=[];
   engine.scene.traverseVisible(o=>{if(!o.isMesh||o.material?.visible===false)return;for(let n=o;n;n=n.parent)if(n.userData.rayIgnore||n.userData.laserIgnore)return;colliders.push(o);});
   for(const [o,p] of engine.objects)if(p.draggable)o.traverseVisible(m=>{if(m.isMesh&&!m.userData.rayIgnore)propMeshes.push(m);});
   models.forEach((m,i)=>{
    const segments=[];if(m.on()){const q=m.g.getWorldQuaternion(new THREE.Quaternion());for(const {a,d} of m.rays())segments.push(...traceRay(ray,colliders,m.g.localToWorld(a),d.applyQuaternion(q)));}
    batches[i].set(segments);
    if(m.screen)m.screen.draw(m.g.localToWorld(m.origin.clone()),propMeshes,m.on());
   });
  }
  batches.forEach(b=>b.update(t));
 }
 startRoom(engine,[update],{cleanup(){delete engine.modelTableHeight;delete engine.modelMirrorEnv;env.dispose();}});
}
