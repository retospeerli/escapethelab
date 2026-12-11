// Optik-Labor V5.9 – Level 2: Bauklötzestadt / Zentralprojektion.
// Unabhängiges ES-Modul. Alle Masse in Metern; Y ist oben.
import {THREE, TABLE, box, glassMaterial} from './engine.js';
import {installWallVideo} from './wall-video.js';

export const INSTRUCTIONS = 'Baue die Schattenstadt nach. Untersuche die 24 geometrischen Körper auf den Nebentischen. Schalte die Projektionslampe ein und stelle neun passende Körper auf die nummerierten Stellplätze. Beachte die unterschiedlichen Abstände zur Lichtquelle: Je näher ein Körper an der Lampe steht, desto grösser wird sein Schatten. Drehe Körper bei Bedarf mit Q/E, R/F oder T/G. Wenn der grüne Rahmen erscheint, lies die neun aufgedruckten Ziffern von links nach rechts ab. Nutze auch die Lehrtafeln und das Lernvideo.';
// Lokale Videodatei (wie in Labor 1). Einfach durch eigene MP4 ersetzen.
export const MEDIA = Object.freeze({videoSrc:'./assets/video2.mp4',videoTitle:'STRAHLENSATZ UND SCHATTENGRÖSSE',chart1:'./assets/level2-strahlensatz.png',chart2:'./assets/level2-koerper.png'});
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const M=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.75,...extra});
const PI=Math.PI;
// Die Position ist exakt der Lichtaustritt, nicht die Lampenmitte.
export const OPTICS=Object.freeze({source:[0,.88,.64],screenZ:-.785,baseY:.88,width:4.18,height:.79,tableWidth:4.36,tableDepth:1.66});
export const SLOTS=Object.freeze([.76,.76,.66,.56,.56,.56,.66,.76,.76].map((t,i)=>Object.freeze({number:i+1,t,x:(i-4)*.455*t,z:OPTICS.source[2]+(OPTICS.screenZ-OPTICS.source[2])*t,u:(i-4)*.455})));
// Geometrische Definitionen: 12 Formfamilien, jeweils klein/gross.
const FAMILIES=[
 ['Würfel','box',[.125,.125,.125],[.205,.205,.205]],
 ['Quader','box',[.135,.23,.085],[.21,.31,.13]],
 ['Zylinder','round',[.065,.065,.18,48],[.093,.093,.27,48]],
 ['Kegel','round',[.083,0,.215,48],[.112,0,.29,48]],
 ['Kegelstumpf','round',[.087,.046,.15,48],[.12,.063,.215,48]],
 ['Quadratische Pyramide','square',[.15,0,.255],[.205,0,.335]],
 ['Pyramidenstumpf','square',[.16,.085,.185],[.22,.12,.265]],
 ['Halbkugel','hemi',[.087],[.135]],
 ['Dreiecksprisma','prism',[3,.10,.095],[3,.15,.14]],
 ['Fünfeckprisma','prism',[5,.086,.075],[5,.126,.12]],
 ['Sechseckprisma','prism',[6,.10,.08],[6,.143,.12]],
 ['Achteckprisma','prism',[8,.082,.09],[8,.123,.14]]
];
export const BODY_SPECS=Object.freeze(FAMILIES.flatMap(([name,kind,a,b],i)=>[a,b].map((params,j)=>Object.freeze({id:2*i+j,name,size:j?'gross':'klein',kind,params}))));
// Ein Konvexkörper wird durch tatsächliche Oberflächenpunkte und Flächen definiert.
// Die gleichen Punkte dienen sowohl dem Mesh als auch der Projektionsrechnung.
function polyhedron(rings){
 const vertices=[],faces=[];const indices=rings.map(r=>r.map(p=>{vertices.push(p);return vertices.length-1;}));
 const cap=r=>{for(let j=1;j<r.length-1;j++)faces.push([r[0],r[j],r[j+1]]);};
 cap(indices[0]);cap(indices.at(-1));
 for(let k=0;k<indices.length-1;k++){
  const a=indices[k],b=indices[k+1],n=Math.max(a.length,b.length);
  for(let j=0;j<n;j++){const q=(j+1)%n;
   if(a.length===1)faces.push([a[0],b[j],b[q]]);
   else if(b.length===1)faces.push([a[j],a[q],b[0]]);
   else{faces.push([a[j],a[q],b[q]],[a[j],b[q],b[j]]);}
  }
 }
 // Einheitlich nach aussen orientierte Dreiecke, auch bei Spitzen.
 const center=[0,1,2].map(k=>vertices.reduce((s,p)=>s+p[k],0)/vertices.length);
 for(const f of faces){const [a,b,c]=f.map(i=>vertices[i]);const u=b.map((x,k)=>x-a[k]),w=c.map((x,k)=>x-a[k]);const n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];if(n.reduce((s,x,k)=>s+x*(a[k]-center[k]),0)<0)[f[1],f[2]]=[f[2],f[1]];}
 return {vertices,faces};
}
export function bodyData(spec){
 const p=spec.params;let rings;
 const square=(w,y,d=w)=>w===0?[[0,y,0]]:[[-w/2,y,-d/2],[w/2,y,-d/2],[w/2,y,d/2],[-w/2,y,d/2]];
 const circle=(r,y,n=48)=>r<1e-9?[[0,y,0]]:Array.from({length:n},(_,i)=>[r*Math.cos(i*2*PI/n),y,r*Math.sin(i*2*PI/n)]);
 switch(spec.kind){
  case 'box':rings=[square(p[0],0,p[2]),square(p[0],p[1],p[2])];break;
  case 'square':rings=[square(p[0],0),square(p[1],p[2])];break;
  case 'round':rings=[circle(p[0],0,p[3]),circle(p[1],p[2],p[3])];break;
  case 'hemi':rings=Array.from({length:17},(_,i)=>circle(p[0]*Math.cos(i*PI/32),p[0]*Math.sin(i*PI/32)));break;
  case 'prism':{
   const [n,r,d]=p,phase=n%2?PI/2:n===6?0:PI/n;
   const pts=Array.from({length:n},(_,i)=>[r*Math.cos(phase+i*2*PI/n),r*Math.sin(phase+i*2*PI/n)]);
   const min=Math.min(...pts.map(a=>a[1]));rings=[-d/2,d/2].map(z=>pts.map(([x,y])=>[x,y-min,z]));break;
  }
 }
 return polyhedron(rings);
}
const DATA=BODY_SPECS.map(bodyData);
const extent=points=>({min:[0,1,2].map(k=>Math.min(...points.map(p=>p[k]))),max:[0,1,2].map(k=>Math.max(...points.map(p=>p[k])))});
export function convexHull(points){
 const sorted=points.map(p=>[...p]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
 const chain=arr=>{const h=[];for(const p of arr){while(h.length>1&&cross(h.at(-2),h.at(-1),p)<=1e-10)h.pop();h.push(p);}return h;};
 const a=chain(sorted),b=chain([...sorted].reverse());return a.slice(0,-1).concat(b.slice(0,-1));
}
export function projectPoints(points){
 const [sx,sy,sz]=OPTICS.source;
 if(points.some(p=>p[2]>=sz-1e-6||p[2]<=OPTICS.screenZ+1e-6))return [];
 return convexHull(points.map(([x,y,z])=>{const k=(OPTICS.screenZ-sz)/(z-sz);return [sx+(x-sx)*k,sy+(y-sy)*k];}));
}
export function placePoints(points,slot){
 const {min,max}=extent(points);return points.map(([x,y,z])=>[x+slot.x-(min[0]+max[0])/2,y+OPTICS.baseY-min[1],z+slot.z-(min[2]+max[2])/2]);
}
export function area(p){return Math.abs(p.reduce((a,v,i)=>{const w=p[(i+1)%p.length];return a+v[0]*w[1]-w[0]*v[1];},0))/2;}
// Schnitt konvexer Polygone (CCW); tatsächliche Flächen, keine Typ- oder ID-Näherung.
export function intersection(subject,clip){
 let out=subject.slice();
 for(let i=0;i<clip.length&&out.length;i++){
  const a=clip[i],b=clip[(i+1)%clip.length],side=p=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
  const input=out;out=[];let prev=input.at(-1),dp=side(prev);
  for(const cur of input){const dc=side(cur);if((dc>=-1e-10)!==(dp>=-1e-10)){const t=dp/(dp-dc);out.push([prev[0]+(cur[0]-prev[0])*t,prev[1]+(cur[1]-prev[1])*t]);}if(dc>=-1e-10)out.push(cur);prev=cur;dp=dc;}
 }
 return out;
}
export function similarity(a,b){if(a.length<3||b.length<3)return 0;const i=area(intersection(a,b));return i/(area(a)+area(b)-i);}
// 9 eindeutige Körper; in der Reihenfolge der nummerierten Slots.
export const TARGET_IDS=Object.freeze([0,8,16,5,10,14,20,2,18]);
export const TARGETS=Object.freeze(TARGET_IDS.map((id,i)=>projectPoints(placePoints(DATA[id].vertices,SLOTS[i]))));

function textMesh(text,w,h,{bg='#192c36',fg='#eff7f5',font=.58}={}){
 const c=document.createElement('canvas');c.width=1024;c.height=Math.max(64,Math.round(1024*h/w));const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle=fg;ctx.font=`bold ${Math.floor(c.height*font)}px system-ui`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,c.width/2,c.height/2,c.width*.94);
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));mesh.castShadow=false;mesh.receiveShadow=false;mesh.userData.noCollider=true;return mesh;
}
function sign(engine,text,w,h,x,y,z,yaw=0){const m=textMesh(text,w,h);m.position.set(x,y,z);m.rotation.y=yaw;engine.add(m,{solid:false});return m;}
function cylinder(r1,r2,h,m,x=0,y=0,z=0,n=32){const a=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,n),m);a.position.set(x,y,z);a.castShadow=a.receiveShadow=true;return a;}
function table(engine,x,z,w,d,wood=false){
 const g=new THREE.Group();g.position.set(x,0,z);const steel=M(0x44545e,{metalness:.55});g.add(box(w,.10,d,M(wood?0x927048:0x53616a),0,.75,0));
 for(const a of [-w/2+.13,w/2-.13])for(const b of [-d/2+.13,d/2-.13])g.add(box(.085,.70,.085,steel,a,.35,b));
 engine.addFurniture(g,new THREE.Box3(V(x-w/2,0,z-d/2),V(x+w/2,TABLE.y,z+d/2)));return g;
}
function makeBody(engine,spec,digit,x,z,yaw,snapPlacement){
 const data=DATA[spec.id],geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(data.vertices.flat(),3));geometry.setIndex(data.faces.flat());const flat=geometry.toNonIndexed();geometry.dispose();flat.computeVertexNormals();flat.computeBoundingBox();
 const colors=[0x4c85a9,0xc4824c,0x648b7c,0x9e775c,0x8a719e,0x4b8790];
 const mesh=new THREE.Mesh(flat,M(colors[Math.floor(spec.id/2)%colors.length],{roughness:.66}));mesh.castShadow=mesh.receiveShadow=true;
 const g=new THREE.Group();g.name=`${spec.name} (${spec.size})`;g.add(mesh);g.position.set(x,TABLE.y,z);g.rotation.y=yaw;
 // Aufgedruckte Zahl auf der Vorderseite: die Oberfläche wird aus der
 // Geometrie ermittelt, nicht über eine frei schwebende Beschriftung.
 const h=flat.boundingBox.max.y,front=flat.boundingBox.max.z;
 mesh.updateMatrixWorld(true);
 const ray=new THREE.Raycaster(V(0,h*.36,front+.4),V(0,0,-1));
 const hit=ray.intersectObject(mesh,false)[0];
 const label=textMesh(String(digit),.049,.053,{bg:'#f6f0dc',fg:'#13252b',font:.83});
 if(hit){const normal=hit.face.normal.clone().normalize();label.position.copy(hit.point).addScaledVector(normal,.004);label.quaternion.setFromUnitVectors(V(0,0,1),normal);}else label.position.set(0,h*.36,front+.003);
 g.add(label);
 engine.register(g,{draggable:true,rotatable:true,rotationStep:90,solid:true,boundsMesh:mesh,compoundCollider:true,lift:.27,carryMinBottom:1.15,snapPlacement});
 return {g,mesh,spec,digit,data};
}
function screenTexture(){
 const c=document.createElement('canvas');c.width=4096;c.height=Math.round(c.width*OPTICS.height/OPTICS.width);const ctx=c.getContext('2d');const bottom=.84;
 const X=x=>(x/OPTICS.width+.5)*c.width,Y=y=>(1-(y-bottom)/OPTICS.height)*c.height;
 ctx.fillStyle='#f7f7ef';ctx.fillRect(0,0,c.width,c.height);
 ctx.strokeStyle='#b2b7b6';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(0,Y(OPTICS.baseY));ctx.lineTo(c.width,Y(OPTICS.baseY));ctx.stroke();
 // Nur die statische SOLL-Kontur wird gezeichnet. Schatten sind WebGL-Schatten.
 TARGETS.forEach((poly,i)=>{
  ctx.beginPath();poly.forEach(([x,y],j)=>j?ctx.lineTo(X(x),Y(y)):ctx.moveTo(X(x),Y(y)));ctx.closePath();ctx.fillStyle='#dfe3e0';ctx.fill();ctx.save();ctx.clip();
  ctx.strokeStyle='#cbd1cf';ctx.lineWidth=2;for(let k=-c.height;k<c.width;k+=24){ctx.beginPath();ctx.moveTo(k,0);ctx.lineTo(k+c.height,c.height);ctx.stroke();}ctx.restore();
  ctx.strokeStyle='#495c60';ctx.lineWidth=4;ctx.setLineDash([15,10]);ctx.stroke();ctx.setLineDash([]);
  ctx.font='bold 29px system-ui';ctx.fillStyle='#526467';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(i+1),X(SLOTS[i].u),Y(.86));
 });
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;return tex;
}
function buildScreen(engine){
 const {width:w,height:h,screenZ:z}=OPTICS,y=.84+h/2,root=new THREE.Group();root.position.set(0,y,z-.024);root.name='Skyline-Projektionsleinwand';
 const back=box(w+.046,h+.046,.036,M(0x33424a));back.castShadow=false;root.add(back);
 const screen=new THREE.Mesh(new THREE.PlaneGeometry(w,h),M(0xffffff,{map:screenTexture(),roughness:1}));screen.position.z=.024;screen.receiveShadow=true;screen.castShadow=false;root.add(screen);
 const frameMat=M(0x617b83,{emissive:0x142229,emissiveIntensity:.25});
 for(const a of [-1,1]){const side=box(.025,h+.05,.026,frameMat,a*(w/2+.012),0,.021);side.castShadow=false;root.add(side);const edge=box(w+.05,.025,.026,frameMat,0,a*(h/2+.012),.021);edge.castShadow=false;root.add(edge);}
 engine.add(root);sign(engine,'A · SCHATTENSTADT / ZIEL-SILHOUETTE',2.42,.15,0,y+h/2+.10,z+.01);
 return {root,frameMat};
}
function buildMainLamp(engine){
 const source=V(...OPTICS.source),target=V(0,1.22,OPTICS.screenZ),g=new THREE.Group();g.name='Haupt-Projektionslampe (fest)';g.position.copy(source);g.lookAt(target);
 const metal=M(0x243d49,{metalness:.55}),emitter=M(0xffedc5,{emissive:0xffe0a3,emissiveIntensity:0});
 const body=cylinder(.073,.082,.15,metal,0,0,-.077);body.rotation.x=PI/2;g.add(body);
 const lens=cylinder(.061,.061,.012,emitter,0,0,-.006);lens.rotation.x=PI/2;lens.castShadow=false;g.add(lens);
 engine.add(g);const base=box(.21,.033,.18,metal,0,TABLE.y+.0165,.728);engine.add(base);
 const lamp=new THREE.SpotLight(0xfff4dc,0,5,PI/3,.045,2);lamp.position.copy(source);lamp.target.position.copy(target);lamp.castShadow=true;lamp.shadow.mapSize.set(2048,2048);lamp.shadow.camera.near=.025;lamp.shadow.camera.far=5;lamp.shadow.bias=-.000015;lamp.shadow.normalBias=0;lamp.visible=false;
 engine.trackSpotLight(lamp,null,{external:true});let on=false;
 const led=M(0x8c4436,{emissive:0x8c4436,emissiveIntensity:.4}),sw=new THREE.Group();sw.name='Projektionslampe an/aus';sw.position.set(.36,.83,.65);sw.add(box(.20,.055,.15,metal),box(.095,.037,.072,led,0,.041,0));
 const tag=textMesh('LICHT AN/AUS',.30,.066);tag.rotation.x=-PI/2;tag.position.set(0,.029,.12);sw.add(tag);
 function toggle(){on=!on;lamp.intensity=on?39:0;lamp.visible=on;emitter.emissiveIntensity=on?2.8:0;led.color.setHex(on?0x50ba83:0x8c4436);led.emissive.setHex(on?0x50ba83:0x8c4436);}
 engine.register(sw,{interactive:true,onClick:toggle});engine.register(g,{interactive:true,onClick:toggle});
 return {lamp,isOn:()=>on,root:g};
}
function buildSlot(engine,s){
 // Lichtquelle und optische Auflage liegen auf gleicher Höhe (.88 m).
 // Klare Acrylsockel sind solide; keine künstlichen dunklen Zusatzschatten.
 const padMat=glassMaterial({color:0xb8d8df,transmission:.83,roughness:.15,thickness:.08});
 const pad=box(.18,.08,.18,padMat,s.x,.84,s.z);pad.castShadow=false;pad.receiveShadow=false;engine.add(pad);
 const ringMat=new THREE.MeshBasicMaterial({color:0xa0c6cd,side:THREE.DoubleSide});
 const ring=new THREE.Mesh(new THREE.RingGeometry(.091,.102,40),ringMat);ring.rotation.x=-PI/2;ring.position.set(s.x,.881,s.z);ring.castShadow=false;engine.add(ring,{solid:false});
 const label=textMesh(String(s.number),.115,.085,{bg:'#e4eceb',fg:'#172b34',font:.77});label.rotation.x=-PI/2;label.position.set(s.x,.802,s.z+.145);engine.add(label,{solid:false});
 return {s,ringMat,pad};
}
function buildTestStation(engine,x,z,title){
 table(engine,x,z,2.65,1.16,true);sign(engine,title,1.72,.13,x,.71,z+.585);
 const backdrop=box(.88,.65,.038,M(0xf1f1e9),x-.55,1.17,z-.50);backdrop.castShadow=false;engine.add(backdrop);
 // Schaltbare Prüflampe mit sichtbarem Lichtaustritt und drehbarem Kopf.
 const base=new THREE.Group();base.name='Prüflampe';base.position.set(x-.55,.8,z+.34);const steel=M(0x2d4d56,{metalness:.55});base.add(cylinder(.11,.13,.07,steel,0,.035,0),cylinder(.018,.025,.24,steel,0,.16,0));
 const head=new THREE.Group();head.position.set(0,.29,0);head.rotation.y=PI;base.add(head);
 const shade=cylinder(.07,.04,.13,steel,0,0,-.065);shade.rotation.x=PI/2;head.add(shade);const bulb=M(0xffeac8,{emissive:0xffe0a3,emissiveIntensity:0});const lens=cylinder(.05,.05,.01,bulb,0,0,-.005);lens.rotation.x=PI/2;lens.castShadow=false;head.add(lens);
 const light=new THREE.SpotLight(0xfff4df,0,2.2,PI/4,.12,2);light.castShadow=true;light.shadow.mapSize.set(2048,2048);light.shadow.camera.near=.03;light.shadow.camera.far=2.2;light.shadow.bias=-.00002;light.target.position.set(0,0,1);head.add(light,light.target);let on=false;light.visible=false;
 engine.register(base,{interactive:true,rotatable:true,rotationTarget:head,rotationStep:15,fixedPivot:true,compoundCollider:true,onClick(){on=!on;light.visible=on;light.intensity=on?14:0;bulb.emissiveIntensity=on?2:0;}});engine.trackSpotLight(light,null);
 // Freie Stellfläche in der Mitte des Prüftisches.
 const mat=new THREE.MeshBasicMaterial({color:0x7eacb2,side:THREE.DoubleSide});const mark=new THREE.Mesh(new THREE.RingGeometry(.11,.12,32),mat);mark.rotation.x=-PI/2;mark.position.set(x-.55,.803,z-.07);engine.add(mark,{solid:false});
}
function microscope(engine,x,z){
 const g=new THREE.Group();g.name='Mikroskop';g.position.set(x,.8,z);const metal=M(0xc8d0cc),dark=M(0x283941);
 g.add(box(.29,.07,.28,dark,0,.035,0),box(.075,.36,.095,metal,0,.23,-.08),box(.23,.035,.19,dark,0,.18,.02));const tube=cylinder(.047,.065,.22,metal,0,.33,.035);tube.rotation.x=-.35;g.add(tube,cylinder(.055,.055,.038,dark,0,.45,.066));
 const l=new THREE.PointLight(0xffefbf,0,.35);l.position.set(0,.13,.02);g.add(l);let on=false;engine.register(g,{draggable:true,rotatable:true,interactive:true,onRightClick(){on=!on;l.intensity=on?1:0;}});
}
function testTubes(engine,x,z){
 const g=new THREE.Group();g.name='Reagenzglasständer';g.position.set(x,.8,z);const wood=M(0x94734d);g.add(box(.38,.055,.15,wood,0,.0275,0),box(.38,.04,.15,wood,0,.19,0));
 for(let i=0;i<4;i++){const a=(i-1.5)*.083,col=[0x4598c5,0xc55465,0xb8ce50,0x59a980][i];const tube=cylinder(.032,.032,.25,glassMaterial({color:0xe2f3f6,transmission:.87}),a,.15,0);tube.castShadow=false;g.add(tube,cylinder(.026,.026,.12,M(col),a,.09,0));}
 engine.register(g,{draggable:true,rotatable:true});
}
function oscilloscope(engine,x,z){
 const g=new THREE.Group();g.name='Oszilloskop';g.position.set(x,.8,z);g.add(box(.43,.32,.27,M(0x5e6861),0,.16,0));
 const c=document.createElement('canvas');c.width=320;c.height=180;const ctx=c.getContext('2d'),tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
 const face=new THREE.Mesh(new THREE.PlaneGeometry(.29,.20),new THREE.MeshBasicMaterial({map:tex}));face.position.set(-.045,.17,.139);face.castShadow=false;g.add(face);g.add(cylinder(.025,.025,.04,M(0x252b2a),.16,.14,.151));let on=true,phase=0;
 engine.register(g,{draggable:true,rotatable:true,interactive:true,onRightClick(){on=!on;}});
 return dt=>{if(on)phase+=dt*4;ctx.fillStyle='#09291b';ctx.fillRect(0,0,320,180);if(on){ctx.strokeStyle='#28593d';ctx.lineWidth=1;for(let i=0;i<320;i+=32){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,180);ctx.stroke();}for(let j=0;j<180;j+=30){ctx.beginPath();ctx.moveTo(0,j);ctx.lineTo(320,j);ctx.stroke();}ctx.strokeStyle='#89f8a7';ctx.lineWidth=3;ctx.beginPath();for(let i=0;i<320;i++){const y=90+48*Math.sin(i*.045+phase);i?ctx.lineTo(i,y):ctx.moveTo(i,y);}ctx.stroke();}tex.needsUpdate=true;};
}
function terminal(engine,verify){
 const g=new THREE.Group();g.name='9-stelliges Zahlen-Keypad';g.position.set(1.99,1.66,-8.16);const metal=M(0x263740,{metalness:.45});g.add(box(.65,.78,.18,metal));
 const display=textMesh('PIN · •••••••••',.55,.12,{bg:'#0b2523',fg:'#8be2b9'});display.position.set(0,.29,.092);g.add(display);
 for(let i=0;i<12;i++){const x=(i%3-1)*.165,y=.10-Math.floor(i/3)*.14;g.add(box(.13,.108,.036,M(0x697c83),x,y,.10));const m=textMesh(['1','2','3','4','5','6','7','8','9','C','0','OK'][i],.11,.087);m.position.set(x,y,.12);g.add(m);}
 engine.register(g,{interactive:true,onClick(){engine.requestCode({title:'Zahlen-Keypad · Labor 2',numeric:true,length:9,source:g,check:verify});}});
}
function chart(engine,path,position,yaw,kind){
 // Sofort lesbare Lehrtafel als Fallback. Die eigene PNG-Datei kann später
 // ohne Codeänderung an der angegebenen Stelle abgelegt werden.
 const c=document.createElement('canvas');c.width=1200;c.height=800;const ctx=c.getContext('2d');ctx.fillStyle='#f2f4ef';ctx.fillRect(0,0,1200,800);ctx.fillStyle='#17313f';ctx.font='bold 55px system-ui';ctx.fillText(kind===1?'DER STRAHLENSATZ':'KÖRPER UND SCHATTEN',55,85);ctx.font='32px system-ui';
 if(kind===1){ctx.fillText('Licht breitet sich geradlinig aus.',55,150);ctx.fillText('Je kleiner der Abstand zur Lampe, desto grösser der Schatten.',55,198,1090);
  ctx.fillStyle='#e4ab36';ctx.beginPath();ctx.arc(100,485,22,0,2*PI);ctx.fill();ctx.strokeStyle='#d09128';ctx.lineWidth=4;for(const y of [270,700]){ctx.beginPath();ctx.moveTo(100,485);ctx.lineTo(1090,y);ctx.stroke();}ctx.strokeStyle='#40515b';ctx.lineWidth=13;ctx.beginPath();ctx.moveTo(520,394);ctx.lineTo(520,576);ctx.stroke();ctx.lineWidth=9;ctx.beginPath();ctx.moveTo(1090,270);ctx.lineTo(1090,700);ctx.stroke();ctx.fillStyle='#17313f';ctx.font='29px system-ui';ctx.fillText('Lampe',55,550);ctx.fillText('Körper',475,640);ctx.fillText('Schirm',990,755);ctx.strokeStyle='#6d8388';ctx.lineWidth=2;for(const [x1,x2,y] of [[100,520,655],[100,1090,710]]){ctx.beginPath();ctx.moveTo(x1,y);ctx.lineTo(x2,y);ctx.moveTo(x1,y-8);ctx.lineTo(x1,y+8);ctx.moveTo(x2,y-8);ctx.lineTo(x2,y+8);ctx.stroke();}ctx.fillText('a',300,648);ctx.fillText('b',590,704);ctx.font='bold 31px system-ui';ctx.fillText('Schattenhöhe / Körperhöhe = b / a',265,755);
 }else{ctx.fillText('Die Form, die Ausrichtung und der Abstand verändern den Schatten.',55,150,1090);ctx.fillText('Drehe denselben Körper und vergleiche die Umrisse.',55,200);
  const examples=[['Quader',[[0,0],[1,0],[1,1],[0,1]]],['Kegel',[[0,1],[.5,0],[1,1]]],['Prisma',[[0,.4],[.5,0],[1,.4],[1,1],[0,1]]],['Kegelstumpf',[[0,1],[.23,0],[.77,0],[1,1]]]];examples.forEach(([name,poly],i)=>{const x=65+i*284,y=310;ctx.fillStyle='#52666c';ctx.beginPath();poly.forEach(([a,b],j)=>j?ctx.lineTo(x+a*210,y+b*240):ctx.moveTo(x+a*210,y+b*240));ctx.closePath();ctx.fill();ctx.fillStyle='#17313f';ctx.font='bold 29px system-ui';ctx.fillText(name,x,610,255);});ctx.font='30px system-ui';ctx.fillText('Nicht jede Silhouette verrät sofort, welcher Körper dahintersteckt.',55,740,1090);
 }
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;const mat=new THREE.MeshBasicMaterial({map:tex,toneMapped:false});const panel=new THREE.Mesh(new THREE.PlaneGeometry(2.85,1.9),mat);panel.position.copy(position);panel.rotation.y=yaw;panel.castShadow=false;engine.add(panel,{solid:false});
 let live=true;const loader=new THREE.TextureLoader();const pending=loader.load(path,t=>{if(!live){t.dispose();return;}t.colorSpace=THREE.SRGBColorSpace;const ratio=t.image.width/t.image.height;panel.scale.set(Math.min(1,ratio/1.5),Math.min(1,1.5/ratio),1);mat.map=t;mat.needsUpdate=true;tex.dispose();},undefined,()=>{});
 return ()=>{live=false;if(mat.map!==pending)pending.dispose();};
}
function worldVertices(body){body.mesh.updateWorldMatrix(true,false);return body.data.vertices.map(p=>V(...p).applyMatrix4(body.mesh.matrixWorld).toArray());}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function otherShadow(engine,assigned){
 // Zusätzliche, nicht zur Skyline gehörende Hindernisse im Lichtweg erkennen.
 // Stichproben ausserhalb der Sollkonturen (die eigentlichen 9 Körper werden
 // separat durch ihre vollständigen Projektionspolygone geprüft).
 const region=new THREE.Box3(V(-OPTICS.width/2,OPTICS.baseY,OPTICS.screenZ+.002),V(OPTICS.width/2,.84+OPTICS.height,OPTICS.source[2]-.002));
 const known=new Set(assigned.map(b=>b.mesh)),meshes=[];engine.scene.updateMatrixWorld(true);
 engine.levelRoot.traverse(o=>{if(!o.isMesh||!o.castShadow||!o.visible||known.has(o))return;if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();if(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).intersectsBox(region))meshes.push(o);});
 if(!meshes.length)return false;
 const ray=new THREE.Raycaster(),source=V(...OPTICS.source);const inside=(x,y,p)=>p.every((a,i)=>{const b=p[(i+1)%p.length];return (b[0]-a[0])*(y-a[1])-(b[1]-a[1])*(x-a[0])>=-.00001;});
 for(let y=OPTICS.baseY+.02;y<.84+OPTICS.height-.012;y+=.035)for(let x=-OPTICS.width/2+.025;x<OPTICS.width/2-.015;x+=.035){if(TARGETS.some(p=>inside(x,y,p)))continue;const d=V(x,y,OPTICS.screenZ).sub(source);ray.set(source,d.clone().normalize());ray.near=.025;ray.far=d.length()-.003;if(ray.intersectObjects(meshes,false).length)return true;}
 return false;
}
export function buildLevel(engine){
 const previous={ambient:engine.ambientLight.intensity,main:engine.mainLight.intensity,mainShadow:engine.mainLight.castShadow,fill:engine.fillLight.intensity,top:engine.tableTop.material.color.clone()};
 engine.interactionReach=1.80;engine.setMainTableSize(OPTICS.tableWidth,OPTICS.tableDepth);engine.tableTop.material.color.setHex(0x242e34);engine.ambientLight.intensity=.48;engine.mainLight.intensity=21;engine.mainLight.castShadow=false;engine.fillLight.intensity=8;
 const screen=buildScreen(engine),main=buildMainLamp(engine),slots=SLOTS.map(s=>buildSlot(engine,s));
 sign(engine,'A · BAUTISCH',1.0,.12,0,.72,OPTICS.tableDepth/2+.004);
 // Schmale Seitentische mit 2 x 6 Körpern. Von beiden Längsseiten erreichbar.
 table(engine,-4.7,-1.55,2.8,1.06,true);table(engine,4.7,-1.55,2.8,1.06,false);
 sign(engine,'B · KÖRPERWERKBANK',1.7,.13,-4.7,.72,-1.01);sign(engine,'C · KÖRPERSAMMLUNG',1.7,.13,4.7,.72,-1.01);
 buildTestStation(engine,-4.7,1.35,'B · SCHATTENPRÜFSTAND');buildTestStation(engine,4.7,1.35,'C · SCHATTENPRÜFSTAND');
 microscope(engine,-3.78,1.12);testTubes(engine,-3.78,1.65);const trace=oscilloscope(engine,5.40,1.12);testTubes(engine,5.43,1.65);
 const bodies=[];
 // Magnetsnap nur im Nahbereich einer freien Position, kein Form-/Ziffernhinweis.
 // Die Engine behält Kollisionsprüfung und Schwerkraft bei.
 function snapPlacement(obj,lab,ray){
  if(ray.direction.y>=-.04)return null;const t=(OPTICS.baseY-ray.origin.y)/ray.direction.y;if(t<=0||t>lab.interactionReach)return null;
  const p=ray.at(t,V());let best=null,dist=.13;
  for(const s of SLOTS){const d=Math.hypot(p.x-s.x,p.z-s.z);if(d<dist){best=s;dist=d;}}
  if(!best)return null;
  if(bodies.some(b=>{if(b.g===obj)return false;const bb=lab.bounds(b.g),c=bb.getCenter(V());return Math.hypot(c.x-best.x,c.z-best.z)<.105&&Math.abs(bb.min.y-OPTICS.baseY)<.035;}))return null;
  return {x:best.x,y:OPTICS.baseY,z:best.z};
 }
 // Die neun benötigten Ziffern sind pro Neustart zufällig; führende Null bleibt erhalten.
 const digits=BODY_SPECS.map(()=>Math.floor(Math.random()*10)),order=shuffle([...BODY_SPECS]);
 order.forEach((spec,i)=>{const side=i<12?-1:1,k=i%12,x=side*4.7+(k%6-2.5)*.42,z=-1.55+(Math.floor(k/6)-.5)*.48;bodies.push(makeBody(engine,spec,digits[spec.id],x,z,(Math.floor(Math.random()*4))*PI/2,snapPlacement));});
 const removeChart1=chart(engine,MEDIA.chart1,V(-8.34,2.0,-4.5),PI/2,1),removeChart2=chart(engine,MEDIA.chart2,V(8.34,2.0,-4.5),-PI/2,2);
 installWallVideo(engine,{videoSrc:MEDIA.videoSrc,videoTitle:MEDIA.videoTitle});
 let solved=false,lastCheck=0;
 function evaluate(){
  const assigned=[];let good=0;
  for(let i=0;i<SLOTS.length;i++){
   const s=SLOTS[i],slot=slots[i];const candidates=bodies.filter(b=>{
    if(b.g===engine.held||engine.isRotating(b.g)||engine.falling.has(b.g))return false;
    const bb=engine.bounds(b.g),c=bb.getCenter(V());return Math.abs(bb.min.y-OPTICS.baseY)<.004&&Math.hypot(c.x-s.x,c.z-s.z)<.012;
   });
   const b=candidates.length===1?candidates[0]:null;
   const match=!!b&&similarity(projectPoints(worldVertices(b)),TARGETS[i])>=.985;
   if(match){good++;assigned.push(b);}
   // Die Slots melden nur Belegung, nicht ob die jeweilige Lösung richtig ist.
   slot.ringMat.color.setHex(b?0x668f9a:0xa0c6cd);
  }
  const ready=main.isOn()&&good===9&&new Set(assigned).size===9&&!otherShadow(engine,assigned);
  if(ready&&!solved)engine.audio.play('confirm');solved=ready;
  screen.frameMat.color.setHex(ready?0x48bf87:0x617b83);screen.frameMat.emissive.setHex(ready?0x329765:0x142229);screen.frameMat.emissiveIntensity=ready?1.4:.25;
  return ready?assigned.map(b=>String(b.digit)).join(''):null;
 }
 terminal(engine,value=>/^\d{9}$/.test(value)&&evaluate()===value);
 engine.setUpdate(dt=>{trace(dt);lastCheck+=dt;if(lastCheck>=.24){lastCheck=0;evaluate();}});
 engine.setCleanup(()=>{engine.wallMedia?.dispose();removeChart1();removeChart2();engine.ambientLight.intensity=previous.ambient;engine.mainLight.intensity=previous.main;engine.mainLight.castShadow=previous.mainShadow;engine.fillLight.intensity=previous.fill;engine.tableTop.material.color.copy(previous.top);});
}
