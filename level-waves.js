// Modellraum 4A – stationäre Feldvektoren, spektrale Welle und matte RGB-Reflexion.
import {THREE,V,M,L,TAU,clamp,mod,PALETTE,mesh,glow,line,dynamicLine,waveCurve,pulseArrows,luminousSphere,station,stand,source,startRoom,modelControls,slider,dial,H} from './model-common.js?v=5.78';
import {box} from './engine.js?v=5.78';
export const INSTRUCTIONS='Erkunde elektromagnetische Wellen, Farbreflexion, Doppelspalt und Dispersion. Die blauen Info-Tasten erklären die Modelle.';
const C=PALETTE;
// Wellenlänge in nm; sichtbares Spektrum und sanfte Falschfarben ausserhalb davon.
export function spectralColor(nm){
 const points=[[350,0x9d69fa],[380,0x7b36f8],[420,0x574aff],[470,0x2587ff],[495,0x22f0e5],[530,0x27e84b],[570,0xe2f02b],[590,0xffbc21],[625,0xff5528],[700,0xf32b23],[780,0xa91725],[850,0x741e2b]];
 let i=0;while(i<points.length-2&&nm>points[i+1][0])i++;
 return new THREE.Color(points[i][1]).lerp(new THREE.Color(points[i+1][1]),clamp((nm-points[i][0])/(points[i+1][0]-points[i][0]),0,1));
}
function fieldArrows(g,n,color){
 const m=L(color),shaft=new THREE.InstancedMesh(new THREE.CylinderGeometry(.003,.003,1,6),m,n),head=new THREE.InstancedMesh(new THREE.ConeGeometry(.011,.031,8),m,n);
 for(const o of [shaft,head]){o.frustumCulled=false;o.raycast=()=>{};o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);g.add(o);}
 const d=new THREE.Object3D(),up=V(0,1,0);
 return {update(fn,on){shaft.visible=head.visible=on;if(!on)return;
  for(let i=0;i<n;i++){const {a,delta}=fn(i),len=delta.length(),visible=len>.012,dir=visible?delta.clone().divideScalar(len):up,tip=Math.min(.031,len*.34);
   d.quaternion.setFromUnitVectors(up,dir);d.position.copy(a).addScaledVector(dir,Math.max(0,len-tip)*.5);d.scale.set(visible?1:0,visible?Math.max(.001,len-tip):0,visible?1:0);d.updateMatrix();shaft.setMatrixAt(i,d.matrix);
   d.position.copy(a).addScaledVector(dir,len-tip*.5);d.scale.setScalar(visible?tip/.031:0);d.updateMatrix();head.setMatrixAt(i,d.matrix);
  }shaft.instanceMatrix.needsUpdate=head.instanceMatrix.needsUpdate=true;
 }};
}
function emStation(engine){
 const g=station(engine,{x:-4.25,z:-4.2,w:6.5,d:3.55,title:'Elektromagnetische Welle'}),r=new THREE.Group();g.add(r);
 const y=1.07,z=0,x0=-2.72,x1=2.72,ax=V(1,0,0),E=V(0,1,0),B=V(0,0,1);
 const lamp=source(g,x0,y,z,0xffffff,{radius:.050,laser:true});
 glow(g,V(x0,y,z),V(x1,y,z),0x52626b,.003,.8);
 const filter=new THREE.Group();filter.position.set(0,y,z);g.add(filter);
 const rim=mesh(filter,new THREE.TorusGeometry(.43,.025,10,64),M(0x73808a,{metalness:.7}));rim.rotation.y=Math.PI/2;
 const glass=mesh(filter,new THREE.CircleGeometry(.405,64),new THREE.MeshBasicMaterial({color:0x83b9c2,side:THREE.DoubleSide,transparent:true,opacity:.11,depthWrite:false}));glass.rotation.y=Math.PI/2;glass.raycast=()=>{};
 const grid=new THREE.Group();filter.add(grid);
 for(let k=-5;k<=5;k++){const zz=k*.063,hh=Math.sqrt(.39*.39-zz*zz);glow(grid,V(0,-hh,zz),V(0,hh,zz),0x415665,.0025,.8);}
 glow(grid,V(-.015,-.38,0),V(-.015,.38,0),0xc6a45c,.006,1);stand(g,0,0,.035);
 const waves=[waveCurve(r,136,C.red,.0028),waveCurve(r,136,C.blue,.0028),waveCurve(r,136,C.red,.0028),waveCurve(r,136,C.blue,.0028)];
 const n=62,ea=fieldArrows(r,n,0xef4141),ba=fieldArrows(r,n,0x168ee3);
 let angle=0,run=true,nm=550,amp=.54,phase=0,renderNm=nm,renderAmp=amp;
 const field=(x,dir,a)=>dir.clone().multiplyScalar(a*Math.sin(TAU*(x/.0022/renderNm-phase)));
 // Zeit läuft für alle Wellen mit derselben Modell-Ausbreitungsgeschwindigkeit;
 // bei längerer Wellenlänge schwingen die stationären Feldpfeile langsamer.
 slider(engine,g,-1.25,1.26,{value:(850-nm)/500,step:.014,symbol:'λ',hint:'Wellenlänge · Infrarot bis Ultraviolett',change:v=>nm=850-500*v});
 slider(engine,g,0,1.26,{value:amp,step:.045,symbol:'↕',hint:'Amplitude · Lichtintensität',change:v=>amp=v});
 dial(engine,g,1.07,1.26,{value:0,step:1/18,hint:'Polarisationsfilter drehen',change:v=>{angle=v*180;grid.rotation.x=angle*Math.PI/180;}});
 modelControls(engine,g,'Elektromagnetische Welle',()=>{const band=nm>780?'Infrarot (Falschfarbe)':nm<380?'Ultraviolett (Falschfarbe)':'sichtbares Licht';return 'Wellenlänge: '+Math.round(nm)+' nm · '+band+'\nAmplitude: '+Math.round((.08+.92*amp)*100)+' % · Filter: '+Math.round(angle)+'° · Durchlass: '+Math.round(100*Math.cos(angle*Math.PI/180)**2)+' %\nDie roten Pfeile zeigen das elektrische Feld E, die blauen das magnetische Feld B. Ihre Positionen bleiben fest; nur Länge und Richtung ändern sich. Die beiden Felder stehen senkrecht zueinander und zur Ausbreitungsrichtung. Die Wellenlinien nehmen die zur Wellenlänge gehörende Modellfarbe an.\nDer linke Schieber verändert die Wellenlänge, der zweite die Amplitude: Die Intensität wächst mit dem Quadrat der Amplitude. Drehe den Filter mit Q/E: Nur die Komponente entlang seiner Durchlassrichtung passiert ihn.';},{x:2.05,z:1.26,active:()=>run,toggle(){run=!run;r.visible=lamp.visible=run;}});
 function update(dt){if(!run)return;renderNm+=(nm-renderNm)*Math.min(1,dt*12);renderAmp+=(amp-renderAmp)*Math.min(1,dt*12);phase+=dt*440/renderNm;const theta=angle*Math.PI/180,s=Math.cos(theta),eo=V(0,Math.cos(theta),Math.sin(theta)),bo=ax.clone().cross(eo),a=.33*(.08+.92*renderAmp),col=spectralColor(renderNm);
  const parts=[[x0+.08,-.03,E,a],[x0+.08,-.03,B,a],[.03,x1,eo,a*s],[.03,x1,bo,a*s]];
  waves.forEach((w,i)=>{const [lo,hi,dir,h]=parts[i];w.obj.material.color.copy(col);w.obj.material.transparent=true;w.obj.material.opacity=.14+.86*renderAmp;w.update(f=>{const x=lo+(hi-lo)*f;return V(x,y,z).add(field(x,dir,h));},Math.abs(h)>.0001);});
  for(const [v,dir,out] of [[ea,E,eo],[ba,B,bo]])v.update(i=>{const x=x0+.10+(x1-x0-.20)*i/(n-1);return {a:V(x,y,z),delta:field(x,x<0?dir:out,x<0?a:a*s)};},run);
  lamp.material.color.copy(col);
 }
 return update;
}
export const RGB_SAMPLES=Object.freeze([
 ['Rot',0xc62828,[1,0,0]],['Grün',0x218a45,[0,1,0]],['Blau',0x245bac,[0,0,1]],['Gelb',0xe8c52a,[1,1,0]],['Cyan',0x23b5bd,[0,1,1]],['Magenta',0xc03d96,[1,0,1]],['Weiss',0xece9e2,[1,1,1]],['Schwarz',0x242424,[0,0,0]]
]);
function colorStation(engine){
 const g=station(engine,{x:4.25,z:-4.2,w:6.5,d:3.55,title:'Farbe durch Reflexion'}),r=new THREE.Group();g.add(r);
 const colors=[0xff3838,0x32ed58,0x3977ff],wl=[.27,.22,.187],parts=[];
 RGB_SAMPLES.forEach(([name,col,mask],i)=>{
  const x=(i%4-1.5)*1.49,z=Math.floor(i/4)*1.31-.88,y=H+.225;
  g.add(box(.43,.43,.43,M(col,{roughness:1,metalness:0,emissive:0x000000}),x,y,z));
  // Drei einzelne, farbige einfallende Wellen; jede reflektierte Farbe separat.
  g.add(box(.68,.075,.085,M(0x434c50,{roughness:.75}),x,y,z+.60));
  for(let j=0;j<3;j++){
   const from=V(x+(j-1)*.22,y,z+.55),to=V(x+(j-1)*.136,y,z+.217);
   luminousSphere(r,.014,colors[j],...from.toArray());
   const add=(a,b,phase=0)=>parts.push({curve:waveCurve(r,36,colors[j],.0026),a,d:b.clone().sub(a),len:a.distanceTo(b),wl:wl[j],phase});
   add(from,to);
   if(mask[j]){const end=V(x+(j-1)*.39,y+.34,z+.51);add(to,end,from.distanceTo(to));}
  }
 });
 let on=true,t=0;modelControls(engine,g,'Farbreflexion','Weisses Licht enthält viele Wellenlängen. Dieses Modell verwendet drei Farbkanäle: Rot, Grün und Blau. Matte Körper reflektieren nur bestimmte Anteile, andere absorbieren sie.\nGelb reflektiert Rot und Grün, Magenta Rot und Blau, Cyan Grün und Blau. Weiss reflektiert alle drei, Schwarz keinen der drei idealisierten Anteile. Die ausgehenden Wellen behalten ihre jeweilige Farbe – es entsteht keine neue gelbe Wellenlänge durch die Mischung aus rotem und grünem Licht.',{active:()=>on,toggle(){on=!on;r.visible=on;}});
 return dt=>{if(!on)return;t+=dt;for(const p of parts)p.curve.update(f=>p.a.clone().addScaledVector(p.d,f).add(V(0,.025*Math.sin(Math.PI*f)*Math.sin(TAU*((p.phase+p.len*f-t*.8)/p.wl)),0)));};
}
function interferenceStation(engine){
 const g=station(engine,{x:-4.25,z:4.0,yaw:Math.PI,w:6.5,d:3.6,title:'Doppelspalt',detail:'Zwei Spalte · Wellenfronten · Interferenz am Schirm',accent:C.green});
 const y=1.06,planeX=-.18,screenX=2.66,sep=.66,slit=.105,Z=1.27,D=screenX-planeX,wl=.15;
 source(g,-2.78,y,0,C.green,{radius:.075,laser:true});
 // Die Metallwand besitzt zwei echte Schlitze. Beide Spalte werden kohärent beleuchtet.
 const openings=[-sep/2,sep/2],edges=[-Z,openings[0]-slit/2,openings[0]+slit/2,openings[1]-slit/2,openings[1]+slit/2,Z];
 for(const [a,b] of [[edges[0],edges[1]],[edges[2],edges[3]],[edges[4],edges[5]]]){
  g.add(box(.07,.87,b-a,M(0x47545d,{metalness:.62}),planeX,y,(a+b)/2));
 }
 stand(g,planeX,0,.06);
 g.add(box(.06,.92,2.70,M(0xe4ecea),screenX,y,0));stand(g,screenX,0,.03);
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
 const screen=mesh(g,new THREE.PlaneGeometry(2*Z,.83),new THREE.MeshBasicMaterial({map:tex,toneMapped:false,side:THREE.DoubleSide}),screenX-.0315,y,0);screen.rotation.y=-Math.PI/2;
 const waveRoot=new THREE.Group();g.add(waveRoot);const arcs=[],incoming=[];
 const count=19;for(const zz of openings)for(let i=0;i<count;i++)arcs.push({line:dynamicLine(waveRoot,128,C.green,.65,true),z:zz,i});
 for(let i=0;i<17;i++)incoming.push(dynamicLine(waveRoot,2,0x8bffd4,.53));
 let show=true,t=0;
 modelControls(engine,g,'Doppelspalt','Zwei schmale Spalte erzeugen kreisförmige Wellenfronten. Wo Wellenberge auf Wellenberge treffen, verstärken sie sich. Wo Berg und Tal zusammentreffen, schwächen sie sich ab. Auf dem Schirm entstehen helle und dunkle Streifen. Mit dem roten Schalter blendest du die Wellenfronten ein oder aus.',{active:()=>show,toggle(){show=!show;waveRoot.visible=show;}});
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
 return update;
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
 const tri=[new THREE.Vector2(-.70,.8),new THREE.Vector2(0,-1.1),new THREE.Vector2(.70,.8)],shift=-.64,sy=1.10,screenX=2.98;
 // Grosse, vertikale Glasflächen. Die überzeichnete Dispersion erleichtert das Ablesen.
 const shape=new THREE.Shape();tri.forEach((p,i)=>i?shape.lineTo(p.x,-p.y):shape.moveTo(p.x,-p.y));shape.closePath();
 const geo=new THREE.ExtrudeGeometry(shape,{depth:.89,bevelEnabled:false});
 const glass=new THREE.Mesh(geo,new THREE.MeshPhysicalMaterial({color:0xbdedf2,metalness:0,roughness:.11,transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false}));glass.position.set(0,H,shift);glass.rotation.x=-Math.PI/2;g.add(glass);glass.raycast=()=>{};
 const edges=new THREE.LineSegments(new THREE.EdgesGeometry(geo,20),new THREE.LineBasicMaterial({color:0x8be4f6,toneMapped:false,transparent:true,opacity:.9}));glass.add(edges);
 const origin=new THREE.Vector2(-2.80,-.15),dir=new THREE.Vector2(1,0);
 source(g,origin.x,sy,origin.y+shift,0xffffff,{radius:.087,laser:true});
 const lightRoot=new THREE.Group();g.add(lightRoot);
 const spectrum=[0xff453b,0xff932c,0xffe145,0x6def57,0x36d5fe,0x5078ff,0xb56bff];
 // Didaktisches stark dispergierendes Glas; die Snell-Brechung ist exakt für diese Modellindizes.
 const ns=[1.60,1.612,1.624,1.638,1.653,1.666,1.68];
 const rays=ns.map(n=>prismRay(tri,origin,dir,n,screenX));
 const to3=p=>V(p.x,sy,p.y+shift);
 const entry=to3(rays[0][1]);glow(lightRoot,to3(origin),entry,0xffffff,.0035,1);
 const paths=[{a:to3(origin),b:entry}];const pulse=[pulseArrows(lightRoot,paths,0xffffff,{spacing:.64,speed:.78,length:.105})];
 rays.forEach((r,i)=>{
  const p=r.map(to3);
  glow(lightRoot,p[1],p[2],spectrum[i],.0024,.75);
  glow(lightRoot,p[2],p[3],spectrum[i],.0028,1);
  pulse.push(pulseArrows(lightRoot,[{a:p[1],b:p[2]},{a:p[2],b:p[3]}],spectrum[i],{spacing:1.1,speed:.58,length:.095,r:.006}));
  luminousSphere(lightRoot,.012,spectrum[i],p[3].x-.041,p[3].y,p[3].z);
 });
 const zMean=rays.reduce((s,r)=>s+r[3].y+shift,0)/rays.length;
 g.add(box(.035,.86,1.04,M(0xe8f0f0),screenX+.022,sy,zMean));stand(g,screenX,zMean,.38);
 let on=true,t=0;modelControls(engine,g,'Dispersion am Glasprisma','Weisses Licht wird beim Eintritt und Austritt an den Glasflächen gebrochen. Die Brechzahl des Glases hängt von der Wellenlänge ab: Violettes Licht wird stärker abgelenkt als rotes. So entsteht das Spektrum. Die Dispersion ist in diesem Modell vergrössert, damit die Strahlen gut erkennbar sind.',{active:()=>on,toggle(){on=!on;lightRoot.visible=on;}});
 return dt=>{if(on){t+=dt;pulse.forEach(f=>f(t));}};
}

export function buildLevel(engine){startRoom(engine,[emStation(engine),colorStation(engine),interferenceStation(engine),prismStation(engine)]);}
