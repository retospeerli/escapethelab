// Modellraum 6A – feine Lichtquanten, Energie und äusserer Photoeffekt.
import {THREE,V,M,L,TAU,mod,clamp,mesh,glow,dynamicLine,waveCurve,station,source,stand,startRoom,modelControls,roundControl,slider,panel,dial,experimentProgress,variationTracker,H} from './model-common.js?v=5.84';
import {box} from './engine.js?v=5.84';
import {spectralColor} from './level-waves.js?v=5.84';
import {PhotonAudio,PoissonClock,wavelengthToFrequency} from './photon-audio.js?v=5.84';
export const INSTRUCTIONS='Beobachte die Lichtquanten und den Fotoeffekt an der Zinkplatte. Erhitze am Ofen das Eisen bis zur Weissglut, klappe Plancks Gedankenfilter vor den Strahl und betrachte die Lichtquanten. Dann kannst du den Raum verlassen.';
// Enlarged wavelength differences for the symbolic packets. Real energies
// and the threshold below still use the actual wavelength in nanometres.
export const photonCycles=nm=>nm>=355?clamp(1.45*Math.pow(650/nm,3),.30,9.0):clamp(1.45*Math.pow(650/355,3)+(355-nm)*.045,.30,18);
export const LIGHTS=Object.freeze([
 {name:'Rot',symbol:'R',nm:650,color:0xff3f35,cycles:photonCycles(650)},
 {name:'Grün',symbol:'G',nm:530,color:0x39ef6a,cycles:photonCycles(530)},
 {name:'Blau',symbol:'B',nm:450,color:0x4687ff,cycles:photonCycles(450)},
 {name:'UV (Falschfarbe)',symbol:'UV',nm:365,color:0xab64ff,cycles:photonCycles(365)}
]);
const HC=1239.841984;
export const ZINC_WORK_FUNCTION=4.31;
export const ZINC_CUTOFF_NM=HC/ZINC_WORK_FUNCTION;
export const photonEnergy=nm=>HC/nm;
export const electronEnergy=nm=>Math.max(0,photonEnergy(nm)-ZINC_WORK_FUNCTION);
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
 const core=waveCurve(group,80,light.color,.00135),inner=waveCurve(group,80,light.color,.00245),white=waveCurve(group,80,light.color,.00045);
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
function lightAt(nm){return {nm,color:spectralColor(nm).getHex(),cycles:photonCycles(nm),name:nm<380?'UV (Falschfarbe)':nm>780?'IR (Falschfarbe)':'Sichtbares Licht'};}
function detectorGain(engine,g,local){const dist=g.localToWorld(local.clone()).distanceTo(engine.camera.position);return Math.max(0,1-dist/5.4)**.65;}
export function photonColourName(nm){
 if(nm<380)return 'UV';if(nm>780)return 'IR';if(nm<495)return 'Blau';if(nm<520)return 'Cyan';if(nm<565)return 'Grün';if(nm<600)return 'Gelb';return 'Rot';
}
function sensorDisplay(root,port,x,z){
 const readout=panel(root,1.12,.31,['Lichtfarbe: —','Keine Photonen'],{x,y:H+.065,z,tilt:-Math.PI/2,bg:'#12252d',accent:'#42c9ed',fontScale:1.25});
 const end=V(x,H+.07,z-.20),start=port.clone();
 // Both ends terminate inside the detector case and display housing.
 for(const [offset,col] of [[-.024,0x364b56],[.024,0x23353f]]){
  cable(root,[start.clone().add(V(offset,0,0)),V(start.x+offset,H+.055,start.z),V(start.x+offset,H+.046,z-.30),V(x+offset,H+.044,z-.26),end.clone().add(V(offset,0,0)),V(x+offset,H+.061,z-.13)],col,.012);
 }
 let last=-1,age=100;
 return {hit(nm){age=0;const n=Math.round(nm);if(last===n)return;last=n;readout.draw(['Lichtfarbe: '+photonColourName(nm),n+' nm · '+ev(photonEnergy(nm))]);},update(dt){age+=dt;if(age>=2.6&&last!==-1){last=-1;readout.draw(['Lichtfarbe: —','Keine Photonen']);}}};
}
function detectorModel(root,a,b,name='Lichtquantensensor'){
 const d=b.clone().sub(a).normalize(),g=new THREE.Group();g.name=name;g.position.copy(a);g.quaternion.setFromUnitVectors(V(0,0,1),d);root.add(g);
 const m=M(0x273239,{roughness:.67,metalness:.42}),rim=mesh(g,new THREE.TorusGeometry(.21,.036,12,40),m);
 const ring=mesh(g,new THREE.TorusGeometry(.168,.009,8,40),M(0x2b6979,{emissive:0x42c1e9,emissiveIntensity:.2}));
 const beamWindow=mesh(g,new THREE.CircleGeometry(.17,40),new THREE.MeshBasicMaterial({color:0x71c7e5,opacity:.065,transparent:true,depthWrite:false,side:THREE.DoubleSide}));beamWindow.raycast=()=>{};
 return {group:g,flash:0,update(dt){this.flash=Math.max(0,this.flash-dt*8);ring.material.emissiveIntensity=.15+this.flash*3.2;},ping(){this.flash=1;}};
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
function photonGallery(engine,g,audio,progress){
 const r=new THREE.Group();g.add(r);const a=V(-5.57,1.06,-.35),end=V(-1.44,1.06,-.35),sense=V(-2.65,1.06,-.35),d=end.clone().sub(a),detector=detectorModel(g,sense,end);
 stand(g,sense.x,sense.z,Math.max(.035,sense.y-H-.22));const lamp=source(g,...a.toArray(),0x3bf062,{radius:.072,laser:true});
 g.add(box(.075,.98,1.55,M(0x353e45),end.x+.04,end.y,end.z),box(.20,.035,1.57,M(0x56616a),end.x,H+.018,end.z));
 const cv=document.createElement('canvas');cv.width=512;cv.height=320;const ctx=cv.getContext('2d'),tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;
 const face=mesh(g,new THREE.PlaneGeometry(1.48,.90),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}),end.x,end.y,end.z);face.rotation.y=-Math.PI/2;
 const meter=sensorDisplay(g,sense.clone().add(V(0,-.22,0)),-2.70,.75);
 label(g,'Lichtquantensensor',sense.x,.31,1.20,.12);
 let nm=550,intensity=.40,on=false,t=0,last='',lastCount=0,rateWindow=0,detected=0;const colorsSeen=new Set(),variations=variationTracker(intensity);
 const clock=new PoissonClock(),pool=Array.from({length:62},()=>({...photon(r,lightAt(nm),.059),age:100,heard:false,nm}));
 const duration=1.66,at=(sense.x-a.x)/(end.x-a.x);
 slider(engine,g,-5.03,1.42,{value:(850-nm)/500,step:.014,symbol:'λ',hint:'Wellenlänge · IR bis UV',change:v=>nm=850-500*v});
 slider(engine,g,-3.88,1.42,{value:intensity,step:.045,symbol:'↕',hint:'Lichtintensität · Photonen pro Sekunde',change:v=>{variations.change(v,on);intensity=v;}});
 label(g,'Wellenlänge',-5.03,1.17,.80,.12);label(g,'Lichtintensität',-3.88,1.17,.82,.12);
 modelControls(engine,g,'Lichtquanten und Detektor',()=>Math.round(nm)+' nm · '+ev(photonEnergy(nm))+' · '+Math.round(wavelengthToFrequency(nm))+' Hz\nDer linke Schieber ändert die Energie jedes Photons. Der rechte regelt die Anzahl der Photonen pro Sekunde, nicht deren Energie. Jedes Photon erzeugt beim Durchgang durch die modellhafte Zählebene einen 20 ms kurzen Klick: tief bei langwelligem Licht, hoch bei kurzwelligem. Die Klickfolge ist zufällig (Poisson-Prozess). Der Schirm zeigt die sichtbare Farbe; IR und UV sind nur in Falschfarben als Lichtquanten sichtbar. Der Detektor steht hier als nicht absorbierende Zählebene im Modell. Eine echte Photodiode absorbiert die detektierten Photonen.',{x:-2.69,z:1.47,active:()=>on,toggle(){on=!on;lamp.visible=on;}});
 function reset(){clock.reset();for(const p of pool){p.age=100;p.group.visible=false;}detected=0;rateWindow=0;lastCount=0;}
 function draw(){const key=[Math.round(nm),Math.round(intensity*100),on].join(':');if(key===last)return;last=key;ctx.fillStyle='#20282c';ctx.fillRect(0,0,512,320);
  if(on&&nm>=380&&nm<=780&&intensity>0){const col='#'+spectralColor(nm).getHexString(),gr=ctx.createRadialGradient(256,160,0,256,160,124);gr.addColorStop(0,col);gr.addColorStop(1,col+'00');ctx.globalAlpha=Math.sqrt(intensity);ctx.fillStyle=gr;ctx.fillRect(0,0,512,320);ctx.globalAlpha=1;}
  if(on&&(nm<380||nm>780)){ctx.font='bold 42px system-ui';ctx.fillStyle='#e6eaf2';ctx.textAlign='right';ctx.fillText(nm<380?'UV':'IR',486,56);}tex.needsUpdate=true;
 }
 function update(dt){t+=dt;detector.update(dt);meter.update(dt);draw();lamp.material.color.copy(spectralColor(nm));lamp.visible=on;
  if(on)clock.advance(dt,intensity*20,atTime=>{const p=pool.find(o=>o.age>=duration);if(!p)return;const l=lightAt(nm);p.setLight(l);p.nm=nm;p.age=-(atTime);p.heard=false;p.offset=(Math.random()-.5)*.12;});
  for(const p of pool){const prev=p.age;p.age+=dt;if(p.age>=duration||p.age<0){p.group.visible=false;continue;}p.group.visible=true;p.group.position.copy(a).addScaledVector(d,p.age/duration);p.group.position.z+=p.offset;p.update(t);
   if(!p.heard&&prev<at*duration&&p.age>=at*duration){p.heard=true;detected++;detector.ping();meter.hit(p.nm);colorsSeen.add(photonColourName(p.nm));audio.detect(p.nm,{gain:detectorGain(engine,g,sense),when:(engine.audio.ctx?.currentTime??0)+Math.max(0,at*duration-prev)});}
  }
  if(colorsSeen.size>=2&&variations.done)progress.mark('detector');
 }
 reset();lamp.visible=false;draw();return update;
}
function cable(root,points,color,r=.021){
 const curve=new THREE.CatmullRomCurve3(points.map(p=>Array.isArray(p)?V(...p):p.clone()),false,'centripetal');
 const o=mesh(root,new THREE.TubeGeometry(curve,72,r,10,false),M(color,{roughness:.61,metalness:0}));o.name=color===0xcc292e?'Rotes Kabel':'Blaues Kabel';return curve;
}
function terminal(root,p,color){
 mesh(root,new THREE.CylinderGeometry(.058,.064,.036,24),M(color,{roughness:.45}),p.x,p.y-.016,p.z);
 mesh(root,new THREE.CylinderGeometry(.033,.033,.04,22),M(0xc2a767,{metalness:.84,roughness:.4}),p.x,p.y+.016,p.z);
}
// Äusserer Fotoeffekt: Zink braucht UV unter 287,7 nm. Für die
// didaktische Zählung ist die Quantenausbeute oberhalb der Schwelle konstant.
export function zincResponse(nm){return photonEnergy(nm)>ZINC_WORK_FUNCTION?1:0;}
export function photoelectronSpeed(nm){return Math.sqrt(2*electronEnergy(nm)*1.602176634e-19/9.1093837139e-31);}
// Satinierte Walzzink-Oberfläche: hochauflösendes, richtungsabhängiges
// Korn, Mikroschlieren, feine Gebrauchsspuren, separate Rauheits-/Reliefkarte.
function zincMaterial(){
 const w=1024,h=512,cv=document.createElement('canvas'),rv=document.createElement('canvas');cv.width=rv.width=w;cv.height=rv.height=h;
 const c=cv.getContext('2d'),r=rv.getContext('2d'),img=c.createImageData(w,h),rough=r.createImageData(w,h);
 let seed=87431;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const hash=(x,y)=>{let u=Math.imul(x+7123,374761393)^Math.imul(y+1751,668265263);u=Math.imul(u^(u>>>13),1274126177);return ((u^(u>>>16))>>>0)/4294967295;};
 const noise=(x,y)=>{let a=Math.floor(x),b=Math.floor(y),u=x-a,v=y-b;u=u*u*(3-2*u);v=v*v*(3-2*v);return (1-v)*((1-u)*hash(a,b)+u*hash(a+1,b))+v*((1-u)*hash(a,b+1)+u*hash(a+1,b+1));};
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const mott=(noise(x/58,y/34)-.5)*20+(noise(x/13,y/9)-.5)*8,roll=(noise(x/112,y/1.7)-.5)*13,grain=(rnd()-.5)*9;
  const lum=179+mott+roll+grain,d=(y*w+x)*4;img.data[d]=lum-4;img.data[d+1]=lum+1;img.data[d+2]=lum+5;img.data[d+3]=255;
  const v=112+mott*1.2+roll*2+grain*1.3;rough.data[d]=rough.data[d+1]=rough.data[d+2]=v;rough.data[d+3]=255;
 }
 c.putImageData(img,0,0);r.putImageData(rough,0,0);
 for(let i=0;i<240;i++){const x=rnd()*w,y=rnd()*h,len=4+rnd()*78,alpha=.03+rnd()*.10;
  c.strokeStyle='rgba(50,59,66,'+alpha+')';c.lineWidth=.35+rnd()*.65;c.beginPath();c.moveTo(x,y);c.lineTo(x+len,y+(rnd()-.5)*1.5);c.stroke();
  r.strokeStyle='rgba(30,30,30,'+(alpha*.8)+')';r.lineWidth=.55;r.beginPath();r.moveTo(x,y);r.lineTo(x+len,y);r.stroke();}
 const map=new THREE.CanvasTexture(cv),detail=new THREE.CanvasTexture(rv);map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=detail.anisotropy=8;
 // Neutral laboratory environment with broad ceiling-light reflections.
 const env=document.createElement('canvas');env.width=512;env.height=256;const ec=env.getContext('2d'),gradient=ec.createLinearGradient(0,0,0,256);gradient.addColorStop(0,'#e3e9ed');gradient.addColorStop(.4,'#b2b8ba');gradient.addColorStop(.55,'#777d80');gradient.addColorStop(1,'#4a4136');ec.fillStyle=gradient;ec.fillRect(0,0,512,256);ec.fillStyle='#fff';for(const x of [48,220,390])ec.fillRect(x,30,66,23);
 const envMap=new THREE.CanvasTexture(env);envMap.colorSpace=THREE.SRGBColorSpace;envMap.mapping=THREE.EquirectangularReflectionMapping;
 return new THREE.MeshPhysicalMaterial({color:0xffffff,map,roughnessMap:detail,bumpMap:detail,bumpScale:.005,metalness:.87,roughness:.58,envMap,envMapIntensity:.95,anisotropy:.38,anisotropyRotation:0,clearcoat:.08,clearcoatRoughness:.48});
}
function photoCircuit(engine,g,positive,negative){
 const red=0xcc292e,blue=0x185ec9,base=M(0x343b40,{roughness:.68}),metal=M(0x929b9d,{metalness:.73,roughness:.46});
 const y=H+.115;
 terminal(g,positive,red);terminal(g,negative,blue);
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
 label(g,'Verstärkte Stromanzeige',lx,.42,1.35,.12);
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

 // Die Messbox enthält Sammelspannung, Strommessung und Verstärker.
 // Die Lampe wird aus dem Verstärkerausgang gespeist – nicht vom winzigen Fotostrom.
 const meter=new THREE.Group();meter.position.set(4.59,H+.32,.72);meter.rotation.x=-.22;g.add(meter);
 meter.add(box(1.18,.67,.28,base,0,0,0),box(1.06,.54,.02,M(0x1c282c),0,.025,.152));
 const cv=document.createElement('canvas');cv.width=840;cv.height=410;const ctx=cv.getContext('2d'),tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;
 const display=mesh(meter,new THREE.PlaneGeometry(1.04,.52),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}),0,.025,.166);display.raycast=()=>{};display.name='Fotostrom-Messgerät';
 const Mp=V(4.16,H+.10,1.02),Mn=V(5.00,H+.10,1.02);terminal(g,Mp,red);terminal(g,Mn,blue);
 const intro=cable(g,[positive,V(2.26,H+.083,.43),V(2.34,H+.079,.74),sIn],red);
 const redMain=cable(g,[sOut,V(3.05,H+.085,1.08),V(3.65,H+.085,1.12),Mp],red);
 const blueMain=cable(g,[Mn,V(5.24,H+.09,.88),V(5.24,H+.085,-.87),V(3.18,H+.09,-.94),V(2.15,H+.09,-.82),negative],blue);
 const Oa=V(4.31,H+.14,.39),Ob=V(4.78,H+.14,.39);terminal(g,Oa,0x912a2c);terminal(g,Ob,0x23559e);
 cable(g,[Oa,V(4.05,H+.08,.48),V(3.85,H+.08,.43),A],red,.016);
 cable(g,[Ob,V(4.80,H+.08,.14),V(4.04,H+.08,-.48),B],blue,.016);
 let last='',heat=0;
 function draw(current,kin){
  const text=current.toFixed(2).replace('.',','),e=kin===null?'—':kin.toFixed(2).replace('.',',')+' eV';const key=text+'|'+e;if(last===key)return;last=key;
  ctx.fillStyle='#111f21';ctx.fillRect(0,0,840,410);ctx.textAlign='left';ctx.fillStyle='#81b6ad';ctx.font='bold 42px system-ui';ctx.fillText('FOTOSTROM',36,61);ctx.font='bold 126px monospace';ctx.fillStyle='#d8ffbc';ctx.fillText(text+' µA',36,192);ctx.font='bold 43px system-ui';ctx.fillStyle='#b6e0cb';ctx.fillText('U am Messwiderstand: '+text+' V',36,282);ctx.fillText('Eₖᵢₙ, max: '+e,36,356);tex.needsUpdate=true;
 }
 draw(0,null);
 function update(dt,signal,kin){
  const current=closed?clamp(signal,0,1):0,target=Math.pow(current,.67);display.userData.current=current;heat+=(target-heat)*Math.min(1,dt*7);
  if(!closed)heat=0;
  filamentMat.emissiveIntensity=heat*5.5;filamentMat.color.setRGB(.28+.72*heat,.22+.68*heat,.15+.51*heat);
  halo.material.opacity=clamp(heat*.9,0,.94);halo.scale.setScalar(.6+heat*.65);lampLight.intensity=heat*1.9;
  body.material.opacity=.20+heat*.10;draw(current,kin);return {current,closed};
 }
 // Elektronen im äusseren Stromkreis: vom Auffänger durch das Messgerät
 // zurück zur Zinkplatte. Freie Elektronen im Vakuum werden getrennt gezeichnet.
 const acrossSwitch=new THREE.LineCurve3(sIn,sOut);
 const insideMeter=new THREE.LineCurve3(Mp,Mn);
 const segments=[intro,acrossSwitch,redMain,insideMeter,blueMain],lengths=segments.map(c=>c.getLength()),total=lengths.reduce((a,b)=>a+b,0);
 function carrierPath(f){let d=clamp(f,0,1)*total;for(let i=0;i<segments.length;i++){if(d<lengths[i]||i===segments.length-1)return segments[i].getPointAt(clamp(d/lengths[i],0,1));d-=lengths[i];}return negative.clone();}
 return {update,carrierPath,get closed(){return closed;}};
}
function photoeffect(engine,audio,progress){
 const g=station(engine,{x:0,z:3.95,yaw:Math.PI,w:11.7,d:3.95,title:'Äusserer Fotoeffekt an Zink'}),r=new THREE.Group();g.add(r);
 const plateY=H+.145,x0=-.35,plateZ=-.18,dark=M(0x323c43,{roughness:.72}),zinc=zincMaterial();
 // Sichtbare, durchgehende Zinkplatte mit leicht abgeschrägter Kante.
 const pw=4.36,pd=1.46,shape=new THREE.Shape();shape.moveTo(-pw/2+.035,-pd/2);shape.lineTo(pw/2-.035,-pd/2);shape.quadraticCurveTo(pw/2,-pd/2,pw/2,-pd/2+.035);shape.lineTo(pw/2,pd/2-.035);shape.quadraticCurveTo(pw/2,pd/2,pw/2-.035,pd/2);shape.lineTo(-pw/2+.035,pd/2);shape.quadraticCurveTo(-pw/2,pd/2,-pw/2,pd/2-.035);shape.lineTo(-pw/2,-pd/2+.035);shape.quadraticCurveTo(-pw/2,-pd/2,-pw/2+.035,-pd/2);
 const plateGeo=new THREE.ExtrudeGeometry(shape,{depth:.043,bevelEnabled:true,bevelThickness:.008,bevelSize:.009,bevelSegments:3,steps:1});plateGeo.rotateX(-Math.PI/2);
 const uv=plateGeo.attributes.uv,pos=plateGeo.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,pos.getX(i)/pw+.5,pos.getZ(i)/pd+.5);uv.needsUpdate=true;
 const plate=mesh(g,plateGeo,zinc,x0,plateY-.051,plateZ);plate.name='Zinkplatte · Zn';plate.castShadow=plate.receiveShadow=true;
 g.add(box(4.55,.05,1.61,dark,x0,H+.025,plateZ));
 // Keramische Isolierfüsse und ein dünnes, transparentes Elektronen-
 // Auffanggitter. Im Modell befindet sich der Spalt im Vakuum.
 const gridY=plateY+.46,gridZ=plateZ,gridMin=-2.45,gridMax=1.76,rail=M(0xb2c1c8,{metalness:.72,roughness:.32});
 const ins=M(0xe3e2da,{roughness:.65});
 for(const x of [gridMin,gridMax])for(const z of [gridZ-.69,gridZ+.69]){
  mesh(g,new THREE.CylinderGeometry(.047,.052,gridY-plateY,20),ins,x,(gridY+plateY)/2,z);
  mesh(g,new THREE.CylinderGeometry(.055,.055,.028,24),rail,x,gridY,z);
 }
 for(const z of [gridZ-.66,gridZ+.66])g.add(box(gridMax-gridMin,.018,.021,rail,(gridMin+gridMax)/2,gridY,z));
 for(const x of [gridMin,gridMax])g.add(box(.021,.018,1.32,rail,x,gridY,gridZ));
 const wires=[];for(let x=gridMin+.27;x<gridMax-.04;x+=.27){wires.push(x);g.add(box(.008,.008,1.32,rail,x,gridY,gridZ));}
 // A transparent vacuum cover is intentionally very subtle, so the
 // photoelectrons and metal remain readable from every side.
 const quartz=new THREE.MeshPhysicalMaterial({color:0xd8e9ed,transparent:true,opacity:.07,roughness:.16,metalness:0,depthWrite:false,side:THREE.DoubleSide,clearcoat:.4});
 const wallY=(plateY+gridY+.12)/2,wallH=gridY+.12-plateY,cx=x0;
 for(const z of [plateZ-.78,plateZ+.78])mesh(g,new THREE.PlaneGeometry(4.49,wallH),quartz,cx,wallY,z).raycast=()=>{};
 for(const x of [cx-2.25,cx+2.25]){const o=mesh(g,new THREE.PlaneGeometry(1.56,wallH),quartz,x,wallY,plateZ);o.rotation.y=Math.PI/2;o.raycast=()=>{};}
 const lid=mesh(g,new THREE.PlaneGeometry(4.50,1.56),quartz,cx,gridY+.12,plateZ);lid.rotation.x=-Math.PI/2;lid.raycast=()=>{};
 const positive=V(2.05,H+.18,.43),negative=V(1.76,H+.18,-.61);
 g.add(box(.19,.055,.20,ins,positive.x,H+.05,positive.z));
 g.add(box(.10,.018,.13,rail,negative.x,plateY+.005,negative.z));
 const collectorLead=new THREE.CatmullRomCurve3([V(gridMax,gridY,gridZ+.66),V(2.02,gridY,gridZ+.66),V(2.05,gridY-.10,.43),positive]);
 mesh(g,new THREE.TubeGeometry(collectorLead,28,.016,9,false),rail);
 label(g,'Zinkplatte (Zn)',-.87,.79,1.16,.12);label(g,'Auffanggitter im Vakuum',.80,.79,1.55,.12);
 const src=V(-3.4,1.52,-.59),target=V(x0-.58,plateY,plateZ),dir=target.clone().sub(src).normalize();
 const lamp=mesh(g,new THREE.CylinderGeometry(.11,.14,.28,32),M(0x46545d,{metalness:.65,roughness:.4}),...src.clone().addScaledVector(dir,-.15).toArray());lamp.quaternion.setFromUnitVectors(V(0,1,0),dir);
 const lens=mesh(g,new THREE.SphereGeometry(.075,20,16),L(LIGHTS[2].color),...src.toArray());stand(g,src.x-.28,src.z,.78);
 const packets=Array.from({length:64},()=>{const q=photon(r,lightAt(450),.057);q.group.visible=false;return {...q,age:100,lane:0,nm:450,heard:false};});
 const sense=src.clone().addScaledVector(dir,.24),detector=detectorModel(g,sense,target);stand(g,sense.x,sense.z,Math.max(.035,sense.y-H-.22));
 const meter=sensorDisplay(g,sense.clone().add(V(0,-.22,0)),-3.55,1.08);
 label(g,'Lichtquantensensor',-3.55,.84,1.10,.12);
 const electronRoot=new THREE.Group();g.add(electronRoot);const tex=electronTexture();
 const em=new THREE.MeshStandardMaterial({map:tex,color:0xffffff,emissive:0x2395ff,emissiveMap:tex,emissiveIntensity:1.25,roughness:.55});
 const haloT=haloMap();
 function electron(radius=.037){
  const o=mesh(electronRoot,new THREE.SphereGeometry(radius,18,12),em);o.raycast=()=>{};
  const halo=new THREE.Sprite(new THREE.SpriteMaterial({map:haloT,color:0x279aff,transparent:true,opacity:.64,depthWrite:false,blending:THREE.AdditiveBlending}));halo.scale.setScalar(radius*4);electronRoot.add(halo);o.visible=halo.visible=false;return {o,halo,age:100,start:V(),dir:V()};
 }
 const electrons=Array.from({length:88},()=>electron(.037)),carriers=Array.from({length:18},()=>electron(.031)),circuit=photoCircuit(engine,g,positive,negative);
 let nm=650,intensity=.46,on=false,t=0,seq=0,signal=0,travel=0,lastKinetic=null;const clock=new PoissonClock(),variations=variationTracker(intensity);let currentSeen=false,belowSeen=false;
 slider(engine,g,-1.48,1.44,{value:(850-nm)/650,step:.02,symbol:'λ',hint:'Wellenlänge · 850–200 nm (IR bis UV)',change:v=>{nm=850-650*v;}});
 slider(engine,g,-.37,1.44,{value:intensity,step:.045,symbol:'↕',hint:'Lichtintensität · Photonen pro Sekunde',change:v=>{variations.change(v,on);intensity=v;}});
 label(g,'Wellenlänge 850–200 nm',-1.48,1.17,1.03,.12);label(g,'Lichtintensität',-.37,1.17,.86,.12);
 modelControls(engine,g,'Äusserer Fotoeffekt an Zink',()=>Math.round(nm)+' nm · Photonenergie '+ev(photonEnergy(nm))+' · Klickton '+Math.round(wavelengthToFrequency(nm))+' Hz\nDIE DREI WICHTIGSTEN REGELN\n1. Schwellenwert (Grenzfrequenz). Ein Elektron wird nur herausgelöst, wenn ein einzelnes Lichtquant genügend Energie besitzt. Zink hat eine Austrittsarbeit Wₐ von rund 4,31 eV: Erst UV-Licht mit einer Wellenlänge unter etwa 288 nm kann Elektronen herauslösen. Rot, Grün, Blau und auch langwelliges UV bleiben wirkungslos.\n2. Bewegungsenergie durch Lichtfarbe. Je kürzer die Wellenlänge (bei genügend Photonenenergie), desto mehr Energie bleibt für das Elektron übrig: Eₖᵢₙ,max = h · f − Wₐ. Die Elektronen verlassen das Metall mit grösserer Geschwindigkeit. Die blauen Kugeln mit e⁻ fliegen zum Auffanggitter; die Zeit und Grösse sind zur Beobachtung vergrössert.\n3. Helligkeit ist nicht dasselbe wie Farbe. Mehr Photonen pro Sekunde lösen keine Elektronen aus, wenn jedes Photon einzeln zu wenig Energie besitzt. Hat jedes Photon genügend Energie, führt eine höhere Intensität zu mehr Elektronen pro Sekunde und zu einem stärkeren Fotostrom – die maximale Bewegungsenergie ändert sich dadurch nicht.\nDas Auffanggitter sammelt im Modell die Elektronen im Vakuum. Schliesse den Stromkreis, um den Fotostrom zu messen. Die Messbox zeigt den Strom, die Spannung am modellhaften 1-MΩ-Messwiderstand und die maximale kinetische Energie. Ein Messverstärker steuert die Glühlampe als Anzeige; der kleine Fotostrom betreibt sie nicht direkt. Die Modellzählung verwendet eine idealisierte konstante Ausbeute oberhalb der Schwelle. Der Quantensensor zählt auch zu energiearme Photonen und zeigt IR/UV in Falschfarben.\nTeste zuerst langwelliges Licht, dann UV unter 288 nm und erhöhe und senke die Intensität bei eingeschalteter Lampe.',{x:.77,z:1.44,active:()=>on,toggle(){on=!on;}});
 function reset(){clock.reset();seq=0;signal=0;lastKinetic=null;for(const p of packets){p.age=100;p.group.visible=false;}for(const e of [...electrons,...carriers]){e.age=100;e.o.visible=e.halo.visible=false;}circuit.update(1,0,null);lens.material.color.setHex(on?lightAt(nm).color:0x34393b);r.visible=true;}
 function path(lane){const a=src.clone().add(V(0,0,lane*.035)),b=target.clone().add(V(lane*.10,0,lane*.06));const f=(a.y-gridY)/(a.y-b.y);const gx=a.x+(b.x-a.x)*f;const nearest=wires.reduce((u,v)=>Math.abs(v-gx)<Math.abs(u-gx)?v:u,wires[0]);if(Math.abs(nearest-gx)<.025)b.x+=(gx>=nearest?1:-1)*(.028-Math.abs(nearest-gx))/f;return {a,b};}
 function liberate(pos,lane,wavelength){
  const energy=electronEnergy(wavelength);
  if(!zincResponse(wavelength)){belowSeen=true;lastKinetic=null;return;}
  lastKinetic=energy;
  const e=electrons.find(e=>!e.path||e.age>=e.duration);if(!e)return;
  const A=pos.clone().add(V(0,.030,0)),nearest=wires.reduce((a,b)=>Math.abs(b-pos.x)<Math.abs(a-pos.x)?b:a,wires[0]);
  const B=V(nearest,gridY-.030,clamp(pos.z,gridZ-.59,gridZ+.59));
  e.path=new THREE.LineCurve3(A,B);e.age=0;e.collected=false;
  // The emission speed is proportional to sqrt(E_kin), then uniformly
  // slowed by a model scale. The weak collecting field is idealised.
  e.duration=e.path.getLength()/Math.max(.07,photoelectronSpeed(wavelength)*1.25e-6);
 }
 function update(dt){
  t+=dt;detector.update(dt);meter.update(dt);signal=circuit.closed?signal*Math.exp(-dt/.80):0;lens.material.color.setHex(on?lightAt(nm).color:0x34393b);const rate=on?intensity*20:0,duration=1.62;
  if(on){
   clock.advance(dt,rate,offset=>{const p=packets.find(p=>p.age>=duration);if(!p)return;p.age=-offset;p.lane=seq++%5-2;p.nm=nm;p.heard=false;p.setLight(lightAt(nm));});
  }
   for(const p of packets){const prev=p.age;p.age+=dt;if(p.age<0||prev>=duration){p.group.visible=false;continue;}const {a,b}=path(p.lane);const cross=duration*sense.clone().sub(a).dot(dir)/b.clone().sub(a).dot(dir);if(!p.heard&&prev<cross&&p.age>=cross){p.heard=true;detector.ping();meter.hit(p.nm);audio.detect(p.nm,{gain:detectorGain(engine,g,sense),when:(engine.audio.ctx?.currentTime??0)+Math.max(0,cross-prev)});}
    if(p.age>=duration){liberate(b,p.lane,p.nm);p.group.visible=false;continue;}p.group.visible=true;p.group.position.copy(a).lerp(b,p.age/duration);p.group.quaternion.setFromUnitVectors(V(1,0,0),b.clone().sub(a).normalize());p.update(t+p.lane*.1);}
  for(const e of electrons){const prev=e.age;e.age+=dt;const active=e.path&&e.age<e.duration;e.o.visible=e.halo.visible=!!active;
   if(e.path&&!e.collected&&prev<e.duration&&e.age>=e.duration){e.collected=true;if(circuit.closed)signal+=1/(20*.80);}
   if(active){const pos=e.path.getPointAt(clamp(e.age/e.duration,0,1));e.o.position.copy(pos);e.halo.position.copy(pos);e.o.rotation.y=t*1.2;}
  }
  signal=clamp(signal,0,1);const state=circuit.update(dt,signal,lastKinetic);
  if(state.closed&&state.current>.035)currentSeen=true;
  if(currentSeen&&belowSeen&&variations.done)progress.mark('solar');
  travel+=dt*(.12+signal*.42);
  const count=state.closed?Math.min(carriers.length,Math.ceil(signal*carriers.length)):0;
  carriers.forEach((e,i)=>{const visible=i<count&&signal>.012;e.o.visible=e.halo.visible=visible;if(visible){const p=circuit.carrierPath(mod(travel+i/Math.max(1,count),1));e.o.position.copy(p);e.halo.position.copy(p);}});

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
function furnace(engine,g,onSolved,audio){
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
 let filterOn=false,active=false,degree=20,targetDeg=20,time=0,obs=0,done=false,seq=0;
 hinge.rotation.x=Math.PI/2;
 const filterButton=roundControl(engine,g,5.75,1.25,{symbol:'Π',color:0x275d91,active:()=>filterOn,hint:'Plancks Gedankenfilter · aufstellen / wegklappen',action(){filterOn=!filterOn;obs=0;}});
 // Front-mounted readable temperature display.
 const meter=panel(g,.92,.27,['20 °C'],{x:.05,y:H+.10,z:1.03,tilt:-Math.PI/2,bg:'#152024',accent:'#f29a4c',fontScale:1.18});
 slider(engine,g,.05,1.42,{value:0,step:.032,symbol:'T',hint:'Ofentemperatur · 20 bis 1500 °C',change:v=>targetDeg=20+1480*v});
 label(g,'Temperatur',-.66,1.42,.46,.13);
 const overlay=new THREE.Group();g.add(overlay);
 const pool=Array.from({length:38},()=>{const q=photon(overlay,thermalPhoton(2000),.070);q.group.visible=false;return {...q,age:100,light:thermalPhoton(2000),angle:0,spread:.3,heard:false};});
 let lastTemp=-1;const sound=furnaceSound(engine,g),clock=new PoissonClock();
 const heatMeter=sensorDisplay(g,V(filterX,frameY+.065,filterZ),4.25,1.23);
 function heatTarget(){return active?targetDeg:20;}
 function update(dt){
  time+=dt;heatMeter.update(dt);degree+=(heatTarget()-degree)*Math.min(1,dt*1.1);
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
  const rate=(active||degree>30)?1.0+10*Math.pow(clamp((degree-20)/1480,0,1),1.22):0,duration=3.4;
  clock.advance(dt,rate,offset=>{
   const p=pool.find(q=>q.age>=duration);if(!p)return;
   const visible=degree>640&&(seq++%5===0||degree>1200&&seq%4===0),nm=planckPhotonWavelength(degree,Math.random(),visible);
   p.light=thermalPhoton(nm);p.setLight(p.light);p.age=-offset;p.angle=Math.random()*TAU;p.spread=Math.sqrt(Math.random())*.82;p.heard=false;
  });
  let seen=0;
  for(const p of pool){
   const prev=p.age;p.age+=dt;if(p.age>=duration||p.age<0){p.group.visible=false;continue;}
   const f=p.age/duration,R=(.13+.22*f)*p.spread;
   const P=V(bx0+f*len,yPort+R*Math.sin(p.angle),zPort+R*Math.cos(p.angle));
   const q=(filterZ-cam.z)/(P.z-cam.z),px=cam.x+(P.x-cam.x)*q,py=cam.y+(P.y-cam.y)*q;
   const visible=filterVisible&&cam.z>filterZ+.05&&q>0&&q<1&&Math.abs(px-filterX)<fw/2-.04&&py>frameY+.04&&py<frameY+fh-.04;
   p.group.visible=visible;if(!visible)continue;
   p.group.position.copy(P);p.update(time+p.angle*.17);seen++;
   if(!p.heard&&prev<duration*.52&&p.age>=duration*.52&&looking){p.heard=true;heatMeter.hit(p.light.nm);audio.detect(p.light.nm,{gain:detectorGain(engine,g,V(filterX,frameY+fh/2,filterZ)),when:(engine.audio.ctx?.currentTime??0)+Math.max(0,duration*.52-prev)});}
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
 const progress=experimentProgress(engine,{detector:'Lichtquantensensor: Lichtfarbe wechseln, Intensität erhöhen und senken',solar:'Zinkplatte: langwelliges Licht testen, UV unter 288 nm einstellen, Stromkreis schliessen, Fotostrom erzeugen und Intensität erhöhen/senken',oven:'Ofen bis zur Weissglut erhitzen und Plancks Gedankenfilter beobachten'});
 const audio=new PhotonAudio({getContext:()=>engine.audio.ctx});
 const g=station(engine,{x:0,z:-3.65,w:12.4,d:3.55,title:'Lichtquanten und Glühofen'});
 const gallery=photonGallery(engine,g,audio,progress),oven=furnace(engine,g,()=>progress.mark('oven'),audio),solar=photoeffect(engine,audio,progress);
 startRoom(engine,[gallery,oven,solar],{cleanup(){audio.dispose();},exit:{canExit:progress.ready,lockedMessage:progress.lockedMessage}});progress.sync();
}
