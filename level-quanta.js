// Modellraum 6A – Lichtquanten und photoelektrischer Effekt.
import {THREE,V,M,L,TAU,mod,PALETTE,mesh,glow,line,waveCurve,sphere,luminousSphere,arrow,panel,station,button,stand,source,startRoom} from './model-common.js?v=5.77';
import {box} from './engine.js?v=5.77';
export const INSTRUCTIONS='Beobachte Lichtquanten verschiedener Farben. Die durchsichtigen Kugeln mit eingeschlossenen Wellen sind ein Symbol für die Photonen, keine wirklichen Kugeln. Untersuche anschliessend, bei welchen Farben Elektronen aus einer Metallplatte austreten. Verändere auch die Lichtintensität: Mehr Photonen bedeutet nicht mehr Energie pro Photon.';
export const LIGHTS=Object.freeze([
 {name:'Rot',nm:650,color:0xff443f,cycles:2.0},
 {name:'Grün',nm:530,color:0x57ec6a,cycles:2.45},
 {name:'Blau',nm:450,color:0x548aff,cycles:2.89},
 {name:'UV (Falschfarbe)',nm:365,color:0xbf78ff,cycles:3.56}
]);
const HC=1239.841984,WORK=2.55;
export const photonEnergy=nm=>HC/nm;
export const electronEnergy=nm=>Math.max(0,photonEnergy(nm)-WORK);
const ev=v=>v.toFixed(2).replace('.',',')+' eV';
function photon(root,light,r=.20,axis=V(1,0,0)){
 const group=new THREE.Group();root.add(group);group.quaternion.setFromUnitVectors(V(1,0,0),axis.clone().normalize());
 const shell=mesh(group,new THREE.SphereGeometry(r,24,16),new THREE.MeshPhysicalMaterial({color:light.color,transparent:true,opacity:.16,roughness:.10,metalness:0,depthWrite:false,side:THREE.DoubleSide}));shell.raycast=()=>{};
 // Zwei dünne Grosskreise markieren die transparente Hülle auch vor heller Umgebung.
 for(const rot of [0,Math.PI/2]){
  const ring=mesh(group,new THREE.TorusGeometry(r*.995,r*.014,5,56),L(light.color,.52));ring.rotation.x=rot;ring.raycast=()=>{};
 }
 const wave=waveCurve(group,64,light.color,r*.065);
 const halo=luminousSphere(group,r*.06,0xfff7e6,0,0,0);halo.material.transparent=true;halo.material.opacity=.75;
 function update(t){
  wave.update(f=>{
   const x=(f*2-1)*r*.92,envelope=Math.sqrt(Math.max(0,1-(x/r)**2))*.57*r*Math.sin(Math.PI*f)**.35;
   return V(x,envelope*Math.sin(TAU*(light.cycles*f-t*.7)),0);
  });
 }
 return {group,update};
}
function photonGallery(engine){
 const g=station(engine,{x:-.05,z:-3.55,w:12.4,d:3.55,title:'Lichtquanten · E = h · f',detail:'Gleiche Ausbreitungsgeschwindigkeit im Vakuum · höhere Frequenz = höhere Energie',accent:0xc6adff});
 const updateFns=[];
 for(let i=0;i<LIGHTS.length;i++){
  const light=LIGHTS[i],x=(i-1.5)*2.85;
  // Vier unabhängige Modellbahnen gleicher Länge; Farbe, Wellenlänge und Energie sind gekoppelt.
  const rail=box(2.55,.045,.15,M(0x657984,{metalness:.65}),x,.825,-.38);g.add(rail);
  const a=V(x-1.16,1.66,-.38),b=V(x+1.16,1.66,-.38);
  stand(g,a.x,a.z,.62);stand(g,b.x,b.z,.62);
  glow(g,a,b,0x77939f,.010,.43);
  const packets=[];
  for(let j=0;j<3;j++){const p=photon(g,light,.29);packets.push(p);}
  // Leuchtender Richtungspfeil – jeder Lichtfarbtyp benutzt exakt dieselbe Geschwindigkeit.
  const arr=arrow(g,light.color,.28,.022);arr.place(V(x+.80,1.23,-.38),V(1,0,0));
  panel(g,2.47,.48,[light.name,`${light.nm} nm · ${ev(photonEnergy(light.nm))}`],{x,y:.834,z:.36,tilt:-Math.PI/2,accent:'#c7eaf0'});
  const barWidth=2.16*photonEnergy(light.nm)/photonEnergy(365);
  g.add(box(2.16,.038,.095,M(0x202d37),x,.825,.78),box(barWidth,.042,.087,L(light.color),x-1.08+barWidth/2,.85,.78));
  updateFns.push(t=>packets.forEach((p,j)=>{const f=mod(t*.48+j*.78,2.34)/2.34;p.group.position.copy(a).lerp(b,f);p.update(t);}));
 }
 let run=true,t=0;button(engine,g,5.15,1.10,'Zeitlupe an/aus',()=>run=!run,{w:1.48,active:()=>run});
 return {g,update(dt){if(run)t+=dt;updateFns.forEach(f=>f(t));}};
}
function photoeffect(engine){
 const g=station(engine,{x:0,z:3.95,yaw:Math.PI,w:11.7,d:3.95,title:'Photoelektrischer Effekt',detail:'Ein Photon überträgt Energie auf ein Elektron · Austrittsarbeit im Modell: 2,55 eV',accent:0x8cbbff});
 const x0=-1.3,plateY=1.22,plateZ=-.16;
 // Metallpultrand und Kristallgitter (schematisch), mit klarer physischer Oberfläche.
 const metal=M(0x8dabb7,{metalness:.84,roughness:.23}),dark=M(0x344b56,{metalness:.5});
 g.add(box(4.5,.23,1.85,metal,x0,plateY-.115,plateZ),box(4.66,.11,2.0,dark,x0,plateY-.29,plateZ));
 for(const x of [x0-1.8,x0+1.8])stand(g,x,plateZ,.04);
 for(let i=0;i<12;i++)for(let j=0;j<4;j++)sphere(g,.052,0x86b4c8,x0-2.02+i*.365,plateY+.034,plateZ-.66+j*.44,{metalness:.50,roughness:.32});
 // Lichtquelle oberhalb der Platte, gerichtete Photonenbahnen.
 const sourceY=3.24,srcX=x0-1.85,srcZ=plateZ-.55;
 const lampGroup=new THREE.Group();g.add(lampGroup);lampGroup.position.set(srcX,sourceY,srcZ);
 const beamDir=V(.56,-.83,0).normalize();
 const body=mesh(lampGroup,new THREE.CylinderGeometry(.23,.29,.55,32),M(0x4a6571,{metalness:.7}));body.quaternion.setFromUnitVectors(V(0,1,0),beamDir);
 const lens=luminousSphere(lampGroup,.16,LIGHTS[2].color,...beamDir.clone().multiplyScalar(.31).toArray());
 g.add(box(.09,2.43,.09,dark,srcX-.40,2.01,srcZ-.12),box(.64,.08,.64,dark,srcX-.4,.84,srcZ-.12));
 const incoming=new THREE.Group(),electrons=new THREE.Group();g.add(incoming,electrons);
 // Je Farbe und Intensität ein vorkonfigurierter Pool. Keine Objekterzeugung im Animationsloop.
 const packetSets=LIGHTS.map(light=>{
  const root=new THREE.Group();incoming.add(root);
  const packets=Array.from({length:8},()=>photon(root,light,.155,beamDir));
  return {root,packets};
 });
 const particles=[];
 for(let i=0;i<18;i++){
  const p=luminousSphere(electrons,.070,0x62cdff),halo=mesh(electrons,new THREE.SphereGeometry(.12,12,8),L(0x348ffd,.20));halo.raycast=()=>{};
  const a=arrow(electrons,0x76baff,.23,.016);
  particles.push({p,halo,a,age:100,d:V(),start:V()});p.visible=halo.visible=a.obj.visible=false;
 }
 const readout=panel(g,3.02,.83,['Blau · 450 nm','Photonenergie: 2,76 eV','Elektronen treten aus.'],{x:3.75,y:.832,z:-.78,tilt:-Math.PI/2});
 const info=panel(g,3.02,.59,['Intensität: niedrig','Mehr Photonen pro Sekunde, nicht mehr Energie.'],{x:3.75,y:.832,z:.18,tilt:-Math.PI/2});
 let mode=2,high=false,t=0,carry=0,particleIndex=0,seq=0,enabled=true;
 const buttons=[];
 LIGHTS.forEach((light,i)=>{
  const b=button(engine,g,-4.73+i*1.35,1.22,light.name.replace(' (Falschfarbe)',''),()=>{mode=i;reset();},{w:1.18,active:()=>mode===i});buttons.push(b);
 });
 const intensity=button(engine,g,2.14,1.22,'Intensität ändern',()=>{high=!high;reset();},{w:1.62,active:()=>high});
 const on=button(engine,g,4.33,1.22,'Licht an/aus',()=>{enabled=!enabled;reset();},{w:1.35,active:()=>enabled});
 function updatePanel(){
  const light=LIGHTS[mode],E=photonEnergy(light.nm),K=electronEnergy(light.nm);
  readout.draw([light.name+' · '+light.nm+' nm','Photon: '+ev(E), K>0?'Elektron: '+ev(K)+' Bewegungsenergie':'Kein Elektron tritt aus']);
  info.draw(['Intensität: '+(high?'hoch':'niedrig'),'Mehr Photonen, gleiche Energie pro Photon.']);
  buttons.forEach(b=>b.refresh());lens.material.color.setHex(enabled?light.color:0x303943);
 }
 function reset(){
  // Bereits ausgelöste Elektronen werden für einen klaren Vergleich zurückgesetzt.
  carry=0;t=0;seq=0;particles.forEach(p=>{p.age=100;p.p.visible=p.halo.visible=p.a.obj.visible=false;});updatePanel();
 }
 updatePanel();
 function collisionPoint(j){
  // Bahnen enden stets exakt auf der Oberseite der Metallplatte.
  const lane=(j%3-1)*.40;
  const from=V(srcX+.20,sourceY-.31,srcZ+lane);
  const to=V(x0-.33,plateY+.075,srcZ+lane);
  return {from,to};
 }
 function emit(p,j){
  const K=electronEnergy(LIGHTS[mode].nm);if(K<=0)return;
  const q=particles[particleIndex++%particles.length];q.age=0;q.start.copy(p);
  const a=(j%5-2)*.23;q.d.set(Math.sin(a+.27),Math.cos(a+.27),.25*Math.sin(j*2.2)).normalize();
 }
 function update(dt){
  if(enabled)t+=dt;
  const count=high?8:4, duration=2.4,interval=duration/count;
  packetSets.forEach((set,i)=>{
   set.root.visible=enabled&&i===mode;
   if(!set.root.visible)return;
   for(let j=0;j<set.packets.length;j++){
    const q=set.packets[j];q.group.visible=j<count;if(j>=count)continue;
    const {from,to}=collisionPoint(j),f=mod(t+j*interval,duration)/duration;
    q.group.position.copy(from).lerp(to,f);
    const d=to.clone().sub(from).normalize();q.group.quaternion.setFromUnitVectors(V(1,0,0),d);q.update(t);
   }
  });
  if(enabled){
   carry+=dt;while(carry>=interval){carry-=interval;const j=(count-1-(seq++%count)+count)%count;emit(collisionPoint(j).to,j);}
  }
  // Bei gleicher Austrittsarbeit ist v proportional zur Wurzel der kinetischen Energie.
  const speed=1.25*Math.sqrt(electronEnergy(LIGHTS[mode].nm));
  for(const q of particles){q.age+=dt;const active=enabled&&q.age<1.8&&speed>0;q.p.visible=q.halo.visible=q.a.obj.visible=active;
   if(active){const pos=q.start.clone().addScaledVector(q.d,speed*q.age);q.p.position.copy(pos);q.halo.position.copy(pos);q.a.place(pos.clone().addScaledVector(q.d,.06),q.d);}
  }
 }
 return {g,update};
}
export function buildLevel(engine){
 engine.setMainTableVisible(false);
 const a=photonGallery(engine),b=photoeffect(engine);
 startRoom(engine,[a.update,b.update],[[a.g,'Die transparenten Hüllen sind nur Symbole. Die Wellenlänge im Licht bestimmt die Energie eines Photons: E = h · f. UV ist für Menschen unsichtbar und wird hier violett dargestellt.'],[b.g,'Wähle Rot, Grün, Blau oder UV. Ein Elektron tritt nur aus, wenn ein einzelnes Photon genügend Energie besitzt. Höhere Intensität erhöht die Anzahl der Photonen.']]);
}
