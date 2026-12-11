// Level 3 – Sonne, Erde und Mond. Eigenständiges Modul für V5.13.
import {THREE,TABLE,EYE,box,glassMaterial} from './engine.js';
import {installWallVideo} from './wall-video.js';
export const INSTRUCTIONS='Erforsche Sonne, Erde und Mond im Planetarium. Beobachte die beleuchtete und die dunkle Seite der Erde, die geneigte Erdachse und die Mondphasen. Schalte das Raumlicht aus, halte das Modell an oder stelle eine Konstellation ein. Steuere Sonnen- und Mondfinsternisse am Bedienfeld an und untersuche die beiden Bahnknoten. Klicke aus höchstens 2,20 m Entfernung auf Erde oder Mond, um mitzufahren. Bewege dich mit WASD über die Oberfläche und kehre mit Leertaste oder Esc zurück. Die Mondbahn ist im Modell bewusst auf 14° überhöht (real ca. 5,14°). Löse die vier Lernstationen und notiere ihre Ziffern in der Reihenfolge 1 bis 4.';
export const MEDIA=Object.freeze({videoSrc:'./assets/video3.mp4',videoTitle:'SONNE · ERDE · MOND',sky:'./textures/milkyway.jpg',constellations:'./textures/constellations.jpg',sun:'./textures/sun.jpg',earth:'./textures/earth_day.jpg',clouds:'./textures/earth_clouds.jpg',moon:'./textures/moon.jpg'});
const PI=Math.PI,TAU=2*PI, RAD=PI/180;
export const MODEL=Object.freeze({height:2.25,sunRadius:.36,earthRadius:.16,moonRadius:.05,earthOrbit:3.80,moonOrbit:.95,tilt:23.5*RAD,inclination:THREE.MathUtils.degToRad(14),year:365.256,earthSpin:.9972696,moonMonth:27.3217,dayPerSecond:.25});
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), M=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.7,...extra});
const Y=V(0,1,0), wrap=a=>((a%TAU)+TAU)%TAU;
const seasonNames=['Winter','Frühling','Sommer','Herbst']; // +X, -Z, -X, +Z
const phaseNames=['Neumond','Zunehmende Sichel','Erstes Viertel','Zunehmender Mond','Vollmond','Abnehmender Mond','Letztes Viertel','Abnehmende Sichel'];
export function seasonAngle(index){return index*PI/2;}
export function earthPosition(a){return V(MODEL.earthOrbit*Math.cos(a),MODEL.height,-MODEL.earthOrbit*Math.sin(a));}
export function moonPosition(earth,b){return earth.clone().add(V(MODEL.moonOrbit*Math.cos(b),MODEL.moonOrbit*Math.sin(b)*Math.sin(MODEL.inclination),-MODEL.moonOrbit*Math.sin(b)*Math.cos(MODEL.inclination)));}
// Geometrische beleuchtete Fraktion aus dem Winkel Sonne–Mond–Erde.
// Das Modell ist nicht massstabsgetreu; 90° Elongation ist deshalb nicht
// exakt Halbmond. Die Phasenvorwahl löst die reale Winkelgeometrie numerisch.
export function illuminatedFraction(a,b){
 const e=earthPosition(a),m=moonPosition(e,b),toEarth=e.clone().sub(m).normalize(),toSun=V(0,MODEL.height,0).sub(m).normalize();
 return (1+Math.max(-1,Math.min(1,toEarth.dot(toSun))))/2;
}
// Schattenkegel einer punktförmigen Sonne: Abstand einer Empfängerkugel
// von der Kegelfläche. Eine partielle Finsternis ist auch abseits der Knoten
// möglich, weil beide Körper endliche Radien haben.
export function eclipseState(a,b){
 const center=V(0,MODEL.height,0),e=earthPosition(a).sub(center),m=moonPosition(earthPosition(a),b).sub(center);
 function occult(occluder,ocRadius,receiver,recRadius){
  const d=occluder.length(),axis=occluder.clone().divideScalar(d),t=receiver.dot(axis);
  if(t<=d)return 'none';
  const perpendicular=receiver.clone().addScaledVector(axis,-t).length();
  const theta=Math.asin(ocRadius/d),signed=perpendicular*Math.cos(theta)-t*Math.sin(theta);
  return signed<=-recRadius?'total':signed<recRadius?'partial':'none';
 }
 const lunar=occult(e,MODEL.earthRadius,m,MODEL.moonRadius);
 const solar=occult(m,MODEL.moonRadius,e,MODEL.earthRadius);
 return {solar,lunar};
}
export function phaseIndex(a,b){const rel=wrap(b-a-PI),f=illuminatedFraction(a,b),ang=Math.acos(1-2*f);return Math.floor(((rel<PI?ang:TAU-ang)+PI/8)/(PI/4))%8;}
export function phaseAngleFor(a,index){
 const base=a+PI;if(index===0||index===4)return base+index*PI/4;
 const target=(1-Math.cos(index*PI/4))/2,wax=index<4;let lo=wax?0:PI,hi=wax?PI:TAU;
 for(let i=0;i<40;i++){const mid=(lo+hi)/2,f=illuminatedFraction(a,base+mid);if((f<target)===wax)lo=mid;else hi=mid;}
 return base+(lo+hi)/2;
}
const choice=(prompt,options,correct,explain)=>({type:'choice',prompt,options:options.map((label,i)=>({id:String(i),label})),correct:String(correct),explain});
const classification=(name,self)=>choice(name,['Selbstleuchtende Lichtquelle','Beleuchteter Körper (reflektiert Licht)'],self?0:1,self?'Dieser Körper erzeugt selbst sichtbares Licht.':'Dieser Körper wird sichtbar, weil er Licht reflektiert.');
const phases=phaseNames.map((label,i)=>({id:String(i),label,phase:[(1-Math.cos(i*PI/4))/2,i<4]}));
const quiz=[
 {title:'Station 1 · Lichtquellen',description:'Ordne jedes Objekt zu. Betrachte dabei sichtbares Licht.',items:[classification('Sonne',true),classification('Mond',false),classification('Erde (bei Tageslicht)',false),classification('Brennende Kerze',true),classification('Spiegel',false),classification('Leuchtendes Glühwürmchen',true)]},
 {title:'Station 2 · Tag und Nacht',description:'Beobachte die Erdrotation am Modell. Achte auf die Tag-Nacht-Grenze.',items:[choice('Warum gibt es Tag und Nacht?',['Die Sonne kreist täglich um die Erde.','Die Erde dreht sich um ihre eigene Achse.','Der Mond verdeckt die Sonne jede Nacht.'],1,'Die der Sonne zugewandte Erdseite ist beleuchtet; durch die Erdrotation wechseln die Orte zwischen Tag und Nacht.'),choice('In welche Richtung dreht sich die Erde?',['Von West nach Ost','Von Ost nach West','Abwechselnd in beide Richtungen'],0,'Die Erde dreht sich von Westen nach Osten. Deshalb scheint die Sonne im Osten aufzugehen.'),choice('Was geschieht an der Tag-Nacht-Grenze?',['Die Erde hört auf zu rotieren.','Der Mond wird unsichtbar.','Ein Ort gelangt in das Sonnenlicht oder verlässt es.'],2,'Beim Überqueren der Grenze erleben Orte Sonnenaufgang oder Sonnenuntergang.')]},
 {title:'Station 3 · Monat, Jahr und Jahreszeiten',description:'Vergleiche die vier Jahreszeiten-Wände und die Richtung der Erdachse.',items:[choice('Wie lange braucht die Erde für einen Umlauf um die Sonne?',['Etwa einen Tag','Etwa einen Monat','Etwa ein Jahr'],2,'Ein Erdumlauf dauert etwa 365 Tage.'),choice('Wie lange braucht der Mond für einen Umlauf um die Erde?',['Etwa eine Woche','Etwa einen Monat','Etwa ein Jahr'],1,'Der Umlauf dauert rund 27,3 Tage; der Zyklus von Neumond zu Neumond rund 29,5 Tage.'),choice('Was verursacht die Jahreszeiten?',['Die wechselnde Entfernung zur Sonne allein','Die Neigung der Erdachse und der Umlauf um die Sonne','Der wechselnde Abstand des Mondes'],1,'Die um rund 23,5° geneigte Erdachse verändert Sonnenstand und Tageslänge im Jahresverlauf.'),choice('Warum ist auf der Nordhalbkugel Sommer, wenn der Nordpol zur Sonne geneigt ist?',['Die Sonnenstrahlen fallen steiler ein und die Tage sind länger.','Die Sonne wird grösser.','Die Erde dreht sich langsamer.'],0,'Steiler einfallendes Licht verteilt sich auf weniger Fläche. Längere Tage bringen zusätzlich mehr Sonnenenergie.')]},
 {title:'Station 4 · Mondphasen',description:'Ordne die acht Phasen ab Neumond. Die Symbole zeigen die typische Ansicht auf der Nordhalbkugel.',items:[{type:'order',prompt:'Klicke die Mondphasen in zeitlicher Reihenfolge an.',options:phases,correct:phases.map(p=>p.id),explain:'Auf Neumond folgen zunehmende Sichel, erstes Viertel, zunehmender Mond, Vollmond, abnehmender Mond, letztes Viertel und abnehmende Sichel.'}]}
];
export function verifyStationCode(digits,done,value){return done.length===4&&done.every(Boolean)&&typeof value==='string'&&/^\d{4}$/.test(value)&&value===digits.join('');}
export function checkQuiz(station,answers){const items=quiz[station]?.items;if(!items||!Array.isArray(answers)||answers.length!==items.length)return {ok:false,message:'Beantworte alle Aufgaben.'};const errors=items.flatMap((item,i)=>JSON.stringify(item.correct)===JSON.stringify(answers[i])?[]:[`${i+1}. ${item.explain}`]);return {ok:!errors.length,message:errors.length?'Überprüfe deine Antworten:\n'+errors.join('\n'):'Richtig! Notiere die Ziffer deiner Forschungsstation.'};}
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function makePanel(w,h,draw){const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=Math.max(100,Math.round(1200*h/w));const c=canvas.getContext('2d'),tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));mesh.castShadow=mesh.receiveShadow=false;const refresh=(...args)=>{c.clearRect(0,0,canvas.width,canvas.height);draw(c,canvas.width,canvas.height,...args);tex.needsUpdate=true;};refresh();return {mesh,refresh};}
function textPanel(w,h,text='',bg='#172b36',fg='#e9f5f5'){const p=makePanel(w,h,(c,W,H,t=text,b=bg,f=fg)=>{c.fillStyle=b;c.fillRect(0,0,W,H);c.fillStyle=f;c.font=`bold ${Math.round(H*.50)}px system-ui`;c.textAlign='center';c.textBaseline='middle';c.fillText(t,W/2,H/2,W*.94);});return p;}
function put(engine,p,x,y,z,yaw=0){p.mesh.position.set(x,y,z);p.mesh.rotation.y=yaw;engine.add(p.mesh,{solid:false});return p;}
function line(points,color,opacity=.65){return new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color,transparent:true,opacity}));}
function sphere(r,material){return new THREE.Mesh(new THREE.SphereGeometry(r,80,56),material);}
function cylinder(r,h,m){const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,28),m);o.castShadow=o.receiveShadow=true;return o;}
function orientGroup(position,yaw){const g=new THREE.Group();g.position.copy(position);g.rotation.y=yaw;return g;}
function table(engine,x,z,yaw){const w=2.15,d=.88,g=orientGroup(V(x,0,z),yaw),metal=M(0x455763,{metalness:.4});g.add(box(w,.10,d,M(0x8b7358),0,.75,0));for(const a of [-.94,.94])for(const b of [-.32,.32])g.add(box(.09,.70,.09,metal,a,.35,b));g.updateMatrixWorld(true);engine.addFurniture(g,new THREE.Box3().setFromObject(g));return g;}
function attachText(group,p,x,y,z){p.mesh.position.set(x,y,z);group.add(p.mesh);return p;}
function button(engine,position,yaw,label,action,{w=.70,h=.25}={}){const g=orientGroup(position,yaw);g.name=label;const body=M(0x334d57,{emissive:0x153c45,emissiveIntensity:.6});g.add(box(w+.055,h+.06,.085,body));const face=attachText(g,textPanel(w,h,label,'#193d49','#bbf3ef'),0,0,.047);engine.register(g,{interactive:true,solid:false,onClick:action});return {g,face,body};}
function term(engine,x,z,yaw,station,digit,onOpen){const g=orientGroup(V(x,1.10,z),yaw);g.name=`Lernterminal ${station+1}`;const m=M(0x233942),led=M(0x437388,{emissive:0x246e88,emissiveIntensity:.6});g.add(box(.66,.58,.19,m),box(.08,.055,.03,led,.24,.24,.108));const p=attachText(g,textPanel(.59,.33,`STATION ${station+1}`,'#10252e','#99e5ef'),0,.025,.101);attachText(g,textPanel(.59,.12,'QUIZ ÖFFNEN'),0,-.20,.101);engine.register(g,{interactive:true,onClick:()=>onOpen(g)});return {g,mark(){led.color.setHex(0x35c780);led.emissive.setHex(0x2cff9c);p.refresh(`ZIFFER ${station+1}: ${digit}`,'#103628','#b8ffd5');}};}
function keypad(engine,verify){const g=orientGroup(V(1.99,1.66,-5.16),0);g.name='Türterminal · 4-stelliger Code';g.add(box(.65,.78,.18,M(0x263740)));attachText(g,textPanel(.55,.12,'PIN · ••••','#0b2523','#8be2b9'),0,.29,.092);for(let i=0;i<12;i++){const x=(i%3-1)*.165,y=.10-Math.floor(i/3)*.14;g.add(box(.13,.108,.036,M(0x697c83),x,y,.10));attachText(g,textPanel(.11,.087,['1','2','3','4','5','6','7','8','9','C','0','OK'][i]),x,y,.121);}engine.register(g,{interactive:true,onClick(){engine.requestCode({title:'Türterminal · Labor 3',numeric:true,length:4,source:g,check:verify});}});}
function seasonPanel(name,detail,angle){return makePanel(2.75,1.55,(c,w,h)=>{c.fillStyle='#142330';c.fillRect(0,0,w,h);c.fillStyle='#cde8e9';c.font='bold 65px system-ui';c.fillText(name.toUpperCase()+' · NORDHALBKUGEL',48,88,w-96);c.font='36px system-ui';detail.forEach((t,i)=>c.fillText(t,48,150+i*53,w-96));const sunX=190,ex=880,ey=470;c.fillStyle='#edc969';c.beginPath();c.arc(sunX,ey,70,0,TAU);c.fill();c.strokeStyle='#ca9a36';c.lineWidth=4;for(let y of [410,470,530]){c.beginPath();c.moveTo(290,y);c.lineTo(780,y);c.stroke();}c.fillStyle='#83bad3';c.beginPath();c.arc(ex,ey,91,0,TAU);c.fill();const nx=Math.cos(angle)*Math.sin(MODEL.tilt),ny=-Math.cos(MODEL.tilt);c.strokeStyle='#9dd5db';c.lineWidth=7;c.beginPath();c.moveTo(ex-nx*120,ey-ny*120);c.lineTo(ex+nx*120,ey+ny*120);c.stroke();c.fillStyle='#cde8e9';c.font='bold 28px system-ui';c.fillText('N',ex+nx*133-9,ey+ny*133);c.fillText('Sonne',120,590);c.fillText('23,5° (räumlich)',745,620);if(Math.abs(Math.cos(angle))<.1){c.font='27px system-ui';c.fillText('Achse zeigt in/aus der Bildebene',600,660,w-610);}});}
function teachingPanel(title,lines,kind){return makePanel(2.5,1.65,(c,w,h)=>{c.fillStyle='#f1f4ef';c.fillRect(0,0,w,h);c.fillStyle='#203e4a';c.font='bold 61px system-ui';c.fillText(title,45,82,w-90);c.font='36px system-ui';lines.forEach((t,i)=>c.fillText(t,45,146+i*55,w-90));if(kind==='phases'){const y=565;for(let i=0;i<8;i++){const x=83+i*147,r=48,frac=(1-Math.cos(i*PI/4))/2;c.fillStyle='#1e2933';c.beginPath();c.arc(x,y,r,0,TAU);c.fill();c.fillStyle='#f0dca4';c.beginPath();if(frac>.999)c.arc(x,y,r,0,TAU);else if(frac>0){const wax=i<4;c.arc(x,y,r,-PI/2,PI/2,!wax);const rx=Math.max(.001,r*Math.abs(2*frac-1));c.ellipse(x,y,rx,r,0,PI/2,3*PI/2,frac<.5? wax:!wax);}if(frac>0)c.fill();c.fillStyle='#203e4a';c.font='bold 23px system-ui';c.textAlign='center';c.fillText(['Neu','Sichel','1. Viertel','Zunehmend','Voll','Abnehmend','3. Viertel','Sichel'][i],x,640,140);}c.textAlign='left';}else{c.strokeStyle='#c7973f';c.lineWidth=5;for(let y of [430,490,550]){c.beginPath();c.moveTo(130,y);c.lineTo(1040,y);c.stroke();}c.fillStyle='#f5cf72';c.beginPath();c.arc(110,490,55,0,TAU);c.fill();c.fillStyle='#4b94b2';c.beginPath();c.arc(690,490,95,PI/2,3*PI/2);c.fill();c.fillStyle='#263743';c.beginPath();c.arc(690,490,95,-PI/2,PI/2);c.fill();c.fillStyle='#203e4a';c.font='30px system-ui';c.fillText('Sonnenlicht',270,620);c.fillText('Tag',580,640);c.fillText('Nacht',735,640);}});}
function addDecor(engine,x,z,yaw,earthMap,kind){const g=orientGroup(V(x,TABLE.y,z),yaw);const metal=M(0x32454c),white=M(0xd8dedb);if(kind===0){g.add(box(.25,.05,.23,metal,0,.025,0),box(.055,.28,.07,white,-.07,.17,0),box(.15,.045,.18,metal,.04,.13,0));const tube=cylinder(.045,.18,white);tube.rotation.z=-.55;tube.position.set(.04,.30,0);g.add(tube);const eyepiece=cylinder(.05,.055,metal);eyepiece.rotation.z=-.55;eyepiece.position.set(-.005,.395,0);g.add(eyepiece);}else if(kind===1){g.add(box(.28,.04,.26,metal,0,.02,0));const globe=sphere(.145,M(0xffffff,{map:earthMap}));globe.position.y=.23;g.add(globe);const stand=cylinder(.018,.12,metal);stand.position.y=.09;g.add(stand);const ring=new THREE.Mesh(new THREE.TorusGeometry(.17,.012,12,64),metal);ring.rotation.z=.41;ring.position.y=.23;g.add(ring);}else{const c=makePanel(.36,.24,(ctx,w,h)=>{ctx.fillStyle='#122233';ctx.fillRect(0,0,w,h);ctx.fillStyle='#e6e9c9';for(let i=0;i<55;i++){const a=(i*379)%w,b=(i*127)%h;ctx.beginPath();ctx.arc(a,b,2+i%4,0,TAU);ctx.fill();}ctx.strokeStyle='#769cae';ctx.lineWidth=3;ctx.beginPath();ctx.moveTo(w*.2,h*.25);ctx.lineTo(w*.5,h*.42);ctx.lineTo(w*.7,h*.2);ctx.stroke();});c.mesh.rotation.x=-PI/2;c.mesh.position.y=.012;g.add(c.mesh);g.add(box(.38,.018,.26,M(0x465f6d),0,.009,0));}engine.add(g,{solid:true});}
// Sofort sichtbare Canvas-Textur; lokale Originalbilder ersetzen sie asynchron.
// Die vorhandenen V5.11-Texturen sind zweite Rückfallebene, nicht NASA-Fotos.
function canvasTexture(w,h,paint,linear=false){
 const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
 const ctx=canvas.getContext('2d');paint(ctx,w,h);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=linear?THREE.NoColorSpace:THREE.SRGBColorSpace;
 return {canvas,ctx,texture};
}
function seeded(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function paintSky(c,w,h){
 const r=seeded(4851);c.fillStyle='#04060e';c.fillRect(0,0,w,h);
 // Schematisches, nahtloses Sternband. Keine erfundenen Sternbilder.
 const center=x=>h*(.5+.26*Math.sin(x/w*TAU+.6));
 for(let i=0;i<18000;i++){
  const x=r()*w,y=center(x)+(r()+r()+r()-1.5)*h*.22;
  const radius=2+r()*10,g=c.createRadialGradient(x,y,0,x,y,radius);
  g.addColorStop(0,`rgba(122,134,168,${.012+r()*.045})`);g.addColorStop(1,'rgba(70,80,120,0)');c.fillStyle=g;c.fillRect(x-radius,y-radius,2*radius,2*radius);
 }
 for(let i=0;i<19000;i++){
  const x=r()*w,y=i<9500?r()*h:center(x)+(r()+r()-1)*h*.16;
  const size=r()<.012?2.2:.25+r()*.8;c.globalAlpha=.16+r()*.68;c.fillStyle=r()<.16?'#f1dfc6':'#dae6ff';c.beginPath();c.arc(x,y,size,0,TAU);c.fill();
 }c.globalAlpha=1;
}
function paintSurface(kind){return (c,w,h)=>{
 const r=seeded(kind==='sun'?11:kind==='moon'?23:37);
 c.fillStyle=kind==='sun'?'#efe3b1':kind==='earth'?'#245778':kind==='moon'?'#888785':'#000';c.fillRect(0,0,w,h);
 if(kind==='earth'){
  // Nur Notdarstellung, falls selbst die bisherige geografische Textur fehlt.
  const shapes=[[[.08,.24],[.20,.19],[.31,.24],[.29,.36],[.22,.43],[.18,.38],[.12,.35]],[[.24,.42],[.31,.48],[.30,.65],[.25,.82],[.22,.65]],[[.43,.28],[.53,.20],[.69,.22],[.82,.30],[.86,.40],[.69,.45],[.63,.38],[.53,.39]],[[.48,.39],[.57,.43],[.59,.57],[.53,.70],[.47,.55]],[[.76,.60],[.86,.58],[.91,.69],[.80,.73]]];
  c.fillStyle='#829565';for(const points of shapes){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x*w,y*h):c.moveTo(x*w,y*h));c.closePath();c.fill();}
  c.fillStyle='#e3e8e8';c.fillRect(0,0,w,h*.055);c.fillRect(0,h*.91,w,h*.09);return;
 }
 for(let i=0;i<12000;i++){
  const x=r()*w,y=r()*h,rr=1+r()*5;c.globalAlpha=.06+r()*.23;c.fillStyle=kind==='sun'?(r()<.5?'#fff9df':'#ac946a'):kind==='clouds'?'#ffffff':(r()<.5?'#c6c3b9':'#555457');c.beginPath();c.arc(x,y,rr,0,TAU);c.fill();
 }
 if(kind==='moon')for(let i=0;i<180;i++){const x=r()*w,y=r()*h,rr=3+r()*28;c.globalAlpha=.32;c.fillStyle='#58585b';c.beginPath();c.arc(x,y,rr,0,TAU);c.fill();c.strokeStyle='#c1bfb5';c.lineWidth=2;c.stroke();}
 c.globalAlpha=1;
};}
function createTextureSet(engine,active,onSkyReady){
 const loader=new THREE.TextureLoader();
 const aniso=Math.min(8,engine.renderer.capabilities.getMaxAnisotropy());
 function loadInto(sources,slot,{mask=false,overlay=false,onReady=()=>{}}={}){
  let i=0;
  function next(){if(!active()||i>=sources.length)return;const src=sources[i++];loader.load(src,t=>{
   if(!active()){t.dispose();return;}
   const {ctx,canvas,texture}=slot;
   if(!overlay){ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(t.image,0,0,canvas.width,canvas.height);}
   if(mask||overlay){
    const temp=document.createElement('canvas');temp.width=canvas.width;temp.height=canvas.height;const tc=temp.getContext('2d');tc.drawImage(t.image,0,0,temp.width,temp.height);const data=tc.getImageData(0,0,temp.width,temp.height);
    for(let j=0;j<data.data.length;j+=4){const a=data.data[j+3]/255;const lum=Math.max(data.data[j],data.data[j+1],data.data[j+2]);if(mask){const value=Math.round(lum*a);data.data[j]=data.data[j+1]=data.data[j+2]=value;data.data[j+3]=255;}else{data.data[j]=135;data.data[j+1]=170;data.data[j+2]=207;data.data[j+3]=Math.round(lum*a*.62);}}
    tc.putImageData(data,0,0);if(mask)ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(temp,0,0);
   }
   texture.needsUpdate=true;t.dispose();onReady(src);
  },undefined,next);}
  slot.texture.anisotropy=aniso;next();
 }
 const sky=canvasTexture(4096,2048,paintSky);sky.texture.repeat.x=-1;sky.texture.offset.x=1;
 // Konstellationslinien nur mit passender, lokal geladener Karte überlagern.
 loadInto([MEDIA.sky],sky,{onReady:()=>{onSkyReady();loadInto([MEDIA.constellations],sky,{overlay:true});}});
 const sun=canvasTexture(2048,1024,paintSurface('sun')),earth=canvasTexture(2048,1024,paintSurface('earth')),clouds=canvasTexture(2048,1024,paintSurface('clouds'),true),moon=canvasTexture(2048,1024,paintSurface('moon'));
 const bump=new THREE.CanvasTexture(moon.canvas);bump.colorSpace=THREE.NoColorSpace;bump.anisotropy=aniso;
 loadInto([MEDIA.sun,'./assets/level3-sun.jpg'],sun);loadInto([MEDIA.earth,'./assets/level3-earth.jpg'],earth);loadInto([MEDIA.clouds,'./assets/level3-clouds.png'],clouds,{mask:true});loadInto([MEDIA.moon,'./assets/level3-moon.jpg'],moon,{onReady:()=>bump.needsUpdate=true});
 return {sky:sky.texture,sun:sun.texture,earth:earth.texture,clouds:clouds.texture,moon:moon.texture,bump};
}
function buildDome(engine,sky){
 // Panoramakugel hinter allen Raumelementen; kein Schatten, kein Collider.
 const dome=new THREE.Mesh(new THREE.SphereGeometry(10.8,64,48),new THREE.MeshBasicMaterial({map:sky,side:THREE.BackSide,toneMapped:false,depthWrite:false}));dome.position.y=.05;dome.renderOrder=-100;dome.castShadow=dome.receiveShadow=false;dome.raycast=()=>{};engine.add(dome,{solid:false});
 const floor=box(11,.20,11,M(0x212830,{roughness:.92}),0,-.1,0);floor.castShadow=false;engine.add(floor,{solid:false});
 const brass=M(0x4a4540,{metalness:.35,roughness:.65,emissive:0x302718,emissiveIntensity:.18});
 const wood=M(0x252b33,{roughness:.85,emissive:0x151b26,emissiveIntensity:.25});
 const add=(o)=>{o.castShadow=false;engine.add(o,{solid:false});};
 // Sichtbare, niedrige Brüstung markiert dieselbe Grenze wie die Spielerkollision.
 for(const x of [-5.45,5.45]){add(box(.14,1.0,11,wood,x,.5,0));add(box(.18,.055,11,brass,x,1.025,0));}
 add(box(11,1.0,.14,wood,0,.5,5.45));add(box(11,.055,.18,brass,0,1.025,5.45));
 for(const sign of [-1,1]){add(box(3.95,1,.14,wood,sign*3.525,.5,-5.45));add(box(3.95,.055,.18,brass,sign*3.525,1.025,-5.45));}
 // Dezent bronzefarbene Gewölberippen über der Panoramakuppel.
 for(let i=0;i<12;i++){const a=i*TAU/12,pts=Array.from({length:49},(_,j)=>{const t=j*PI/2/48;return V(10.72*Math.cos(t)*Math.cos(a),10.72*Math.sin(t),10.72*Math.cos(t)*Math.sin(a));});engine.add(line(pts,0x6a6056,.25),{solid:false});}
 for(const x of [-5.35,5.35])for(const z of [-5.35,5.35])add(box(.17,3.85,.17,brass,x,1.925,z));
}
export function buildLevel(engine){
 const previous={ambient:engine.ambientLight.intensity,main:engine.mainLight.intensity,fill:engine.fillLight.intensity,ceiling:engine.ceilingLightMaterial.emissiveIntensity};
 let alive=true,sunlight=null;
 engine.setPlanetariumMode(true);engine.setMainTableVisible(false);engine.interactionReach=1.8;engine.camera.position.set(0,EYE,-3.9);engine.yaw=PI;engine.pitch=0;engine.applyView();
 engine.ambientLight.intensity=0;engine.mainLight.intensity=0;engine.fillLight.intensity=0;
 const ambient=new THREE.AmbientLight(0xffffff,.65);engine.add(ambient,{solid:false});
 // Früh registrieren, damit auch ein vorzeitig abgebrochener Aufbau sauber endet.
 engine.setCleanup(()=>{alive=false;sunlight?.dispose();engine.wallMedia?.dispose();engine.ambientLight.intensity=previous.ambient;engine.mainLight.intensity=previous.main;engine.fillLight.intensity=previous.fill;engine.ceilingLightMaterial.emissiveIntensity=previous.ceiling;engine.setMainTableVisible(true);engine.setPlanetariumMode(false);});
 const skyNotice=put(engine,textPanel(2.85,.18,'STERNENHIMMEL · SCHEMATISCHER FALLBACK'),0,3.4,5.30,PI);
 const maps=createTextureSet(engine,()=>alive,()=>skyNotice.refresh('STERNENHIMMEL · LOKALE PANORAMAKARTE'));
 const earthMap=maps.earth;
 buildDome(engine,maps.sky);
 const center=V(0,MODEL.height,0),sun=sphere(MODEL.sunRadius,M(0x000000,{emissive:0xfff9e7,emissiveMap:maps.sun,emissiveIntensity:1.0,roughness:1,toneMapped:false}));sun.position.copy(center);sun.castShadow=false;sun.receiveShadow=false;engine.add(sun,{solid:false});
 sunlight=new THREE.PointLight(0xffffff,4.0,0,.5);sunlight.position.copy(center);sunlight.castShadow=true;sunlight.shadow.mapSize.set(2048,2048);sunlight.shadow.camera.near=.5;sunlight.shadow.camera.far=10;sunlight.shadow.camera.updateProjectionMatrix();sunlight.shadow.bias=-.0005;sunlight.shadow.normalBias=0;engine.add(sunlight,{solid:false});
 const earth=new THREE.Group(),axis=new THREE.Group(),spin=new THREE.Group();earth.add(axis);axis.add(spin);axis.quaternion.setFromAxisAngle(V(0,0,1),-MODEL.tilt);const earthBall=sphere(MODEL.earthRadius,M(0xffffff,{map:earthMap,roughness:.95}));earthBall.castShadow=earthBall.receiveShadow=true;spin.add(earthBall);
 const clouds=sphere(MODEL.earthRadius+.003,M(0xffffff,{alphaMap:maps.clouds,transparent:true,depthWrite:false,opacity:.45}));clouds.castShadow=false;clouds.receiveShadow=true;axis.add(clouds);
 const pole=line([V(0,-.26,0),V(0,.26,0)],0x7fe6e0,1),eq=line(Array.from({length:129},(_,i)=>V((MODEL.earthRadius+.005)*Math.cos(i*TAU/128),0,(MODEL.earthRadius+.005)*Math.sin(i*TAU/128))),0xffdc81,.8);axis.add(pole,eq);const north=sphere(.011,new THREE.MeshBasicMaterial({color:0x63eee0}));north.position.y=.26;axis.add(north);engine.add(earth,{solid:false});
 const moon=new THREE.Group(),moonBall=sphere(MODEL.moonRadius,M(0xffffff,{map:maps.moon,bumpMap:maps.bump,bumpScale:.0018,roughness:1}));moonBall.castShadow=moonBall.receiveShadow=true;moon.add(moonBall);const dot=sphere(.004,new THREE.MeshBasicMaterial({color:0x79dcd8}));dot.position.z=MODEL.moonRadius+.001;moon.add(dot);engine.add(moon,{solid:false});
 engine.registerRideTarget(earth,{anchor:spin,radius:MODEL.earthRadius,name:'Erde',reach:2.20,eye:.04});
 engine.registerRideTarget(moon,{anchor:moon,radius:MODEL.moonRadius,name:'Mond',reach:2.20,eye:.04});
 // Ekliptik und Mondbahn in ihrer tatsächlichen gemeinsamen 3D-Referenzebene.
 const earthOrbit=line(Array.from({length:241},(_,i)=>earthPosition(i*TAU/240)),0x63aeb7,.52);engine.add(earthOrbit,{solid:false});
 const floorOrbit=line(Array.from({length:241},(_,i)=>{const p=earthPosition(i*TAU/240);p.y=.012;return p;}),0x447880,.48);engine.add(floorOrbit,{solid:false});
 const moonOrbit=new THREE.Group();moonOrbit.add(line(Array.from({length:193},(_,i)=>moonPosition(V(),i*TAU/192)),0xe1c284,.68));
 const ecliptic=line(Array.from({length:193},(_,i)=>V(MODEL.moonOrbit*Math.cos(i*TAU/192),0,-MODEL.moonOrbit*Math.sin(i*TAU/192))),0x739ba9,.30);moonOrbit.add(ecliptic);
 for(const sign of [-1,1]){const node=sphere(.012,new THREE.MeshBasicMaterial({color:0xffc674}));node.position.x=sign*MODEL.moonOrbit;moonOrbit.add(node);}
 engine.add(moonOrbit,{solid:false});
 const sunLabel=put(engine,textPanel(.95,.18,'SONNE'),0,.018,0);sunLabel.mesh.rotation.x=-PI/2;
 const earthLabel=put(engine,textPanel(.80,.17,'ERDBAHN'),0,.019,4.05);earthLabel.mesh.rotation.x=-PI/2;
 const yearPanel=put(engine,textPanel(2.5,.26,'MODELLZEIT'),3.65,2.39,-5.33),phasePanel=put(engine,textPanel(2.5,.26,'MONDPHASE'),3.65,2.08,-5.33);
 let a=PI/2,b=phaseAngleFor(a,2),daySpin=0,cloudSpin=0,speed=1,bright=true,lastReadout='';
 function updateModel(){earth.position.copy(earthPosition(a));spin.rotation.y=daySpin;clouds.rotation.y=cloudSpin;moon.position.copy(moonPosition(earth.position,b));moon.lookAt(earth.position);moonOrbit.position.copy(earth.position);const season=seasonNames[Math.floor((wrap(a)+PI/4)/(PI/2))%4],phase=phaseNames[phaseIndex(a,b)];const fraction=Math.round(100*illuminatedFraction(a,b));const {solar,lunar}=eclipseState(a,b);const eclipseName=solar!=='none'?'SONNENFINSTERNIS':lunar==='total'?'MONDFINSTERNIS · TOTAL':lunar==='partial'?'MONDFINSTERNIS · PARTIELL':'';const key=`${season}|${phase}|${fraction}|${speed}|${eclipseName}`;if(lastReadout!==key){yearPanel.refresh(`${season.toUpperCase()} · ${speed===0?'PAUSE':speed+'×'}`);phasePanel.refresh(eclipseName||`${phase} · ca. ${fraction}%`);lastReadout=key;}}
 // Gemeinsames Bedienfeld an der Nordwand, neben dem Eingang.
 put(engine,textPanel(2.8,.24,'MODELL-STEUERUNG'),3.65,2.73,-5.33);
 const lightBtn=button(engine,V(3.65,1.78,-5.27),0,'RAUMLICHT AN',()=>{bright=!bright;ambient.intensity=bright?.65:.04;lightBtn.face.refresh(bright?'RAUMLICHT AN':'RAUMLICHT AUS','#164751','#a5f5d7');},{w:1.45,h:.26});
 const speedButtons=[];[0,1,3,8].forEach((n,i)=>{speedButtons.push(button(engine,V(2.59+i*.71,1.44,-5.27),0,n===0?'PAUSE':`${n}×`,()=>{speed=n;updateButtons();updateModel();},{w:.63,h:.23}));});
 function updateButtons(){speedButtons.forEach((btn,i)=>btn.body.emissiveIntensity=[0,1,3,8][i]===speed?2:.35);}
 function eclipse(kind){a=0;b=kind==='solar'?PI:0;speed=0;updateButtons();updateModel();engine.audio.play('click');}
 button(engine,V(2.98,1.10,-5.27),0,'Sonnenfinsternis ansteuern',()=>eclipse('solar'),{w:1.28,h:.25});
 button(engine,V(4.34,1.10,-5.27),0,'Mondfinsternis ansteuern',()=>eclipse('lunar'),{w:1.28,h:.25});
 put(engine,textPanel(2.85,.15,'JAHRESZEITEN · Vorwahl hält Modell an'),3.65,.83,-5.33);
 seasonNames.forEach((name,i)=>button(engine,V(2.59+i*.71,.60,-5.27),0,name,()=>{const rel=b-a;a=seasonAngle(i);b=a+rel;speed=0;updateButtons();updateModel();},{w:.63,h:.20}));
 put(engine,textPanel(2.8,.25,'MONDPHASEN · Vorwahl hält Modell an'),5.33,2.27,2.8,-PI/2);
 phaseNames.forEach((name,i)=>button(engine,V(5.27,1.87-Math.floor(i/2)*.29,2.1+(i%2)*1.4),-PI/2,name,()=>{b=phaseAngleFor(a,i);speed=0;updateButtons();updateModel();},{w:1.30,h:.24}));
 put(engine,textPanel(2.8,.22,'GOLD: MONDBAHN · BLAU: EKLIPTIK'),-5.33,2.26,-2.9,PI/2);
 put(engine,textPanel(2.8,.22,'Goldpunkte = Bahnknoten · 14° (Modell)'),-5.33,1.94,-2.9,PI/2);
 put(engine,textPanel(2.8,.19,'Tatsächliche Mondbahnneigung: ca. 5,14°'),-5.33,1.64,-2.9,PI/2);
 put(engine,textPanel(2.8,.19,'Modell: Teilfinsternisse auch abseits der Knoten'),-5.33,1.39,-2.9,PI/2);
 updateButtons();updateModel();
 // Jahreszeiten bezogen auf feste Neigungsrichtung (+X): West=Sommer, Ost=Winter.
 const seasons=[['Winter',['Nordpol von der Sonne weg geneigt.','Flache Sonnenstrahlen, kurze Tage.'],0,5.33,3.65,-.8,-PI/2],['Frühling',['Tag und Nacht etwa gleich lang.','Erdachse seitlich zur Sonnenrichtung.'],PI/2,-3.65,3.90,-5.33,0],['Sommer',['Nordpol zur Sonne hin geneigt.','Steile Sonnenstrahlen, lange Tage.'],PI,-5.33,3.65,-.8,PI/2],['Herbst',['Tag und Nacht etwa gleich lang.','Erdachse seitlich zur Sonnenrichtung.'],3*PI/2,3.65,3.65,5.33,PI]];
 seasons.forEach(([name,detail,ang,x,y,z,yaw])=>put(engine,seasonPanel(name,detail,ang),x,y,z,yaw));
 const stations=[{x:-3.65,z:-4.65,yaw:0},{x:4.65,z:-2.9,yaw:-PI/2},{x:3.65,z:4.65,yaw:PI},{x:-4.65,z:2.7,yaw:PI/2}];
 const digits=Array.from({length:4},()=>String(Math.floor(Math.random()*10))),done=Array(4).fill(false),terminals=[];
 const progress=put(engine,textPanel(2.6,.32,'STATIONEN · – – – –'),-3.65,2.91,-5.33);function refreshProgress(){progress.refresh('STATIONEN · '+digits.map((n,i)=>done[i]?n:'–').join(' '));}
 stations.forEach(({x,z,yaw},i)=>{table(engine,x,z,yaw);const offset=V(.04,0,.12).applyAxisAngle(Y,yaw);const t=term(engine,x+offset.x,z+offset.z,yaw,i,digits[i],source=>{const q=quiz[i];engine.requestQuiz({title:q.title,description:q.description,items:q.items.map(item=>({...item,options:shuffle(item.options)})),source,completed:done[i]?{ok:true,station:i+1,digit:digits[i],message:'Diese Station ist bereits gelöst.'}:null,check:answers=>{const result=checkQuiz(i,answers);if(result.ok){done[i]=true;terminals[i].mark();refreshProgress();return {...result,station:i+1,digit:digits[i]};}return result;}});});terminals.push(t);const off=V(.78,0,-.08).applyAxisAngle(Y,yaw);addDecor(engine,x+off.x,z+off.z,yaw,earthMap,i);const off2=V(-.76,0,-.10).applyAxisAngle(Y,yaw);addDecor(engine,x+off2.x,z+off2.z,yaw,earthMap,i===0?2:1);});
 const charts=[['LICHTQUELLEN',['Sonne, Sterne und Flammen senden selbst Licht aus.','Erde und Mond reflektieren das Licht der Sonne.','Auch ein Spiegel erzeugt kein eigenes sichtbares Licht.'],'day',-3.65,1.84,-5.33,0],['TAG UND NACHT',['Die Erde dreht sich von West nach Ost.','Eine Umdrehung dauert etwa 24 Stunden.','Die Tag-Nacht-Grenze trennt Licht und Schatten.'],'day',5.33,1.84,-2.9,-PI/2],['MONAT UND JAHR',['Erdumlauf: ca. 365,25 Tage. Mondumlauf: ca. 27,3 Tage.','Neumond zu Neumond: ca. 29,5 Tage.','Die Erdachse ist um 23,5° geneigt.'],'day',3.65,1.84,5.33,PI],['MONDPHASEN',['Die Sonne beleuchtet stets etwa eine Mondhälfte.','Von der Erde sehen wir unterschiedlich viel davon.','Die Bahn ist geneigt: nicht jeden Monat eine Finsternis.'],'phases',-5.33,1.84,2.7,PI/2]];
 charts.forEach(([title,lines,kind,x,y,z,yaw])=>put(engine,teachingPanel(title,lines,kind),x,y,z,yaw));
 put(engine,textPanel(3.3,.24,'MODELL: GRÖSSEN, ABSTÄNDE UND MONDBAHNNEIGUNG ÜBERHÖHT'),0,.80,5.33,PI);
 // Vorhandenes, getestetes Videomodul bleibt unverändert; nur seine neue
 // Wandposition in diesem Level verschiebt sich um 3 m nach innen.
 const beforeVideo=new Set(engine.levelRoot.children);
 installWallVideo(engine,{videoSrc:MEDIA.videoSrc,videoTitle:MEDIA.videoTitle});
 for(const obj of engine.levelRoot.children)if(!beforeVideo.has(obj))obj.position.z-=3;
 engine.levelRoot.updateMatrixWorld(true);
 keypad(engine,value=>verifyStationCode(digits,done,value));
 engine.setUpdate(dt=>{if(speed===0)return;const days=dt*speed*MODEL.dayPerSecond;a=wrap(a+TAU*days/MODEL.year);b=wrap(b+TAU*days/MODEL.moonMonth);daySpin=wrap(daySpin+TAU*days/MODEL.earthSpin);cloudSpin=wrap(cloudSpin+1.025*TAU*days/MODEL.earthSpin);updateModel();});

}
