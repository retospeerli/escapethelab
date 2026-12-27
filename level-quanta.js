// Modellraum 6A – feine Lichtquanten, Energie und äusserer Photoeffekt.
import {THREE,V,M,L,TAU,mod,clamp,mesh,glow,dynamicLine,waveCurve,station,source,stand,startRoom,modelControls,roundControl,dial,H} from './model-common.js?v=5.78';
import {box} from './engine.js?v=5.78';
export const INSTRUCTIONS='Beobachte die Lichtquanten und vergleiche den Photoeffekt bei unterschiedlicher Farbe und Intensität. Die blauen i-Tasten erklären die Modelle.';
export const LIGHTS=Object.freeze([
 {name:'Rot',symbol:'R',nm:650,color:0xff3f35,cycles:2.6},
 {name:'Grün',symbol:'G',nm:530,color:0x39ef6a,cycles:650/530*2.6},
 {name:'Blau',symbol:'B',nm:450,color:0x4687ff,cycles:650/450*2.6},
 {name:'UV (Falschfarbe)',symbol:'UV',nm:365,color:0xab64ff,cycles:650/365*2.6}
]);
const HC=1239.841984,WORK=2.55;
export const photonEnergy=nm=>HC/nm;
export const electronEnergy=nm=>Math.max(0,photonEnergy(nm)-WORK);
const ev=v=>v.toFixed(2).replace('.',',')+' eV';
const baseGeometry=new THREE.SphereGeometry(1,36,24);
function haloMap(){
 const c=document.createElement('canvas');c.width=c.height=96;const ctx=c.getContext('2d'),g=ctx.createRadialGradient(48,48,0,48,48,48);
 g.addColorStop(0,'rgba(255,255,255,.23)');g.addColorStop(.43,'rgba(255,255,255,.13)');g.addColorStop(.68,'rgba(255,255,255,.04)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,96,96);return new THREE.CanvasTexture(c);
}
function photon(root,light,r=.092){
 const group=new THREE.Group();root.add(group);
 // Glasartige, dünne Hülle mit animierter Fresnel-Reflexion und Wasserkaustik.
 const c=new THREE.Color(light.color);
 const shellMat=new THREE.ShaderMaterial({uniforms:{time:{value:0},tint:{value:c}},transparent:true,depthWrite:false,side:THREE.FrontSide,toneMapped:false,vertexShader:`
 varying vec3 n; varying vec3 p; varying vec3 view;
 uniform float time;
 void main(){p=position;float w=0.023*sin(8.0*p.x+6.0*p.y+time*5.0)*cos(9.0*p.z-time*3.0);vec4 mv=modelViewMatrix*vec4(position+normal*w,1.0);n=normalize(normalMatrix*normal);view=normalize(-mv.xyz);gl_Position=projectionMatrix*mv;}`,fragmentShader:`
 varying vec3 n; varying vec3 p; varying vec3 view;uniform float time;uniform vec3 tint;
 void main(){float rim=pow(1.0-abs(dot(normalize(n),normalize(view))),2.8);float ripple=sin(17.0*p.x+7.0*p.y+3.0*sin(10.0*p.z+time*4.0)+time*5.0)*sin(14.0*p.z-9.0*p.y-time*3.4);float caustic=pow(max(0.0,ripple),5.0);float spec=pow(max(0.0,dot(normalize(n),normalize(vec3(-0.45,0.8,0.7)))),26.0);vec3 rgb=mix(tint,vec3(0.91,0.98,1.0),clamp(caustic*.54+spec*.72,0.0,1.0));gl_FragColor=vec4(rgb,0.026+rim*.46+caustic*.13+spec*.28);}`});
 const shell=mesh(group,baseGeometry.clone(),shellMat);shell.scale.setScalar(r);shell.raycast=()=>{};shell.renderOrder=3;
 const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:haloMap(),color:light.color,opacity:.47,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));halo.scale.setScalar(r*3.5);halo.raycast=()=>{};group.add(halo);
 const core=waveCurve(group,76,light.color,.0019),inner=waveCurve(group,76,light.color,.0040),white=waveCurve(group,76,0xf4faff,.00065);
 inner.obj.material.transparent=true;inner.obj.material.opacity=.22;inner.obj.material.depthWrite=false;inner.obj.material.blending=THREE.AdditiveBlending;
 // The visible frequency changes with the wavelength, not the speed of the packet.
 function update(t){
  shellMat.uniforms.time.value=t;
  const phase=t*TAU*3.2*650/light.nm;
  const fn=f=>{const x=(f-.5)*1.70*r,env=Math.pow(Math.max(0,Math.sin(Math.PI*f)),.46),angle=TAU*light.cycles*f-phase,amp=r*.47*env*(.90+.10*Math.sin(phase*.7+f*12));return V(x,amp*Math.sin(angle),amp*.22*Math.cos(angle));};
  core.update(fn);inner.update(fn);white.update(fn);halo.material.opacity=.40+.12*Math.sin(phase*.33);
 }
 return {group,update};
}
function birth(engine,g,light){
 if(engine.camera.position.distanceTo(g.position)>8)return;
 const pitch=390*650/light.nm;engine.audio.tone(pitch,pitch*.985,.053,.013,'sine');
}
function photonGallery(engine){
 const g=station(engine,{x:0,z:-3.65,w:12.4,d:3.55,title:'Lichtquanten'}),r=new THREE.Group();g.add(r);const updates=[];
 for(let i=0;i<LIGHTS.length;i++){
  const light=LIGHTS[i],x=(i-1.5)*2.85,a=V(x-1.15,1.03,-.35),b=V(x+1.15,1.03,-.35);
  g.add(box(2.52,.045,.16,M(0x545e65,{metalness:.65,roughness:.44}),x,H+.023,-.35));stand(g,a.x,a.z,.34);stand(g,b.x,b.z,.34);glow(g,a,b,0x737e82,.002,.54);
  const packets=Array.from({length:4},()=>photon(r,light,.095)),phases=packets.map(()=>-1);
  updates.push(t=>packets.forEach((p,j)=>{const f=mod(t*.48+j*2.3/packets.length,2.3)/2.3;if(f<phases[j]||phases[j]<0)birth(engine,g,light);phases[j]=f;p.group.position.copy(a).lerp(b,f);p.update(t+j*.17);}));
 }
 let run=true,t=0;modelControls(engine,g,'Lichtquanten',()=>LIGHTS.map(l=>l.name+' · '+l.nm+' nm · '+ev(photonEnergy(l.nm))).join('\n')+'\nDie winzigen leuchtenden Wellen stellen unterschiedliche Frequenzen dar. Ein Photon hat die Energie E = h · f = h · c / λ. Je kürzer die Wellenlänge, desto höher die Energie. Die transparenten Kugeln sind Symbolbilder, keine wirkliche Gestalt der Photonen. UV-Licht ist unsichtbar und wird hier violett dargestellt. Alle Photonen bewegen sich mit derselben Geschwindigkeit im Vakuum; der Ton macht die Frequenzunterschiede hörbar.',{active:()=>run,toggle(){run=!run;r.visible=run;}});
 return dt=>{if(run){t+=dt;updates.forEach(f=>f(t));}};
}
function electronTexture(){
 const c=document.createElement('canvas');c.width=256;c.height=128;const ctx=c.getContext('2d');
 ctx.fillStyle='#1689ff';ctx.fillRect(0,0,256,128);ctx.font='bold 42px system-ui';ctx.fillStyle='#ddfaff';ctx.textAlign='center';ctx.textBaseline='middle';
 for(let k=0;k<4;k++)ctx.fillText('e⁻',32+k*64,64);
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;return tex;
}
function photoeffect(engine){
 const g=station(engine,{x:0,z:3.95,yaw:Math.PI,w:11.7,d:3.95,title:'Photoelektrischer Effekt'}),r=new THREE.Group();g.add(r);
 const plateY=H+.145,x0=-.35,plateZ=-.18,metal=M(0x78868e,{metalness:.66,roughness:.38}),dark=M(0x323c43,{roughness:.72});
 g.add(box(4.5,.09,1.50,metal,x0,plateY-.045,plateZ),box(4.61,.05,1.62,dark,x0,H+.025,plateZ));
 const cell=M(0x193d63,{metalness:.22,roughness:.64});
 for(let i=0;i<8;i++)for(let j=0;j<3;j++){const x=x0-1.93+i*.55,z=plateZ-.48+j*.48;g.add(box(.53,.012,.46,cell,x,plateY+.006,z));for(let k=0;k<4;k++)g.add(box(.0018,.002,.44,M(0xadb5b5,{metalness:.7}),x-.19+k*.126,plateY+.013,z));}
 const src=V(-3.4,1.52,-.59),target=V(x0-.58,plateY+.017,plateZ),dir=target.clone().sub(src).normalize();
 const lamp=mesh(g,new THREE.CylinderGeometry(.11,.14,.28,32),M(0x46545d,{metalness:.65,roughness:.4}),...src.clone().addScaledVector(dir,-.15).toArray());lamp.quaternion.setFromUnitVectors(V(0,1,0),dir);
 const lens=mesh(g,new THREE.SphereGeometry(.075,20,16),L(LIGHTS[2].color),...src.toArray());stand(g,src.x-.28,src.z,.78);
 const packets=LIGHTS.map(light=>{const root=new THREE.Group();r.add(root);return {root,pool:Array.from({length:12},()=>{const q=photon(root,light,.075);q.group.visible=false;return {...q,age:100,lane:0};})};});
 const electronRoot=new THREE.Group();r.add(electronRoot);const tex=electronTexture();
 const em=new THREE.MeshStandardMaterial({map:tex,color:0xffffff,emissive:0x2395ff,emissiveMap:tex,emissiveIntensity:.85,roughness:.55});
 const haloT=haloMap(),electrons=Array.from({length:22},()=>{
  const o=mesh(electronRoot,new THREE.SphereGeometry(.044,24,16),em);o.raycast=()=>{};
  const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:haloT,color:0x279aff,transparent:true,opacity:.62,depthWrite:false,blending:THREE.AdditiveBlending}));halo.scale.setScalar(.18);electronRoot.add(halo);o.visible=halo.visible=false;return {o,halo,age:100,start:V(),dir:V(),energy:0};
 });
 let mode=2,intensity=.46,on=true,t=0,carry=.4,seq=0,ei=0;
 const keys=[];
 LIGHTS.forEach((light,i)=>{keys.push(roundControl(engine,g,-.80+i*.19,1.32,{symbol:light.symbol,color:light.color,active:()=>mode===i,hint:light.name+' · '+light.nm+' nm',r:.065,action(){mode=i;reset();keys.forEach(k=>k.refresh());}}));});
 dial(engine,g,.29,1.32,{value:intensity,step:.055,hint:'Lichtintensität · Photonen pro Sekunde',change:v=>intensity=v});
 modelControls(engine,g,'Photoelektrischer Effekt',()=>{const l=LIGHTS[mode],E=photonEnergy(l.nm),K=electronEnergy(l.nm);return l.name+' · '+l.nm+' nm · Photonenergie '+ev(E)+'\nAustrittsarbeit des dargestellten Materials: '+ev(WORK)+'. '+(K>0?'Ein Elektron kann austreten. Maximale Bewegungsenergie: '+ev(K)+'.':'Die Energie eines einzelnen Photons reicht nicht aus. Es tritt kein Elektron aus.')+'\nWähle die Lichtfarbe mit R, G, B oder UV. Verändere mit Q/E am Drehregler die Lichtintensität. Mehr Licht bedeutet mehr Photonen pro Sekunde, nicht mehr Energie je Photon. Die Frequenz bestimmt die Energie.\nDie blaue Platte ist als beleuchtete Zelle gestaltet. Gezeigt wird der äussere Photoeffekt (Elektronen verlassen die Oberfläche); in einer wirklichen Solarzelle entstehen bewegliche Ladungsträger im Material.';},{x:.87,z:1.32,active:()=>on,toggle(){on=!on;reset();}});
 function reset(){carry=.3;seq=0;for(const s of packets)for(const p of s.pool){p.age=100;p.group.visible=false;}for(const e of electrons){e.age=100;e.o.visible=e.halo.visible=false;}lens.material.color.setHex(on?LIGHTS[mode].color:0x34393b);r.visible=on;}
 function path(lane){const a=src.clone().add(V(0,0,lane*.10)),b=target.clone().add(V(lane*.35,0,lane*.20));return {a,b};}
 function eject(pos,lane){const K=electronEnergy(LIGHTS[mode].nm);if(K<=0)return;const e=electrons[ei++%electrons.length];e.age=0;e.energy=K;e.start.copy(pos);const φ=lane*.21;e.dir.set(Math.sin(φ+.28),Math.cos(φ+.28),.29*Math.sin(lane*1.8)).normalize();}
 function update(dt){if(!on)return;t+=dt;const rate=.60+intensity*3.9,duration=2.25,set=packets[mode];
  carry+=dt*rate;while(carry>=1){carry--;const p=set.pool.find(p=>p.age>=duration);if(p){p.age=0;p.lane=seq++%5-2;birth(engine,g,LIGHTS[mode]);}}
  for(const p of set.pool){if(p.age>=duration){p.group.visible=false;continue;}const {a,b}=path(p.lane);p.age+=dt;if(p.age>=duration){eject(b,p.lane);p.group.visible=false;continue;}p.group.visible=true;p.group.position.copy(a).lerp(b,p.age/duration);p.group.quaternion.setFromUnitVectors(V(1,0,0),b.clone().sub(a).normalize());p.update(t+p.lane*.1);}
  for(const e of electrons){e.age+=dt;const speed=.72*Math.sqrt(e.energy),p=e.start.clone().addScaledVector(e.dir,speed*e.age),active=e.age<1.2&&p.y<1.57;e.o.visible=e.halo.visible=active;if(active){e.o.position.copy(p);e.halo.position.copy(p);e.o.rotation.y=t*1.25;}}
 }
 reset();return update;
}
export function buildLevel(engine){startRoom(engine,[photonGallery(engine),photoeffect(engine)]);}
