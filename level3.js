// Level 3 – Sonne, Erde und Mond. Eigenständiges Modul für V5.20.
import {THREE,TABLE,EYE,box,glassMaterial,createRoomDimmer,createFloorMaterial,createMuseumWallMaterial} from './engine.js?v=5.83';
import {installWallVideo} from './wall-video.js?v=5.83';
export const INSTRUCTIONS='Erkunde das Planetarium. Beginne am beleuchteten Wandmonitor neben der Modellsteuerung. Lege die Jahreszeiten- und Monatskacheln in die Bodenfelder. Sortiere die Mondmodelle auf dem Wandtablar durch Aufnehmen und Tauschen; prüfe die Reihe am Knopf. Untersuche das grosse Himmelsmodell, den Finsternis-Experimentiertisch an der Westwand und den Mitfahr-Modus. Löse die Forschungsaufträge in deinem Tempo; die gesammelten vier Ziffern öffnen die Tür.';
export const MEDIA=Object.freeze({videoSrc:'./assets/video3.mp4',videoTitle:'Sonnenstand Jahreszeiten: 04 Animation Erdbahn',sky:'./textures/milkyway.jpg',constellations:'./textures/constellations.jpg',earth:'./textures/earth_day.jpg',clouds:'./textures/earth_clouds.jpg',moon:'./textures/moon.jpg',moonBoard:'./assets/mondphasen.jpg'});
const PI=Math.PI,TAU=2*PI, RAD=PI/180;
export const PLANETARIUM_HALF=7.5;
const WALL_SHIFT=PLANETARIUM_HALF-5.5;
export const MODEL=Object.freeze({height:2.25,sunRadius:.36,earthRadius:.16,moonRadius:.05,earthOrbit:3.80,moonOrbit:.95,tilt:23.5*RAD,inclination:THREE.MathUtils.degToRad(14),year:365.256,earthSpin:.9972696,moonMonth:27.3217,dayPerSecond:.25});
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z), M=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.7,...extra});
const Y=V(0,1,0), wrap=a=>((a%TAU)+TAU)%TAU;
const seasonNames=['Winter','Frühling','Sommer','Herbst'];
const seasonColors=['#7ec8e3','#8ce99a','#ffa94d','#d4a338'];
const LOCKED_STATION='Gesperrt – erst Bodenfelder zuordnen'; // +X, -Z, -X, +Z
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
const quiz=[
 {title:'Lichtquellen & Reflexion',short:'LICHTQUELLEN & REFLEXION',description:'Erkläre die Beobachtungen mit deinem Wissen über Licht.',items:[
 choice('Warum sehen wir den Mond nachts hell leuchten, obwohl er selbst kein sichtbares Licht erzeugt?',['Die Mondoberfläche reflektiert Sonnenlicht in Richtung Erde.','Der Mond speichert Sonnenlicht und gibt es erst nachts ab.','Die Mondoberfläche erzeugt Licht, sobald sie abkühlt.'],0,'Die beleuchtete Mondoberfläche streut Sonnenlicht in viele Richtungen. Ein Teil davon erreicht unsere Augen.'),
 choice('Warum erscheint der Mond bei einer totalen Mondfinsternis oft kupferrot?',['Der Mond wird durch den Erdschatten erhitzt.','Sonnenlicht wird in der Erdatmosphäre gebrochen; blaues Licht wird stärker gestreut, rotes Licht gelangt in den Kernschatten.','Der Mond reflektiert das rote Licht von Vulkanen auf der Erde.'],1,'Die Erdatmosphäre lenkt Sonnenlicht in den Kernschatten. Kurzwelliges blaues Licht wird stärker gestreut. Rötliches Licht erreicht den Mond. Unser Punktlichtmodell bildet die Atmosphäre nicht nach.')]},
 {title:'Tag, Nacht & Bezugssystem',short:'TAG, NACHT & BEZUGSSYSTEM',description:'Nutze den Mitfahr-Modus und betrachte den Himmel von der Mondoberfläche.',items:[
 choice('Du stehst auf der erdzugewandten Mondseite. Geht die Erde dort täglich auf und unter wie die Sonne auf der Erde?',['Ja, bei jeder Drehung des Mondes um seine Achse.','Nein, die Erde bleibt wegen der gebundenen Rotation ungefähr an derselben Stelle am Mondhimmel.','Ja, weil die Erde täglich um den Mond läuft.'],1,'Der Mond dreht sich in ungefähr derselben Zeit um seine Achse, in der er die Erde umkreist. Deshalb bleibt die Erde am gleichen Ort des Mondhimmels (abgesehen von kleinen Schwankungen durch Libration).'),
 choice('Welche Phase hat die Erde vom Mond aus gesehen, wenn auf der Erde gerade Neumond herrscht?',['Die Erde ist ebenfalls neu und dunkel.','Die Erde erscheint als Halbkreis.','Die Erde erscheint annähernd voll beleuchtet.'],2,'Bei Neumond steht der Mond ungefähr zwischen Sonne und Erde. Vom Mond aus sehen wir dann die sonnenzugewandte Seite der Erde. Die Phasen von Erde und Mond sind komplementär.')]},
 {title:'Jahreszeiten & Sonnenstand',short:'JAHRESZEITEN & SONNENSTAND',description:'Vergleiche die Ausrichtung der geneigten Erdachse im Januar und Juli.',items:[
 choice('Im Januar ist die Erde der Sonne etwas näher als im Juli. Warum ist auf der Nordhalbkugel trotzdem Winter?',['Weil die Nordhalbkugel im Januar von der Sonne weg geneigt ist: flacherer Sonnenstand und kürzere Tage.','Weil die Sonne im Januar weniger Licht erzeugt.','Weil die Erde im Januar langsamer um ihre Achse rotiert.'],0,'Die Erdachse ist um etwa 23,5° geneigt. Im Nordwinter fällt Sonnenlicht flacher ein und die Tage sind kürzer. Die kleine Änderung des Sonnenabstands ist nicht die Ursache der Jahreszeiten.'),
 choice('Welche Jahreszeit herrscht gleichzeitig auf der Südhalbkugel?',['Ebenfalls Winter, denn die Entfernung zur Sonne ist für beide Halbkugeln gleich.','Sommer, weil die Südhalbkugel stärker zur Sonne geneigt ist.','Herbst, weil die Erdrotation dort entgegengesetzt ist.'],1,'Die Südhalbkugel ist im Januar zur Sonne hin geneigt. Dort sind die Tage länger und die Sonne steht höher; die Jahreszeiten sind gegenüber der Nordhalbkugel umgekehrt.')]}
];
export function verifyStationCode(digits,done,value){return done.length===4&&done.every(Boolean)&&typeof value==='string'&&/^\d{4}$/.test(value)&&value===digits.join('');}
export function checkQuiz(station,answers){
 const items=quiz[station]?.items;
 if(!items||!Array.isArray(answers)||answers.length!==items.length||items.some((item,i)=>!item.options.some(o=>o.id===answers[i])))return {ok:false,message:'Beantworte zuerst alle Aufgaben.'};
 const correct=items.filter((item,i)=>item.correct===answers[i]).length;
 return {ok:correct===items.length,message:correct===items.length?'Alle Antworten richtig! '+items.map(item=>item.explain).join('\n'):`Noch nicht ganz richtig (${correct} von ${items.length} korrekt) – überprüfe deine Überlegungen anhand des Modells!`};
}
function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function makePanel(w,h,draw){const canvas=document.createElement('canvas');canvas.width=1200;canvas.height=Math.max(100,Math.round(1200*h/w));const c=canvas.getContext('2d'),tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshStandardMaterial({color:0x000000,emissive:0xffffff,emissiveMap:tex,emissiveIntensity:.85,roughness:1,toneMapped:false}));mesh.castShadow=mesh.receiveShadow=false;mesh.material.userData.planetariumDisplay=true;const refresh=(...args)=>{c.clearRect(0,0,canvas.width,canvas.height);draw(c,canvas.width,canvas.height,...args);tex.needsUpdate=true;};refresh();return {mesh,refresh};}
function textPanel(w,h,text='',bg='#172b36',fg='#e9f5f5'){const p=makePanel(w,h,(c,W,H,t=text,b=bg,f=fg)=>{c.fillStyle=b;c.fillRect(0,0,W,H);c.fillStyle=f;c.font=`bold ${Math.round(H*.50)}px system-ui`;c.textAlign='center';c.textBaseline='middle';c.fillText(t,W/2,H/2,W*.94);});return p;}
function put(engine,p,x,y,z,yaw=0){p.mesh.position.set(x,y,z);p.mesh.rotation.y=yaw;engine.add(p.mesh,{solid:false});return p;}
function line(points,color,opacity=.65){return new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color,transparent:true,opacity}));}
function sphere(r,material){return new THREE.Mesh(new THREE.SphereGeometry(r,80,56),material);}
// u=0.5 liegt bei SphereGeometry auf +X. -90° um Y verschiebt es nach +Z.
// Nur Geometrie drehen, damit Mond-Container und Beobachteranker unveraendert bleiben.
function moonSphere(r,material){
 const mesh=sphere(r,material);
 mesh.geometry.rotateY(-PI/2);
 return mesh;
}
function cylinder(r,h,m){const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,28),m);o.castShadow=o.receiveShadow=true;return o;}
function orientGroup(position,yaw){const g=new THREE.Group();g.position.copy(position);g.rotation.y=yaw;return g;}
function table(engine,x,z,yaw,w=2.15,d=.88){const g=orientGroup(V(x,0,z),yaw),metal=M(0x455763,{metalness:.4});g.add(box(w,.10,d,M(0x8b7358),0,.75,0));for(const a of [-w/2+.135,w/2-.135])for(const b of [-d/2+.12,d/2-.12])g.add(box(.09,.70,.09,metal,a,.35,b));g.updateMatrixWorld(true);engine.addFurniture(g,new THREE.Box3().setFromObject(g));return g;}
function attachText(group,p,x,y,z){p.mesh.position.set(x,y,z);group.add(p.mesh);return p;}
function button(engine,position,yaw,label,action,{w=.70,h=.25}={}){const g=orientGroup(position,yaw);g.name=label;const body=M(0x334d57,{emissive:0x153c45,emissiveIntensity:.35});body.userData.planetariumControl=true;g.add(box(w+.055,h+.06,.085,body));const face=attachText(g,textPanel(w,h,label,'#193d49','#bbf3ef'),0,0,.047);engine.register(g,{interactive:true,solid:false,onClick:action});return {g,face,body};}
// Eigenständiger Recherche-Arbeitsplatz, ohne zusätzliche Raum-Beschriftungen.
function installResearchComputer(engine){
 const x=4.82+WALL_SHIFT,z=2.72,yaw=-PI/2;
 table(engine,x,z,yaw);
 const pc=orientGroup(V(x,TABLE.y,z),yaw);pc.name='Recherche-Computer';
 const dark=M(0x26333e,{roughness:.48}),metal=M(0x586672,{metalness:.55,roughness:.42});
 const keys=M(0x53616d,{roughness:.8});
 // Monitor (27 Zoll), Ständer und Standfuss, zur Raumseite ausgerichtet.
 pc.add(box(.31,.025,.23,metal,0,.0125,-.22));
 pc.add(box(.046,.21,.048,metal,0,.13,-.22));
 pc.add(box(.65,.40,.055,dark,0,.40,-.22));
 const screen=makePanel(.608,.352,(c,W,H)=>{
  c.fillStyle='#f5f8fc';c.fillRect(0,0,W,H);
  c.fillStyle='#1554a0';c.fillRect(0,0,W,H*.22);
  c.fillStyle='#ffffff';c.font=`600 ${Math.round(H*.092)}px system-ui`;c.textBaseline='middle';
  c.fillText('Licht- und Optik-Wiki',W*.045,H*.11,W*.91);
  c.fillStyle='#dce8f6';c.fillRect(0,H*.22,W,H*.105);
  c.fillStyle='#164b85';c.font=`600 ${Math.round(H*.045)}px system-ui`;
  c.fillText('Startseite',W*.045,H*.272);
  // Schematischer blau-weisser Startbildschirm, kein Screenshot der Google Site.
  c.fillStyle='#194f8a';c.font=`700 ${Math.round(H*.10)}px system-ui`;
  c.fillText('Licht & Optik',W*.065,H*.465);
  c.fillStyle='#dce9f8';c.fillRect(W*.065,H*.59,W*.87,H*.30);
  c.fillStyle='#3877bf';c.beginPath();c.arc(W*.20,H*.74,H*.085,0,TAU);c.fill();
  c.strokeStyle='#729aca';c.lineWidth=H*.012;
  for(let i=0;i<4;i++){c.beginPath();c.moveTo(W*.31,H*(.635+i*.066));c.lineTo(W*(.83-i*.04),H*(.635+i*.066));c.stroke();}
 });
 screen.mesh.position.set(0,.407,-.191);pc.add(screen.mesh);
 // Flache Tastatur mit einzelnen Tasten und Maus.
 pc.add(box(.44,.022,.155,dark,-.025,.011,.12));
 for(let row=0;row<5;row++)for(let col=0;col<14;col++)
  if(row!==4||col<3||col>10)pc.add(box(.025,.008,.021,keys,-.025+(col-6.5)*.030,.026,.12+(row-2)*.027));
 pc.add(box(.23,.008,.021,keys,-.025,.027,.178));
 const mouse=new THREE.Mesh(new THREE.SphereGeometry(.5,24,16),dark);mouse.scale.set(.065,.035,.11);mouse.position.set(.31,.0175,.12);mouse.castShadow=true;mouse.receiveShadow=true;pc.add(mouse);
 pc.add(box(.007,.003,.025,metal,.31,.035,.10));
 engine.register(pc,{interactive:true,solid:true,compoundCollider:true,
  hoverHint:'Licht- und Optik-Wiki öffnen',onClick(){engine.requestResearch(pc);}});
}
function keypad(engine,verify,ready=()=>true){const g=orientGroup(V(1.99,1.66,-5.16-WALL_SHIFT),0);g.name='Türterminal · 4-stelliger Code';g.add(box(.65,.78,.18,M(0x263740)));attachText(g,textPanel(.55,.12,'PIN · ••••','#0b2523','#8be2b9'),0,.29,.092);for(let i=0;i<12;i++){const x=(i%3-1)*.165,y=.10-Math.floor(i/3)*.14;g.add(box(.13,.108,.036,M(0x697c83),x,y,.10));attachText(g,textPanel(.11,.087,['1','2','3','4','5','6','7','8','9','C','0','OK'][i]),x,y,.121);}engine.register(g,{interactive:true,onClick(){if(!ready()){engine.showInteractionNotice('Schalte die kleine Sonne ein und beobachte je einen Durchlauf der Sonnen- und Mondfinsternis.');return;}engine.requestCode({title:'Türterminal · Labor 3',numeric:true,length:4,source:g,check:verify});}});}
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

