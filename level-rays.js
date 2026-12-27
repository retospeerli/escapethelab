// Modellraum 3A – kleine, gelbe Lichtstrahlen und echte Auftreffpunkte.
import {THREE,V,M,L,TAU,mod,mesh,glow,line,pulseArrows,luminousSphere,station,stand,source,startRoom,modelControls,H} from './model-common.js?v=5.79';
import {box} from './engine.js?v=5.79';
export const INSTRUCTIONS='Erkunde Lichtausbreitung, Randstrahlen und Laserbündel. Mit dem blauen i erfährst du, was die Modelle zeigen. Du kannst danach direkt weitergehen.';
const Y=0xffd53c;
function impactTexture(halo=false,red=false){
 const c=document.createElement('canvas');c.width=c.height=96;const ctx=c.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48);
 if(red){g.addColorStop(0,halo?'rgba(255,255,235,1)':'#fff4e8');g.addColorStop(.20,'rgba(255,128,100,.98)');g.addColorStop(.48,'rgba(255,20,13,.87)');g.addColorStop(.76,'rgba(213,0,0,.45)');g.addColorStop(1,'rgba(150,0,0,0)');}
 else if(halo){g.addColorStop(0,'rgba(255,255,240,1)');g.addColorStop(.19,'rgba(255,240,110,.9)');g.addColorStop(.48,'rgba(255,180,18,.45)');g.addColorStop(1,'rgba(255,180,0,0)');}
 else {g.addColorStop(0,'#ffffed');g.addColorStop(.27,'#fffbc1');g.addColorStop(.49,'#ffda21');g.addColorStop(.72,'rgba(193,111,0,.85)');g.addColorStop(1,'rgba(193,111,0,0)');}
 ctx.fillStyle=g;ctx.fillRect(0,0,96,96);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;
}
function impacts(root,paths,speed,spacing,length,red=false){
 const core=impactTexture(false,red),halo=impactTexture(true,red),normal=V(-1,0,0),entries=[];
 for(const p of paths){
  const n=p.normal||normal,q=p.b.clone().addScaledVector(n,.0015),len=p.b.distanceTo(p.a);
  const d=mesh(root,new THREE.PlaneGeometry(.033,.033),new THREE.MeshBasicMaterial({map:core,transparent:true,depthWrite:false,toneMapped:false}),...q.toArray());
  const f=mesh(root,new THREE.PlaneGeometry(.10,.10),new THREE.MeshBasicMaterial({map:halo,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,opacity:0}),...q.clone().addScaledVector(n,.001).toArray());
  for(const m of [d,f]){m.quaternion.setFromUnitVectors(V(0,0,1),n);m.raycast=()=>{};}
  entries.push({f,d,len,count:Math.max(1,Math.floor(len/spacing))});
 }
 return t=>{for(const {f,d,len,count} of entries){const age=mod(t*speed+length,len/count)/speed;const b=Math.exp(-age*24);f.material.opacity=b*.95;f.scale.setScalar(.67+b*.48);d.material.opacity=.84+b*.16;}};
}
function bulbStation(engine){
 const g=station(engine,{x:-4.25,z:-3.85,title:'Licht breitet sich aus'}),r=new THREE.Group();g.add(r);const a=V(0,1.08,0);
 stand(g,0,0,.37);const bulb=luminousSphere(g,.092,0xfff4c5,...a.toArray());mesh(g,new THREE.CylinderGeometry(.074,.087,.105,20),M(0x777e83,{metalness:.6}),0,.947,0);
 const paths=[];
 for(let i=0;i<56;i++){const v=1-2*(i+.5)/56,phi=i*Math.PI*(3-Math.sqrt(5)),k=Math.sqrt(1-v*v),dir=V(k*Math.cos(phi),v,k*Math.sin(phi));const len=Math.min(1.33,v<0?.49/-v:v>0?.55/v:Infinity),p=a.clone().addScaledVector(dir,.10),q=a.clone().addScaledVector(dir,len);paths.push({a:p,b:q});glow(r,p,q,Y,.0017,.43);}
 const tick=pulseArrows(r,paths,Y,{spacing:.31,speed:.72,length:.105,r:.006});
 let on=true,t=0;modelControls(engine,g,'Lichtausbreitung','Eine Lichtquelle strahlt in viele Richtungen. In einem homogenen Medium breitet sich Licht geradlinig aus. Die dünnen Linien zeigen Strahlen; die Pfeile markieren die Ausbreitungsrichtung.\nDie Zeitlupe ist ein Modell. In Wirklichkeit bewegt sich Licht im Vakuum mit rund 300 000 km/s.',{active:()=>on,toggle(){on=!on;r.visible=bulb.visible=on;}});
 return dt=>{if(on){t+=dt;tick(t);}};
}
function shadowStation(engine){
 const g=station(engine,{x:4.25,z:-3.85,title:'Randstrahlen'}),r=new THREE.Group();g.add(r);
 const a=V(-2.48,1.10,0),bx=-.13,sx=2.53,h=.205,d=.32,k=(sx-a.x)/(bx-a.x),sh=h*k,sd=d*k;
 g.add(box(.04,2*h,2*d,M(0x353b40,{roughness:1}),bx,a.y,0));stand(g,bx,0,a.y-h-H-.035);
 stand(g,a.x,0,a.y-H-.08);const lamp=source(g,...a.toArray(),0xfff1a4,{radius:.055});
 g.add(box(.055,.97,2.40,M(0xf3f0e7,{roughness:1}),sx+.0275,a.y,0),box(.20,.035,2.4,M(0x656a6c),sx,H+.0175,0));
 const shadow=box(.001,2*sh,2*sd,M(0x32363a,{roughness:1}),sx-.001,a.y,0);r.add(shadow);
 const paths=[],front=[],back=[];
 for(const [dy,dz] of [[-h,-d],[h,-d],[h,d],[-h,d]]){const p=V(bx+.02,a.y+dy,dz),q=V(sx,a.y+dy*k,dz*k);front.push(p);back.push(q);glow(r,a,q,Y,.0022,.98);paths.push({a:a.clone(),b:q});line(r,[p,q],0x86afc3,.42);}
 line(r,[...back,back[0]],0x86afc3,.62);const verts=[];
 for(let i=0;i<4;i++){const j=(i+1)%4;for(const p of [front[i],front[j],back[j],front[i],back[j],back[i]])verts.push(...p.toArray());}
 const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));const vol=mesh(r,geo,new THREE.MeshBasicMaterial({color:0x416c83,opacity:.09,transparent:true,side:THREE.DoubleSide,depthWrite:false}));vol.raycast=()=>{};
 for(let iz=-4;iz<=4;iz++)for(let iy=-2;iy<=2;iy++){const b=V(sx,a.y+iy*.222,iz*.27),p=a.clone().lerp(b,(bx-.02-a.x)/(sx-a.x));const hit=Math.abs(p.y-a.y)<h&&Math.abs(p.z)<d;paths.push({a:a.clone(),b:hit?p:b});}
 const tick=pulseArrows(r,paths,Y,{spacing:1.20,speed:1.06,length:.11,r:.006}),spark=impacts(r,paths,1.06,1.20,.11);
 let on=true,t=0;modelControls(engine,g,'Randstrahlen und Schatten','Die gelben Randstrahlen streifen die Kanten des undurchsichtigen Körpers. Sie begrenzen den Schattenraum. Strahlen, die am Körper oder Schirm enden, markieren ihren Auftreffpunkt durch einen winzigen Blitz.\nDer dunkle Bereich des Schirms erhält kein direktes Licht von dieser idealen Punktquelle.',{active:()=>on,toggle(){on=!on;r.visible=lamp.visible=on;}});
 return dt=>{if(on){t+=dt;tick(t);spark(t);}};
}
function laserStation(engine){
 const g=station(engine,{x:0,z:3.65,yaw:Math.PI,w:7.0,d:3.05,title:'Laserstrahlen'}),r=new THREE.Group();g.add(r);const a=V(-2.85,1.04,0),end=2.87,red=0xff2626,lamp=source(g,...a.toArray(),red,{radius:.052,laser:true});
 g.add(box(.055,.86,1.55,M(0xf0eee9,{roughness:1}),end+.0275,1.04,0),box(.16,.035,1.58,M(0x64696b),end,H+.0175,0));const paths=[];
 for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++){const p=V(a.x+.05,a.y+y*.026,z*.026),q=V(end,p.y,p.z);paths.push({a:p,b:q});glow(r,p,q,red,.0017,.98);}
 const tick=pulseArrows(r,paths,red,{spacing:.68,speed:1.15,length:.095,r:.0045}),spark=impacts(r,paths,1.15,.68,.095,true);let on=true,t=0;
 modelControls(engine,g,'Laserbündel','Ein Laser erzeugt ein sehr schmales, nahezu paralleles Lichtbündel. Hier sind neun einzelne dünne Strahlen als Modell eingezeichnet.\nDie kleinen hellen Punkte zeigen, wo die Strahlen am Schirm auftreffen.',{active:()=>on,toggle(){on=!on;r.visible=lamp.visible=on;}});
 return dt=>{if(on){t+=dt;tick(t);spark(t);}};
}
export function buildLevel(engine){startRoom(engine,[bulbStation(engine),shadowStation(engine),laserStation(engine)]);}
