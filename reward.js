// Freiwillige Belohnung nach Labor 7. Ego-Perspektive im 3D-Raum, Photonen auf einer Ebene.
import {THREE} from './engine.js?v=5.76';
export const PHOTON_GAME=Object.freeze({seconds:30,y:1.24,spawnZ:-9.8,catchZ:4.3,maxX:4.85,catchHalfWidth:.94,eyeHeight:1.70,eyeBehind:1.35});
const C=PHOTON_GAME,colors=[0xff5f9c,0x4adfff,0x81ffab,0xffce63,0xbb98ff];
const limit=(v,min,max)=>Math.max(min,Math.min(max,v));
export function catchesPhoton(oldZ,newZ,x,paddleX){
 return oldZ<C.catchZ+.33&&newZ>=C.catchZ-.33&&Math.abs(x-paddleX)<C.catchHalfWidth;
}
// Eigener, zur Laufzeit synthetisierter Space-Soundtrack und kurze Spielsignale.
// Keine externen Audiofiles, keine Netzverbindung, keine bestehende Melodie.
function makeAudio(){
 let ctx=null,master=null,musicBus=null,effectBus=null,sound=true,music=true,next=0,beat=0,closed=false;
 const melody=[57,64,69,71,64,62,69,67,55,62,67,69,62,60,64,67];
 const chords=[[45,52,57,60],[43,50,55,59],[41,48,53,57],[48,55,60,64]];
 const hz=n=>440*2**((n-69)/12);
 function activate(){
  if(closed)return;
  try{
   if(!ctx){const A=window.AudioContext||window.webkitAudioContext;if(!A)return;
    ctx=new A();master=ctx.createGain();master.gain.value=sound?.45:0;
    musicBus=ctx.createGain();musicBus.gain.value=music?.20:0;
    effectBus=ctx.createGain();effectBus.gain.value=.50;musicBus.connect(master);effectBus.connect(master);master.connect(ctx.destination);
   }
   if(ctx.state==='suspended')ctx.resume().catch(()=>{});next=ctx.currentTime+.07;
  }catch{}
 }
 function note(freq,t,duration,volume,bus,type='sine',end=null,attack=.018){
  if(!ctx||!bus||closed)return;
  const o=ctx.createOscillator(),g=ctx.createGain();
  o.type=type;o.frequency.setValueAtTime(freq,t);if(end)o.frequency.exponentialRampToValueAtTime(end,t+duration*.70);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),t+Math.min(attack,duration*.45));g.gain.exponentialRampToValueAtTime(.0001,t+duration);
  o.connect(g);g.connect(bus);o.start(t);o.stop(t+duration+.01);o.onended=()=>{o.disconnect();g.disconnect();};
 }
 function tick(playing){
  if(!ctx||ctx.state!=='running'||!playing||!sound||!music)return;
  if(next<ctx.currentTime-.1)next=ctx.currentTime+.025;
  while(next<ctx.currentTime+.16){
   const n=melody[beat%melody.length];note(hz(n),next,.48,.075,musicBus,'sine',null,.045);
   note(hz(n+12),next+.025,.34,.022,musicBus,'triangle',null,.05);
   if(beat%8===0)for(const m of chords[Math.floor(beat/8)%chords.length])note(hz(m),next,2.85,.042,musicBus,'sine',null,.35);
   if(beat%4===2)note(67,next,.18,.06,musicBus,'sine',34,.012);
   beat++;next+=.37;
  }
 }
 function catchSound(k){if(!ctx||!sound)return;const t=ctx.currentTime,f=hz([72,76,79,81,83][k]);note(f,t,.16,.23,effectBus,'sine',f*1.18);note(f*1.5,t+.038,.21,.11,effectBus,'triangle');}
 function miss(){if(ctx&&sound)note(170,ctx.currentTime,.12,.075,effectBus,'sine',85);}
 function finish(){if(!ctx||!sound)return;[60,64,67,72].forEach((m,i)=>note(hz(m),ctx.currentTime+i*.095,.6,.13,effectBus,'triangle',null,.03));}
 function reset(){beat=0;if(ctx)next=ctx.currentTime+.07;}
 return {activate,tick,catch:catchSound,miss,finish,reset,
  get sound(){return sound;},get music(){return music;},
  setSound(v){sound=v;if(master)master.gain.setTargetAtTime(v?.45:0,ctx.currentTime,.04);if(v)activate();},
  setMusic(v){music=v;if(musicBus)musicBus.gain.setTargetAtTime(v?.20:0,ctx.currentTime,.05);if(v)activate();},
  dispose(){closed=true;if(ctx){ctx.close().catch(()=>{});ctx=null;}}
 };
}
export function launchReward(host,{onBack=()=>{}}={}){
 host.replaceChildren();
 // Die 3D-Szene füllt den gesamten Browser-Viewport, ohne Spielfeld-Rahmen.
 const wrap=document.createElement('div');Object.assign(wrap.style,{position:'fixed',inset:'0',overflow:'hidden',textAlign:'center',color:'#eefcff',background:'#050f1c'});
 const header=document.createElement('div');Object.assign(header.style,{position:'absolute',top:'max(16px, env(safe-area-inset-top))',left:'16px',right:'16px',zIndex:'3',display:'flex',justifyContent:'space-between',alignItems:'center',gap:'10px',flexWrap:'wrap',pointerEvents:'none'});
 const title=document.createElement('h2');title.textContent='Aurora · Photonen-Fang';Object.assign(title.style,{margin:'0',padding:'8px 12px',borderRadius:'8px',background:'#071522d9',fontSize:'clamp(1rem,2vw,1.35rem)'});
 const status=document.createElement('div');Object.assign(status.style,{padding:'9px 14px',border:'1px solid #529bac',borderRadius:'8px',background:'#071522e8',fontVariantNumeric:'tabular-nums',fontWeight:'700',color:'#bdfff3',fontSize:'clamp(.95rem,2vw,1.25rem)'});status.textContent='Photonen: 0 · 30 s';header.append(title,status);
 const area=document.createElement('div');Object.assign(area.style,{position:'absolute',inset:'0',overflow:'hidden',background:'#050f1c',touchAction:'none'});
 const overlay=document.createElement('div');Object.assign(overlay.style,{position:'absolute',inset:'0',display:'grid',placeItems:'center',pointerEvents:'none',zIndex:'2'});
 const prompt=document.createElement('div');Object.assign(prompt.style,{padding:'19px 28px',border:'1px solid #4d909b',borderRadius:'12px',background:'rgba(4,14,26,.88)',fontSize:'clamp(1.05rem,2.4vw,1.5rem)',boxShadow:'0 12px 50px #0008'});
 prompt.textContent='Fange die Photonen mit deinem Lichtfänger!';prompt.style.maxWidth='calc(100vw - 40px)';overlay.append(prompt);area.append(overlay);
 const footer=document.createElement('div');Object.assign(footer.style,{position:'absolute',left:'10px',right:'10px',bottom:'max(12px, env(safe-area-inset-bottom))',zIndex:'3',display:'grid',justifyItems:'center',gap:'8px',pointerEvents:'none'});
 const help=document.createElement('p');help.textContent='← / A: links   ·   → / D: rechts';Object.assign(help.style,{margin:0,padding:'6px 12px',borderRadius:'7px',background:'#071522d9',color:'#cbe2ee',fontSize:'.95rem'});
 const controls=document.createElement('div');Object.assign(controls.style,{display:'flex',flexWrap:'wrap',justifyContent:'center',gap:'8px',pointerEvents:'auto',padding:'6px',background:'#071522c9',borderRadius:'10px'});
 const button=(text,cls='secondary')=>{const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=text;controls.append(b);return b;};
 const replay=button('Runde starten',''),soundButton=button('Ton: ein'),musicButton=button('Musik: ein'),back=button('Zum Abschluss');
 footer.append(help,controls);wrap.append(area,header,footer);host.append(wrap);
 let renderer;try{renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});}catch{prompt.textContent='Die 3D-Belohnung benötigt WebGL.';replay.disabled=soundButton.disabled=musicButton.disabled=true;back.onclick=onBack;return ()=>host.replaceChildren();}
 renderer.setPixelRatio(Math.min(1.75,devicePixelRatio||1));renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.34;
 renderer.domElement.style.display='block';renderer.domElement.style.width='100%';renderer.domElement.style.height='100%';area.prepend(renderer.domElement);
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x040914);scene.fog=new THREE.FogExp2(0x061020,.024);
 // Ich-Perspektive: Die Kamera IST der Spieler. Der Fänger befindet sich
 // unmittelbar vor ihm auf derselben X-Koordinate; der Raum bleibt fest.
 const camera=new THREE.PerspectiveCamera(68,1,.055,100);
 camera.position.set(0,C.eyeHeight,C.catchZ+C.eyeBehind);
 camera.rotation.x=-Math.PI/30; // natürlicher, leicht gesenkter Blick
 function followPlayer(x){camera.position.x=x;camera.updateMatrixWorld(true);}
 const hemisphere=new THREE.HemisphereLight(0x8fcde5,0x27283c,1.55),key=new THREE.DirectionalLight(0xb6e8ff,2.0);
 key.position.set(2,6,6);scene.add(hemisphere,key);
 const backLight=new THREE.PointLight(0x25acf5,30,23,1.65);backLight.position.set(0,2.7,-9);scene.add(backLight);
 const standard=(color,metalness=.4,roughness=.55)=>new THREE.MeshStandardMaterial({color,metalness,roughness});
 const glow=(color)=>new THREE.MeshBasicMaterial({color,toneMapped:false});
 const floor=standard(0x253747,.38,.58),panel=standard(0x112639,.48,.45),trim=standard(0x3c5366,.70,.36),dark=standard(0x08121f,.32,.50),cyan=glow(0x3abcd7),white=glow(0xa5e8f8),amber=glow(0xe2a14b);
 function box(w,h,d,mat,x,y,z,parent=scene){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);parent.add(m);return m;}
 // Raum mit Boden, segmentierten Wänden, Decke, Trägern und echtem
 // perspektivischem Eingangstor. Hinter der Öffnung liegt der Sternhimmel.
 box(12.6,.22,22,floor,0,-.11,-.4);
 box(12.6,.18,22,panel,0,6.7,-.4);
 for(const sign of [-1,1]){
  box(.22,6.55,22,panel,sign*6.30,3.23,-.4);
  box(.20,.24,22,trim,sign*6.11,.15,-.4);
  box(.22,.07,22,cyan,sign*5.98,.30,-.4);
  box(.22,.10,22,cyan,sign*5.98,5.8,-.4);
  for(let z=-9;z<=9;z+=3){
   box(.25,6.38,.20,trim,sign*6.03,3.19,z);
   box(.035,2.4,2.43,dark,sign*6.12,3.10,z+1.37);
   box(.05,.045,2.28,white,sign*6.08,4.16,z+1.37);
   box(.05,.055,.40,amber,sign*6.08,2.13,z+.44);
  }
  box(1.03,6.55,.25,panel,sign*5.79,3.23,-10.58);
  box(.26,5.51,.20,trim,sign*5.30,2.70,-10.36);
  box(.065,4.96,.07,cyan,sign*5.15,2.66,-10.20);
  box(.12,.035,18.8,cyan,sign*5.28,.022,-1.1);
 }
 box(12.6,1.20,.24,panel,0,6.06,-10.58);box(10.6,.18,.30,trim,0,5.42,-10.34);
 box(10.3,.048,.095,cyan,0,5.29,-10.19);
 box(12.6,.54,.24,panel,0,.27,-10.58);box(10.6,.065,.16,cyan,0,.54,-10.20);
 box(12.6,6.50,.23,dark,0,3.15,10.75);
 for(let z=-9;z<=9;z+=3){box(12.3,.16,.24,trim,0,6.49,z);box(2.6,.045,.27,white,0,6.39,z);}
 const grid=new THREE.GridHelper(10.5,14,0x438097,0x203e52);grid.position.set(0,.014,-1.3);scene.add(grid);
 for(let z=-9;z<=5;z+=2)box(10.45,.012,.035,trim,0,.009,z);
 box(10.45,.025,.09,white,0,.022,C.catchZ);
 // Sternhintergrund hinter dem Portal, nicht die Spieloberfläche.
 const stars=new Float32Array(1600*3);
 for(let i=0;i<stars.length;i+=3){stars[i]=(Math.random()-.5)*93;stars[i+1]=(Math.random()-.5)*45;stars[i+2]=-18-Math.random()*48;}
 const starGeo=new THREE.BufferGeometry();starGeo.setAttribute('position',new THREE.BufferAttribute(stars,3));
 scene.add(new THREE.Points(starGeo,new THREE.PointsMaterial({color:0xbbdbff,size:.10,transparent:true,opacity:.9,sizeAttenuation:true,toneMapped:false})));
 const paddle=new THREE.Group();paddle.position.set(0,C.y,C.catchZ);scene.add(paddle);
 const paddleMat=standard(0x304c58,.65,.28),green=glow(0x68ffe0),greenHalo=new THREE.MeshBasicMaterial({color:0x62ffd4,transparent:true,opacity:.15,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false});
 box(1.62,.28,.82,paddleMat,0,-.26,0,paddle);box(1.50,.10,.66,green,0,-.115,0,paddle);
 box(.11,.53,.77,paddleMat,-.81,0,0,paddle);box(.11,.53,.77,paddleMat,.81,0,0,paddle);
 box(.052,.49,.79,green,-.75,0,0,paddle);box(.052,.49,.79,green,.75,0,0,paddle);
 box(1.52,.065,.065,green,0,.275,.34,paddle);box(1.50,.07,.07,green,0,-.10,-.37,paddle);
 const catchRing=new THREE.Mesh(new THREE.TorusGeometry(.36,.035,10,42),green);catchRing.position.set(0,0,.43);paddle.add(catchRing);
 const flash=new THREE.Mesh(new THREE.SphereGeometry(.85,20,14),greenHalo);flash.scale.set(1,.6,.6);flash.visible=false;paddle.add(flash);
 // Kugelmittelpunkte bleiben auf exakt einer X/Z-Ebene. Alle Geschwindigkeiten
 // zeigen in +Z-Richtung, der Fänger bewegt sich ausschliesslich in X-Richtung.
 const glowCanvas=document.createElement('canvas');glowCanvas.width=glowCanvas.height=128;
 const gc=glowCanvas.getContext('2d'),gg=gc.createRadialGradient(64,64,0,64,64,64);gg.addColorStop(0,'rgba(255,255,255,1)');gg.addColorStop(.22,'rgba(255,255,255,.75)');gg.addColorStop(.50,'rgba(255,255,255,.25)');gg.addColorStop(1,'rgba(255,255,255,0)');gc.fillStyle=gg;gc.fillRect(0,0,128,128);
 const glowMap=new THREE.CanvasTexture(glowCanvas);
 const sphere=new THREE.SphereGeometry(.19,24,16),coreGeo=new THREE.SphereGeometry(.086,16,12),trailGeo=new THREE.CylinderGeometry(.035,.075,.65,12),sparkGeo=new THREE.SphereGeometry(.055,8,6);
 const mats=colors.map(color=>glow(color)),core=glow(0xffffff),trailMats=colors.map(color=>new THREE.MeshBasicMaterial({color,transparent:true,opacity:.52,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));
 const sprites=colors.map(color=>new THREE.SpriteMaterial({map:glowMap,color,transparent:true,opacity:.95,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));
 const particles=[],sparks=[],keys=new Set(),audio=makeAudio();
 let raf=0,last=performance.now(),elapsed=0,next=.35,score=0,target=0,playing=false,disposed=false,hitGlow=0,state='ready';
 function resize(){const w=area.clientWidth,h=area.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);camera.aspect=w/h;
  // Normaler Ego-Blick; bei sehr schmalem Fenster etwas mehr Sichtfeld.
  camera.fov=limit(2*Math.atan(Math.tan(68*Math.PI/360)*Math.max(1,1.15/camera.aspect))*180/Math.PI,68,100);camera.updateProjectionMatrix();camera.updateMatrixWorld(true);}
 const ro=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;ro?.observe(area);window.addEventListener('resize',resize);resize();
 function spawn(){const k=Math.floor(Math.random()*colors.length),g=new THREE.Group();
  g.add(new THREE.Mesh(sphere,mats[k]),new THREE.Mesh(coreGeo,core));
  const tail=new THREE.Mesh(trailGeo,trailMats[k]);tail.rotation.x=Math.PI/2;tail.position.z=-.41;g.add(tail);
  const halo=new THREE.Sprite(sprites[k]);halo.scale.set(.92,.92,1);g.add(halo);
  g.position.set((Math.random()*2-1)*C.maxX,C.y,C.spawnZ);scene.add(g);particles.push({g,k,speed:4.3+elapsed*.075+Math.random()*.75});}
 function burst(p,k){for(let i=0;i<12;i++){const m=new THREE.Mesh(sparkGeo,mats[k]);m.position.copy(p);scene.add(m);sparks.push({m,v:new THREE.Vector3((Math.random()-.5)*4,Math.random()*2.7,(Math.random()-.5)*4),age:0});}}
 function reset(){
  audio.activate();audio.reset();particles.splice(0).forEach(p=>scene.remove(p.g));sparks.splice(0).forEach(s=>scene.remove(s.m));
  elapsed=0;next=.32;score=0;target=0;paddle.position.x=0;followPlayer(0);hitGlow=0;playing=true;state='play';last=performance.now();keys.clear();overlay.style.display='none';replay.textContent='Neue Runde';
 }
 function finish(){playing=false;state='done';particles.splice(0).forEach(p=>scene.remove(p.g));prompt.textContent='Geschafft! '+score+' Photonen gefangen.';overlay.style.display='grid';audio.finish();}
 function frame(now){if(disposed)return;const dt=document.hidden?0:Math.min(.10,Math.max(0,(now-last)/1000));last=now;
  if(playing){
   elapsed=Math.min(C.seconds,elapsed+dt);if(elapsed>=C.seconds)finish();
   if(playing&&elapsed>=next){spawn();next=elapsed+Math.max(.28,.66-elapsed*.009);}
   const d=(keys.has('ArrowRight')||keys.has('KeyD')?1:0)-(keys.has('ArrowLeft')||keys.has('KeyA')?1:0);
   target=limit(target+d*8*dt,-C.maxX,C.maxX);paddle.position.x+=(target-paddle.position.x)*Math.min(1,dt*17);
   // Kein Zuschauen von aussen: jede Seitwärtsbewegung verschiebt das Auge.
   followPlayer(paddle.position.x);
   if(playing)for(let i=particles.length-1;i>=0;i--){const p=particles[i],old=p.g.position.z;p.g.position.z+=p.speed*dt;
    if(catchesPhoton(old,p.g.position.z,p.g.position.x,paddle.position.x)){
     score++;hitGlow=.26;audio.catch(p.k);burst(p.g.position,p.k);scene.remove(p.g);particles.splice(i,1);
    }else if(p.g.position.z>5.6){audio.miss();scene.remove(p.g);particles.splice(i,1);}
   }
   status.textContent='Photonen: '+score+'  ·  '+Math.ceil(C.seconds-elapsed)+' s';
  }
  if(state==='done')status.textContent='Photonen: '+score+' · 0 s';
  hitGlow=Math.max(0,hitGlow-dt);flash.visible=hitGlow>0;greenHalo.opacity=.30*hitGlow/.26;
  for(let i=sparks.length-1;i>=0;i--){const p=sparks[i];p.age+=dt;p.m.position.addScaledVector(p.v,dt);p.v.y-=dt*3;p.m.scale.setScalar(Math.max(.01,1-p.age/.55));if(p.age>.55){scene.remove(p.m);sparks.splice(i,1);}}
  audio.tick(playing);renderer.render(scene,camera);raf=requestAnimationFrame(frame);
 }
 // Nur aktive Seitwärtssteuerung: kein Mausverschieben eines externen
 // Fängers mehr. Die Tasten bewegen den Spieler in seinem Raum.
 const down=e=>{if(['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(e.code)){if(playing)keys.add(e.code);e.preventDefault();}};
 const up=e=>keys.delete(e.code),blur=()=>keys.clear();
 const visibility=()=>{if(document.hidden)keys.clear();};
 window.addEventListener('keydown',down);window.addEventListener('keyup',up);window.addEventListener('blur',blur);document.addEventListener('visibilitychange',visibility);
 replay.onclick=reset;replay.focus();soundButton.onclick=()=>{audio.setSound(!audio.sound);soundButton.textContent='Ton: '+(audio.sound?'ein':'aus');};
 musicButton.onclick=()=>{audio.setMusic(!audio.music);musicButton.textContent='Musik: '+(audio.music?'ein':'aus');};back.onclick=()=>{dispose();onBack();};
 function dispose(){
  if(disposed)return;disposed=true;cancelAnimationFrame(raf);ro?.disconnect();window.removeEventListener('resize',resize);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',visibility);audio.dispose();
  const geos=new Set([sphere,coreGeo,trailGeo,sparkGeo,starGeo]),materials=new Set([...mats,...sprites,...trailMats,core]);
  scene.traverse(o=>{if(o.geometry)geos.add(o.geometry);if(o.material)materials.add(o.material);});
  geos.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());glowMap.dispose();renderer.dispose();host.replaceChildren();
 }
 raf=requestAnimationFrame(frame);return dispose;
}