function paintMoonBoard(c,w,h){
 c.fillStyle='#d8c49f';c.fillRect(0,0,w,h);
 c.fillStyle='rgba(120,88,43,.10)';for(let y=0;y<h;y+=18)c.fillRect(0,y,w,1);
 c.strokeStyle='#6f562d';c.lineWidth=8;c.strokeRect(12,12,w-24,h-24);
 c.fillStyle='#3f2e17';c.textAlign='center';c.textBaseline='middle';
 c.font=`bold ${Math.round(h*.12)}px system-ui`;c.fillText('MONDPHASEN',w/2,h*.11);
 c.fillStyle='#6f562d';c.font=`${Math.round(h*.045)}px system-ui`;
 c.fillText('Von der Erde aus gesehen · richtige Reihenfolge am Regal',w/2,h*.19);
 const labels=['Neumond','Zun. Sichel','1. Viertel','Zun. Mond','Vollmond','Abn. Mond','Letztes Viertel','Abn. Sichel'];
 const phase = (x,y,r,i)=>{
  c.save();c.translate(x,y);
  c.fillStyle='#1f2531';c.beginPath();c.arc(0,0,r,0,TAU);c.fill();
  c.fillStyle='#f4eee0';
  if(i===4){c.beginPath();c.arc(0,0,r,0,TAU);c.fill();}
  else if(i===2){c.beginPath();c.arc(0,0,r,-PI/2,PI/2);c.fill();}
  else if(i===6){c.beginPath();c.arc(0,0,r,PI/2,3*PI/2);c.fill();}
  else if(i!==0){
   const waxing=i<4, radiusX=(i===1||i===7)?r*.28:r*.72, shift=(i===1||i===3?1:-1)*(i===1||i===7?r*.30:r*.09);
   c.beginPath();c.ellipse(shift,0,radiusX,r,0,0,TAU);c.fill();
   if(waxing){c.beginPath();c.arc(0,0,r,-PI/2,PI/2);c.fill();}
   else {c.beginPath();c.arc(0,0,r,PI/2,3*PI/2);c.fill();}
  }
  c.strokeStyle='#6d6b66';c.lineWidth=3;c.beginPath();c.arc(0,0,r,0,TAU);c.stroke();
  c.restore();
 };
 for(let i=0;i<8;i++){
  const x=w*.10+i*w*.10,y=h*.49,r=h*.11;
  phase(x,y,r,i);
  c.fillStyle='#3f2e17';c.font=`bold ${Math.round(h*.032)}px system-ui`;c.fillText(String(i+1),x,y-r-18);
  c.font=`${Math.round(h*.03)}px system-ui`;c.fillText(labels[i],x,h*.79,w*.11);
 }
 c.fillStyle='#5d4928';c.font=`${Math.round(h*.03)}px system-ui`;
 c.fillText('Tipp: zunehmende Phasen rechts hell, abnehmende Phasen links hell.',w/2,h*.92);
}
// Glatte Sternoberfläche ohne Textur. Der Halo ist rein optisch und
// beeinflusst weder die Lichtquelle noch Schatten oder Interaktionen.
function createSun(radius){
 const sun=sphere(radius,new THREE.MeshBasicMaterial({color:0xfff4b8,toneMapped:false}));
 sun.castShadow=sun.receiveShadow=false;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const c=canvas.getContext('2d'),g=c.createRadialGradient(128,128,0,128,128,128);
 g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(.60,'rgba(255,255,255,0)');
 g.addColorStop(.66,'rgba(255,255,255,0.25)');g.addColorStop(.76,'rgba(255,255,255,0.13)');g.addColorStop(1,'rgba(255,255,255,0)');
 c.fillStyle=g;c.fillRect(0,0,256,256);
 const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;
 const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:tex,color:0xffe066,transparent:true,depthWrite:false,toneMapped:false}));
 halo.scale.set(radius*3.05,radius*3.05,1);halo.raycast=()=>{};halo.castShadow=halo.receiveShadow=false;
 sun.add(halo);
 return {sun,halo};
}
// Direkte 3D-Strahlengeometrie: sichtbarer Anteil der Sonnenscheibe.
// Die Winkelradien werden als Kreisscheiben angenähert. Die Grenzen von
// Kern- und Halbschatten folgen exakt aus den Tangenten der Kugeln.
export function diskVisibility(r,s,d){
 if(d>=r+s)return 1;
 if(d<=Math.abs(r-s))return s>=r?0:1-(s*s)/(r*r);
 const clamp=x=>Math.max(-1,Math.min(1,x));
 const a=Math.acos(clamp((d*d+r*r-s*s)/(2*d*r)));
 const b=Math.acos(clamp((d*d+s*s-r*r)/(2*d*s)));
 const area=r*r*a+s*s*b-.5*Math.sqrt(Math.max(0,(-d+r+s)*(d+r-s)*(d-r+s)*(d+r+s)));
 return Math.max(0,Math.min(1,1-area/(PI*r*r)));
}
export function solarVisibility(point,sun,sunRadius,blocker,blockerRadius){
 const u=sun.clone().sub(point),v=blocker.clone().sub(point),du=u.length(),dv=v.length();
 if(dv>=du||dv<=blockerRadius)return 1;
 const d=Math.acos(Math.max(-1,Math.min(1,u.dot(v)/(du*dv))));
 return diskVisibility(Math.asin(Math.min(1,sunRadius/du)),Math.asin(Math.min(1,blockerRadius/dv)),d);
}
// Standardmaterial bleibt erhalten (Texturen, Bumpmap, Alpha, Schattenflag).
// Hauptmodell: normale Three.js-Punktlichtschatten, verstärkter Terminator.
// Tischmodell: analytischer Sichtanteil der ausgedehnten Sonne pro Fragment.
// Dadurch beleuchtet die Hauptsonne die kleinen Planeten nicht zusätzlich.
function astronomyMaterial(map,{sun,blocker=null,sunRadius=0,blockerRadius=0,finite=false,physicalSurface=false,earth=false,bumpMap=null,bumpScale=0,alphaMap=null,transparent=false,opacity=1}={}){
 const mat=M(0xffffff,{map,bumpMap,bumpScale,alphaMap,transparent,opacity,depthWrite:!transparent,roughness:.95,emissive:0x000000,emissiveIntensity:0});
 const u={astroSun:{value:sun},astroBlocker:{value:blocker||V()},astroSunRadius:{value:sunRadius},astroBlockerRadius:{value:blockerRadius},astroLamp:{value:1},astroAmbient:{value:.018},astroEarth:{value:earth?1:0}};
 mat.userData.astroUniforms=u;
 mat.customProgramCacheKey=()=>physicalSurface?'astro573-physicalSurface':`astro518-${finite?'finite':'point'}`;
 mat.onBeforeCompile=shader=>{
  Object.assign(shader.uniforms,u);
  shader.vertexShader='varying vec3 astroWorldPosition; varying vec3 astroWorldNormal;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
   astroWorldPosition=(modelMatrix*vec4(transformed,1.0)).xyz;
   astroWorldNormal=normalize(mat3(modelMatrix)*position);`);
  shader.fragmentShader=`varying vec3 astroWorldPosition; varying vec3 astroWorldNormal;
   uniform vec3 astroSun,astroBlocker;
   uniform float astroSunRadius,astroBlockerRadius,astroLamp,astroAmbient,astroEarth;
   float astroDisk(float r,float s,float d){
    if(d>=r+s)return 1.0;
    if(d<=abs(r-s))return s>=r?0.0:1.0-s*s/(r*r);
    float a=acos(clamp((d*d+r*r-s*s)/(2.0*d*r),-1.0,1.0));
    float b=acos(clamp((d*d+s*s-r*r)/(2.0*d*s),-1.0,1.0));
    float area=r*r*a+s*s*b-0.5*sqrt(max(0.0,(-d+r+s)*(d+r-s)*(d-r+s)*(d+r+s)));
    return clamp(1.0-area/(3.14159265359*r*r),0.0,1.0);
   }
   float astroVisible(vec3 p){
    vec3 a=astroSun-p,b=astroBlocker-p;
    float da=length(a),db=length(b);
    if(astroBlockerRadius<=0.0||db>=da||db<=astroBlockerRadius)return 1.0;
    float d=${physicalSurface?'atan(length(cross(a/da,b/db)),clamp(dot(a/da,b/db),-1.0,1.0))':'acos(clamp(dot(a,b)/(da*db),-1.0,1.0))'};
    float s=asin(clamp(astroBlockerRadius/db,0.0,1.0));
    if(astroSunRadius<=0.0)return d<s?0.0:1.0;
    return astroDisk(asin(clamp(astroSunRadius/da,0.0,1.0)),s,d);
   }
  `+shader.fragmentShader;
  const body=finite?`
   // Im vergrösserten Tischmodell ist der physikalische Beobachtungspunkt
   // der Einheitsradius der Erde bzw. des Mondes, nicht der Tischmeter.
   vec3 astroPoint=${physicalSurface?'normalize(astroWorldNormal)':'astroWorldPosition'};
   vec3 astroDir=normalize(astroSun-astroPoint);
   float astroN=dot(normalize(astroWorldNormal),astroDir);
   float vis=astroVisible(astroPoint);
   float angular=asin(clamp(astroSunRadius/length(astroSun-astroPoint),0.0,1.0));
   float lambert=max(astroN,0.0);
   // Sanfter Übergang an der Tag-Nacht-Grenze einer ausgedehnten Lichtquelle.
   float edge=max(0.0,angular-abs(astroN));
   lambert+=edge*edge/(4.0*max(angular,0.0001));
   float bump=max(dot(normal,normalize((viewMatrix*vec4(astroDir,0.0)).xyz)),0.0);
   lambert=mix(lambert,bump,0.20*smoothstep(0.05,0.25,astroN));
   float twilight=astroEarth*0.07*(1.0-smoothstep(0.0,0.14,abs(astroN)))*vis;
   outgoingLight=diffuseColor.rgb*(astroAmbient+astroLamp*(1.6*lambert*vis+twilight*vec3(0.75,0.37,0.12)))
     +astroLamp*totalEmissiveRadiance*(1.0-vis)*smoothstep(-0.1,0.35,astroN);
  `:`
   vec3 astroDir=normalize(astroSun-astroWorldPosition);
   float astroN=dot(normalize(astroWorldNormal),astroDir);
   outgoingLight*=mix(0.035,1.0,smoothstep(-0.035,0.10,astroN));
   outgoingLight*=mix(0.12,1.0,astroVisible(astroWorldPosition));
   float twilight=astroEarth*0.055*(1.0-smoothstep(0.0,0.13,abs(astroN)))*astroVisible(astroWorldPosition);
   outgoingLight+=diffuseColor.rgb*vec3(0.85,0.38,0.15)*twilight;
  `;
  shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',body+'\n#include <opaque_fragment>');
 };
 return mat;
}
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
 const earth=canvasTexture(2048,1024,paintSurface('earth')),clouds=canvasTexture(2048,1024,paintSurface('clouds'),true),moon=canvasTexture(2048,1024,paintSurface('moon')),moonBoard=canvasTexture(1600,900,paintMoonBoard);
 const bump=new THREE.CanvasTexture(moon.canvas);bump.colorSpace=THREE.NoColorSpace;bump.anisotropy=aniso;
 loadInto([MEDIA.earth,'./assets/level3-earth.jpg'],earth);loadInto([MEDIA.clouds,'./assets/level3-clouds.png'],clouds,{mask:true});loadInto([MEDIA.moon,'./assets/level3-moon.jpg'],moon,{onReady:()=>bump.needsUpdate=true});loadInto([MEDIA.moonBoard],moonBoard);
 return {sky:sky.texture,earth:earth.texture,clouds:clouds.texture,moon:moon.texture,bump,moonBoard:moonBoard.texture};
}
function buildDome(engine,sky){
 // Panoramakugel hinter allen Raumelementen; kein Schatten, kein Collider.
 const half=PLANETARIUM_HALF, width=2*half, radius=14.4, wall=half-.05;
 const dome=new THREE.Mesh(new THREE.SphereGeometry(radius,64,48),new THREE.MeshBasicMaterial({map:sky,side:THREE.BackSide,toneMapped:false,depthWrite:false}));dome.position.y=.05;dome.renderOrder=-100;dome.castShadow=dome.receiveShadow=false;dome.raycast=()=>{};engine.add(dome,{solid:false});
 const floor=box(width,.20,width,createFloorMaterial('planetarium'),0,-.1,0);floor.castShadow=false;floor.receiveShadow=true;engine.add(floor,{solid:false});
 const brass=M(0x4a4540,{metalness:.35,roughness:.65,emissive:0x302718,emissiveIntensity:.18});
 const wood=createMuseumWallMaterial(width,1);
 const add=(o)=>{o.castShadow=false;engine.add(o,{solid:false});};
 // Sichtbare, niedrige Brüstung markiert dieselbe Grenze wie die Spielerkollision.
 for(const x of [-wall,wall]){add(box(.14,1.0,width,wood,x,.5,0));add(box(.18,.055,width,brass,x,1.025,0));}
 add(box(width,1.0,.14,wood,0,.5,wall));add(box(width,.055,.18,brass,0,1.025,wall));
 for(const sign of [-1,1]){const w=half-1.55,x=sign*(1.55+w/2);add(box(w,1,.14,wood,x,.5,-wall));add(box(w,.055,.18,brass,x,1.025,-wall));}
 // Dezent bronzefarbene Gewölberippen über der Panoramakuppel.
 for(let i=0;i<12;i++){const a=i*TAU/12,pts=Array.from({length:49},(_,j)=>{const t=j*PI/2/48;return V((radius-.08)*Math.cos(t)*Math.cos(a),(radius-.08)*Math.sin(t),(radius-.08)*Math.cos(t)*Math.sin(a));});engine.add(line(pts,0x6a6056,.25),{solid:false});}
 for(const x of [-half+.15,half-.15])for(const z of [-half+.15,half-.15])add(box(.17,3.85,.17,brass,x,1.925,z));
 return dome;
}
// Physische Lernstationen: Schilder und Modelle werden wirklich getragen und
// an im Raum befindlichen Halterungen befestigt. Keine virtuelle Zuordnungsliste.
const MONTHS=['Januar','Februar','März','April','Mai','Juni','Juli','August','September','Oktober','November','Dezember'];
const MONTH_AT=(i)=>(i+11)%12; // +X: Dezember; weiter gegen den Uhrzeigersinn (Nordansicht).
function multiPanel(w,h,initial){return makePanel(w,h,(c,W,H,lines=initial,bg='#142b39',fg='#effbff')=>{
 c.fillStyle=bg;c.fillRect(0,0,W,H);c.textAlign='center';c.textBaseline='middle';c.fillStyle=fg;
 const size=lines.length===1&&/^\d$/.test(lines[0])?H*.80:Math.min(85,H/(lines.length*1.45));c.font=`bold ${size}px system-ui`;
 lines.forEach((t,i)=>c.fillText(t,W/2,(i+.5)*H/lines.length,W*.93));
});}
function worldAt(g,x,y,z){return g.localToWorld(V(x,y,z));}
function poseQuaternion(yaw,pitch=0){return new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch,yaw,0,'YXZ'));}
function installResearchPuzzle(engine,earthMap,moonBoardTexture){
 const digits=Array.from({length:4},()=>String(Math.floor(Math.random()*10))),done=Array(4).fill(false);
 const sockets=[],pieces=[],animations=new Map(),postLights=[],seasonSlots=[],moonSlots=[],pieceByObject=new WeakMap();
 let calendarDone=false,moonDone=false;
 const metal=M(0x415561,{metalness:.5,emissive:0x192a34,emissiveIntensity:.35});
 const backing=M(0x182e3b,{emissive:0x142a36,emissiveIntensity:.45});
 // Flacher Wandmonitor an der Ostwand gleich neben dem Nord-Steuerfeld. Kein Bodenmöbel.
 const desk=orientGroup(V(5.29+WALL_SHIFT,2.17,-3.85),-PI/2);
 desk.add(box(2.52,2.00,.10,backing,0,-.32,-.11),box(2.42,1.22,.12,metal));
 const monitor=multiPanel(2.30,1.10,[
  '1. Jahreszeiten und Monate am Boden zuordnen.',
  '2. Mondphasen am Wand-Tablar ordnen.',
  '3. Die vier Stationen lösen und den 4-stelligen',
  'Code am Tür-Keypad eingeben.'
 ]);
 attachText(desk,monitor,0,0,.067);
 engine.add(desk,{solid:false});
 const lockedHint=()=>calendarDone?'':LOCKED_STATION;
 function makeSocket(kind,id,mesh,position,quaternion,indicator){const s={kind,id,mesh,position,quaternion,indicator,piece:null};mesh.userData.mountSocket=s;sockets.push(s);return s;}
 function aimedSocket(obj){
  engine.setRay();
  for(const h of engine.ray.intersectObjects(engine.scene.children,true)){
   if(!h.object.isMesh||engine.related(h.object,obj))continue;
   let visible=true;for(let n=h.object;n;n=n.parent)if(!n.visible){visible=false;break;}if(!visible)continue;
   let s=null;for(let n=h.object;n&&!s;n=n.parent)s=n.userData.mountSocket||pieceByObject.get(n)?.socket;
   if(!s)return null;
   return h.distance<=engine.interactionReach&&engine.withinReach(obj)&&s.position.distanceTo(engine.camera.position)<=engine.interactionReach+.001?s:null;
  }return null;
 }
 function mount(p,s,arc=0){p.socket=s;s.piece=p;animations.set(p,{elapsed:0,arc,position:p.g.position.clone(),quaternion:p.g.quaternion.clone()});}
 function registerPiece(g,kind,id){const p={g,kind,id,socket:null,origin:null,locked:false};pieces.push(p);pieceByObject.set(g,p);
  engine.register(g,{draggable:true,solid:true,rotatable:false,surface:'both',lift:.12,interactive:kind==='moon',lockedHint:kind==='moon'?lockedHint:null,
   isMounted:()=>!!p.socket,
   onGrab(){if(p.locked||animations.has(p))return false;p.origin=p.socket;if(p.socket){p.socket.piece=null;p.socket=null;}return true;},
   onCarryLost(){if(kind==='moon'&&p.origin&&!p.origin.piece){mount(p,p.origin);p.origin=null;return true;}return false;},
   onHeldPlace(){const s=aimedSocket(g);if(!s)return null;
    if(s.kind!==kind||p.locked||(kind==='moon'&&!calendarDone))return false;
    if(s.piece){
     if(kind!=='moon'||!p.origin||p.origin.piece||animations.has(s.piece)||s.piece.locked)return false;
     const other=s.piece;mount(other,p.origin,.26);
    }
    mount(p,s);p.origin=null;
    if(kind==='moon')boardTitle.refresh(['STATION 1 · MONDPHASEN']);
    return true;}
  });return p;
 }
 function lockGroup(list){for(const s of list){s.piece.locked=true;engine.objects.get(s.piece.g).draggable=false;if(s.indicator){s.indicator.color.setHex(0x31c989);s.indicator.emissive.setHex(0x32de96);s.indicator.emissiveIntensity=1.25;}}}
 function update(dt){
  for(const [p,a] of animations){a.elapsed+=dt;const t=Math.min(1,a.elapsed/.25),u=t*t*(3-2*t);p.g.position.lerpVectors(a.position,p.socket.position,u);p.g.position.y+=Math.sin(Math.PI*t)*a.arc;p.g.quaternion.slerpQuaternions(a.quaternion,p.socket.quaternion,u);if(t===1)animations.delete(p);}
  if(!calendarDone&&seasonSlots.every(s=>s.piece?.id===s.id&&!animations.has(s.piece))){calendarDone=true;lockGroup(seasonSlots);postLights.forEach(m=>{m.color.setHex(0x42c68c);m.emissive.setHex(0x36dd90);m.emissiveIntensity=1.3;});for(const p of pieces.filter(p=>p.kind==='moon'))engine.objects.get(p.g).draggable=true;engine.audio.play('confirm');}

 }
 // Flache, begehbare Kalenderfelder. Alle 12 Monatsmittelpunkte bei 4,50 m.
 // Jahreszeiten liegen direkt daneben, radial 27 cm weiter innen.
 for(let i=0;i<12;i++){
  const a=i*TAU/12,yaw=Math.atan2(-Math.cos(a),Math.sin(a)),main=i%3===0;
  function holder(kind,id,radius){
   const g=orientGroup(V(radius*Math.cos(a),0,-radius*Math.sin(a)),yaw);
   const ind=M(0x527883,{emissive:0x294c58,emissiveIntensity:.45});
   const pad=box(.54,.005,.205,ind,0,.0025,0);pad.castShadow=false;g.add(pad);
   const p=textPanel(.46,.15,kind==='month'?'MONAT':'JAHRESZEIT',kind==='month'?'#233e4b':'#765529','#e5f4f4');
   p.mesh.rotation.x=-PI/2;p.mesh.position.y=.0051;g.add(p.mesh);
   g.updateMatrixWorld(true);
   const s=makeSocket(kind,id,p.mesh,worldAt(g,0,.013,0),poseQuaternion(yaw,-PI/2),ind);
   // Der gesamte Rand ist anklickbar, nicht nur die Schrift.
   pad.userData.mountSocket=s;seasonSlots.push(s);engine.add(g,{solid:false});
  }
  holder('month',MONTH_AT(i),4.50);
  if(main)holder('season',i/3,4.23);
  // Pfeile bleiben flach und ausserhalb der Erdbahn, ohne ein Feld zu verdecken.
  const tangent=V(-Math.sin(a),0,-Math.cos(a));
  const arrow=new THREE.ArrowHelper(tangent,V(3.97*Math.cos(a),.012,-3.97*Math.sin(a)),.22,0x7bced0,.07,.05);engine.add(arrow,{solid:false});
 }
 // Ablagetisch: 16 eigenständige Schilder, zufällig gemischt.
 const storage=table(engine,-3.65,-4.65-WALL_SHIFT,0);storage.updateMatrixWorld(true);
 const signList=shuffle([...MONTHS.map((label,id)=>({kind:'month',id,label})),...seasonNames.map((label,id)=>({kind:'season',id,label}))]);
 signList.forEach(({kind,id,label},i)=>{const g=new THREE.Group();g.name=label;g.position.copy(worldAt(storage,-.78+(i%4)*.52,TABLE.y+.007,-.30+Math.floor(i/4)*.20));g.quaternion.copy(poseQuaternion(0,-PI/2));g.add(box(.46,.15,.014,M(kind==='month'?0x425d73:seasonColors[id])));const face=kind==='month'?textPanel(.45,.145,label,'#23485e','#ffffff'):textPanel(.45,.145,label,seasonColors[id],'#18252c');attachText(g,face,0,0,.0075);registerPiece(g,kind,id);});
 // Wandtablar: Oberkante exakt 1,70 m, frontal zur Raumseite (-Z).
 const moonTable=table(engine,3.65,4.65+WALL_SHIFT,PI);
 const board=new THREE.Mesh(new THREE.PlaneGeometry(1.18,.74),new THREE.MeshStandardMaterial({map:moonBoardTexture,roughness:.92}));board.rotation.x=-PI/2;board.position.set(-.34,TABLE.y+.012,-.06);board.castShadow=false;board.receiveShadow=true;moonTable.add(board);
 const shelf=orientGroup(V(3.65,1.70,5.12+WALL_SHIFT),PI);
 const shelfMat=M(0x42616c,{emissive:0x25414a,emissiveIntensity:.35});
 shelf.add(box(2.50,.055,.36,shelfMat,0,-.0275,0),box(2.50,1.55,.10,backing,0,.025,-.28),box(2.50,.64,.045,backing,0,.24,-.18));
 for(const x of [-1.05,1.05])shelf.add(box(.045,.23,.22,metal,x,-.14,-.06));
 const boardTitle=attachText(shelf,multiPanel(2.38,.23,['STATION 1 · MONDPHASEN']),0,.43,-.148);
 shelf.updateMatrixWorld(true);
 for(let i=0;i<8;i++){
  const x=-1.085+i*.31,material=M(0x54828b,{emissive:0x35606b,emissiveIntensity:.7});
  // Nummer auf der Vorderkante, auch mit besetztem Stellplatz erreichbar.
  const pad=box(.245,.013,.24,material,x,.0065,0);pad.castShadow=false;shelf.add(pad);
  const n=attachText(shelf,textPanel(.24,.055,String(i+1)),x,-.027,.184);
  shelf.updateMatrixWorld(true);
  const s=makeSocket('moon',i,pad,worldAt(shelf,x,.013,0),poseQuaternion(PI),material);n.mesh.userData.mountSocket=s;moonSlots.push(s);
 }
 engine.register(shelf,{solid:false,interactive:true,lockedHint});
 // Nie zufällig mit einer bereits richtigen Reihenfolge beginnen.
 let order=shuffle(Array.from({length:8},(_,i)=>i));if(order.every((id,i)=>id===i))[order[0],order[1]]=[order[1],order[0]];
 order.forEach((id,j)=>{
  const slot=moonSlots[j],g=orientGroup(slot.position,PI);g.name='Mondmodell';
  g.add(box(.20,.020,.20,metal,0,.010,0));
  // Lokale Vorderseite +Z zum Betrachter. Zunehmend rechts, abnehmend links.
  const theta=id*TAU/8,viewTilt=5.5*RAD;
  const lit=V(Math.sin(theta),Math.cos(theta)*Math.sin(viewTilt),-Math.cos(theta)*Math.cos(viewTilt));
  const globe=new THREE.Group();globe.position.y=.105;globe.quaternion.setFromUnitVectors(Y,lit);
  for(const [start,color] of [[0,0xf4eee0],[PI/2,0x202731]]){
   const half=new THREE.Mesh(new THREE.SphereGeometry(.085,48,32,0,TAU,start,PI/2),new THREE.MeshBasicMaterial({color,toneMapped:false}));half.castShadow=false;globe.add(half);
  }g.add(globe);
  const p=registerPiece(g,'moon',id);p.socket=slot;slot.piece=p;engine.objects.get(g).draggable=false;
 });
 const checkMoon=button(engine,worldAt(shelf,0,.70,-.11),PI,'Mondphasen prüfen',()=>{
  if(!calendarDone)return;
  if(moonDone)return;
  if(animations.size||engine.held)return;
  if(!moonSlots.every(s=>s.piece?.id===s.id)){
   boardTitle.refresh(['REIHENFOLGE NOCH NICHT RICHTIG']);engine.audio.play('error');return;
  }
  moonDone=true;done[0]=true;lockGroup(moonSlots);shelfMat.color.setHex(0x31c989);shelfMat.emissive.setHex(0x32de96);shelfMat.emissiveIntensity=1.1;
  boardTitle.refresh([digits[0]],'#103c2b','#b8ffda');engine.audio.play('confirm');
 },{w:1.40,h:.23});
 engine.objects.get(checkMoon.g).lockedHint=lockedHint;
 // Drei Transferstationen, freigegeben nach dem Kalenderauftrag.
 const stations=[{x:4.65+WALL_SHIFT,z:-2.9,yaw:-PI/2},{x:-4.65-WALL_SHIFT,z:2.7,yaw:PI/2},{x:-3.65,z:4.65+WALL_SHIFT,yaw:PI}];
 stations.forEach(({x,z,yaw},i)=>{table(engine,x,z,yaw);const g=orientGroup(V(x,1.14,z),yaw),led=M(0x657481,{emissive:0x36505c,emissiveIntensity:.5});g.add(box(1.13,.64,.17,metal),box(.08,.06,.025,led,.49,.25,.10));const face=attachText(g,multiPanel(1.06,.58,[`STATION ${i+2}`,quiz[i].short]),0,0,.091);const q=quiz[i];let completed=false;
  engine.register(g,{interactive:true,lockedHint,onClick(){if(!calendarDone)return;engine.requestQuiz({title:q.title,description:q.description,items:q.items.map(item=>({...item,options:shuffle(item.options)})),source:g,completed:completed?{ok:true,station:i+2,digit:digits[i+1],message:'Diese Station ist bereits gelöst.'}:null,check:answers=>{const result=checkQuiz(i,answers);if(result.ok){completed=true;done[i+1]=true;led.color.setHex(0x39c98b);led.emissive.setHex(0x40db9a);face.refresh([digits[i+1]],'#12382b','#b7ffdb');return {...result,station:i+2,digit:digits[i+1]};}return result;}});}});
  const off=V(.83,0,-.08).applyAxisAngle(Y,yaw);addDecor(engine,x+off.x,z+off.z,yaw,earthMap,i);
 });
 return {update,calendarDone:()=>calendarDone,verify(value){return calendarDone&&verifyStationCode(digits,done,value);}};
}

// FINSTERNIS-LABORSTATION: anschauliches Modell (die Grössen und Distanzen
// der Kugeln sind bewusst nicht im astronomischen Massstab dargestellt).
// Derselbe Zeitfaktor für die Rotation und die beiden Umlaufbahnen.
export const ECLIPSE_TABLE=Object.freeze({
 sunRadius:.14,earthRadius:.12,moonRadius:.04,orbit:.80,distance:3.57,
 height:1.20,duration:24,spanHours:8,year:365.25636,earthSpin:86164.09054/86400,moonMonth:27.3217,
 // Reale Parameter (km), unabhängig von den bewusst vergrösserten Kugeln.
 // Die Beispiel-Finsternis liegt am Knoten und in Erdnähe, damit auch
 // ein echter Kernschatten die Erde erreicht. Kein bestimmtes Kalenderdatum.
 sunKm:695700,earthKm:6371,moonKm:1737.4,auKm:149597870.7,
 moonSemiMajorKm:384400,moonEccentricity:.0549,moonInclination:5.145*RAD,
 tableWidth:4.90,tableDepth:2.45,tableX:-5.51,tableZ:-3.00,sunX:-2.05
});
function eclipseOrbitUnit(P,b){
 return V(Math.cos(b),Math.sin(b)*Math.sin(P.moonInclination),-Math.sin(b)*Math.cos(P.moonInclination));
}
export function eclipseTablePose(P,elapsed,mode,origin){
 // Eine gemeinsame Uhr: 24 reale Sekunden zeigen acht astronomische
 // Stunden (-4 h bis +4 h um die zentrale Konjunktion/Opposition).
 const days=(Math.max(0,Math.min(P.duration,elapsed))/P.duration-.5)*P.spanHours/24;
 const a=TAU*days/P.year,mean=TAU*days/P.moonMonth;
 // Keplerbahn: gleichförmige mittlere Anomalie, schnellere Bewegung in
 // Erdnähe. Die Mondrotation ist an die mittlere Umlaufzeit gebunden.
 let eccentric=mean;
 for(let i=0;i<6;i++)eccentric-=(eccentric-P.moonEccentricity*Math.sin(eccentric)-mean)/(1-P.moonEccentricity*Math.cos(eccentric));
 const anomaly=2*Math.atan2(Math.sqrt(1+P.moonEccentricity)*Math.sin(eccentric/2),Math.sqrt(1-P.moonEccentricity)*Math.cos(eccentric/2));
 const moonDistance=P.moonSemiMajorKm*(1-P.moonEccentricity*Math.cos(eccentric));
 const base=mode==='solar'?PI:0,b=base+anomaly;
 const direction=eclipseOrbitUnit(P,b);
 const earth=origin.clone().add(V(-2*P.distance*Math.sin(a/2)**2,0,-P.distance*Math.sin(a)));
 const moon=earth.clone().addScaledVector(direction,P.orbit);
 const physicalEarth=V(P.auKm*Math.cos(a),0,-P.auKm*Math.sin(a));
 const physicalMoon=physicalEarth.clone().addScaledVector(direction,moonDistance);
 const moonFacing=eclipseOrbitUnit(P,base+mean).negate();
 return {earth,moon,physicalEarth,physicalMoon,days,a,mean,anomaly,moonDistance,moonFacing,earthSpin:TAU*days/P.earthSpin,moonSpin:base+mean-PI/2};
}
// Schnitt der realen Halbschattenkegelfläche mit der Empfängerkugel.
// Gilt global: die Sonnenfinsternis dauert auf der ganzen Erde Stunden,
// an einem einzelnen Ort ist die Totalität dagegen nur minutenlang.
export function eclipseTableContact(P,pose,mode){
 const blocker=mode==='solar'?pose.physicalMoon:pose.physicalEarth;
 const receiver=mode==='solar'?pose.physicalEarth:pose.physicalMoon;
 const rb=mode==='solar'?P.moonKm:P.earthKm,rr=mode==='solar'?P.earthKm:P.moonKm;
 const d=blocker.length(),axis=blocker.clone().divideScalar(d);
 const t=receiver.dot(axis);
 if(t<=d)return false;
 const rho=receiver.clone().addScaledVector(axis,-t).length();
 const k=(P.sunKm+rb)/d;
 return rho*Math.sqrt(1-k*k)-(k*t-P.sunKm)<=rr;
}
// Gemeinsame Kugeltangenten. Bei perspektivischer Ansicht wird zusätzlich
// die Tangentialebene durch das Kameraauge bestimmt. Alle Koordinaten lokal.
export function tangentRay(sun,rs,blocker,rb,transverse,side,inner=false,cameraPos=null){
 const axis=blocker.clone().sub(sun),distance=axis.length();
 if(distance<=1e-9)return null;
 axis.divideScalar(distance);
 const k=(rs-(inner?-rb:rb))/distance;
 if(Math.abs(k)>=1)return null;
 const perpDir=transverse.clone().addScaledVector(axis,-transverse.dot(axis)).normalize();
 if(perpDir.lengthSq()<1e-12)return null;
 const normal=axis.clone().multiplyScalar(k);
 let beta=0,gamma=Math.sqrt(1-k*k);
 if(cameraPos){
  const eye=cameraPos.clone().sub(sun),along=eye.dot(axis);
  const lateral=eye.clone().addScaledVector(axis,-along),h=lateral.length();
  if(h>1e-8){
   const candidate=(rs-k*along)/h,rest=1-k*k-candidate*candidate;
   // Bei überlappenden/verdeckten Silhouetten existieren nicht immer vier
   // sichtbare Bildtangenten. Dann bleiben die physikalischen Randstrahlen
   // in der zur Blickrichtung passenden Schnittebene erhalten.
   if(rest>=0){beta=candidate;gamma=Math.sqrt(rest);normal.addScaledVector(lateral.divideScalar(h),beta);}
  }
 }
 normal.addScaledVector(perpDir,side*gamma);
 const from=sun.clone().addScaledVector(normal,rs),touch=blocker.clone().addScaledVector(normal,inner?-rb:rb);
 return {from,touch,direction:touch.clone().sub(from).normalize()};
}
// Ausschliesslich fuer den Finsternis-Tisch: flache, nach oben lesbare Taster.
function eclipseTableButton(engine,root,x,label,action){
 const g=new THREE.Group();g.position.set(x,TABLE.y,ECLIPSE_TABLE.tableDepth/2-.12);g.name=label;root.add(g);
 const body=M(0x334d57,{emissive:0x153c45,emissiveIntensity:.25});
 body.userData.planetariumControl=true;body.userData.eclipseTableControl=true;
 const base=box(.43,.018,.145,body,0,.009,0);base.castShadow=false;g.add(base);
 const face=textPanel(.408,.128,label,'#193d49','#bbf3ef');
 face.mesh.rotation.x=-PI/2;face.mesh.position.y=.019;
 face.mesh.material.emissiveIntensity=.25;face.mesh.material.userData.eclipseTableControl=true;g.add(face.mesh);
 engine.register(g,{interactive:true,solid:false,onClick:action});return {g,face,body};
}
function installEclipseStation(engine,maps){
 const P=ECLIPSE_TABLE, yaw=PI/2, x=P.tableX,z=P.tableZ;
 // Freistehend, mit durchgehendem Gehweg an allen vier Tischseiten.
 table(engine,x,z,yaw,P.tableWidth,P.tableDepth);
 const root=orientGroup(V(x,0,z),yaw);engine.add(root,{solid:false});
 const marker=V(P.sunX,P.height,0),origin=V(marker.x+P.distance,P.height,0);
 const S=marker.clone(),E=origin.clone(),Q=V();
 const worldMoon=V();
 // Richtungen im Weltsystem, Entfernungen in Einheiten des realen
 // Empfängerradius. Keine grossen absoluten Koordinaten im GPU-Shader.
 const earthSun=V(),earthBlocker=V(),moonSun=V(),moonBlocker=V();
 const frame=M(0x34424a,{metalness:.45}),bronze=M(0x70624a,{metalness:.35});
 function stand(at,r,width=.23,rodRadius=.016){
  const support=new THREE.Group();support.position.set(at.x,0,at.z);
  support.add(box(width,.035,width,frame,0,.8175,0));
  const rod=cylinder(rodRadius,at.y-r-.835,bronze);
  rod.position.y=(at.y-r+.835)/2;rod.castShadow=false;support.add(rod);
  root.add(support);return support;
 }
 stand(marker,P.sunRadius);const earthStand=stand(E,P.earthRadius,.23,.014);
 const {sun:smallSun,halo:smallHalo}=createSun(P.sunRadius);smallSun.position.copy(marker);root.add(smallSun);
 const lamp=new THREE.PointLight(0xffffff,0,5.3,1);lamp.visible=false;smallSun.material.color.setHex(0x544d39);smallHalo.visible=false;lamp.position.copy(marker);lamp.castShadow=false;lamp.shadow.mapSize.set(2048,2048);lamp.shadow.camera.near=.025;lamp.shadow.camera.far=5.3;lamp.shadow.camera.updateProjectionMatrix();lamp.shadow.bias=-.00008;root.add(lamp);
 const smallEarth=new THREE.Group(),tilt=new THREE.Group(),spin=new THREE.Group();smallEarth.position.copy(E);smallEarth.add(tilt);tilt.rotation.z=-MODEL.tilt;tilt.add(spin);root.add(smallEarth);
 const em=astronomyMaterial(maps.earth,{sun:earthSun,blocker:earthBlocker,sunRadius:P.sunKm/P.earthKm,blockerRadius:P.moonKm/P.earthKm,finite:true,physicalSurface:true,earth:true});
 const earthBall=sphere(P.earthRadius,em);earthBall.castShadow=earthBall.receiveShadow=true;spin.add(earthBall);
 const cm=astronomyMaterial(null,{sun:earthSun,blocker:earthBlocker,sunRadius:P.sunKm/P.earthKm,blockerRadius:P.moonKm/P.earthKm,finite:true,physicalSurface:true,earth:true,alphaMap:maps.clouds,transparent:true,opacity:.25});
 const cloudBall=sphere(P.earthRadius+.0015,cm);cloudBall.castShadow=false;cloudBall.receiveShadow=true;tilt.add(cloudBall);
 tilt.add(line([V(0,-P.earthRadius*1.35,0),V(0,P.earthRadius*1.35,0)],0x72c7c6,.9));
 const smallMoon=new THREE.Group();root.add(smallMoon);
 const mm=astronomyMaterial(maps.moon,{sun:moonSun,blocker:moonBlocker,sunRadius:P.sunKm/P.moonKm,blockerRadius:P.earthKm/P.moonKm,finite:true,physicalSurface:true,bumpMap:maps.bump,bumpScale:.001});
 mm.emissive.setHex(0x8b2500);
 const moonBall=moonSphere(P.moonRadius,mm);moonBall.castShadow=moonBall.receiveShadow=true;smallMoon.add(moonBall);
 // Der kleine Bogen der Erdbahn wird auf der Tischplatte gezeichnet;
 // Erdhalterung, Erdrotation und die Mondbahn bewegen sich gemeinsam.
 // Die bisherige längere Markierung zeigt den Verlauf der Umlaufbahn
 // zur Orientierung; der 8-h-Durchlauf nutzt nur einen kurzen Abschnitt.
 const earthArc=line(Array.from({length:97},(_,i)=>{
  const a=(i/96*2-1)*1.30*P.moonMonth/P.year;
  return V(origin.x-2*P.distance*Math.sin(a/2)**2,.805,-P.distance*Math.sin(a));
 }),0x72c7c6,.90);earthArc.raycast=()=>{};root.add(earthArc);
 const orbit=line(Array.from({length:129},(_,i)=>eclipseOrbitUnit(P,i*TAU/128).multiplyScalar(P.orbit)),0xb0c8cc,.78);
 orbit.raycast=()=>{};root.add(orbit);
 const rays=new THREE.Group();root.add(rays);
 const raySpecs=[];
 for(const inner of [false,true])for(const side of [-1,1]){
  const l=line([V(),V(),V()],inner?0xe9b66c:0x72dcd6,.92);l.frustumCulled=false;l.raycast=()=>{};rays.add(l);raySpecs.push({l,inner,side});
 }
 let mode='solar',running=false,elapsed=0,started=false,on=false,bright=true,lastStatus='',lastPose='',lastTimeLabel='',contact=false,pulseTime=0;
 // Bestehende Tafeln bleiben an der Westwand; der Bereich über der
 // freistehenden Mondbahn und der Gehweg hinter dem Tisch bleiben frei.
 const wallSignZ=-PLANETARIUM_HALF-x+.18;
 const signBack=M(0x253640,{metalness:.25,roughness:.75});
 root.add(box(3.14,.24,.027,signBack,0,1.74,wallSignZ-.019));
 for(const sx of [-1.36,1.36])root.add(box(.045,.75,.038,signBack,sx,1.31,wallSignZ-.027));
 const timePanel=attachText(root,multiPanel(3.10,.20,['FINSTERNIS · 24 s = 8 Stunden','Zeit massstäblich · Modellkörper nicht massstäblich']),0,1.74,wallSignZ);
 // Vier flache Bedienelemente kompakt in der Mitte der Vorderkante (1,80 m Interaktionsreichweite).
 const sunBtn=eclipseTableButton(engine,root,-.72,'Sonne schalten',()=>{
  on=!on;lamp.visible=on;lamp.intensity=on?1.5:0;
  smallSun.material.color.setHex(on?0xfff4b8:0x544d39);smallHalo.visible=on;sync();
 });
 const solarBtn=eclipseTableButton(engine,root,-.24,'Sonnenfinsternis',()=>choose('solar'));
 const lunarBtn=eclipseTableButton(engine,root,.24,'Mondfinsternis',()=>choose('lunar'));
 const runBtn=eclipseTableButton(engine,root,.72,'Durchlauf starten',()=>{
  if(running){running=false;}else{if(!started||elapsed>=P.duration){elapsed=0;started=true;}running=true;}sync();
 });
 // Ein rundes Info-Signet liegt neben der Tastergruppe auf dem Tisch.
 // Kein Quiz und keine Auswirkung auf die Lösung des Levels.
 const info=new THREE.Group();info.position.set(1.04,TABLE.y,P.tableDepth/2-.12);info.name='Information zum Finsternismodell';root.add(info);
 const infoBody=M(0x1566b8,{emissive:0x1566b8,emissiveIntensity:.35});info.userData.infoPulse=t=>{infoBody.emissiveIntensity=.42+.65*(.5+.5*Math.sin(t*3.4));};
 infoBody.userData.planetariumControl=true;infoBody.userData.eclipseTableControl=true;
 const infoBase=cylinder(.080,.020,infoBody);infoBase.position.y=.010;infoBase.castShadow=false;info.add(infoBase);
 const infoFace=makePanel(.148,.148,(c,W,H)=>{c.fillStyle='#174657';c.fillRect(0,0,W,H);c.fillStyle='#e5f8ff';c.font=`bold ${Math.round(H*.76)}px system-ui`;c.textAlign='center';c.textBaseline='middle';c.fillText('i',W*.5,H*.53);});
 infoFace.mesh.geometry.dispose();infoFace.mesh.geometry=new THREE.CircleGeometry(.074,64);
 infoFace.mesh.rotation.x=-PI/2;infoFace.mesh.position.y=.021;infoFace.mesh.material.userData.eclipseTableControl=true;info.add(infoFace.mesh);
 engine.register(info,{interactive:true,solid:false,hoverHint:'Warum ist das Modell nicht massstäblich?',onClick:()=>engine.canvas.dispatchEvent(new Event('eclipse-info'))});
 const seenEclipses=new Set();
 function choose(kind){mode=kind;running=false;elapsed=0;started=false;sync();}
 // Segment auf den experimentellen Tischbereich beschraenken (X/Z).
 function clipSegment(from,to){
  const delta=to.clone().sub(from);let lo=0,hi=1;
  for(const [axis,min,max] of [['x',-P.tableWidth/2+.025,P.tableWidth/2-.025],['z',-P.tableDepth/2+.025,P.tableDepth/2-.025]]){
   const d=delta[axis],v=from[axis];
   if(Math.abs(d)<1e-10){if(v<min||v>max)return null;continue;}
   const a=(min-v)/d,b=(max-v)/d;
   lo=Math.max(lo,Math.min(a,b));hi=Math.min(hi,Math.max(a,b));
   if(lo>hi)return null;
  }
  return [from.clone().addScaledVector(delta,lo),from.clone().addScaledVector(delta,hi)];
 }
 function drawRays(){
  const B=mode==='solar'?Q:E,rb=mode==='solar'?P.moonRadius:P.earthRadius;
  const forward=B.clone().sub(S).normalize();
  // Kameraposition in dasselbe lokale Bezugssystem wie Sonne und Hindernis.
  const cameraPos=root.worldToLocal(engine.camera.getWorldPosition(V()));
  const midpoint=S.clone().lerp(B,.5),viewDir=cameraPos.clone().sub(midpoint);
  const transverse=new THREE.Vector3().crossVectors(forward,viewDir);
  // Sonderfall: Blick genau entlang der Lichtachse.
  if(transverse.lengthSq()<1e-12){transverse.crossVectors(forward,Y);if(transverse.lengthSq()<1e-12)transverse.crossVectors(forward,V(1,0,0));}
  transverse.normalize();
  for(const {l,inner,side} of raySpecs){
   const t=tangentRay(S,P.sunRadius,B,rb,transverse,side,inner,cameraPos);if(!t){l.visible=false;continue;}l.visible=true;
   // Schattenbegrenzungen auf der realen Tischplatte abschneiden.
   let length=P.tableWidth;
   if(!inner&&P.sunRadius>rb){const apex=S.clone().addScaledVector(forward,S.distanceTo(B)*P.sunRadius/(P.sunRadius-rb));length=Math.min(length,apex.distanceTo(t.touch));}
   const end=t.touch.clone().addScaledVector(t.direction,Math.max(0,length));
   const segment=clipSegment(t.from,end);
   if(!segment){l.visible=false;continue;}
   const a=l.geometry.attributes.position;a.setXYZ(0,segment[0].x,segment[0].y,segment[0].z);a.setXYZ(1,segment[1].x,segment[1].y,segment[1].z);a.setXYZ(2,segment[1].x,segment[1].y,segment[1].z);a.needsUpdate=true;
  }
 }
 function sync(){
  const t=started?elapsed:P.duration/2,poseKey=mode+'|'+t;
  if(poseKey!==lastPose){
   lastPose=poseKey;const pose=eclipseTablePose(P,t,mode,origin);
   E.copy(pose.earth);Q.copy(pose.moon);
  smallEarth.position.copy(E);earthStand.position.set(E.x,0,E.z);
  smallMoon.position.copy(Q);
  worldMoon.copy(worldAt(root,Q.x,Q.y,Q.z));
  // Gebundene Eigenrotation mit mittlerer Umlaufgeschwindigkeit;
  // die Keplerbahn erzeugt die kleine natürliche optische Libration.
  smallMoon.up.copy(V(0,Math.cos(P.moonInclination),Math.sin(P.moonInclination)).applyAxisAngle(Y,yaw));
  smallMoon.lookAt(worldMoon.clone().add(pose.moonFacing.clone().applyAxisAngle(Y,yaw)));
  spin.rotation.y=pose.earthSpin;cloudBall.rotation.y=pose.earthSpin;
  orbit.position.copy(E);
  earthSun.copy(pose.physicalEarth).negate().divideScalar(P.earthKm).applyAxisAngle(Y,yaw);
  earthBlocker.copy(pose.physicalMoon).sub(pose.physicalEarth).divideScalar(P.earthKm).applyAxisAngle(Y,yaw);
  moonSun.copy(pose.physicalMoon).negate().divideScalar(P.moonKm).applyAxisAngle(Y,yaw);
  moonBlocker.copy(pose.physicalEarth).sub(pose.physicalMoon).divideScalar(P.moonKm).applyAxisAngle(Y,yaw);
  contact=eclipseTableContact(P,pose,mode);
  if(on&&started&&contact)seenEclipses.add(mode);
  }
  const blocked=1-solarVisibility(V(),moonSun,P.sunKm/P.moonKm,moonBlocker,P.earthKm/P.moonKm);
  // Rotes, durch die Erdatmosphäre gebrochenes Licht ist eine didaktische
  // Näherung; keine numerische Atmosphären-Simulation. Nur im Erdschatten.
  mm.emissiveIntensity=on?.45*THREE.MathUtils.smoothstep(blocked,.80,1):0;
  for(const material of [em,cm,mm]){const u=material.userData.astroUniforms;u.astroLamp.value=on?1:0;u.astroAmbient.value=bright?(on?.11:.17):.040;}
  // Die sichtbaren Tangenten demonstrieren die vergrösserten Körper
  // nur in der gewählten statischen Stellung. Im zeitgetreuen Durchlauf
  // (auch pausiert) zählt ausschliesslich die reale Schattenberechnung.
  rays.visible=on&&!started;if(rays.visible)drawRays();
  const minutes=Math.min(P.spanHours*60,Math.floor(t/P.duration*P.spanHours*60+1e-6));
  const hhmm=String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
  const timeLabel=started?`${hhmm} h / 08:00 h · ${contact?'FINSTERNIS':'KEINE FINSTERNIS'}`:'FINSTERNIS · 24 s = 8 Stunden';
  if(lastTimeLabel!==timeLabel){lastTimeLabel=timeLabel;timePanel.refresh([timeLabel,'Zeit massstäblich · Modellkörper nicht massstäblich']);}
  const key=mode+'|'+running+'|'+on+'|'+(elapsed>=P.duration);
  if(key!==lastStatus){
   lastStatus=key;
   for(const [btn,label,active] of [[sunBtn,'Sonne schalten',on],[solarBtn,'Sonnenfinsternis',mode==='solar'],[lunarBtn,'Mondfinsternis',mode==='lunar'],[runBtn,running?'Durchlauf pausieren':'Durchlauf starten',running]]){
    btn.face.refresh(label,active?'#453820':'#193d49',active?'#fff1bd':'#bbf3ef');
    btn.body.emissive.setHex(active?0x967740:0x256873);
   }
  }
  const pulse=.5+.5*Math.sin(pulseTime*2.4);
  for(const [btn,active] of [[sunBtn,on],[solarBtn,mode==='solar'],[lunarBtn,mode==='lunar'],[runBtn,running]]){
   btn.body.emissiveIntensity=active?.65:.12+.12*pulse;
   btn.face.mesh.material.emissiveIntensity=active?.85:.31+.17*pulse;
  }
 }
 sync();
 return {lamp,get solved(){return seenEclipses.has('solar')&&seenEclipses.has('lunar');},bodyRoots:[smallSun,smallEarth,smallMoon],setBright(value){bright=value;sync();},update(dt){pulseTime+=dt;if(running){elapsed=Math.min(P.duration,elapsed+dt);if(elapsed>=P.duration)running=false;}sync();},dispose(){lamp.dispose();}};
}

// Mitfahrmodus: nur das astronomische Modell bleibt sichtbar.
// Ganze Teilbäume ausblenden, damit auch animierte Einrichtungsobjekte
// (z.B. Video, Modellsonne und Randstrahlen am Tisch) unsichtbar bleiben.
function createRideVisibility(scene,keep,hide){
 const saved=new Map();
 const retained=new Set(keep),ancestors=new Set();
 for(const object of retained)for(let p=object.parent;p;p=p.parent)ancestors.add(p);
 function suppress(object){if(!saved.has(object))saved.set(object,object.visible);object.visible=false;}
 function visit(object){
  if(retained.has(object))return;
  if(ancestors.has(object)){for(const child of object.children)visit(child);}
  else suppress(object);
 }
 return {
  enter(){if(saved.size)return;for(const child of scene.children)visit(child);for(const object of hide)suppress(object);},
  leave(){for(const [object,visible] of saved)object.visible=visible;saved.clear();}
 };
}

export function buildLevel(engine){
 // Materialien gehören ausschliesslich zu dieser Level-Instanz.
 const terminatorMaterials = [];
 const previous={ambient:engine.ambientLight.intensity,main:engine.mainLight.intensity,fill:engine.fillLight.intensity,ceiling:engine.ceilingLightMaterial.emissiveIntensity};
 let alive=true,sunlight=null,roomDimmer=null,eclipseStation=null;
 engine.setPlanetariumMode(true,PLANETARIUM_HALF);engine.setMainTableVisible(false);engine.interactionReach=1.8;engine.camera.position.set(0,EYE,-3.9);engine.yaw=PI;engine.pitch=0;engine.applyView();
 engine.ambientLight.intensity=0;engine.mainLight.intensity=0;engine.fillLight.intensity=0;
 const ambient=new THREE.AmbientLight(0xffffff,.34);engine.add(ambient,{solid:false});
 // Früh registrieren, damit auch ein vorzeitig abgebrochener Aufbau sauber endet.
 engine.setCleanup(()=>{alive=false;roomDimmer?.restore();eclipseStation?.dispose();sunlight?.dispose();engine.wallMedia?.dispose();engine.ambientLight.intensity=previous.ambient;engine.mainLight.intensity=previous.main;engine.fillLight.intensity=previous.fill;engine.ceilingLightMaterial.emissiveIntensity=previous.ceiling;engine.setMainTableVisible(true);engine.setPlanetariumMode(false);});
 const skyNotice=put(engine,textPanel(2.85,.18,'STERNENHIMMEL · SCHEMATISCHER FALLBACK'),0,3.4,5.30+WALL_SHIFT,PI);
 const maps=createTextureSet(engine,()=>alive,()=>skyNotice.refresh('STERNENHIMMEL · LOKALE PANORAMAKARTE'));
 const earthMap=maps.earth;
 const dome=buildDome(engine,maps.sky);
 const center=V(0,MODEL.height,0),{sun}=createSun(MODEL.sunRadius);sun.position.copy(center);engine.add(sun,{solid:false});
 sunlight=new THREE.PointLight(0xffffff,4.0,0,.5);sunlight.position.copy(center);sunlight.castShadow=true;sunlight.shadow.mapSize.set(2048,2048);sunlight.shadow.camera.near=.5;sunlight.shadow.camera.far=10;sunlight.shadow.camera.updateProjectionMatrix();sunlight.shadow.bias=-.0005;sunlight.shadow.normalBias=0;engine.add(sunlight,{solid:false});
 const mainEarthPos=V(),mainMoonPos=V();
 const earth=new THREE.Group(),axis=new THREE.Group(),spin=new THREE.Group();earth.add(axis);axis.add(spin);axis.quaternion.setFromAxisAngle(V(0,0,1),-MODEL.tilt);const earthBall=sphere(MODEL.earthRadius,astronomyMaterial(earthMap,{sun:center,blocker:mainMoonPos,blockerRadius:MODEL.moonRadius,earth:true}));earthBall.castShadow=earthBall.receiveShadow=true;terminatorMaterials.push(earthBall.material);spin.add(earthBall);
 const clouds=sphere(MODEL.earthRadius+.003,astronomyMaterial(null,{sun:center,blocker:mainMoonPos,blockerRadius:MODEL.moonRadius,earth:true,alphaMap:maps.clouds,transparent:true,opacity:.35}));clouds.castShadow=false;clouds.receiveShadow=true;terminatorMaterials.push(clouds.material);axis.add(clouds);
 const pole=line([V(0,-.26,0),V(0,.26,0)],0x7fe6e0,1),eq=line(Array.from({length:129},(_,i)=>V((MODEL.earthRadius+.005)*Math.cos(i*TAU/128),0,(MODEL.earthRadius+.005)*Math.sin(i*TAU/128))),0xffdc81,.8);axis.add(pole,eq);const north=sphere(.011,new THREE.MeshBasicMaterial({color:0x63eee0}));north.position.y=.26;axis.add(north);engine.add(earth,{solid:false});
 const moon=new THREE.Group(),moonBall=moonSphere(MODEL.moonRadius,astronomyMaterial(maps.moon,{sun:center,blocker:mainEarthPos,blockerRadius:MODEL.earthRadius,bumpMap:maps.bump,bumpScale:.0018}));moonBall.castShadow=moonBall.receiveShadow=true;terminatorMaterials.push(moonBall.material);moon.add(moonBall);const dot=sphere(.004,new THREE.MeshBasicMaterial({color:0x79dcd8}));dot.position.z=MODEL.moonRadius+.001;moon.add(dot);engine.add(moon,{solid:false});
 const rideVisibility=createRideVisibility(engine.scene,[dome,sun,earth,moon,sunlight],[pole,eq,north,dot]);
 function beginObservation(){observing=true;rideVisibility.enter();updateModel();}
 function endObservation(){observing=false;rideVisibility.leave();updateModel();}
 engine.registerRideTarget(earth,{anchor:spin,radius:MODEL.earthRadius,name:'Erde',reach:2.20,eye:.008,latitude:.5,longitude:0,heading:-PI/2,horizon:'earth',onEnter:beginObservation,onLeave:endObservation});
 // Apollo 11: 0.67° N, 23.47° E; +Z zeigt vom Mondmittelpunkt zur Erde.
 const apolloLatitude=.67,apolloLongitude=23.47,apolloEye=.008;
 const lat=apolloLatitude*RAD,lon=apolloLongitude*RAD;
 const apolloUp=V(Math.cos(lat)*Math.sin(lon),Math.sin(lat),Math.cos(lat)*Math.cos(lon));
 const apolloNorth=Y.clone().addScaledVector(apolloUp,-apolloUp.y).normalize();
 const apolloEast=apolloNorth.clone().cross(apolloUp).normalize();
 const apolloEarthDir=V(0,0,MODEL.moonOrbit).addScaledVector(apolloUp,-(MODEL.moonRadius+apolloEye)).normalize();
 const apolloHeading=Math.atan2(-apolloEarthDir.dot(apolloEast),apolloEarthDir.dot(apolloNorth));
 const apolloPitch=Math.asin(THREE.MathUtils.clamp(apolloEarthDir.dot(apolloUp),-1,1));
 engine.registerRideTarget(moon,{anchor:moon,radius:MODEL.moonRadius,name:'Mond',reach:2.20,eye:apolloEye,latitude:apolloLatitude,longitude:apolloLongitude,heading:apolloHeading,initialPitch:apolloPitch,horizon:'moon',onEnter:beginObservation,onLeave:endObservation});
 // Ekliptik und Mondbahn in ihrer tatsächlichen gemeinsamen 3D-Referenzebene.
 const earthOrbit=line(Array.from({length:241},(_,i)=>earthPosition(i*TAU/240)),0x63aeb7,.52);engine.add(earthOrbit,{solid:false});
 const floorOrbit=line(Array.from({length:241},(_,i)=>{const p=earthPosition(i*TAU/240);p.y=.012;return p;}),0x447880,.48);engine.add(floorOrbit,{solid:false});
 // Leuchtpunkt senkrecht unter der Erde; benutzt exakt dieselbe Weltposition
 // wie das Himmelsmodell, auch beim Zeitsprung und im Pausemodus.
 const floorEarthMarker=new THREE.Group();floorEarthMarker.name='Aktuelle Erdposition auf der Erdbahn';
 const disk=new THREE.Mesh(new THREE.CircleGeometry(.085,48),new THREE.MeshBasicMaterial({color:0xfff2ad,toneMapped:false}));
 const ring=new THREE.Mesh(new THREE.RingGeometry(.104,.123,48),new THREE.MeshBasicMaterial({color:0xffcb52,toneMapped:false,transparent:true,opacity:.86,depthWrite:false}));
 const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=128;
 const glowCtx=glowCanvas.getContext('2d'),glowGradient=glowCtx.createRadialGradient(64,64,0,64,64,64);
 glowGradient.addColorStop(0,'rgba(255,255,255,.9)');glowGradient.addColorStop(.36,'rgba(255,255,255,.45)');glowGradient.addColorStop(1,'rgba(255,255,255,0)');
 glowCtx.fillStyle=glowGradient;glowCtx.fillRect(0,0,128,128);
 const groundGlow=new THREE.Mesh(new THREE.PlaneGeometry(.48,.48),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(glowCanvas),color:0xffbe44,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));
 for(const [m,y] of [[groundGlow,.018],[disk,.027],[ring,.029]]){m.rotation.x=-PI/2;m.position.y=y;m.raycast=()=>{};floorEarthMarker.add(m);}
 engine.add(floorEarthMarker,{solid:false});

 const moonOrbit=new THREE.Group();moonOrbit.add(line(Array.from({length:193},(_,i)=>moonPosition(V(),i*TAU/192)),0xe1c284,.68));
 const ecliptic=line(Array.from({length:193},(_,i)=>V(MODEL.moonOrbit*Math.cos(i*TAU/192),0,-MODEL.moonOrbit*Math.sin(i*TAU/192))),0x739ba9,.30);moonOrbit.add(ecliptic);
 for(const sign of [-1,1]){const node=sphere(.012,new THREE.MeshBasicMaterial({color:0xffc674}));node.position.x=sign*MODEL.moonOrbit;moonOrbit.add(node);}
 engine.add(moonOrbit,{solid:false});
 const sunLabel=put(engine,textPanel(.95,.18,'SONNE'),0,.018,0);sunLabel.mesh.rotation.x=-PI/2;
 const earthLabel=put(engine,textPanel(.80,.17,'ERDBAHN'),0,.019,4.05);earthLabel.mesh.rotation.x=-PI/2;
 let a=PI/2,b=phaseAngleFor(a,2),daySpin=0,cloudSpin=0,speed=1,bright=true,research=null;let observing=false;
 function updateModel(){earth.position.copy(earthPosition(a));floorEarthMarker.position.set(earth.position.x,0,earth.position.z);spin.rotation.y=daySpin;clouds.rotation.y=cloudSpin;moon.position.copy(moonPosition(earth.position,b));moon.lookAt(earth.position);moonOrbit.position.copy(earth.position);mainEarthPos.copy(earth.position);mainMoonPos.copy(moon.position);}
 // Wandsteuerung: ausschliesslich Aktionsknöpfe.
 engine.roomLightMode={get bright(){return bright;},toggle(){bright=!bright;applyRoomLighting();}};
 const speedButtons=[];[0,1,3,8].forEach((n,i)=>{speedButtons.push(button(engine,V(2.59+i*.71,1.44,-5.27-WALL_SHIFT),0,n===0?'Pausieren':`${n}× abspielen`,()=>{speed=n;updateButtons();updateModel();},{w:.63,h:.23}));});
 function updateButtons(){speedButtons.forEach((btn,i)=>{
  const active=[0,1,3,8][i]===speed;
  btn.body.emissive.setHex(active?0x8f662c:0x153c45);
  btn.body.emissiveIntensity=bright?(active?.55:.35):(active?.35:.25);
  btn.face.refresh(i===0?'Pausieren':`${[0,1,3,8][i]}× abspielen`,active?'#453820':'#193d49',active?'#efd39a':'#bbf3ef');
 });}
 function eclipse(kind){a=0;b=kind==='solar'?PI:0;speed=0;updateButtons();updateModel();engine.audio.play('click');}
 button(engine,V(2.98,1.10,-5.27-WALL_SHIFT),0,'Sonnenfinsternis',()=>eclipse('solar'),{w:1.28,h:.25});
 button(engine,V(4.34,1.10,-5.27-WALL_SHIFT),0,'Mondfinsternis',()=>eclipse('lunar'),{w:1.28,h:.25});
 updateButtons();updateModel();
 // Physische Forschungsaufträge ersetzen alle bisherigen Lehrtafeln.
 research=installResearchPuzzle(engine,earthMap,maps.moonBoard);let calendarShown=false;
 eclipseStation=installEclipseStation(engine,maps);
 installResearchComputer(engine);
 // Lokales MP4 als echte VideoTexture. Kein YouTube, kein Browserdialog.
 installWallVideo(engine,{videoSrc:MEDIA.videoSrc,videoTitle:MEDIA.videoTitle,wallZ:5.28+WALL_SHIFT});
 keypad(engine,value=>research.verify(value),()=>eclipseStation.solved);
 roomDimmer=createRoomDimmer(engine.scene,{exclude:[sunlight,eclipseStation.lamp],ambient:.12});
 // Beschriftungen und Cockpit-Tasten bleiben als schwache Eigenleuchter lesbar.
 // Andere Emissionen (z.B. grüne Stations-LEDs) werden beim Rendern begrenzt.
 // Keine Eingriffe in Modellsonne, Sternhimmel oder laufende Videotextur.
 const modelMaterials=new Set(terminatorMaterials);for(const root of [sun,earth,moon,floorEarthMarker,...eclipseStation.bodyRoots])root.traverse(o=>{if(o.material)modelMaterials.add(o.material);});
 const displays=new Set(),decorative=new Set(),passiveBasic=new Map();
 engine.levelRoot.traverse(o=>{for(const m of (Array.isArray(o.material)?o.material:[o.material])){
  if(!m||modelMaterials.has(m))continue;
  if(m.userData.planetariumDisplay||m.userData.planetariumControl)displays.add(m);
  else if(m.isMeshStandardMaterial&&m.emissive&&m.emissive.getHex()!==0)decorative.add(m);
  else if(m.isMeshBasicMaterial&&m.side!==THREE.BackSide&&!m.map?.isVideoTexture)passiveBasic.set(m,m.color.clone());
 }});
 const originalEmissions=new Map();
 function applyRoomLighting(){
  roomDimmer?.setDimmed(!bright);eclipseStation.setBright(bright);
  engine.ceilingLightMaterial.emissiveIntensity=bright?previous.ceiling:.12;
  // Auch die weisse, ausgeschaltete Beamer-Leinwand und passive
  // Mondmodelle duerfen nachts nicht wie selbstleuchtende Lampen strahlen.
  // Die Kuppel und die echte VideoTexture sind hiervon ausgenommen.
  for(const [m,color] of passiveBasic)m.color.copy(color).multiplyScalar(bright?1:.16);
  for(const m of displays){if(m.userData.eclipseTableControl)continue;
   else if(m.userData.planetariumDisplay)m.emissiveIntensity=bright?.85:.30;
   else m.emissiveIntensity=bright?.35:.30;}
  if(!bright){for(const m of decorative){originalEmissions.set(m,{desired:m.emissiveIntensity,applied:Math.min(.12,m.emissiveIntensity)});m.emissiveIntensity=originalEmissions.get(m).applied;}}
  else{for(const [m,state] of originalEmissions)m.emissiveIntensity=state.desired;originalEmissions.clear();}
  updateButtons();
 }
 function maintainNightLighting(){if(bright)return;for(const [m,state] of originalEmissions){
  // Erfolgsmeldungen dürfen den Farbton ändern, aber nicht grell aufleuchten.
  if(m.emissiveIntensity!==state.applied){state.desired=m.emissiveIntensity;state.applied=Math.min(.12,state.desired);m.emissiveIntensity=state.applied;}
 }}
 applyRoomLighting();
 engine.setUpdate(dt=>{research.update(dt);eclipseStation.update(dt);maintainNightLighting();if(research.calendarDone()&&!calendarShown){calendarShown=true;updateModel();}if(speed===0&&!observing)return;const days=dt*(observing?MODEL.earthSpin/30:speed*MODEL.dayPerSecond);a=wrap(a+TAU*days/MODEL.year);b=wrap(b+TAU*days/MODEL.moonMonth);daySpin=wrap(daySpin+TAU*days/MODEL.earthSpin);cloudSpin=wrap(cloudSpin+1.025*TAU*days/MODEL.earthSpin);updateModel();});

}
