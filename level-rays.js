// Modellraum 3A – Strahlenmodell
import {THREE,V,M,L,TAU,PALETTE,mesh,glow,line,pulseArrows,sphere,luminousSphere,panel,station,button,stand,source,startRoom} from './model-common.js?v=5.77';
import {box} from './engine.js?v=5.77';
export const INSTRUCTIONS='Beobachte die Lichtausbreitung in extremer Zeitlupe: Licht breitet sich geradlinig in viele Richtungen aus. Untersuche die bleibenden Randstrahlen am Schattenkörper und vergleiche das Strahlenbündel eines Lasers. Die Pfeile zeigen die Ausbreitungsrichtung. Die Tür kannst du anschliessend ohne Rätsel öffnen.';
const Y=PALETTE.yellow;
function bulbStation(engine){
 const g=station(engine,{x:-4.25,z:-3.85,title:'Licht breitet sich aus',detail:'Lichtquelle · gleichzeitige Ausbreitung in alle Richtungen',accent:Y});
 const o=new THREE.Group();g.add(o);stand(g,0,0,.82);
 const bulb=luminousSphere(g,.14,0xfff6cf,0,1.85,0);
 const lamp=mesh(g,new THREE.CylinderGeometry(.10,.125,.16,18),M(0x777e83,{metalness:.7}),0,1.67,0);
 const paths=[],a=V(0,1.85,0),n=44;
 // Fibonacci-Halbkugeln für räumlich gleichmässig verteilte Richtungen.
 for(let i=0;i<n;i++){
  const v=1-2*(i+.5)/n,phi=i*Math.PI*(3-Math.sqrt(5)),r=Math.sqrt(1-v*v);
  const dir=V(r*Math.cos(phi),v,r*Math.sin(phi));
  const len=dir.y<0?Math.min(1.48,.94/-dir.y):1.48;
  const b=a.clone().addScaledVector(dir,len);
  paths.push({a:a.clone().addScaledVector(dir,.17),b});
  glow(o,a.clone().addScaledVector(dir,.17),b,Y,.004,.28);
 }
 const tick=pulseArrows(o,paths,Y,{spacing:.59,speed:.72,length:.17,r:.020});
 let running=true,time=0;button(engine,g,2.15,.87,'Zeitlupe an/aus',()=>{running=!running;},{w:1.42,active:()=>running});
 panel(g,1.72,.31,['Zeitlupe','Richtung der Lichtausbreitung'],{x:-1.88,y:.837,z:-1.16,tilt:-Math.PI/2});
 return {g,update(dt){if(running)time+=dt;tick(time);}};
}
function shadowStation(engine){
 const g=station(engine,{x:4.25,z:-3.85,title:'Randstrahlen und Schattenraum',detail:'Punktquelle · undurchsichtiger Körper · Schirm',accent:Y});
 const a=V(-2.45,2.05,0),blockX=-.13,scrX=2.55,h=.45,d=.36;
 const body=box(.018,2*h,2*d,M(0x26343f,{roughness:.74}),blockX,a.y,0);g.add(body);stand(g,blockX,0,a.y-h-.85);
 stand(g,a.x,a.z,a.y-.95);source(g,a.x,a.y,a.z,Y,{radius:.095});
 const k=(scrX-a.x)/(blockX-a.x),sh=h*k,sd=d*k;
 const screen=box(.055,2.24,2.44,M(0xe8e5df,{roughness:1}),scrX,a.y,0);g.add(screen);
 const shadow=box(.003,2*sh,2*sd,M(0x151d24,{roughness:1}),scrX-.031,a.y,0);g.add(shadow);stand(g,scrX,0,.35);
 // Die Hauptrandstrahlen bleiben sichtbar, auch bei gestoppter Animation.
 const paths=[];
 for(const dy of [-h,h])for(const dz of [-d,d]){
  const b=V(blockX,a.y+dy,dz),end=V(scrX,a.y+dy*k,dz*k);
  glow(g,a,end,0xffcf62,.011,.94);
  paths.push({a,b:end});
 }
 // Dezente Kanten des Schattenraums als echtes dreidimensionales Volumen.
 const front=[],back=[];for(const [dy,dz] of [[-h,-d],[h,-d],[h,d],[-h,d]]){
  const p=V(blockX+.010,a.y+dy,dz),q=V(scrX-.04,a.y+dy*k,dz*k);front.push(p);back.push(q);line(g,[p,q],0x87c6f0,.48);
 }
 line(g,[...back,back[0]],0x87c6f0,.8);
 const verts=[];for(let j=0;j<4;j++){const i=(j+1)%4;for(const p of [front[j],front[i],back[i],front[j],back[i],back[j]])verts.push(...p.toArray());}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
 const vol=mesh(g,geo,new THREE.MeshBasicMaterial({color:0x446d83,opacity:.12,transparent:true,side:THREE.DoubleSide,depthWrite:false,toneMapped:false}));vol.raycast=()=>{};
 for(let iz=-4;iz<=4;iz++)for(let iy=-3;iy<=3;iy++){
  const b=V(scrX,a.y+iy*.35,iz*.28),at=(blockX-a.x)/(scrX-a.x),p=a.clone().lerp(b,at);
  const hits=Math.abs(p.y-a.y)<h&&Math.abs(p.z)<d;
  const end=hits?a.clone().lerp(b,(blockX-.011-a.x)/(scrX-a.x)):b;
  paths.push({a:a.clone(),b:end});
 }
 const o=new THREE.Group();g.add(o);const tick=pulseArrows(o,paths,Y,{spacing:1.5,speed:1.06,length:.16,r:.018});
 let time=0,run=true;button(engine,g,2.16,.87,'Zeitlupe an/aus',()=>run=!run,{w:1.43,active:()=>run});
 return {g,update(dt){if(run)time+=dt;tick(time);}};
}
function laserStation(engine){
 const g=station(engine,{x:-.1,z:3.5,yaw:Math.PI,w:7.0,d:3.05,title:'Laserstrahlen',detail:'Schmales, nahezu paralleles Strahlenbündel',accent:PALETTE.red});
 const a=V(-2.85,1.55,0),end=2.87;source(g,...a.toArray(),0xff484a,{radius:.09,laser:true});
 const screen=box(.055,1.35,2.1,M(0xe5e8e7),end,1.55,0);g.add(screen);
 const b=new THREE.Group();g.add(b);const paths=[];
 for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){
  const p=V(a.x+.10,a.y+y*.075,z*.075),q=V(end-.03,a.y+y*.075,z*.075);
  paths.push({a:p,b:q});glow(b,p,q,0xff4249,.009,.93);luminousSphere(b,.025,0xff6868,q.x,q.y,q.z);
 }
 let running=true,time=0;const tick=pulseArrows(b,paths,0xff6262,{spacing:.68,speed:1.15,length:.18,r:.024});
 button(engine,g,2.65,.78,'Laser an/aus',()=>{running=!running;b.visible=running;},{w:1.26,active:()=>running});
 return {g,update(dt){if(running){time+=dt;tick(time);}}};
}
export function buildLevel(engine){
 engine.setMainTableVisible(false);
 const a=bulbStation(engine),b=shadowStation(engine),c=laserStation(engine);
 startRoom(engine,[a,b,c].map(s=>s.update),[[a.g,'Licht breitet sich von der Quelle geradlinig aus. Die Pfeile sind nur ein Modell für die Richtung.'],[b.g,'Randstrahlen begrenzen den Schattenraum. Lichtstrahlen enden am undurchsichtigen Körper.'],[c.g,'Vergleiche das fast parallele Laserbündel mit der allseitigen Lichtausbreitung.']]);
}
