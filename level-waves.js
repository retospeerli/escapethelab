// Modellraum 4A – stationäre Feldvektoren, spektrale Welle und matte RGB-Reflexion.
import {THREE,V,M,L,TAU,clamp,mod,PALETTE,mesh,glow,line,dynamicLine,waveCurve,pulseArrows,luminousSphere,station,stand,source,startRoom,modelControls,roundControl,slider,dial,experimentProgress,variationTracker,H} from './model-common.js?v=5.83';
import {box} from './engine.js?v=5.83';
import {spectralColor as prismSpectrumColor} from './level4.js?v=5.83';
export const INSTRUCTIONS='Erkunde elektromagnetische Wellen, Farbreflexion, Doppelspalt und Dispersion. Die blauen Info-Tasten erklären die Modelle.';
const C=PALETTE;
// Wellenlänge in nm; sichtbares Spektrum und sanfte Falschfarben ausserhalb davon.
export function spectralColor(nm){
 const points=[[350,0x9d69fa],[380,0x7b36f8],[420,0x574aff],[470,0x2587ff],[495,0x22f0e5],[530,0x27e84b],[570,0xe2f02b],[590,0xffbc21],[625,0xff5528],[700,0xf32b23],[780,0xa91725],[850,0x741e2b]];
 let i=0;while(i<points.length-2&&nm>points[i+1][0])i++;
 return new THREE.Color(points[i][1]).lerp(new THREE.Color(points[i+1][1]),clamp((nm-points[i][0])/(points[i+1][0]-points[i][0]),0,1));
}
function fieldArrows(g,n,color){
 const m=L(color,.65),shaft=new THREE.InstancedMesh(new THREE.CylinderGeometry(.003,.003,1,6),m,n),head=new THREE.InstancedMesh(new THREE.ConeGeometry(.011,.031,8),m,n);
 for(const o of [shaft,head]){o.frustumCulled=false;o.raycast=()=>{};o.instanceMatrix.setUsage(THREE.DynamicDrawUsage);g.add(o);}
 const d=new THREE.Object3D(),up=V(0,1,0);
 return {update(fn,on){shaft.visible=head.visible=on;if(!on)return;
  for(let i=0;i<n;i++){const {a,delta}=fn(i),len=delta.length(),visible=len>.012,dir=visible?delta.clone().divideScalar(len):up,tip=Math.min(.031,len*.34);
   d.quaternion.setFromUnitVectors(up,dir);d.position.copy(a).addScaledVector(dir,Math.max(0,len-tip)*.5);d.scale.set(visible?1:0,visible?Math.max(.001,len-tip):0,visible?1:0);d.updateMatrix();shaft.setMatrixAt(i,d.matrix);
   d.position.copy(a).addScaledVector(dir,len-tip*.5);d.scale.setScalar(visible?tip/.031:0);d.updateMatrix();head.setMatrixAt(i,d.matrix);
  }shaft.instanceMatrix.needsUpdate=head.instanceMatrix.needsUpdate=true;
 }};
}
function emStation(engine,progress){
 const g=station(engine,{x:-4.25,z:-4.2,w:6.5,d:3.55,title:'Elektromagnetische Welle'}),r=new THREE.Group();g.add(r);
 const y=1.07,z=0,x0=-2.72,x1=2.90,ax=V(1,0,0),E=V(0,1,0),B=V(0,0,1);
 const lamp=source(g,x0,y,z,0xffffff,{radius:.050,laser:true});
 const axisLine=glow(r,V(x0,y,z),V(x1,y,z),0x52626b,.003,.8);
 const filter=new THREE.Group();filter.position.set(0,y,z);g.add(filter);
 const rim=mesh(filter,new THREE.TorusGeometry(.43,.042,16,64),M(0x171a1d,{roughness:.42,metalness:.48}));rim.rotation.y=Math.PI/2;
 const glass=mesh(filter,new THREE.CircleGeometry(.405,64),new THREE.MeshBasicMaterial({color:0x171c22,side:THREE.DoubleSide,transparent:true,opacity:.18,depthWrite:false}));glass.rotation.y=Math.PI/2;glass.raycast=()=>{};
 const grid=new THREE.Group();filter.add(grid);
 for(let k=-6;k<=6;k++){const zz=k*.061,hh=Math.sqrt(.398*.398-zz*zz);grid.add(box(.034,2*hh,.022,M(0x101214,{roughness:.9}),0,0,zz));}
 stand(g,0,0,.035);
 const waves=[waveCurve(r,180,C.red,.0052),waveCurve(r,180,C.blue,.0052),waveCurve(r,180,C.red,.0052),waveCurve(r,180,C.blue,.0052)];
 const halos=Array.from({length:4},()=>waveCurve(r,180,0xffffff,.012));
 halos.forEach(w=>{w.obj.material.transparent=true;w.obj.material.depthWrite=false;w.obj.material.blending=THREE.AdditiveBlending;w.obj.material.opacity=.15;});
 const screenX=2.92,sw=1.22,sh=.90,screenRoot=new THREE.Group();g.add(screenRoot);
 screenRoot.add(box(.068,sh+.065,sw+.075,M(0x373e44,{roughness:.75}),screenX+.041,y,0),box(.19,.035,sw+.08,M(0x566069),screenX,H+.018,0));
 const cv=document.createElement('canvas');cv.width=640;cv.height=480;const ctx=cv.getContext('2d'),st=new THREE.CanvasTexture(cv);st.colorSpace=THREE.SRGBColorSpace;
 const sc=mesh(screenRoot,new THREE.PlaneGeometry(sw,sh),new THREE.MeshBasicMaterial({map:st,toneMapped:false}),screenX,y,0);sc.rotation.y=-Math.PI/2;
 let lastScreen='';
 function drawScreen(nm,intensity,on){
  const band=nm<380?'UV':nm>780?'IR':'',strength=on?clamp(intensity,0,1):0,col=spectralColor(clamp(nm,380,780));
  // The screen is a dark, matte receiver. The light spot falls off continuously.
  const key=[band,Math.round(nm),Math.round(strength*120),on].join(':');if(key===lastScreen)return;lastScreen=key;
  ctx.fillStyle='#30343a';ctx.fillRect(0,0,cv.width,cv.height);
  if(!band&&strength>.00001){
   const c=col.clone().convertLinearToSRGB(),rgb=[c.r,c.g,c.b].map(v=>Math.round(clamp(v,0,1)*255)).join(',');
   const rg=ctx.createRadialGradient(320,240,0,320,240,176);
   rg.addColorStop(0,'rgba('+rgb+','+(.99*Math.sqrt(strength))+')');
   rg.addColorStop(.22,'rgba('+rgb+','+(.83*Math.sqrt(strength))+')');
   rg.addColorStop(.55,'rgba('+rgb+','+(.30*Math.sqrt(strength))+')');
   rg.addColorStop(1,'rgba('+rgb+',0)');
   ctx.fillStyle=rg;ctx.fillRect(0,0,640,480);
  }
  if(band&&on){ctx.fillStyle='#f0f4f6';ctx.font='bold 52px system-ui';ctx.textAlign='right';ctx.textBaseline='top';ctx.fillText(band,608,24);}
  st.needsUpdate=true;
 }
 const n=62,ea=fieldArrows(r,n,0xef4141),ba=fieldArrows(r,n,0x168ee3);
 let angle=0,run=false,nm=550,amp=.54,phase=0,renderNm=nm,renderAmp=amp;let minNm=nm,maxNm=nm,minAngle=0,maxAngle=0;const intensityChanges=variationTracker(amp);r.visible=lamp.visible=false;drawScreen(nm,0,false);
 const field=(x,dir,a)=>dir.clone().multiplyScalar(a*Math.sin(TAU*(x/.0022/renderNm-phase)));
 // Zeit läuft für alle Wellen mit derselben Modell-Ausbreitungsgeschwindigkeit;
 // bei längerer Wellenlänge schwingen die stationären Feldpfeile langsamer.
 slider(engine,g,-1.25,1.26,{value:(850-nm)/500,step:.014,symbol:'λ',hint:'Wellenlänge · Infrarot bis Ultraviolett',change:v=>{nm=850-500*v;if(run){minNm=Math.min(minNm,nm);maxNm=Math.max(maxNm,nm);}}});
 slider(engine,g,0,1.26,{value:amp,step:.045,symbol:'↕',hint:'Amplitude · Lichtintensität',change:v=>{intensityChanges.change(v,run);amp=v;}});
 dial(engine,g,1.07,1.26,{value:0,step:1/18,hint:'Polarisationsfilter drehen',change:v=>{angle=v*180;grid.rotation.x=angle*Math.PI/180;if(run){minAngle=Math.min(minAngle,angle);maxAngle=Math.max(maxAngle,angle);}}});
 modelControls(engine,g,'Elektromagnetische Welle',()=>{const band=nm>780?'Infrarot (Falschfarbe)':nm<380?'Ultraviolett (Falschfarbe)':'sichtbares Licht';return 'Wellenlänge: '+Math.round(nm)+' nm · '+band+'\nAmplitude: '+Math.round((.08+.92*amp)*100)+' % · Filter: '+Math.round(angle)+'° · Durchlass: '+Math.round(100*Math.cos(angle*Math.PI/180)**2)+' %\nDie roten Pfeile zeigen das elektrische Feld E, die blauen das magnetische Feld B. Ihre Positionen bleiben fest; nur Länge und Richtung ändern sich. Die beiden Felder stehen senkrecht zueinander und zur Ausbreitungsrichtung. Die Wellenlinien nehmen die zur Wellenlänge gehörende Modellfarbe an.\nDer linke Schieber verändert die Wellenlänge, der zweite die Amplitude: Die Intensität wächst mit dem Quadrat der Amplitude. Drehe den Filter mit Q/E: Nur die Komponente entlang seiner Durchlassrichtung passiert ihn. Der Fleck auf dem Schirm zeigt die durchgelassene Lichtfarbe und Intensität. Bei UV und IR bleibt er unsichtbar; die Ecke nennt stattdessen den Spektralbereich.';},{x:2.05,z:1.26,active:()=>run,toggle(){run=!run;r.visible=lamp.visible=run;if(!run)drawScreen(renderNm,0,false);}});
 function update(dt){if(!run)return;if(maxNm-minNm>=45&&maxAngle-minAngle>=20&&intensityChanges.done)progress.mark("wave");renderNm+=(nm-renderNm)*Math.min(1,dt*12);renderAmp+=(amp-renderAmp)*Math.min(1,dt*12);phase+=dt*440/renderNm;const theta=angle*Math.PI/180,s=Math.cos(theta),eo=V(0,Math.cos(theta),Math.sin(theta)),bo=ax.clone().cross(eo),a=.33*(.08+.92*renderAmp),col=spectralColor(renderNm);
  const parts=[[x0+.08,-.03,E,a],[x0+.08,-.03,B,a],[.03,x1,eo,a*s],[.03,x1,bo,a*s]];
  waves.forEach((w,i)=>{const [lo,hi,dir,h]=parts[i],visible=Math.abs(h)>.0001;
   const sample=f=>{const x=lo+(hi-lo)*f;return V(x,y,z).add(field(x,dir,h));};
   w.obj.material.color.copy(col);w.obj.material.transparent=true;w.obj.material.opacity=.55+.45*renderAmp;w.update(sample,visible);
   halos[i].obj.material.color.copy(col);halos[i].obj.material.opacity=.12+.18*renderAmp;halos[i].update(sample,visible);
  });
  drawScreen(renderNm,((.08+.92*renderAmp)*s)**2,true);
  for(const [v,dir,out] of [[ea,E,eo],[ba,B,bo]])v.update(i=>{const x=x0+.10+(x1-x0-.20)*i/(n-1);return {a:V(x,y,z),delta:field(x,x<0?dir:out,x<0?a:a*s)};},run);
  lamp.material.color.copy(col);
 }
 return update;
}
export const RGB_SAMPLES=Object.freeze([
 ['Rot',0xc62828,[1,0,0]],['Grün',0x218a45,[0,1,0]],['Blau',0x245bac,[0,0,1]],['Gelb',0xe8c52a,[1,1,0]],['Cyan',0x23b5bd,[0,1,1]],['Magenta',0xc03d96,[1,0,1]],['Weiss',0xece9e2,[1,1,1]],['Schwarz',0x242424,[0,0,0]]
]);
function colorStation(engine,progress){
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
 let on=false,t=0,observed=0;r.visible=false;modelControls(engine,g,'Farbreflexion','Weisses Licht enthält viele Wellenlängen. Dieses Modell verwendet drei Farbkanäle: Rot, Grün und Blau. Matte Körper reflektieren nur bestimmte Anteile, andere absorbieren sie.\nGelb reflektiert Rot und Grün, Magenta Rot und Blau, Cyan Grün und Blau. Weiss reflektiert alle drei, Schwarz keinen der drei idealisierten Anteile. Die ausgehenden Wellen behalten ihre jeweilige Farbe – es entsteht keine neue gelbe Wellenlänge durch die Mischung aus rotem und grünem Licht.',{active:()=>on,toggle(){on=!on;r.visible=on;}});
 return dt=>{if(!on)return;observed+=dt;if(observed>=.8)progress.mark("color");t+=dt;for(const p of parts)p.curve.update(f=>p.a.clone().addScaledVector(p.d,f).add(V(0,.025*Math.sin(Math.PI*f)*Math.sin(TAU*((p.phase+p.len*f-t*.8)/p.wl)),0)));};
}
// Komplexe Amplituden der linearen 2-D-Wellengleichung.
// Zylinderwellen (Huygens, mit abstandsabhängiger Ausbreitung) werden
// über die endliche Spaltbreite kohärent integriert.
const SLIT={sourceX:-2.50,wallX:-.26,screenX:2.77,zMax:1.54,sep:.88,width:.11,lambda:.18};
function circularWave(x,z,xs,zs,k){
 const dx=x-xs,dz=z-zs,d=Math.hypot(dx,dz),r=Math.max(.045,d);
 if(dx<-.0001)return [0,0];
 const a=(.20+.80*Math.max(0,dx/r))/Math.sqrt(r+.10);
 return [a*Math.cos(k*r),a*Math.sin(k*r)];
}
export function slitField(x,z,double=false){
 const {sourceX,wallX,sep,width,lambda}=SLIT,k=TAU/lambda;
 if(x<wallX){return circularWave(x,z,sourceX,0,k);}
 let re=0,im=0;
 const centres=double===true||double==='both'?[-sep/2,sep/2]:double==='right'?[sep/2]:[-sep/2];
 for(const c of centres){
  // Kohärente Beleuchtungsphase an jedem Punkt der Öffnung.
  for(let i=0;i<21;i++){
   const zs=c+width*((i+.5)/21-.5),[ar,ai]=circularWave(wallX,zs,sourceX,0,k);
   const [br,bi]=circularWave(x,z,wallX,zs,k);
   re+=(ar*br-ai*bi)/21;im+=(ar*bi+ai*br)/21;
  }
 }
 return [re,im];
}
function waveSurface(root,x0,x1,zMax,double,upstream,reference){
 // The same complex field drives the surface height and its spatial gradient.
 // Fine sampling of the enlarged model wavelength.
 const nx=Math.ceil((x1-x0)/.023),nz=136,geo=new THREE.PlaneGeometry(x1-x0,2*zMax,nx,nz);geo.rotateX(-Math.PI/2);geo.translate((x0+x1)/2,1.00,0);
 const n=geo.attributes.position.count,field=new Float32Array(n*2),gx=new Float32Array(n*2),gz=new Float32Array(n*2);
 const stride=nx+1,dx=(x1-x0)/nx,dz=2*zMax/nz;
 for(let i=0;i<n;i++){
  const x=geo.attributes.position.getX(i),z=geo.attributes.position.getZ(i);
  const c=slitField(upstream?Math.min(SLIT.wallX-.001,Math.max(SLIT.sourceX,x)):Math.max(SLIT.wallX+.001,x),z,double);
  field[i*2]=c[0]/reference;field[i*2+1]=c[1]/reference;
 }
 for(let row=0;row<=nz;row++)for(let col=0;col<=nx;col++){
  const i=row*stride+col, l=col?i-1:i, r=col<nx?i+1:i, b=row?i-stride:i,t=row<nz?i+stride:i;
  for(let j=0;j<2;j++){gx[i*2+j]=(field[r*2+j]-field[l*2+j])/((r-l)*dx);gz[i*2+j]=(field[t*2+j]-field[b*2+j])/((t-b)/stride*dz);}
 }
 geo.setAttribute('field',new THREE.BufferAttribute(field,2));geo.setAttribute('gradX',new THREE.BufferAttribute(gx,2));geo.setAttribute('gradZ',new THREE.BufferAttribute(gz,2));
 const material=new THREE.ShaderMaterial({side:THREE.DoubleSide,transparent:true,depthWrite:false,toneMapped:false,uniforms:{phase:{value:0},gain:{value:1}},
 vertexShader:`
 attribute vec2 field; attribute vec2 gradX; attribute vec2 gradZ;
 uniform float phase; uniform float gain;
 varying vec3 vP; varying vec3 vN; varying vec3 vView; varying float crest;
 void main(){
  vec2 c=vec2(cos(phase),sin(phase));
  float a=dot(field,c)*gain; float h=.084*a;
  float d=.084*gain;
  vec3 p=position+vec3(0.0,h,0.0);
  vN=normalize(normalMatrix*vec3(-d*dot(gradX,c),1.0,-d*dot(gradZ,c)));
  vec4 mv=modelViewMatrix*vec4(p,1.0);vView=normalize(-mv.xyz);vP=p;crest=clamp(a,-1.0,1.0);
  gl_Position=projectionMatrix*mv;
 }`,
 fragmentShader:`
 varying vec3 vP; varying vec3 vN; varying vec3 vView; varying float crest;
 void main(){
  vec3 n=normalize(vN); vec3 v=normalize(vView);if(!gl_FrontFacing)n=-n;
  vec3 light=normalize(vec3(-.48,.72,.6));float spec=pow(max(0.0,dot(n,normalize(light+v))),32.0);
  float fresnel=pow(1.0-max(0.0,abs(dot(n,v))),3.0);
  float rough=.43+.57*max(0.0,dot(n,light));
  float top=smoothstep(.03,.88,crest);
  vec3 water=mix(vec3(.12,.31,.38),vec3(.99,.055,.018),top)*rough;
  water+=vec3(.4,.54,.61)*(spec*.65+fresnel*.28)+vec3(.72,.12,.06)*top*.28;
  vec2 q=vP.xz/.065;vec2 a=abs(fract(q-.5)-.5)/max(fwidth(q),vec2(.001));
  float grid=1.0-min(min(a.x,a.y),1.0);water=mix(water,vec3(.05,.09,.11),grid*.38);
  gl_FragColor=vec4(clamp(water,0.0,1.0),.58+top*.22+fresnel*.12);
 }`});
 const o=mesh(root,geo,material);o.name=upstream?'Kreisförmige Wellen hinter dem Quellspalt':(double===true||double==='both')?'Wellenfeld Doppelspalt':double==='right'?'Wellenfeld Einzelspalt rechts':'Wellenfeld Einzelspalt links';o.raycast=()=>{};o.frustumCulled=false;return o;
}
function interferenceStation(engine,progress){
 const g=station(engine,{x:-4.25,z:4.0,yaw:Math.PI,w:6.5,d:3.6,title:'Einzel- und Doppelspalt'}),waveRoot=new THREE.Group();g.add(waveRoot);
 const {sourceX,wallX,screenX,zMax,sep,width,lambda}=SLIT,y=1.00,bar=M(0x46525a,{metalness:.5,roughness:.53});
 const laser=source(g,-2.88,y,0,0xff2222,{radius:.046,laser:true});
 // Quellspalt: opaque plate with a real narrow aperture directly in front of laser.
 for(const [a,b] of [[-.64,-.025],[.025,.64]])g.add(box(.055,.69,b-a,bar,sourceX-.026,y,(a+b)/2));
 g.add(box(.055,.12,.05,bar,sourceX-.026,y+.285,0),box(.055,.12,.05,bar,sourceX-.026,y-.285,0));
 glow(waveRoot,V(-2.83,y,0),V(sourceX,y,0),0xff2222,.004,.94);
 // Zwei durchgehende Öffnungen. Der Schieber deckt anfangs die rechte Öffnung ab.
 const edges=[-zMax,-sep/2-width/2,-sep/2+width/2,sep/2-width/2,sep/2+width/2,zMax];
 for(const [a,b] of [[edges[0],edges[1]],[edges[2],edges[3]],[edges[4],edges[5]]])g.add(box(.065,.78,b-a,bar,wallX,y,(a+b)/2));
 for(const z of [-sep/2,sep/2])for(const k of [-1,1])g.add(box(.065,.115,width,bar,wallX,y+k*.333,z));
 g.add(box(.11,.025,2*zMax+.04,M(0x86929a,{metalness:.72}),wallX-.035,y+.41,0),box(.11,.025,2*zMax+.04,M(0x86929a,{metalness:.72}),wallX-.035,y-.40,0));
 const covers=[-1,1].map(side=>{const cover=new THREE.Group();cover.position.set(wallX-.061,y,side*sep/2);g.add(cover);
  cover.add(box(.04,.79,width+.035,M(0x929d9f,{metalness:.65,roughness:.40}),0,0,0),box(.045,.045,width+.06,bar,0,.36,0),box(.045,.045,width+.06,bar,0,-.36,0));return cover;});
 covers[0].position.z=-sep/2-.21;
 // Display maps every horizontal sample of the entire computed wave field.
 const screenW=2*zMax+.12,screenH=.96;
 g.add(box(.068,screenH+.06,screenW+.06,bar,screenX+.035,y+.11,0),box(.22,.039,screenW+.08,bar,screenX,H+.021,0));
 const cv=document.createElement('canvas');cv.width=1200;cv.height=420;const ctx=cv.getContext('2d');
 const tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;
 const screen=mesh(g,new THREE.PlaneGeometry(screenW,screenH),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}),screenX-.001,y+.11,0);screen.rotation.y=-Math.PI/2;
 let maxI=0;const intensities=['left','right','both'].map(double=>Array.from({length:cv.width},(_,i)=>{const z=(i/(cv.width-1)-.5)*screenW;if(Math.abs(z)>zMax)return 0;const [a,b]=slitField(screenX,z,double),I=a*a+b*b;maxI=Math.max(I,maxI);return I;}));
 function drawScreen(mode,lit=true){
  if(!lit){ctx.fillStyle="#171c21";ctx.fillRect(0,0,cv.width,cv.height);tex.needsUpdate=true;return;}
  const data=ctx.createImageData(cv.width,cv.height),values=intensities[mode];
  for(let x=0;x<cv.width;x++)for(let j=0;j<cv.height;j++){
   const f=clamp(values[x]/maxI,0,1),v=Math.pow(f,.57)*Math.exp(-Math.pow((j/cv.height-.5)/.255,4)),k=(j*cv.width+x)*4;
   data.data[k]=Math.round(12+v*243);data.data[k+1]=Math.round(9+v*57);data.data[k+2]=Math.round(12+v*47);data.data[k+3]=255;
  }ctx.putImageData(data,0,0);tex.needsUpdate=true;
 }
 const front=waveSurface(waveRoot,sourceX+.006,wallX-.035,zMax,false,true,1.20),
  fields=['left','right','both'].map(mode=>waveSurface(waveRoot,wallX+.035,screenX-.012,zMax,mode,false,.82));
 let show=false,mode=0,t=0;const observed=[0,0,0];waveRoot.visible=laser.visible=false;fields.forEach((o,i)=>o.visible=i===0);drawScreen(0,false);
 const lab=document.createElement('canvas');lab.width=360;lab.height=96;const lc=lab.getContext('2d'),lt=new THREE.CanvasTexture(lab);lt.colorSpace=THREE.SRGBColorSpace;
 const states=['Links','Rechts','Beide'];
 function drawLabel(){lc.fillStyle='#283038';lc.fillRect(0,0,360,96);lc.fillStyle='#fff';lc.font='bold 40px system-ui';lc.textAlign='center';lc.textBaseline='middle';lc.fillText(states[mode]+' offen',180,48);lt.needsUpdate=true;}
 const label=mesh(g,new THREE.PlaneGeometry(.62,.16),new THREE.MeshBasicMaterial({map:lt,toneMapped:false}),-.78,H+.002,1.29);label.rotation.x=-Math.PI/2;label.raycast=()=>{};drawLabel();
 roundControl(engine,g,-.78,1.50,{symbol:'↔',color:0x475864,active:()=>true,hint:'Spalt öffnen · links → rechts → beide',action(){mode=(mode+1)%3;fields.forEach((o,i)=>o.visible=i===mode);drawScreen(mode,show);drawLabel();}});
 modelControls(engine,g,'Einzel- und Doppelspalt',()=>states[mode]+' offen.\nDer rote Laser trifft zuerst auf einen schmalen Quellspalt. Dahinter breiten sich kreisförmige Wellen aus. Der Schalter öffnet zuerst nur links, dann nur rechts und danach beide Spalte. Auch ein schmaler Einzelspalt beugt Licht: Hinter der Öffnung laufen kreisförmige Wellen auseinander und auf dem Schirm entsteht ein breites Maximum. Sind beide Spalte offen, überlagern sich die beiden kohärenten Kreiswellen. Wellenberge und Wellentäler können sich verstärken oder gegenseitig auslöschen. Der Schirm zeigt die zeitlich gemittelte Intensität |A|²; dieselbe Helligkeitsskala gilt für alle drei Einstellungen. Für das sichtbare Wellenbild sind die Wellenlänge und die Wellenhöhe massstäblich stark vergrössert.',{active:()=>show,toggle(){show=!show;waveRoot.visible=laser.visible=show;drawScreen(mode,show);}});
 return dt=>{t+=dt;if(show){observed[mode]+=dt;if(observed.every(v=>v>=.65))progress.mark("slits");}for(let i=0;i<2;i++){const side=i===0?-1:1,open=mode===2||mode===i;const target=side*(sep/2+(open?.21:0));covers[i].position.z+=(target-covers[i].position.z)*Math.min(1,dt*10);}for(const o of [front,...fields])o.material.uniforms.phase.value=t*TAU*.85;};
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
function prismStation(engine,progress){
 const g=station(engine,{x:4.25,z:4.0,yaw:Math.PI,w:6.5,d:3.95,title:'Dispersion am Glasprisma',detail:'Brechung an zwei Flächen · Rot schwächer, Violett stärker',accent:0xe5d3ff});
 const tri=[new THREE.Vector2(-.70,.8),new THREE.Vector2(0,-1.1),new THREE.Vector2(.70,.8)],shift=-.64,sy=1.10,screenX=2.98;
 // Grosse, vertikale Glasflächen. Die überzeichnete Dispersion erleichtert das Ablesen.
 const shape=new THREE.Shape();tri.forEach((p,i)=>i?shape.lineTo(p.x,-p.y):shape.moveTo(p.x,-p.y));shape.closePath();
 const geo=new THREE.ExtrudeGeometry(shape,{depth:.89,bevelEnabled:false});
 const glass=new THREE.Mesh(geo,new THREE.MeshPhysicalMaterial({color:0xbdedf2,metalness:0,roughness:.11,transparent:true,opacity:.22,side:THREE.DoubleSide,depthWrite:false}));glass.position.set(0,H,shift);glass.rotation.x=-Math.PI/2;g.add(glass);glass.raycast=()=>{};
 const edges=new THREE.LineSegments(new THREE.EdgesGeometry(geo,20),new THREE.LineBasicMaterial({color:0x8be4f6,toneMapped:false,transparent:true,opacity:.9}));glass.add(edges);
 const origin=new THREE.Vector2(-2.80,-.15),dir=new THREE.Vector2(1,0);
 const lamp=source(g,origin.x,sy,origin.y+shift,0xffffff,{radius:.087,laser:true});
 const lightRoot=new THREE.Group();g.add(lightRoot);
 const spectrum=[0xff453b,0xff932c,0xffe145,0x6def57,0x36d5fe,0x5078ff,0xb56bff];
 // Didaktisches stark dispergierendes Glas; die Snell-Brechung ist exakt für diese Modellindizes.
 const wavelengths=[650,610,580,530,495,450,410],indexFor=nm=>1.68-(nm-410)/240*.08,ns=wavelengths.map(indexFor);
 const rays=ns.map(n=>prismRay(tri,origin,dir,n,screenX));
 const to3=p=>V(p.x,sy,p.y+shift);
 const entry=to3(rays[0][1]),parts=[];
 // Superposition before the prism; all waves propagate in the same narrow beam.
 // The wave period shortens in glass by n, while temporal frequency is unchanged.
 glow(lightRoot,to3(origin),entry,0xffffff,.0021,.44);
 rays.forEach((r,i)=>{
  const p=r.map(to3);let opticalLength=0;
  for(let j=0;j<3;j++){
   const a=p[j],d=p[j+1].clone().sub(a),len=d.length(),index=j===1?ns[i]:1;
   parts.push({a,d,len,opticalLength,index,wl:wavelengths[i]*.00025,curve:waveCurve(lightRoot,Math.max(48,Math.ceil(len/.008)),spectrum[i],.0018),phase:i*.37});
   opticalLength+=len*index;
  }
 });
 const band=Array.from({length:301},(_,i)=>{const nm=400+i,n=indexFor(nm);const p=prismRay(tri,origin,dir,n,screenX);return {nm,z:p[3].y+shift};}).sort((a,b)=>a.z-b.z);
 const zMin=band[0].z,zMax=band[band.length-1].z,zMean=(zMin+zMax)/2,span=zMax-zMin,screenW=Math.max(1.04,span+.24);
 g.add(box(.035,.86,screenW,M(0xe8f0f0),screenX+.022,sy,zMean));stand(g,screenX,zMean,.38);
 const cv=document.createElement('canvas');cv.width=1024;cv.height=160;const ctx=cv.getContext('2d'),tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;
 let j=0;for(let x=0;x<cv.width;x++){const z=zMin+(x+.5)/cv.width*span;while(j<band.length-2&&band[j+1].z<z)j++;const aa=band[j],bb=band[j+1],f=clamp((z-aa.z)/(bb.z-aa.z),0,1),nm=aa.nm+f*(bb.nm-aa.nm);const c=prismSpectrumColor(nm);ctx.fillStyle='#'+c.getHexString();ctx.fillRect(x,0,1,cv.height);}
 const rainbow=mesh(lightRoot,new THREE.PlaneGeometry(span,.19),new THREE.MeshBasicMaterial({map:tex,toneMapped:false,side:THREE.DoubleSide}),screenX-.001,sy,zMean);rainbow.rotation.y=-Math.PI/2;rainbow.name='Kontinuierliches Prismenspektrum';rainbow.raycast=()=>{};
 let on=false,t=0,observed=0;lightRoot.visible=lamp.visible=false;modelControls(engine,g,'Dispersion am Glasprisma','Weisses Licht wird beim Eintritt und Austritt an den Glasflächen gebrochen. Die Brechzahl des Glases hängt von der Wellenlänge ab: Violettes Licht wird stärker abgelenkt als rotes. So entsteht das Spektrum. Die feinen Wellen zeigen unterschiedliche Wellenlängen: Rot ist langwellig, Violett kurzwellig. Im Glas verkürzt sich jede Wellenlänge um den Faktor der Brechzahl; die Frequenz bleibt gleich. Die Wellenlängen und die Dispersion sind zur Anschauung stark vergrössert.',{active:()=>on,toggle(){on=!on;lightRoot.visible=lamp.visible=on;}});
 return dt=>{if(!on)return;observed+=dt;if(observed>=.8)progress.mark("prism");t+=dt;for(const p of parts)p.curve.update(f=>p.a.clone().addScaledVector(p.d,f).add(V(0,.014*Math.sin(TAU*((p.opticalLength+p.len*f*p.index-t*.90)/p.wl)+p.phase),0)));};
}

export function buildLevel(engine){
 const p=experimentProgress(engine,{wave:'Welle: Farbe verändern, Polfilter drehen, Intensität erhöhen und senken',color:'Farbreflexion',slits:'Einzelspalt links, rechts und Doppelspalt',prism:'Prismenspektrum'});
 startRoom(engine,[emStation(engine,p),colorStation(engine,p),interferenceStation(engine,p),prismStation(engine,p)],{exit:{canExit:p.ready,lockedMessage:p.lockedMessage}});p.sync();
}
