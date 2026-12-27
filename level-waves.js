// Modellraum 4A – Wellenmodell, Polarisation, Farbreflexion, Doppelspalt und Dispersion.
import {THREE,V,M,L,TAU,clamp,mod,PALETTE,mesh,glow,line,dynamicLine,waveCurve,pulseArrows,sphere,luminousSphere,panel,station,button,stand,source,startRoom} from './model-common.js?v=5.77';
import {box} from './engine.js?v=5.77';
export const INSTRUCTIONS='Erkunde die vier Modelle des Wellenlabors. Drehe den Polarisationsfilter, vergleiche reflektierte Lichtfarben, schalte die Wellenfronten beim Doppelspalt ein und aus und beobachte, wie weisses Licht an beiden Grenzflächen des grossen Prismas in ein Spektrum zerlegt wird. Alle Wellenlängen und Geschwindigkeiten sind zur Veranschaulichung stark vergrössert bzw. verlangsamt.';
const C=PALETTE;
function emStation(engine){
 const g=station(engine,{x:-4.25,z:-4.2,w:6.5,d:3.55,title:'Elektromagnetische Welle',detail:'Elektrisches Feld E (blau) · Magnetfeld B (rot)'});
 const y=1.8,z=0,x0=-2.75,x1=2.75,amp=.53;
 const ax=V(1,0,0),E=V(0,1,0),B=V(0,0,1);
 stand(g,x0,z,.80);source(g,x0,y,z,0xe8f4fa,{radius:.07,laser:true});
 glow(g,V(x0,y,z),V(x1,y,z),0x7e999f,.008,.66);
 // Filter auf einer festen optischen Achse, mit drehbarer Durchlassrichtung.
 const filter=new THREE.Group();filter.position.set(0,y,z);g.add(filter);
 const rim=mesh(filter,new THREE.TorusGeometry(.71,.045,12,64),M(0x788d94,{metalness:.85}));rim.rotation.y=Math.PI/2;
 const glass=mesh(filter,new THREE.CircleGeometry(.66,64),new THREE.MeshBasicMaterial({color:0x58a9b7,side:THREE.DoubleSide,transparent:true,opacity:.18,depthWrite:false}));glass.rotation.y=Math.PI/2;glass.raycast=()=>{};
 const grid=new THREE.Group();filter.add(grid);
 for(let k=-5;k<=5;k++){
  const zz=k*.110,hh=Math.sqrt(.635*.635-zz*zz);
  glow(grid,V(0,-hh,zz),V(0,hh,zz),0xa5e1e5,.008,.65);
 }
 glow(grid,V(-.015,-.61,0),V(-.015,.61,0),0xffdd86,.021,1);stand(g,0,0,y-.75-.85);
 const inE=waveCurve(g,100,C.blue,.014),inB=waveCurve(g,100,C.red,.014),outE=waveCurve(g,100,C.blue,.014),outB=waveCurve(g,100,C.red,.014);
 const vectors=dynamicLine(g,24*2,C.blue,.65,true),vectorsB=dynamicLine(g,24*2,C.red,.55,true);
 let angle=0,run=true,t=0;
 const readout=panel(g,2.05,.45,['Filter 0°','100 % Intensität'],{x:.05,y:.832,z:.94,tilt:-Math.PI/2});
 button(engine,g,-2.25,.98,'Filter drehen',()=>{angle=(angle+45)%135;grid.rotation.x=angle*Math.PI/180;refresh();},{w:1.35});
 button(engine,g,2.2,.98,'Welle an/aus',()=>{run=!run;},{w:1.38,active:()=>run});
 function refresh(){readout.draw([`Filter ${angle}°`,`${Math.round(100*Math.cos(angle*Math.PI/180)**2)} % Intensität`]);}
 function update(dt){
  if(run)t+=dt;
  const theta=angle*Math.PI/180,s=Math.cos(theta),Eo=V(0,Math.cos(theta),Math.sin(theta)),Bo=ax.clone().cross(Eo);
  const field=(x,dir,a)=>V(x,y,z).addScaledVector(dir,a*Math.sin(TAU*(x/1.18-t*.56)));
  const sampler=(start,end,dir,a)=>f=>field(start+(end-start)*f,dir,a);
  inE.update(sampler(x0+.10,-.024,E,amp),run);inB.update(sampler(x0+.10,-.024,B,amp*.82),run);
  outE.update(sampler(.024,x1,Eo,amp*s),run&&Math.abs(s)>1e-5);
  outB.update(sampler(.024,x1,Bo,amp*.82*s),run&&Math.abs(s)>1e-5);
  for(const [obj,dir,outDir,a] of [[vectors,E,Eo,amp],[vectorsB,B,Bo,amp*.82]]){
   obj.obj.visible=run;obj.update(i=>{
    const j=Math.floor(i/2),x=x0+.16+(x1-x0-.32)*j/23;
    return i%2===0?V(x,y,z):field(x,x<0?dir:outDir,x<0?a:a*s);
   });
  }
 }
 return {g,update};
}
function colorStation(engine){
 const g=station(engine,{x:4.25,z:-4.2,w:6.5,d:3.55,title:'Farbe durch Reflexion',detail:'Idealisierte Körper absorbieren die übrigen Lichtfarben.',accent:C.green});
 const colors=[C.red,C.green,C.blue],names=['ROT','GRÜN','BLAU'],waveLen=[.32,.25,.20],inOut=[],emitters=[],absorptionDots=[];
 for(let i=0;i<3;i++){
  const x=(i-1)*1.94,col=colors[i];
  g.add(box(.78,.05,.69,M(0x879397,{metalness:.4}),x,.825,-.06));
  const body=box(.62,.62,.58,M(col,{roughness:.86}),x,1.27,-.05);g.add(body);
  stand(g,x,.98,.57);g.add(box(1.20,.14,.13,M(0x354d57,{metalness:.55}),x,1.45,1.005));
  panel(g,1.16,.16,[names[i]],{x,y:.835,z:-.55,tilt:-Math.PI/2,accent:'#bcd7d8'});
  for(let j=0;j<3;j++){
   const from=V(x+(j-1)*.50,1.45,.94),to=V(x+(j-1)*.17,1.40,.242);
   emitters.push(luminousSphere(g,.043,colors[j],...from.toArray()));
   const dir=to.clone().sub(from),len=dir.length(),norm=dir.clone().normalize();
   const wave=waveCurve(g,48,colors[j],.010);
   inOut.push({wave,from,to,dir,norm,len,wl:waveLen[j],phase:0});
   if(i===j){
    // Diffuse Reflexion: zwei verschiedene Richtungen, beide nur in der Körperfarbe.
    for(const s of [-1,1]){
     const end=V(x+s*.72,1.95,.91),d=end.clone().sub(to);
     inOut.push({wave:waveCurve(g,57,col,.011),from:to,to:end,dir:d,norm:d.clone().normalize(),len:d.length(),wl:waveLen[i],phase:len});
    }
   }else{
    // Leuchtender Auftreffpunkt nur während der absorbierten Welle, keine weiterlaufende Welle.
    const dot=luminousSphere(g,.027,colors[j],to.x,to.y,to.z+.005);dot.material.transparent=true;dot.material.opacity=.50;absorptionDots.push(dot);
   }
  }
 }
 let running=true,t=0;button(engine,g,2.35,1.16,'Licht an/aus',()=>running=!running,{w:1.3,active:()=>running});
 function update(dt){if(running)t+=dt;
  for(const o of [...emitters,...absorptionDots])o.visible=running;
  for(const w of inOut)w.wave.update(f=>{
   const p=w.from.clone().addScaledVector(w.dir,f);
   const a=.060*Math.sin(Math.PI*f)**.35*Math.sin(TAU*((w.phase+w.len*f)/w.wl-t*1.25/w.wl));
   return p.add(V(0,a,0));
  },running);
 }
 return {g,update};
}
function interferenceStation(engine){
 const g=station(engine,{x:-4.25,z:4.0,yaw:Math.PI,w:6.5,d:3.6,title:'Doppelspalt',detail:'Zwei Spalte · Wellenfronten · Interferenz am Schirm',accent:C.green});
 const y=1.73,planeX=-.18,screenX=2.66,sep=.66,slit=.105,Z=1.27,D=screenX-planeX,wl=.15;
 source(g,-2.78,y,0,C.green,{radius:.075,laser:true});
 // Die Metallwand besitzt zwei echte Schlitze. Beide Spalte werden kohärent beleuchtet.
 const openings=[-sep/2,sep/2],edges=[-Z,openings[0]-slit/2,openings[0]+slit/2,openings[1]-slit/2,openings[1]+slit/2,Z];
 for(const [a,b] of [[edges[0],edges[1]],[edges[2],edges[3]],[edges[4],edges[5]]]){
  g.add(box(.07,1.60,b-a,M(0x47545d,{metalness:.62}),planeX,y,(a+b)/2));
 }
 stand(g,planeX,0,.06);
 g.add(box(.06,1.75,2.70,M(0xe4ecea),screenX,y,0));stand(g,screenX,0,.03);
 const cv=document.createElement('canvas');cv.width=960;cv.height=420;const ctx=cv.getContext('2d');
 const data=ctx.createImageData(cv.width,cv.height);
 for(let ix=0;ix<cv.width;ix++){
  const zz=(ix/(cv.width-1)-.5)*2*Z,sin=zz/Math.hypot(D,zz),a=Math.PI*slit*sin/wl;
  const envelope=Math.abs(a)<1e-8?1:(Math.sin(a)/a)**2;
  const pathDifference=Math.hypot(D,zz-sep/2)-Math.hypot(D,zz+sep/2);
  const I=envelope*Math.cos(Math.PI*pathDifference/wl)**2;
  for(let iy=0;iy<cv.height;iy++){
   const f=I*Math.exp(-(((iy-cv.height*.5)/(cv.height*.25))**4)),k=4*(iy*cv.width+ix);
   data.data[k]=Math.round(7+f*45);data.data[k+1]=Math.round(13+f*235);data.data[k+2]=Math.round(12+f*84);data.data[k+3]=255;
  }
 }ctx.putImageData(data,0,0);
 const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;
 const screen=mesh(g,new THREE.PlaneGeometry(2*Z,1.55),new THREE.MeshBasicMaterial({map:tex,toneMapped:false,side:THREE.DoubleSide}),screenX-.0315,y,0);screen.rotation.y=-Math.PI/2;
 const waveRoot=new THREE.Group();g.add(waveRoot);const arcs=[],incoming=[];
 const count=19;for(const zz of openings)for(let i=0;i<count;i++)arcs.push({line:dynamicLine(waveRoot,128,C.green,.65,true),z:zz,i});
 for(let i=0;i<17;i++)incoming.push(dynamicLine(waveRoot,2,0x8bffd4,.53));
 let show=true,t=0;
 button(engine,g,2.34,1.02,'Wellenfronten an/aus',()=>{show=!show;waveRoot.visible=show;},{w:1.7,active:()=>show});
 function update(dt){
  t+=dt;if(!show)return;
  for(let i=0;i<incoming.length;i++){
   const x=planeX-mod(i*.15-t*.46,2.55);
   incoming[i].update(j=>V(x,y,j?Z:-Z));
  }
  for(const a of arcs){
   const r=mod(a.i*.15+t*.46,count*.15);
   a.line.update(i=>{
    const segment=Math.floor(i/2),p=-Math.PI/2+Math.PI*segment/64,q=p+Math.PI/64;
    const v=k=>V(planeX+r*Math.cos(k),y,a.z+r*Math.sin(k));
    const A=v(p),B=v(q);
    if(A.x>screenX||B.x>screenX||Math.abs(A.z)>Z||Math.abs(B.z)>Z)return V(planeX,y,a.z);
    return i%2?B:A;
   });
  }
 }
 return {g,update};
}
// Geometrische Strahlverfolgung in der horizontalen Prismenschnittfläche.
export function prismRay(vertices,origin,direction,index,screenX){
 const cross=(a,b)=>a.x*b.y-a.y*b.x;
 let p=origin.clone(),d=direction.clone().normalize(),n=1;const points=[p.clone()];
 for(let k=0;k<2;k++){
  let best=null;
  for(let i=0;i<vertices.length;i++){
   const A=vertices[i],e=vertices[(i+1)%vertices.length].clone().sub(A),q=A.clone().sub(p),den=cross(d,e);
   if(Math.abs(den)<1e-8)continue;
   const t=cross(q,e)/den,u=cross(q,d)/den;
   if(t>1e-5&&u>=-1e-6&&u<=1+1e-6&&(!best||t<best.t))best={t,e};
  }
  if(!best)return null;
  const hit=p.clone().addScaledVector(d,best.t);points.push(hit);
  const normal=new THREE.Vector2(-best.e.y,best.e.x).normalize();if(d.dot(normal)>0)normal.negate();
  const next=k===0?index:1,eta=n/next,ci=-d.dot(normal),q=1-eta*eta*(1-ci*ci);
  if(q<0)return null;
  d.multiplyScalar(eta).addScaledVector(normal,eta*ci-Math.sqrt(q)).normalize();p=hit.clone().addScaledVector(d,.0001);n=next;
 }
 if(d.x<=0)return null;
 points.push(p.clone().addScaledVector(d,(screenX-p.x)/d.x));return points;
}
function prismStation(engine){
 const g=station(engine,{x:4.25,z:4.0,yaw:Math.PI,w:6.5,d:3.95,title:'Dispersion am Glasprisma',detail:'Brechung an zwei Flächen · Rot schwächer, Violett stärker',accent:0xe5d3ff});
 const tri=[new THREE.Vector2(-.70,.8),new THREE.Vector2(0,-1.1),new THREE.Vector2(.70,.8)],shift=-.64,sy=1.72,screenX=2.98;
 // Grosse, vertikale Glasflächen. Die überzeichnete Dispersion erleichtert das Ablesen.
 const shape=new THREE.Shape();tri.forEach((p,i)=>i?shape.lineTo(p.x,-p.y):shape.moveTo(p.x,-p.y));shape.closePath();
 const geo=new THREE.ExtrudeGeometry(shape,{depth:1.65,bevelEnabled:false});
 const glass=new THREE.Mesh(geo,new THREE.MeshPhysicalMaterial({color:0xbdedf2,metalness:0,roughness:.11,transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false}));glass.position.set(0,.83,shift);glass.rotation.x=-Math.PI/2;g.add(glass);glass.raycast=()=>{};
 const edges=new THREE.LineSegments(new THREE.EdgesGeometry(geo,20),new THREE.LineBasicMaterial({color:0x8be4f6,toneMapped:false,transparent:true,opacity:.9}));glass.add(edges);
 const origin=new THREE.Vector2(-2.80,-.15),dir=new THREE.Vector2(1,0);
 source(g,origin.x,sy,origin.y+shift,0xffffff,{radius:.087,laser:true});
 const lightRoot=new THREE.Group();g.add(lightRoot);
 const spectrum=[0xff453b,0xff932c,0xffe145,0x6def57,0x36d5fe,0x5078ff,0xb56bff];
 // Didaktisches stark dispergierendes Glas; die Snell-Brechung ist exakt für diese Modellindizes.
 const ns=[1.60,1.612,1.624,1.638,1.653,1.666,1.68];
 const rays=ns.map(n=>prismRay(tri,origin,dir,n,screenX));
 const to3=p=>V(p.x,sy,p.y+shift);
 const entry=to3(rays[0][1]);glow(lightRoot,to3(origin),entry,0xffffff,.024,1);
 const paths=[{a:to3(origin),b:entry}];const pulse=[pulseArrows(lightRoot,paths,0xffffff,{spacing:.64,speed:.78,length:.18})];
 rays.forEach((r,i)=>{
  const p=r.map(to3);
  glow(lightRoot,p[1],p[2],spectrum[i],.010,.75);
  glow(lightRoot,p[2],p[3],spectrum[i],.012,1);
  pulse.push(pulseArrows(lightRoot,[{a:p[1],b:p[2]},{a:p[2],b:p[3]}],spectrum[i],{spacing:1.1,speed:.58,length:.13,r:.019}));
  luminousSphere(lightRoot,.028,spectrum[i],p[3].x-.041,p[3].y,p[3].z);
 });
 const zMean=rays.reduce((s,r)=>s+r[3].y+shift,0)/rays.length;
 g.add(box(.035,.84,1.04,M(0xe8f0f0),screenX+.022,sy,zMean));stand(g,screenX,zMean,.38);
 panel(g,1.46,.30,['Modellindizes','Dispersion vergrössert'],{x:1.95,y:.835,z:-1.35,tilt:-Math.PI/2});
 let on=true,t=0;button(engine,g,-2.25,1.29,'Weisslicht an/aus',()=>{on=!on;lightRoot.visible=on;},{w:1.48,active:()=>on});
 return {g,update(dt){if(on){t+=dt;pulse.forEach(f=>f(t));}}};
}
export function buildLevel(engine){
 engine.setMainTableVisible(false);
 const a=emStation(engine),b=colorStation(engine),c=interferenceStation(engine),d=prismStation(engine);
 startRoom(engine,[a,b,c,d].map(s=>s.update),[[a.g,'E- und B-Feld schwingen quer zur Ausbreitungsrichtung und senkrecht zueinander. Drehe den Polarisationsfilter: 0°, 45°, 90°.'],[b.g,'Ideale rote, grüne und blaue Körper reflektieren nur den entsprechenden Anteil des einfallenden Lichts. Die anderen Anteile werden absorbiert.'],[c.g,'Die Wellen der beiden Spalte überlagern sich. Auf dem Schirm entstehen helle und dunkle Interferenzstreifen. Schalte die Wellenfronten aus, um nur das Experiment zu sehen.'],[d.g,'Das Prisma lenkt jede Wellenlänge anders ab. Violettes Licht wird stärker gebrochen als rotes. Die Dispersion ist zur besseren Sichtbarkeit verstärkt.']]);
}
