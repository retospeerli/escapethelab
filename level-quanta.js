// Modellraum 6A – feine Lichtquanten, Energie und äusserer Photoeffekt.
import {THREE,V,M,L,TAU,mod,clamp,mesh,glow,dynamicLine,waveCurve,station,source,stand,startRoom,modelControls,roundControl,slider,panel,dial,H} from './model-common.js?v=5.80';
import {box} from './engine.js?v=5.80';
export const INSTRUCTIONS='Beobachte die Lichtquanten und den Stromkreis der Solarzelle. Erhitze am Ofen das Eisen bis zur Weissglut, klappe Plancks Gedankenfilter vor den Strahl und betrachte die Lichtquanten. Dann kannst du den Raum verlassen.';
// Enlarged wavelength differences for the symbolic packets. Real energies
// and the threshold below still use the actual wavelength in nanometres.
export const photonCycles=nm=>clamp(1.45*Math.pow(650/nm,3),.30,9.0);
export const LIGHTS=Object.freeze([
 {name:'Rot',symbol:'R',nm:650,color:0xff3f35,cycles:photonCycles(650)},
 {name:'Grün',symbol:'G',nm:530,color:0x39ef6a,cycles:photonCycles(530)},
 {name:'Blau',symbol:'B',nm:450,color:0x4687ff,cycles:photonCycles(450)},
 {name:'UV (Falschfarbe)',symbol:'UV',nm:365,color:0xab64ff,cycles:photonCycles(365)}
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
 void main(){float rim=pow(1.0-abs(dot(normalize(n),normalize(view))),2.8);float ripple=sin(17.0*p.x+7.0*p.y+3.0*sin(10.0*p.z+time*4.0)+time*5.0)*sin(14.0*p.z-9.0*p.y-time*3.4);float caustic=pow(max(0.0,ripple),5.0);float spec=pow(max(0.0,dot(normalize(n),normalize(vec3(-0.45,0.8,0.7)))),26.0);vec3 rgb=mix(tint,vec3(0.91,0.98,1.0),clamp(caustic*.29+spec*.32,0.0,1.0));gl_FragColor=vec4(rgb,0.13+rim*.62+caustic*.13+spec*.16);}`});
 const shell=mesh(group,baseGeometry.clone(),shellMat);shell.scale.setScalar(r);shell.raycast=()=>{};shell.renderOrder=3;
 const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:haloMap(),color:light.color,opacity:.65,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));halo.scale.setScalar(r*3.1);halo.raycast=()=>{};group.add(halo);
 const core=waveCurve(group,120,light.color,.00135),inner=waveCurve(group,120,light.color,.00245),white=waveCurve(group,120,light.color,.00045);
 inner.obj.material.transparent=true;inner.obj.material.opacity=.22;inner.obj.material.depthWrite=false;inner.obj.material.blending=THREE.AdditiveBlending;
 // The visible frequency changes with the wavelength, not the speed of the packet.
 function update(t){
  shellMat.uniforms.time.value=t;
  const phase=t*TAU*2.3*light.cycles/1.45;
  const fn=f=>{const x=(f-.5)*1.70*r,env=Math.pow(Math.max(0,Math.sin(Math.PI*f)),.46),angle=TAU*light.cycles*f-phase,amp=r*.19*env*(.93+.07*Math.sin(phase*.7+f*12));return V(x,amp*Math.sin(angle),amp*.12*Math.cos(angle));};
  core.update(fn);inner.update(fn);white.update(fn);halo.material.opacity=.35+.08*Math.sin(phase*.33);
 }
 function setLight(next){light=next;c.setHex(light.color);halo.material.color.setHex(light.color);core.obj.material.color.setHex(light.color);inner.obj.material.color.setHex(light.color);white.obj.material.color.copy(c).lerp(new THREE.Color(0xffffff),.23);}
 setLight(light);return {group,update,setLight};
}
function birth(engine,g,light){
 if(engine.camera.position.distanceTo(g.position)>8)return;
 const pitch=390*650/light.nm;engine.audio.tone(pitch,pitch*.985,.053,.013,'sine');
}
function electronTexture(){
 const c=document.createElement('canvas');c.width=256;c.height=128;const ctx=c.getContext('2d');
 ctx.fillStyle='#1689ff';ctx.fillRect(0,0,256,128);ctx.font='bold 42px system-ui';ctx.fillStyle='#ddfaff';ctx.textAlign='center';ctx.textBaseline='middle';
 for(let k=0;k<4;k++)ctx.fillText('e⁻',32+k*64,64);
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;return tex;
}
// Kleine fest montierte Gerätebeschriftungen, keine schwebenden Texttafeln.
function label(root,text,x,z,w=.56,h=.12){
 const c=document.createElement('canvas');c.width=512;c.height=128;const ctx=c.getContext('2d');ctx.fillStyle='#303940';ctx.fillRect(0,0,512,128);ctx.font='bold 42px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#f0f4f5';ctx.fillText(text,256,64,492);
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
 const o=mesh(root,new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}),x,H+.003,z);o.rotation.x=-Math.PI/2;o.raycast=()=>{};return o;
}
function photonGallery(engine,g){
 const r=new THREE.Group();g.add(r);const updates=[];
 for(let i=0;i<LIGHTS.length;i++){
  const light=LIGHTS[i],x=-4.84+(i%2)*2.15,z=-.92+Math.floor(i/2)*1.20,a=V(x-.87,.95,z),b=V(x+.87,.95,z);
  g.add(box(1.92,.045,.15,M(0x545e65,{metalness:.65,roughness:.44}),x,H+.023,z));stand(g,a.x,a.z,.27);stand(g,b.x,b.z,.27);glow(g,a,b,0x737e82,.0015,.54);
  label(g,i===3?'UV · 365 nm':light.name+' · '+light.nm+' nm',x,z+.32,1.14,.11);
  const packets=Array.from({length:4},()=>photon(r,light,.062));
  updates.push(t=>packets.forEach((p,j)=>{const f=mod(t*.48+j*1.74/packets.length,1.74)/1.74;p.group.position.copy(a).lerp(b,f);p.update(t+j*.17);}));
 }
 let run=true,t=0;modelControls(engine,g,'Lichtquanten',()=>LIGHTS.map(l=>l.name+' · '+l.nm+' nm · '+ev(photonEnergy(l.nm))).join('\n')+'\nDie leuchtenden Kugeln sind Symbolbilder für Lichtquanten. Je kürzer die Wellenlänge, desto grösser die Energie E = h · c / λ. Sie bewegen sich im Vakuum gleich schnell. Die Wellenlängenunterschiede innerhalb der winzigen Kugeln sind zur besseren Unterscheidung überzeichnet. UV ist unsichtbar und wird hier violett dargestellt.',{x:-3.75,z:1.48,active:()=>run,toggle(){run=!run;r.visible=run;}});
 return dt=>{if(run){t+=dt;updates.forEach(f=>f(t));}};
}
function cable(root,points,color,r=.021){
 const curve=new THREE.CatmullRomCurve3(points.map(p=>Array.isArray(p)?V(...p):p.clone()),false,'centripetal');
 const o=mesh(root,new THREE.TubeGeometry(curve,72,r,10,false),M(color,{roughness:.61,metalness:0}));o.name=color===0xcc292e?'Rotes Kabel':'Blaues Kabel';return curve;
}
function terminal(root,p,color){
 mesh(root,new THREE.CylinderGeometry(.058,.064,.036,24),M(color,{roughness:.45}),p.x,p.y-.016,p.z);
 mesh(root,new THREE.CylinderGeometry(.033,.033,.04,22),M(0xc2a767,{metalness:.84,roughness:.4}),p.x,p.y+.016,p.z);
}
// Idealisiertes Photoeffekt-Schwellenmodell mit Austrittsarbeit 2.55 eV.
export function solarResponse(nm){return Math.pow(clamp(electronEnergy(nm)/electronEnergy(365),0,1),1.5);}
export function loadedSolarVoltage(signal,closed){return closed?6*clamp(signal,0,1)/(clamp(signal,0,1)+.20):0;}
function solarCircuit(engine,g,plateY){
 const red=0xcc292e,blue=0x185ec9,base=M(0x343b40,{roughness:.68}),metal=M(0x929b9d,{metalness:.73,roughness:.46});
 const y=H+.115,positive=V(1.82,H+.18,.43),negative=V(1.82,H+.18,-.61);
 terminal(g,positive,red);terminal(g,negative,blue);
 // The terminal bases actually overlap the edge of the panel. Both cable
 // end points are inside the metal terminal, not detached in the air.
 for(const p of [positive,negative])g.add(box(.18,.016,.14,M(0xb4babc,{metalness:.8,roughness:.35}),p.x-.045,plateY+.014,p.z));
 const switchRoot=new THREE.Group();switchRoot.position.set(2.68,H+.015,.84);g.add(switchRoot);
 switchRoot.add(box(.47,.105,.32,base,0,.052,0));
 const sIn=V(2.47,y,.84),sOut=V(2.89,y,.84);terminal(g,sIn,red);terminal(g,sOut,red);
 const lever=new THREE.Group();lever.position.set(-.14,.11,0);switchRoot.add(lever);
 lever.add(box(.28,.035,.052,metal,.14,0,0),box(.08,.085,.10,M(0x242a2e),.255,.04,0));
 let closed=false;lever.rotation.z=.70;
 engine.register(switchRoot,{solid:false,interactive:true,hoverHint:'Kippschalter · Stromkreis schliessen / öffnen',onClick(){closed=!closed;lever.rotation.z=closed?0:.70;}});
 label(g,'Stromkreis',2.68,1.10,.65,.12);
 const lx=3.66,lz=-.05;
 g.add(box(.71,.10,.77,base,lx,H+.05,lz));
 const A=V(lx-.23,y,lz+.275),B=V(lx-.23,y,lz-.275);terminal(g,A,red);terminal(g,B,blue);
 mesh(g,new THREE.CylinderGeometry(.17,.19,.13,36),M(0x272a2b,{roughness:.67}),lx,H+.163,lz);
 mesh(g,new THREE.CylinderGeometry(.122,.136,.20,36),M(0xb3a188,{metalness:.82,roughness:.30}),lx,H+.30,lz);
 for(let i=0;i<7;i++)mesh(g,new THREE.TorusGeometry(.123,.009,8,36),M(0x5b5a54,{metalness:.65}),lx,H+.22+i*.021,lz).rotation.x=Math.PI/2;
 // Volumetric glass bulb, glass neck, filament and individual supports.
 const glassProfile=[[0,0],[.096,0],[.105,.06],[.134,.13],[.21,.19],[.245,.28],[.25,.36],[.211,.44],[.133,.50],[.00,.54]].map(p=>new THREE.Vector2(...p));
 const body=mesh(g,new THREE.LatheGeometry(glassProfile,48),new THREE.MeshPhysicalMaterial({color:0xfff6db,roughness:.13,metalness:0,transparent:true,opacity:.22,depthWrite:false,side:THREE.DoubleSide,clearcoat:1}),lx,H+.38,lz);body.raycast=()=>{};
 const filamentMat=M(0x695545,{emissive:0xffbb64,emissiveIntensity:0,roughness:.46});
 const fp=[];for(let i=0;i<126;i++){const f=i/125,a=f*TAU*10;fp.push(V(lx-.112+f*.224,H+.657+.017*Math.sin(a),lz+.017*Math.cos(a)));}
 const filamentCurve=new THREE.CatmullRomCurve3(fp);
 const filament=mesh(g,new THREE.TubeGeometry(filamentCurve,125,.006,8,false),filamentMat);
 const leadIn=new THREE.CatmullRomCurve3([B,V(lx-.12,H+.23,lz-.13),V(lx-.112,H+.43,lz),fp[0].clone()]);
 const leadOut=new THREE.CatmullRomCurve3([fp[fp.length-1].clone(),V(lx+.112,H+.43,lz),V(lx+.10,H+.23,lz+.13),A]);
 for(const c of [leadIn,leadOut])mesh(g,new THREE.TubeGeometry(c,32,.009,8,false),metal);
 const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:haloMap(),color:0xffc46d,opacity:0,depthWrite:false,transparent:true,blending:THREE.AdditiveBlending,toneMapped:false}));halo.position.set(lx,H+.67,lz);halo.scale.setScalar(.80);g.add(halo);halo.raycast=()=>{};
 const lampLight=new THREE.PointLight(0xffc480,0,.83,2);lampLight.position.set(lx,H+.66,lz);g.add(lampLight);
 // Parallel voltmeter across the lamp: positive after switch; return directly to negative.
 const meter=new THREE.Group();meter.position.set(4.76,H+.28,.78);meter.rotation.x=-.29;g.add(meter);
 meter.add(box(.97,.54,.18,base,0,0,0),box(.85,.38,.02,M(0x1c282c),0,.035,.10));
 const cv=document.createElement('canvas');cv.width=600;cv.height=260;const ctx=cv.getContext('2d'),tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;
 const display=mesh(meter,new THREE.PlaneGeometry(.82,.36),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}),0,.035,.112);display.raycast=()=>{};display.name='Solar-Voltmeter';
 const Mp=V(4.53,H+.10,.54),Mn=V(5.03,H+.10,.54);terminal(g,Mp,red);terminal(g,Mn,blue);
 const intro=cable(g,[positive,V(2.26,H+.083,.43),V(2.34,H+.079,.74),sIn],red);
 const redMain=cable(g,[sOut,V(3.08,H+.085,.84),V(3.26,H+.085,.69),V(3.31,H+.085,.34),A],red);
 const blueMain=cable(g,[B,V(3.23,H+.09,-.64),V(2.87,H+.08,-.83),V(2.28,H+.09,-.78),negative],blue);
 cable(g,[V(3.26,H+.087,.69),V(3.95,H+.088,.93),V(4.30,H+.088,.78),Mp],red,.018);
 cable(g,[B,V(4.04,H+.085,-.53),V(4.78,H+.082,-.52),V(5.23,H+.082,-.21),V(5.29,H+.08,.35),Mn],blue,.018);
 let last='',heat=0;
 function draw(v){
  const text=v.toFixed(2).replace('.',',');if(last===text)return;last=text;
  ctx.fillStyle='#111f21';ctx.fillRect(0,0,600,260);ctx.fillStyle='#81b6ad';ctx.font='bold 36px system-ui';ctx.fillText('VOLT  DC',26,51);ctx.font='bold 126px monospace';ctx.fillStyle='#d8ffbc';ctx.textAlign='right';ctx.fillText(text+' V',577,192);ctx.textAlign='left';tex.needsUpdate=true;
 }
 draw(0);
 function update(dt,signal){
  const volts=loadedSolarVoltage(signal,closed),target=(volts/5)**2;display.userData.voltage=volts;heat+=(target-heat)*Math.min(1,dt*6);
  if(!closed)heat*=Math.exp(-dt*18);
  filamentMat.emissiveIntensity=heat*5.5;filamentMat.color.setRGB(.28+.72*heat,.22+.68*heat,.15+.51*heat);
  halo.material.opacity=clamp(heat*.9,0,.94);halo.scale.setScalar(.6+heat*.65);lampLight.intensity=heat*1.9;
  body.material.opacity=.20+heat*.10;draw(volts);return {volts,closed};
 }
 // Electron direction (negative terminal -> through lamp -> switch -> positive).
 const acrossSwitch=new THREE.LineCurve3(sOut,sIn);
 // Internal movement is deliberately drawn on the ACTIVE surface of the panel;
 // it is not a metallic short between the two terminals.
 const top=plateY+.012+.031;
 const panelPoints=[positive,V(1.73,top,.43),V(-2.15,top,.43),V(-2.15,top,-.61),V(1.73,top,-.61),negative];
 const panelPath=new THREE.CurvePath();for(let i=1;i<panelPoints.length;i++)panelPath.add(new THREE.LineCurve3(panelPoints[i-1],panelPoints[i]));
 const segments=[{c:blueMain,rev:true},{c:leadIn},{c:filamentCurve},{c:leadOut},{c:redMain,rev:true},{c:acrossSwitch},{c:intro,rev:true},{c:panelPath}];
 const lengths=segments.map(s=>s.c.getLength()),total=lengths.reduce((a,b)=>a+b,0);
 function carrierPath(f){let d=mod(f,1)*total;for(let i=0;i<segments.length;i++){if(d<lengths[i]||i===segments.length-1){const {c,rev}=segments[i],u=clamp(d/lengths[i],0,1);return c.getPointAt(rev?1-u:u);}d-=lengths[i];}return positive.clone();}
 return {update,carrierPath,get closed(){return closed;},negative,positive};

}
function photoeffect(engine){
 const g=station(engine,{x:0,z:3.95,yaw:Math.PI,w:11.7,d:3.95,title:'Solarzelle und elektrischer Strom'}),r=new THREE.Group();g.add(r);
 const plateY=H+.145,x0=-.35,plateZ=-.18,metal=M(0x78868e,{metalness:.66,roughness:.38}),dark=M(0x323c43,{roughness:.72});
 g.add(box(4.5,.09,1.50,metal,x0,plateY-.045,plateZ),box(4.61,.05,1.62,dark,x0,H+.025,plateZ));
 const cell=M(0x193d63,{metalness:.22,roughness:.64});
 for(let i=0;i<8;i++)for(let j=0;j<3;j++){const x=x0-1.93+i*.55,z=plateZ-.48+j*.48;g.add(box(.53,.012,.46,cell,x,plateY+.006,z));for(let k=0;k<4;k++)g.add(box(.0018,.002,.44,M(0xadb5b5,{metalness:.7}),x-.19+k*.126,plateY+.013,z));}
 const src=V(-3.4,1.52,-.59),target=V(x0-.58,plateY+.017,plateZ),dir=target.clone().sub(src).normalize();
 const lamp=mesh(g,new THREE.CylinderGeometry(.11,.14,.28,32),M(0x46545d,{metalness:.65,roughness:.4}),...src.clone().addScaledVector(dir,-.15).toArray());lamp.quaternion.setFromUnitVectors(V(0,1,0),dir);
 const lens=mesh(g,new THREE.SphereGeometry(.075,20,16),L(LIGHTS[2].color),...src.toArray());stand(g,src.x-.28,src.z,.78);
 const packets=LIGHTS.map(light=>{const root=new THREE.Group();r.add(root);return {root,pool:Array.from({length:14},()=>{const q=photon(root,light,.057);q.group.visible=false;return {...q,age:100,lane:0};})};});
 const electronRoot=new THREE.Group();g.add(electronRoot);const tex=electronTexture();
 const em=new THREE.MeshStandardMaterial({map:tex,color:0xffffff,emissive:0x2395ff,emissiveMap:tex,emissiveIntensity:1.25,roughness:.55});
 const haloT=haloMap();
 function electron(radius=.037){
  const o=mesh(electronRoot,new THREE.SphereGeometry(radius,18,12),em);o.raycast=()=>{};
  const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:haloT,color:0x279aff,transparent:true,opacity:.64,depthWrite:false,blending:THREE.AdditiveBlending}));halo.scale.setScalar(radius*4);electronRoot.add(halo);o.visible=halo.visible=false;return {o,halo,age:100,start:V(),dir:V()};
 }
 const electrons=Array.from({length:18},()=>electron(.037)),carriers=Array.from({length:18},()=>electron(.031)),circuit=solarCircuit(engine,g,plateY);
 let mode=2,intensity=.46,on=true,t=0,carry=.3,seq=0,ei=0,signal=0,travel=0,responseCarry=0,arrived=0;
 const keys=[];
 LIGHTS.forEach((light,i)=>{keys.push(roundControl(engine,g,-1.23+i*.19,1.44,{symbol:light.symbol,color:light.color,active:()=>mode===i,hint:light.name+' · '+light.nm+' nm',r:.065,action(){mode=i;reset();keys.forEach(k=>k.refresh());}}));});
 label(g,'Lichtfarbe',-.945,1.17,.83,.14);
 dial(engine,g,-.05,1.44,{value:intensity,step:.055,hint:'Lichtintensität · Photonen pro Sekunde',change:v=>intensity=v});
 label(g,'Lichtintensität (Helligkeit)',.00,1.04,1.44,.14);
 modelControls(engine,g,'Solarzelle',()=>{const l=LIGHTS[mode];return l.name+' · '+l.nm+' nm · Photonenergie '+ev(photonEnergy(l.nm))+'\nDieses Modell zeigt den Photoeffekt mit einer Energieschwelle von 2,55 eV. Rote und grüne Photonen haben einzeln zu wenig Energie – auch bei maximaler Helligkeit. Blau löst wenige Elektronen aus, UV deutlich mehr. Bei geschlossenem Kippschalter fliessen die Ladungsträger über die angeschlossenen Kabel durch die Glühlampe. Das Voltmeter ist parallel zur Lampe angeschlossen.\nVerändere Lichtfarbe und Lichtintensität (Q/E). Oberhalb der Schwelle erhöht eine grössere Photonenzahl die Leistung. Die Glühlampe wirkt nicht auf die Zelle zurück. Achtung: Eine gewöhnliche Silizium-Solarzelle reagiert auch auf Rot und Grün. Hier stellen wir bewusst ein Material mit höherer Energieschwelle dar.';},{x:.77,z:1.44,active:()=>on,toggle(){on=!on;reset();}});
 function reset(){carry=.3;seq=0;responseCarry=Math.max(0,1-solarResponse(LIGHTS[mode].nm));arrived=0;signal=0;for(const s of packets)for(const p of s.pool){p.age=100;p.group.visible=false;}for(const e of [...electrons,...carriers]){e.age=100;e.o.visible=e.halo.visible=false;}circuit.update(1,0);lens.material.color.setHex(on?LIGHTS[mode].color:0x34393b);r.visible=on;}
 function path(lane){const a=src.clone().add(V(0,0,lane*.10)),b=target.clone().add(V(lane*.35,0,lane*.20));return {a,b};}
 function liberate(pos,lane){
  const response=solarResponse(LIGHTS[mode].nm);if(response===0)return;
  responseCarry+=response;
  if(responseCarry<1-1e-8)return;responseCarry=Math.max(0,responseCarry-1);arrived=t;
  const e=electrons[ei++%electrons.length];e.age=0;
  const top=plateY+.012+.037;
  // Begin exactly at the struck panel cell, then follow its surface towards
  // the negative terminal. No airborne or downward-moving free electrons.
  const A=V(pos.x,top,pos.z),B=V(1.71,top,pos.z),C=V(1.71,top,circuit.negative.z),D=circuit.negative.clone();
  const path=new THREE.CurvePath();for(const [a,b] of [[A,B],[B,C],[C,D]])if(a.distanceTo(b)>.001)path.add(new THREE.LineCurve3(a,b));e.path=path;e.duration=path.getLength()/2.5;
 }
 function update(dt){
  t+=dt;const rate=on?intensity*5.4:0,duration=2.10,set=packets[mode];
  if(on){
   carry+=dt*rate;while(carry>=1){carry--;const p=set.pool.find(p=>p.age>=duration);if(p){p.age=0;p.lane=seq++%5-2;birth(engine,g,LIGHTS[mode]);}}
   for(const p of set.pool){if(p.age>=duration){p.group.visible=false;continue;}const {a,b}=path(p.lane);p.age+=dt;if(p.age>=duration){liberate(b,p.lane);p.group.visible=false;continue;}p.group.visible=true;p.group.position.copy(a).lerp(b,p.age/duration);p.group.quaternion.setFromUnitVectors(V(1,0,0),b.clone().sub(a).normalize());p.update(t+p.lane*.1);}
  }
  const response=solarResponse(LIGHTS[mode].nm);
  const expected=on&&arrived>0?intensity*response:0;
  if(response===0||!on)signal=0;else signal+=(expected-signal)*Math.min(1,dt*3.8);
  const state=circuit.update(dt,signal);travel+=dt*(.12+signal*.42);
  for(const e of electrons){e.age+=dt;const active=on&&response>0&&e.path&&e.age<e.duration;e.o.visible=e.halo.visible=!!active;if(active){const pos=e.path.getPointAt(clamp(e.age/e.duration,0,1));e.o.position.copy(pos);e.halo.position.copy(pos);e.o.rotation.y=t*1.2;}}
  const count=state.closed?Math.round(signal*carriers.length):0;
  carriers.forEach((e,i)=>{const visible=i<count;e.o.visible=e.halo.visible=visible;if(visible){const p=circuit.carrierPath(travel+i/Math.max(1,count));e.o.position.copy(p);e.halo.position.copy(p);}});
 }
 reset();return update;
}
// Glühfarben eines erhitzten, noch festen Eisens (didaktisch aufgehellt).
// Der sichtbare Mischfarbton endet in Warmweiss, nie in Violett.
export function ironHeatColor(deg){
 const stops=[[20,0x474348],[500,0x4b1010],[620,0x75110a],[760,0xe51b09],[900,0xff580e],[1040,0xff981d],[1210,0xffd044],[1360,0xffedac],[1500,0xfff9ed]];
 let i=0;while(i<stops.length-2&&deg>stops[i+1][0])i++;
 return new THREE.Color(stops[i][1]).lerp(new THREE.Color(stops[i+1][1]),clamp((deg-stops[i][0])/(stops[i+1][0]-stops[i][0]),0,1));
}
const spectralStops=[[400,0x9e63f8],[440,0x5878ff],[490,0x30b7ff],[520,0x50ed67],[570,0xf6ef44],[600,0xffa82e],[650,0xff4534],[780,0x9d2119]];
function thermalPhoton(nm){
 if(nm>=780)return {nm,color:0xab2c1e,cycles:photonCycles(nm),name:'IR (Falschfarbe)'};
 let i=0;while(i<spectralStops.length-2&&nm>spectralStops[i+1][0])i++;
 return {nm,color:new THREE.Color(spectralStops[i][1]).lerp(new THREE.Color(spectralStops[i+1][1]),clamp((nm-spectralStops[i][0])/(spectralStops[i+1][0]-spectralStops[i][0]),0,1)).getHex(),cycles:photonCycles(nm)};
}
// Planck photon number distribution dN/dlambda ~ lambda^-4 / (exp(hc/lambda kT)-1).
export function planckPhotonWavelength(deg,u,visible=false){
 const kelvin=deg+273.15,lo=visible?400:380,hi=visible?779:32000,N=100,weights=[];let total=0;
 for(let i=0;i<N;i++){const a=lo*Math.pow(hi/lo,i/N),b=lo*Math.pow(hi/lo,(i+1)/N),nm=Math.sqrt(a*b),ex=14387769/(nm*kelvin);const w=(b-a)/(nm**4*Math.expm1(Math.min(700,ex)));total+=w;weights.push([nm,total]);}
 const v=clamp(u,0,.999999)*total;return weights.find(w=>w[1]>=v)?.[0]??hi;
}
function furnaceSound(engine,g){
 let next=0,buffer=null,context=null;
 return (dt,deg,on)=>{
  next-=dt;if(next>0||!on)return;
  const pos=g.localToWorld(V(.01,1.10,-.12)),distance=pos.distanceTo(engine.camera.position);if(distance>6)return;
  const c=engine.audio.ctx;if(!c||c.state!=='running')return;
  next=.19;const f=clamp((deg-20)/1480,0,1),vol=(1-distance/6)**.75*(.088+.048*f);
  // Audible, close-miked fauching burner: two bands of raw air/turbulence
  // noise and a quiet low rumble. Overlapping envelopes form continuous sound.
  if(context!==c){context=c;buffer=c.createBuffer(1,Math.ceil(c.sampleRate*1.3),c.sampleRate);const data=buffer.getChannelData(0);let prev=0;for(let i=0;i<data.length;i++){const n=Math.random()*2-1;prev=.78*prev+.22*n;data[i]=.64*n+.36*prev;}}
  const now=c.currentTime,src=c.createBufferSource(),breath=c.createBiquadFilter(),roar=c.createBiquadFilter(),g1=c.createGain(),g2=c.createGain(),gain=c.createGain();
  src.buffer=buffer;breath.type='bandpass';breath.frequency.value=550+f*2300;breath.Q.value=.63;
  roar.type='lowpass';roar.frequency.value=230+f*410;roar.Q.value=.70;
  g1.gain.value=.90+f*.25;g2.gain.value=.95-f*.36;
  const peak=vol*(.85+Math.random()*.30);gain.gain.setValueAtTime(0,now);gain.gain.linearRampToValueAtTime(peak,now+.09);gain.gain.linearRampToValueAtTime(peak*.78,now+.22);gain.gain.linearRampToValueAtTime(0,now+.39);
  src.connect(breath);src.connect(roar);breath.connect(g1);roar.connect(g2);g1.connect(gain);g2.connect(gain);gain.connect(c.destination);
  src.start(now,Math.random()*.8,.40);src.onended=()=>{for(const n of [src,breath,roar,g1,g2,gain])n.disconnect();};
  engine.audio.tone(52+f*240,54+f*250,.32,vol*.085,'sine');
 };
}
function furnace(engine,g,onSolved){
 const x=.05,y=1.08,z=-.22,structure=M(0x43494c,{metalness:.47,roughness:.60}),rim=M(0x272c2f,{roughness:.87}),refractory=M(0x8a7159,{roughness:1}),dark=M(0x393235,{roughness:.98});
 // Compact heat chamber; a real open window on the side facing the player.
 const w=1.65,h=.98,d=1.22,back=z-d/2,front=z+d/2;
 g.add(box(w,.105,d,structure,x,H+.054,z),box(w,.10,d,structure,x,H+h+.06,z),box(w,.91,.10,structure,x,H+.54,back),box(.10,.94,d,structure,x-w/2+.05,H+.54,z));
 // The right wall contains an opening for the escaping thermal-radiation cone.
 const portX=x+w/2,yPort=1.15,zPort=z,ap=.155;
 for(const [zz,dd] of [[z-.40,.43],[z+.40,.43]])g.add(box(.10,.90,dd,structure,portX-.05,H+.56,zz));
 g.add(box(.10,.30,.36,structure,portX-.05,H+.24,z),box(.10,.30,.36,structure,portX-.05,H+.91,z));
 for(const X of [x-w/2+.16,x+w/2-.16])g.add(box(.30,.93,.12,rim,X,H+.55,front-.03));
 g.add(box(w-.30,.19,.12,rim,x,H+.96,front-.03),box(w-.30,.18,.12,rim,x,H+.19,front-.03));
 // Firebrick interior and its recessed joints.
 const bricks=[];
 for(let row=0;row<5;row++)for(let i=0;i<6;i++){const b=box(.213,.127,.045,M(0x786252+(i%3)*0x060402,{roughness:1,emissive:0x2b0e06,emissiveIntensity:0}),x-.535+i*.214,H+.24+row*.137,back+.067);g.add(b);bricks.push(b);}
 g.add(box(w-.28,.06,d-.16,refractory,x,H+.17,z),box(w-.28,.07,d-.16,dark,x,H+.96,z),box(.06,.72,d-.17,refractory,x-w/2+.12,H+.55,z));
 for(const X of [x-w/2+.10,x+w/2-.10])for(let j=0;j<4;j++)mesh(g,new THREE.CylinderGeometry(.027,.027,.014,16),M(0x94999a,{metalness:.74}),X,H+.20+j*.24,front+.038).rotation.x=Math.PI/2;
 for(let i=0;i<7;i++)g.add(box(.17,.012,.075,rim,x-.63+i*.21,H+h+.117,z-.30));
 const ironShape=new THREE.Shape();ironShape.moveTo(-.44,-.21);ironShape.lineTo(.42,-.21);ironShape.lineTo(.49,-.12);ironShape.lineTo(.47,.19);ironShape.lineTo(-.39,.20);ironShape.lineTo(-.47,.11);ironShape.closePath();
 const ironGeo=new THREE.ExtrudeGeometry(ironShape,{depth:.17,bevelEnabled:true,bevelThickness:.035,bevelSize:.037,bevelSegments:3,steps:1});ironGeo.rotateX(-Math.PI/2);
 const ironMat=M(0x474348,{metalness:.64,roughness:.73,emissive:0x220000,emissiveIntensity:0});
 const iron=mesh(g,ironGeo,ironMat,x,H+.23,z+.03);iron.name='Eisenstück · Glühfarben';
 const insideLight=new THREE.PointLight(0xff3010,0,1.30,2);insideLight.position.set(x,H+.58,z+.12);g.add(insideLight);
 const collar=mesh(g,new THREE.TorusGeometry(ap+.010,.028,16,48),M(0x93928c,{metalness:.6,roughness:.48}),portX+.006,yPort,zPort);collar.rotation.y=Math.PI/2;
 const opening=mesh(g,new THREE.CircleGeometry(ap,48),M(0x2e2221,{emissive:0x220000,emissiveIntensity:0,side:THREE.DoubleSide}),portX+.014,yPort,zPort);opening.rotation.y=Math.PI/2;
 // Slightly diverging light cone. Volume is represented by concentric
 // translucent layers, not a rigid opaque cylinder.
 const bx0=portX+.026,bx1=5.57,len=bx1-bx0,beam=new THREE.Group();g.add(beam);
 const beamMats=[];
 for(let i=0;i<6;i++){
  const f=1-i*.105,mat=new THREE.MeshBasicMaterial({color:0xff4222,transparent:true,opacity:0,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,blending:THREE.NormalBlending});
  const cone=mesh(beam,new THREE.CylinderGeometry(.38*f,.143*f,len,64,1,true),mat,(bx0+bx1)/2,yPort,zPort);cone.rotation.z=-Math.PI/2;cone.raycast=()=>{};beamMats.push(mat);
 }
 // Planck's "thought filter": a hinged observation frame, entirely in front
 // of the cone (positive local z), never an obstruction in the light path.
 const filterX=3.66,filterZ=.60,frameY=H+.04,fw=2.86,fh=1.075;
 const hinge=new THREE.Group();hinge.position.set(filterX,frameY,filterZ);g.add(hinge);
 const glassFrame=M(0x444d59,{metalness:.52,roughness:.43}),frameEdge=.055;
 for(const X of [-fw/2,fw/2])hinge.add(box(frameEdge,fh,.075,glassFrame,X,fh/2,0));
 for(const Y of [0,fh])hinge.add(box(fw+.06,frameEdge,.075,glassFrame,0,Y,0));
 const pane=mesh(hinge,new THREE.PlaneGeometry(fw-frameEdge,fh-frameEdge),new THREE.MeshBasicMaterial({color:0x7ec7d9,transparent:true,opacity:.065,side:THREE.DoubleSide,depthWrite:false,toneMapped:false}),0,fh/2,0);pane.raycast=()=>{};
 // Two small fixed supports, frame folds flat towards the front when inactive.
 g.add(box(.30,.045,.24,glassFrame,filterX-fw/2,H+.023,filterZ),box(.30,.045,.24,glassFrame,filterX+fw/2,H+.023,filterZ));
 const foldArm=mesh(g,new THREE.CylinderGeometry(.034,.034,fw+.12,20),M(0x9da5a8,{metalness:.75}),filterX,frameY,filterZ);foldArm.rotation.z=Math.PI/2;
 label(g,'Plancks Gedankenfilter',5.10,1.53,1.26,.14);
 let filterOn=false,active=true,degree=20,targetDeg=20,time=0,obs=0,done=false,seq=0;
 hinge.rotation.x=Math.PI/2;
 const filterButton=roundControl(engine,g,5.75,1.25,{symbol:'Π',color:0x275d91,active:()=>filterOn,hint:'Plancks Gedankenfilter · aufstellen / wegklappen',action(){filterOn=!filterOn;obs=0;}});
 // Front-mounted readable temperature display.
 const meter=panel(g,.92,.27,['20 °C'],{x:.05,y:H+.10,z:1.03,tilt:-Math.PI/2,bg:'#152024',accent:'#f29a4c',fontScale:1.18});
 slider(engine,g,.05,1.42,{value:0,step:.032,symbol:'T',hint:'Ofentemperatur · 20 bis 1500 °C',change:v=>targetDeg=20+1480*v});
 label(g,'Temperatur',-.66,1.42,.46,.13);
 const overlay=new THREE.Group();g.add(overlay);
 const pool=Array.from({length:38},()=>{const q=photon(overlay,thermalPhoton(2000),.070);q.group.visible=false;return {...q,age:100,light:thermalPhoton(2000),angle:0,spread:.3,heard:false};});
 let lastTemp=-1,birthCarry=0;const sound=furnaceSound(engine,g);
 function heatTarget(){return active?targetDeg:20;}
 function update(dt){
  time+=dt;degree+=(heatTarget()-degree)*Math.min(1,dt*1.1);
  const display=Math.round(degree/5)*5;if(display!==lastTemp){lastTemp=display;meter.draw([display+' °C']);}
  const c=ironHeatColor(degree),lum=Math.pow(clamp((degree-430)/1070,0,1),1.45);
  ironMat.color.copy(new THREE.Color(0x474348)).lerp(c,clamp((degree-450)/850,0,1));ironMat.emissive.copy(c);ironMat.emissiveIntensity=lum*3.1;
  opening.material.color.copy(c);opening.material.emissive.copy(c);opening.material.emissiveIntensity=lum*2.4;
  for(const b of bricks){b.material.emissive.copy(c);b.material.emissiveIntensity=lum*.15;}
  insideLight.color.copy(c);insideLight.intensity=lum*4.2;
  beam.visible=lum>.0006;for(let i=0;i<beamMats.length;i++){beamMats[i].color.copy(c);beamMats[i].opacity=lum*(.046+i*.006);}
  hinge.rotation.x+=((filterOn?0:Math.PI/2)-hinge.rotation.x)*Math.min(1,dt*7);
  sound(dt,degree,(active&&targetDeg>20)||degree>250);
  const filterVisible=filterOn&&hinge.rotation.x<.09;
  const cam=g.worldToLocal(engine.camera.position.clone()),forward=engine.camera.getWorldDirection(V()),dir=forward.applyQuaternion(g.getWorldQuaternion(new THREE.Quaternion()).invert()).normalize();
  // View-dependent x-ray model: particles are seen only if the observer's
  // sightline intersects the aperture, with the viewer in front of the frame.
  const gaze=dir.z<-.03?(filterZ-cam.z)/dir.z:-1,gazeX=cam.x+dir.x*gaze,gazeY=cam.y+dir.y*gaze;
  const looking=filterVisible&&cam.z>filterZ+.05&&gaze>0&&gazeX>filterX-fw/2&&gazeX<filterX+fw/2&&gazeY>frameY&&gazeY<frameY+fh&&cam.distanceTo(V(filterX,frameY+fh/2,filterZ))<4.4;
  const rate=1.0+10*Math.pow(clamp((degree-20)/1480,0,1),1.22),duration=3.4;
  birthCarry+=dt*rate;
  while(birthCarry>=1){
   birthCarry--;const p=pool.find(q=>q.age>=duration);if(!p)continue;
   // Planck distribution; a few visible quanta intentionally oversampled
   // at red-/white-heat so colour differences can be examined.
   const visible=degree>640&&(seq++%5===0||degree>1200&&seq%4===0),nm=planckPhotonWavelength(degree,Math.random(),visible);
   p.light=thermalPhoton(nm);p.setLight(p.light);p.age=0;p.angle=Math.random()*TAU;p.spread=Math.sqrt(Math.random())*.82;p.heard=false;
  }
  let seen=0;
  for(const p of pool){
   p.age+=dt;if(p.age>=duration){p.group.visible=false;continue;}
   const f=p.age/duration,R=(.13+.22*f)*p.spread;
   const P=V(bx0+f*len,yPort+R*Math.sin(p.angle),zPort+R*Math.cos(p.angle));
   const q=(filterZ-cam.z)/(P.z-cam.z),px=cam.x+(P.x-cam.x)*q,py=cam.y+(P.y-cam.y)*q;
   const visible=filterVisible&&cam.z>filterZ+.05&&q>0&&q<1&&Math.abs(px-filterX)<fw/2-.04&&py>frameY+.04&&py<frameY+fh-.04;
   p.group.visible=visible;if(!visible)continue;
   p.group.position.copy(P);p.update(time+p.angle*.17);seen++;
   if(!p.heard&&looking){p.heard=true;const pitch=clamp(390*650/p.light.nm,55,930);engine.audio.tone(pitch,pitch*.99,.075,.009,'sine');}
  }
  if(!done){
   if(degree>=1370&&looking&&seen>0)obs+=dt;else obs=Math.max(0,obs-dt*.35);
   if(obs>=1.20){done=true;onSolved();engine.audio.play('confirm');}
  }
 }
 modelControls(engine,g,'Glühendes Eisen und Plancks Lichtquanten',()=>Math.round(degree)+' °C · '+(filterOn?'Gedankenfilter aufgestellt':'Gedankenfilter eingeklappt')+'\nMit Q/E am Schieber erhitzt du das Eisen im Modell. Mit steigender Temperatur wird es zuerst dunkelrot, dann rot, orange, gelb und schliesslich warmweiss. Die Strahlung besteht aus einem breiten Spektrum; sie wird niemals violett. Bei niedriger Temperatur ist vor allem unsichtbares Infrarot vorhanden.\nPlancks Gedankenfilter steht vor dem Lichtkegel, nicht im Strahl. Er macht die Quanten im Modell sichtbar und hörbar. Je kürzer ihre Wellenlänge, desto grösser ihre Energie. Bei höherer Temperatur entstehen mehr Quanten und der Anteil höherer Energien wächst. IR ist als rötliche Falschfarbe dargestellt; sichtbare Quanten sind zur besseren Beobachtung etwas häufiger gezeigt. Die Glühfarben sind didaktisch aufgehellt.\nErhitze das Eisen bis zur Weissglut (ab 1370 °C), stelle den Filter auf und sieh kurz hindurch. Danach ist der Versuch abgeschlossen.',{x:1.05,z:1.42,active:()=>active,toggle(){active=!active;}});
 return update;
}
export function buildLevel(engine){
 let solved=false;
 const g=station(engine,{x:0,z:-3.65,w:12.4,d:3.55,title:'Lichtquanten und Glühofen'});
 const gallery=photonGallery(engine,g),oven=furnace(engine,g,()=>{solved=true;engine.roomStatus.draw('VERSUCH GELÖST');engine.setTask('lab','Versuch gelöst. Du kannst die Tür öffnen.');}),solar=photoeffect(engine);
 startRoom(engine,[gallery,oven,solar],{exit:{canExit:()=>solved,lockedMessage:()=> 'Erhitze am Ofen das Eisen bis zur Weissglut (ab 1370 °C), stelle Plancks Gedankenfilter auf und betrachte die Lichtquanten kurz durch den Filter.'}});
 engine.setTask('lab','Erhitze das Eisen bis zur Weissglut. Stelle Plancks Gedankenfilter auf und sieh hindurch.');
}
