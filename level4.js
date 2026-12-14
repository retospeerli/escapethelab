// Optik-Labor – Level 4: Additive RGB-Farbmischung.
// Eigenständiges ES-Modul; der bestehende Level-Loader und Türübergang bleiben erhalten.
import {THREE, TABLE, box, createShadowSpotLight} from './engine.js?v=5.32';
import {installWallVideo} from './wall-video.js?v=5.28';

export const INSTRUCTIONS = 'Löse die fünf Stationen: Regenbogenfarben, Farbfilter, Reflexion und Absorption, RGB-Farbmischung und Komplementärfarben. Lies die fünf Ziffern ab und öffne das Türterminal.';
export const MEDIA = Object.freeze({videoSrc:'./assets/video4.mp4',videoTitle:'ADDITIVE RGB-FARBMISCHUNG',wikiPage:'lichtmodelle/das-wellenmodell/farben-mischen'});
export const RGB_VALUES = Object.freeze([0,128,255]);
const CHANNELS = ['Rot','Grün','Blau'];
const SHORT = ['R','G','B'];
const COLORS = [0xff0000,0x00ff00,0x0000ff];
const HEX = ['#ff6767','#62e986','#70aaff'];
const PI = Math.PI;
const V = (x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const M = (color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.72,...extra});
const W = 2.8, H = 2.1, SCREEN_Y = 1.65, RGB_X = 4.0, RGB_Z = -5.54, SCREEN_Z = RGB_Z-2.75, LENS_Z = RGB_Z-.55;
const RADIUS = .69;
export const CIRCLES = Object.freeze([[0,.34],[-.39,-.28],[.39,-.28]].map(Object.freeze));
export const rgbBytes = levels=>levels.map(s=>RGB_VALUES[s]);
export const nextStage = stage=>(stage+1)%3;
export function allColors(){
 const out=[];
 for(let r=0;r<3;r++)for(let g=0;g<3;g++)for(let b=0;b<3;b++)if(r||g||b)out.push([r,g,b]);
 return out;
}
function shuffled(list,random){const a=[...list];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
export function chooseTargets(random=Math.random){
 const pool=shuffled(allColors(),random);
 const full=pool.find(a=>a.every(n=>n!==1)&&a.filter(n=>n===2).length>=2);
 const half=pool.find(a=>a.includes(1)&&a.includes(2));
 return shuffled([full,half,...pool.filter(a=>a!==full&&a!==half).slice(0,2)],random).map(a=>[...a]);
}
export function matchesTargets(targets,answers){
 return targets.length===4&&answers.length===4&&targets.every((a,i)=>a.length===3&&answers[i]?.length===3&&a.every((n,j)=>answers[i][j]===n));
}
// Die drei disjunkten RGB-Kanäle werden additiv in sRGB-Codewerten geschrieben.
// In den Kreisinneren gibt es weder Alpha-Überblendung noch Tonemapping.
export function circleCoverage(x,y,aa=0){
 return CIRCLES.map(([cx,cy])=>{const d=Math.hypot(x-cx,y-cy);return aa?Math.max(0,Math.min(1,(RADIUS-d)/aa+.5)):Number(d<=RADIUS);});
}
export function projectionBytes(levels,x,y,aa=0){return circleCoverage(x,y,aa).map((a,i)=>Math.round(a*RGB_VALUES[levels[i]]));}
function exactColor(levels){const [r,g,b]=rgbBytes(levels);return (r<<16)|(g<<8)|b;}
function canvasMap(c){const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t;}
function label(w,h,value,{fg='#e6edf1',bg='#202a32',size=.56}={}){
 const c=document.createElement('canvas');c.width=512;c.height=Math.max(32,Math.round(512*h/w));
 const ctx=c.getContext('2d'),tex=canvasMap(c);
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));
 const draw=t=>{ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle=fg;ctx.font=`600 ${Math.floor(c.height*size)}px system-ui`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(String(t),c.width/2,c.height/2,c.width*.94);tex.needsUpdate=true;};
 draw(value);return {mesh,draw};
}
function face(parent,w,h,value,x,y,z,opts){const p=label(w,h,value,opts);p.mesh.position.set(x,y,z);parent.add(p.mesh);return p;}
function cylinder(r,h,mat){const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,48),mat);m.castShadow=m.receiveShadow=true;return m;}
function furniture(engine,g){g.updateMatrixWorld(true);engine.addFurniture(g,new THREE.Box3().setFromObject(g));}
function buildProjection(engine,roomLight){
 const c=document.createElement('canvas');c.width=1400;c.height=1050;
 const ctx=c.getContext('2d'),image=ctx.createImageData(c.width,c.height),d=image.data;
 const count=c.width*c.height, coverage=new Uint8Array(count*3), pixel=W/c.width;
 for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
  const a=circleCoverage((x+.5)*pixel-W/2,H/2-(y+.5)*pixel,pixel);
  const i=(y*c.width+x)*3;for(let j=0;j<3;j++)coverage[i+j]=Math.round(a[j]*255);
 }
 const texture=canvasMap(c);texture.generateMipmaps=false;texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;
 const screen=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshBasicMaterial({map:texture,toneMapped:false,transparent:true,opacity:1,depthWrite:true}));
 screen.position.set(RGB_X,SCREEN_Y,SCREEN_Z);screen.renderOrder=20;screen.castShadow=screen.receiveShadow=false;
 // Vor der opaken Projektionsfläche wird die transparente Strahlendarstellung
 // gezeichnet. Die Fläche selbst bleibt dadurch in allen Innenbereichen farbexakt.
 engine.add(screen,{solid:false});
 function draw(levels){const [r,g,b]=rgbBytes(levels),wash=roomLight.bright?.76:0,keep=1-wash;for(let i=0,j=0,k=0;i<count;i++,j+=3,k+=4){d[k]=Math.round(coverage[j]*r/255*keep+175*wash);d[k+1]=Math.round(coverage[j+1]*g/255*keep+175*wash);d[k+2]=Math.round(coverage[j+2]*b/255*keep+175*wash);d[k+3]=255;}ctx.putImageData(image,0,0);texture.needsUpdate=true;}
 return {draw};
}
// Offener, konischer Strahlkörper: beide Ringebenen parallel zur Projektionsfläche.
// Nicht klickbar, kein Schattenwerfer und kein Kollisionsobjekt.
function beamMesh(origin,target,color){
 const p=[],idx=[],n=64;
 for(let i=0;i<=n;i++){const a=i/n*2*PI,cos=Math.cos(a),sin=Math.sin(a);p.push(origin.x+.055*cos,origin.y+.055*sin,origin.z,target.x+RADIUS*cos,target.y+RADIUS*sin,target.z);if(i<n){const j=2*i;idx.push(j,j+1,j+2,j+2,j+1,j+3);}}
 const geom=new THREE.BufferGeometry();geom.setAttribute('position',new THREE.Float32BufferAttribute(p,3));geom.setIndex(idx);geom.computeVertexNormals();
 const material=new THREE.MeshBasicMaterial({color,transparent:true,opacity:0,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false});
 const mesh=new THREE.Mesh(geom,material);mesh.renderOrder=5;mesh.raycast=()=>{};mesh.visible=false;return mesh;
}
function buildProjector(engine,projection,roomLight){
 const state=[0,0,0],root=new THREE.Group();root.name='RGB-Projektor';root.position.set(RGB_X,0,RGB_Z);
 const shell=M(0x35414b,{metalness:.28,roughness:.48}),trim=M(0x19232c,{metalness:.35}),metal=M(0x79838d,{metalness:.6,roughness:.38});
 root.add(box(1.16,.44,.81,shell,0,1.04,-.065));
 root.add(box(1.12,.40,.025,trim,0,1.04,.353));
 for(const x of [-.46,.46])for(const z of [-.38,.24])root.add(box(.12,.025,.12,trim,x,.8125,z));
 engine.add(root,{solid:true});
 const lights=[],lenses=[],beams=[],dials=[];
 for(let i=0;i<3;i++){
  const x=(i-1)*.36,y=1.12,origin=V(x,y,LENS_Z-RGB_Z),target=V(CIRCLES[i][0],SCREEN_Y+CIRCLES[i][1],SCREEN_Z-RGB_Z);
  const ring=cylinder(.091,.075,metal);ring.rotation.x=PI/2;ring.position.set(x,y,-.506);root.add(ring);
  const recess=cylinder(.072,.024,trim);recess.rotation.x=PI/2;recess.position.set(x,y,-.535);root.add(recess);
  const lens=new THREE.Mesh(new THREE.CircleGeometry(.060,48),new THREE.MeshBasicMaterial({color:0x101820,toneMapped:false}));lens.rotation.y=PI;lens.position.copy(origin);root.add(lens);lenses.push(lens);
  const light=new THREE.SpotLight(COLORS[i],0,3.3,Math.atan(RADIUS/origin.distanceTo(target)),.08,1.5);
  light.position.copy(origin);light.target.position.copy(target);root.add(light,light.target);lights.push(light);
  const beam=beamMesh(origin,target,COLORS[i]);beam.position.set(RGB_X,0,RGB_Z);engine.add(beam,{solid:false});beams.push(beam);
  // Rückseite (+Z): fest aufgedruckte Stufenzahlen und drehbarer Knopf.
  const dial=new THREE.Group();dial.name=`${CHANNELS[i]} einstellen`;dial.position.set(x,1.04,.376);
  const base=cylinder(.085,.026,metal);base.rotation.x=PI/2;dial.add(base);
  const rotor=new THREE.Group();rotor.position.z=.031;
  const knob=cylinder(.059,.044,trim);knob.rotation.x=PI/2;rotor.add(knob);
  rotor.add(box(.010,.047,.007,new THREE.MeshBasicMaterial({color:0xe7ebee,toneMapped:false}),0,.022,.025));
  for(let k=0;k<12;k++){const a=k*PI/6;const rib=box(.007,.013,.036,metal,.058*Math.cos(a),.058*Math.sin(a),0);rib.rotation.z=a-PI/2;rotor.add(rib);}
  dial.add(rotor);root.add(dial);dials.push(rotor);
  for(let j=0;j<3;j++){const a=(5-2*j)*PI/6;face(root,.043,.044,j,x+.121*Math.cos(a),1.04+.121*Math.sin(a),.37,{size:.78});}
  face(root,.22,.045,CHANNELS[i],x,.905,.37,{fg:HEX[i],size:.72});
  // Separate interaktive Wurzel: der Gehäusekörper fängt den Klick nicht ab.
  engine.register(dial,{solid:false,interactive:true,hoverHint:`${CHANNELS[i]} einstellen`,onClick(){state[i]=nextStage(state[i]);sync();}});
 }
 function sync(){
  for(let i=0;i<3;i++){
   const s=state[i],strength=s/2,bytes=[0,0,0];bytes[i]=s;
   dials[i].rotation.z=(1-s)*PI/3;
   lenses[i].material.color.setHex(s?exactColor(bytes):0x101820);
   lights[i].intensity=8*strength;
   beams[i].visible=s>0;beams[i].material.opacity=(roomLight.bright?.006:.035)*strength;
  }
  projection.draw(state);
 }
 roomLight.subscribe(sync);sync();
}
function buildCodeBoard(engine,targets,digit,onSolved){
 const board=new THREE.Group();board.position.set(RGB_X+2.87,1.60,SCREEN_Z);board.name='Code-Tafel';
 const border=M(0x425460,{emissive:0x17242a,emissiveIntensity:.20}),back=M(0x222d36);
 face(board,.18,.12,"4",-1.10,-.48,.043,{size:.75});
 board.add(box(2.59,1.47,.05,border,0,0,-.014),box(2.47,1.35,.04,back,0,0,.006));
 engine.add(board,{solid:false});
 const entries=targets.map(()=>[0,0,0]);let solved=false;
 const reward=face(board,.20,.18,String(digit),1.03,-.48,.045,{bg:"#12382b",fg:"#b7ffda",size:.82});reward.mesh.visible=false;
 targets.forEach((levels,i)=>{
  const x=(i-1.5)*.60;
  face(board,.15,.10,String(i+1),x,.54,.033,{size:.67});
  const swatch=new THREE.Mesh(new THREE.PlaneGeometry(.47,.40),new THREE.MeshBasicMaterial({color:exactColor(levels),toneMapped:false}));
  swatch.position.set(x,.25,.038);board.add(swatch);
  for(let k=0;k<3;k++){
   const bx=x+(k-1)*.158;
   face(board,.136,.073,SHORT[k],bx,-.035,.034,{fg:HEX[k],size:.75});
   const key=new THREE.Group();key.name=`${i+1} · ${CHANNELS[k]}`;key.position.set(bx,-.175,.054);
   key.add(box(.140,.169,.042,M(0x3b4a54)));
   const number=face(key,.116,.128,'0',0,0,.023,{size:.79});board.add(key);
   engine.register(key,{solid:false,interactive:true,hoverHint:`Feld ${i+1}: ${CHANNELS[k]} einstellen`,onClick(){if(solved)return;entries[i][k]=nextStage(entries[i][k]);number.draw(entries[i][k]);}});
  }
 });
 const check=new THREE.Group();check.position.set(0,-.48,.052);check.name='Code prüfen';
 const checkMat=M(0x3a4d55,{emissive:0x29434b,emissiveIntensity:.25});check.add(box(.64,.19,.045,checkMat));face(check,.59,.15,'Code prüfen',0,0,.025,{size:.51});board.add(check);
 engine.register(check,{solid:false,interactive:true,hoverHint:'Code prüfen',onClick(){
  if(solved)return;
  if(!matchesTargets(targets,entries)){engine.audio.play('error');engine.showInteractionNotice('Noch nicht richtig.');return;}
  solved=true;border.color.setHex(0x21875b);border.emissive.setHex(0x28df83);border.emissiveIntensity=1.05;checkMat.color.setHex(0x1d784c);checkMat.emissive.setHex(0x1de480);checkMat.emissiveIntensity=.6;
  reward.mesh.visible=true;onSolved();
 }});
}
function installResearchComputer(engine,roomLight){
 // Dieselben Monitorproportionen und dieselbe Browser-UI wie in Level 3.
 const desk=new THREE.Group();desk.position.set(7.91,0,1.4);desk.rotation.y=-PI/2;
 const dark=M(0x26333e,{roughness:.48}),metal=M(0x586672,{metalness:.55}),keys=M(0x53616d);
 desk.add(box(1.65,.10,.85,M(0x8b7358),0,.75,0));
 for(const x of [-.72,.72])for(const z of [-.32,.32])desk.add(box(.09,.70,.09,metal,x,.35,z));
 furniture(engine,desk);roomLight.add(desk,-.57,.30);
 const pc=new THREE.Group();pc.name='Recherche-Computer';pc.position.set(0,TABLE.y,0);desk.add(pc);
 pc.add(box(.31,.025,.23,metal,0,.0125,-.22),box(.046,.21,.048,metal,0,.13,-.22),box(.65,.40,.055,dark,0,.40,-.22));
 const c=document.createElement('canvas');c.width=1024;c.height=592;const ctx=c.getContext('2d');
 ctx.fillStyle='#f5f8fc';ctx.fillRect(0,0,1024,592);ctx.fillStyle='#1554a0';ctx.fillRect(0,0,1024,128);ctx.fillStyle='#fff';ctx.font='600 52px system-ui';ctx.fillText('Licht- und Optik-Wiki',45,83,935);
 ctx.fillStyle='#194f8a';ctx.font='700 60px system-ui';ctx.fillText('Farben mischen',65,236);
 // Schematische Startgrafik auf dunklem Feld; keine vorgetäuschte Wiki-Kopie.
 ctx.globalCompositeOperation='source-over';ctx.fillStyle='#111821';ctx.fillRect(270,285,484,270);
 ctx.globalCompositeOperation='lighter';for(let i=0;i<3;i++){ctx.fillStyle=['#ff0000','#00ff00','#0000ff'][i];ctx.beginPath();ctx.arc(512+CIRCLES[i][0]*180,420-CIRCLES[i][1]*180,103,0,2*PI);ctx.fill();}ctx.globalCompositeOperation='source-over';
 const screen=new THREE.Mesh(new THREE.PlaneGeometry(.608,.352),new THREE.MeshBasicMaterial({map:canvasMap(c),toneMapped:false}));screen.position.set(0,.407,-.19);pc.add(screen);
 pc.add(box(.44,.022,.155,dark,-.025,.011,.12));
 for(let r=0;r<5;r++)for(let k=0;k<14;k++)if(r!==4||k<3||k>10)pc.add(box(.025,.008,.021,keys,-.025+(k-6.5)*.03,.026,.12+(r-2)*.027));
 pc.add(box(.23,.008,.021,keys,-.025,.027,.178));
 const mouse=new THREE.Mesh(new THREE.SphereGeometry(.5,24,16),dark);mouse.scale.set(.065,.035,.11);mouse.position.set(.31,.0175,.12);pc.add(mouse);
 engine.register(pc,{interactive:true,solid:true,compoundCollider:true,hoverHint:'Licht- und Optik-Wiki öffnen',onClick(){engine.requestResearch(pc,{page:MEDIA.wikiPage});}});
}
export function buildLevel(engine){
 engine.interactionReach=1.80;
 const previous={ambient:engine.ambientLight.intensity,main:engine.mainLight.intensity,fill:engine.fillLight.intensity,ceiling:engine.ceilingLightMaterial.emissiveIntensity};
 let experiments=null;
 const roomLight=installRoomLighting(engine);
 engine.setCleanup(()=>{experiments?.dispose();roomLight.dispose();engine.wallMedia?.dispose();engine.ambientLight.intensity=previous.ambient;engine.mainLight.intensity=previous.main;engine.fillLight.intensity=previous.fill;engine.ceilingLightMaterial.emissiveIntensity=previous.ceiling;});
 engine.setMainTableVisible(false);
 // Wandnaher RGB-Tisch, seitlich freie Bedienung der Code-Tafel.
 const rgbTable=bench(engine,RGB_X,-6.65,2.8,3.26,0);roomLight.add(rgbTable,1.15,1.44);
 const wall=new THREE.Group();wall.add(box(W+.12,H+.12,.04,M(0xf2f2f2,{roughness:1,metalness:0}),RGB_X,SCREEN_Y,SCREEN_Z-.024));engine.add(wall,{solid:false});
 const projection=buildProjection(engine,roomLight);buildProjector(engine,projection,roomLight);
 const digits=Array.from({length:5},()=>String(Math.floor(Math.random()*10))),done=Array(5).fill(false);
 const mark=i=>{done[i]=true;};
 buildCodeBoard(engine,chooseTargets(),digits[3],()=>{mark(3);engine.audio.play('confirm');});
 experiments=installExperiments(engine,{digits,onSolved:mark,roomLight});engine.setUpdate(dt=>experiments.update(dt));
 const terminal=new THREE.Group();terminal.name='Tür-Keypad';terminal.position.set(1.99,1.66,-8.16);terminal.add(box(.65,.78,.18,M(0x263740)));face(terminal,.55,.12,'PIN · •••••',0,.29,.092,{bg:'#0b2523',fg:'#8be2b9'});
 for(let i=0;i<12;i++){const x=(i%3-1)*.165,y=.10-Math.floor(i/3)*.14;terminal.add(box(.13,.108,.036,M(0x697c83),x,y,.10));face(terminal,.11,.087,['1','2','3','4','5','6','7','8','9','C','0','OK'][i],x,y,.121);}
 engine.register(terminal,{interactive:true,hoverHint:'Tür-Keypad',onClick(){engine.requestCode({title:'Tür-Keypad · Labor 4',numeric:true,length:5,source:terminal,check:value=>done.every(Boolean)&&value===digits.join('')});}});
 installResearchComputer(engine,roomLight);
 installWallVideo(engine,{videoSrc:MEDIA.videoSrc,videoTitle:MEDIA.videoTitle,compact:true,clickToPower:true,nativeFallback:true});
 roomLight.addWall();
}

// Experimentierstationen – vollständig in Level 4 integriert.
const experimentMaterial=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.68,...extra});
const basic=color=>new THREE.MeshBasicMaterial({color,toneMapped:false});
const channels=[0xff0000,0x00ff00,0x0000ff];
const samples=[['Rot',0xff0000],['Grün',0x00ff00],['Blau',0x0000ff],['Gelb',0xffff00],['Magenta',0xff00ff],['Cyan',0x00ffff],['Weiss',0xffffff],['Schwarz',0x000000]];
function texture(c){const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;}
function panel(w,h,paint){const c=document.createElement('canvas');c.width=1400;c.height=Math.round(1400*h/w);const ctx=c.getContext('2d');paint(ctx,c.width,c.height);return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:texture(c),toneMapped:false}));}
function text(c,s,x,y,size=40,color='#edf3f5',align='left'){c.font=`600 ${size}px system-ui`;c.fillStyle=color;c.textAlign=align;c.textBaseline='middle';c.fillText(s,x,y);}
function board(engine,x,y,z,yaw,w,h,paint){const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=yaw;g.add(box(w+.08,h+.08,.045,experimentMaterial(0x43515b),0,0,-.025));g.add(panel(w,h,paint));engine.add(g,{solid:false});return g;}
function bench(engine,x,z,w=2.5,d=1.0,yaw=0){const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=yaw;const metal=experimentMaterial(0x48565d,{metalness:.4});g.add(box(w,.10,d,experimentMaterial(0x7a746a),0,.75,0));for(const a of [-w/2+.13,w/2-.13])for(const b of [-d/2+.13,d/2-.13])g.add(box(.10,.70,.10,metal,a,.35,b));g.updateMatrixWorld(true);engine.addFurniture(g,new THREE.Box3().setFromObject(g));return g;}
function key(engine,parent,x,z,caption,action,{w=.35,d=.15,color=0x34444e}={}){const g=new THREE.Group();g.position.set(x,TABLE.y,z);g.name=caption;const mat=experimentMaterial(color,{emissive:0x354c56,emissiveIntensity:.25});g.add(box(w,.011,d,mat,0,.0055,0));const f=panel(w-.016,d-.012,(c,W,H)=>{c.fillStyle='#24343d';c.fillRect(0,0,W,H);text(c,caption,W/2,H/2,Math.min(H*.43,W/(caption.length*.62)), '#e6f0f3','center');});f.rotation.x=-PI/2;f.position.y=.012;g.add(f);parent.add(g);engine.register(g,{solid:false,interactive:true,hoverHint:caption,onClick:action});return mat;}

function installRoomLighting(engine){
 const switches=[],listeners=[];let bright=true;
 const overhead=[];for(const x of [-5,5])for(const z of [-5,5]){const l=new THREE.PointLight(0xffffff,0,15,1.5);l.position.set(x,5.5,z);engine.add(l,{solid:false});overhead.push(l);}
 function sync(notify=true){engine.ambientLight.intensity=bright?1.6:.20;engine.mainLight.intensity=bright?100:10;engine.fillLight.intensity=bright?48:5;engine.ceilingLightMaterial.emissiveIntensity=bright?.8:.15;overhead.forEach(l=>l.intensity=bright?35:3);switches.forEach(({rocker,led})=>{rocker.rotation.x=bright?-.10:.10;led.emissiveIntensity=bright?0:.32;led.color.setHex(bright?0x544b40:0xad6026);});if(notify)listeners.forEach(fn=>fn(bright));}
 function toggle(){bright=!bright;sync();}
 function make(parent,x,y,z,wall=false){const mount=new THREE.Group();mount.position.set(x,y,z);parent.add(mount);if(wall)mount.rotation.x=PI/2;
  const root=new THREE.Group();root.name='Raumlicht';mount.add(root);
  const housing=M(0x9b9b96,{roughness:.84}),plastic=M(0xd2d1c9,{roughness:.70}),led=M(0x544b40,{emissive:0xff8a27,emissiveIntensity:0,roughness:.8});
  root.add(box(.115,.014,.115,housing,0,.007,0));const rocker=new THREE.Group();rocker.position.y=.019;rocker.add(box(.082,.017,.089,plastic),box(.024,.003,.006,led,0,.009,.027));root.add(rocker);
  const plaque=label(.19,.045,'Raumlicht',{bg:'#42474b',fg:'#e3e1d7',size:.56});plaque.mesh.rotation.x=-PI/2;plaque.mesh.position.set(0,.009,-.086);mount.add(plaque.mesh);
  engine.register(root,{solid:false,interactive:true,hoverHint:'Raumlicht',onClick:toggle});switches.push({rocker,led});sync(false);
 }
 sync();return {get bright(){return bright;},subscribe(fn){listeners.push(fn);fn(bright);},add(t,x,z){make(t,x,TABLE.y,z);},addWall(){const g=new THREE.Group();g.position.set(2.13,1.35,8.27);g.rotation.y=PI;engine.add(g,{solid:false});make(g,0,0,0,true);},dispose(){listeners.length=0;}};
}

function rayLine(parent,points,color,opacity=.8){const o=new THREE.Line(new THREE.BufferGeometry().setFromPoints(points),new THREE.LineBasicMaterial({color,transparent:true,opacity,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));o.raycast=()=>{};o.renderOrder=3;parent.add(o);return o;}
// Spektrale Brechung an zwei Grenzflächen eines Glasprismas. Cauchy-Modell für Kronglas.
export const PRISM_TRI=[[-.23,.24],[0,-.22],[.23,.24]];
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
const norm=a=>{const l=Math.hypot(...a);return a.map(x=>x/l);};
const add=(a,b,t=1)=>a.map((x,i)=>x+t*b[i]);
function hitTriangle(p,d){let best=null;for(let i=0;i<3;i++){const a=PRISM_TRI[i],b=PRISM_TRI[(i+1)%3],e=add(b,a,-1),q=add(a,p,-1),den=cross(d,e);if(Math.abs(den)<1e-10)continue;const t=cross(q,e)/den,u=cross(q,d)/den;if(t>1e-5&&u>=0&&u<=1&&(!best||t<best.t)){let n=norm([e[1],-e[0]]);if(n[0]*d[0]+n[1]*d[1]>0)n=n.map(x=>-x);best={p:add(p,d,t),n,t};}}return best;}
function refract(d,n,ratio){const cos=-(d[0]*n[0]+d[1]*n[1]),k=1-ratio*ratio*(1-cos*cos);return k<0?null:norm(add(d.map(x=>ratio*x),n,ratio*cos-Math.sqrt(k)));}
export function prismRay(wavelength){const start=[-1.22,-.05],d=[1,0],n=1.504+.0042/(wavelength/1000)**2,a=hitTriangle(start,d);if(!a)return null;const inside=refract(d,a.n,1/n);if(!inside)return null;const b=hitTriangle(a.p,inside);if(!b)return null;const out=refract(inside,b.n,n);if(!out||out[0]<=0)return null;return [start,a.p,b.p,add(b.p,out,(.99-b.p[0])/out[0])];}
function spectralColor(w){let r=0,g=0,b=0;if(w<440){r=(440-w)/60;b=1;}else if(w<490){g=(w-440)/50;b=1;}else if(w<510){g=1;b=(510-w)/20;}else if(w<580){r=(w-510)/70;g=1;}else if(w<645){r=1;g=(645-w)/65;}else r=1;const f=w<420?.55+.45*(w-380)/40:w>700?.55+.45*(740-w)/40:1;return new THREE.Color().setRGB(r*f,g*f,b*f,THREE.SRGBColorSpace);}
const shuffle=(a,random=Math.random)=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
export const RAINBOW=['Rot','Orange','Gelb','Hellgrün','Grün','Cyan','Blau','Violett'];
const rainbowHex=['#ff2525','#ff9225','#ffe637','#aaff22','#30cf51','#00dfee','#315cff','#a34bff'];
export const rainbowCorrect=a=>a.length===RAINBOW.length&&a.every((n,i)=>n===i);
// Idealisierte spektrale Durchlassbereiche der drei Absorptionsfilter.
export function filterPass(filter,w){switch(filter){case 'Gelb':return w>=500;case 'Cyan':return w<=565;case 'Magenta':return w<500||w>=600;case 'Rot':return w>=600;case 'Grün':return w>=500&&w<=565;case 'Blau':return w<500;default:return true;}}
const SM=1.35, LM=.48, FM=.84;
export function enlargedRay(w){const p=prismRay(w);if(!p)return null;const [x,z]=p[2],slope=(p[3][1]-z)/(p[3][0]-x),lz=z+(LM-x)*slope;
 const ref=prismRay(550),refSlope=(ref[3][1]-ref[2][1])/(ref[3][0]-ref[2][0]),axisZ=ref[2][1]+(LM-ref[2][0])*refSlope;
 // Dünne negative Zylinderlinse, paraxiale Näherung: f = -0.045 m.
 const outSlope=slope+(lz-axisZ)/.045;
 return [...p.slice(0,3),[LM,lz],[FM,lz+(FM-LM)*outSlope],[SM,lz+(SM-LM)*outSlope]];
}
function prismModel(){const shape=new THREE.Shape();PRISM_TRI.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));shape.closePath();const geom=new THREE.ExtrudeGeometry(shape,{depth:.31,bevelEnabled:false});geom.rotateX(-PI/2);const g=new THREE.Group();g.name='Glasprisma';const glass=new THREE.Mesh(geom,new THREE.MeshPhysicalMaterial({color:0xcde9f1,transparent:true,opacity:.30,roughness:.10,metalness:0,side:THREE.DoubleSide,depthWrite:false}));glass.castShadow=false;g.add(glass,new THREE.LineSegments(new THREE.EdgesGeometry(geom),new THREE.LineBasicMaterial({color:0x9ecbd7,transparent:true,opacity:.85})));return g;}
function digitDisplay(parent,x,y,z,digit){const p=panel(.18,.17,(c,W,H)=>{c.fillStyle='#12382b';c.fillRect(0,0,W,H);text(c,String(digit),W/2,H/2,H*.82,'#b7ffda','center');});p.position.set(x,y,z);parent.add(p);p.visible=false;return ()=>{p.visible=true;};}
function prismStation(engine,prism,digit,onSolved,roomLight){
 const t=bench(engine,-7.39,-4.45,3.65,1.96,PI/2),y=1.07;
 const taskTable=bench(engine,-7.91,-7.04,1.40,.90,PI/2);roomLight.add(taskTable,.44,.33);
 // Fassung nahe der vorderen Tischkante; Spektrum fächert zur Rückseite auf.
 const g=new THREE.Group();g.position.z=.53;t.add(g);
 const lens=box(.045,.105,.105,basic(0xffffff),-1.249,y,.05);g.add(box(.34,.32,.29,experimentMaterial(0x3d4850),-1.43,1.00,.05),lens);
 const pad=box(.58,.055,.64,experimentMaterial(0x34444c),0,.8275,-.02);g.add(pad);
 const hint=panel(.55,.18,(c,W,H)=>{c.fillStyle='#24343d';c.fillRect(0,0,W,H);text(c,'Finde das Prisma',W/2,H*.31,H*.25,'#fff','center');text(c,'im Labor',W/2,H*.72,H*.25,'#fff','center');});hint.rotation.x=-PI/2;hint.position.set(0,.857,-.02);g.add(hint);
 let mounted=false,on=true,filter='Kein Filter',done=false,installedFilter=null;
 const wavelengths=Array.from({length:61},(_,i)=>400+5*i),paths=wavelengths.map(w=>enlargedRay(w).map(([x,z])=>[x,-z])),zs=paths.map(p=>p[5][1]),minZ=Math.min(...zs),maxZ=Math.max(...zs),midZ=(minZ+maxZ)/2,span=maxZ-minZ;
 const screenWidth=span*2,screen=box(.035,.54,screenWidth,experimentMaterial(0xe3e5e4,{roughness:1}),SM+.02,1.12,midZ);g.add(screen,box(.12,.05,screenWidth+.04,experimentMaterial(0x43515a),SM+.02,.825,midZ));
 const lz=paths[30][3][1];const magnifier=new THREE.Mesh(new THREE.BoxGeometry(.026,.28,.19),new THREE.MeshPhysicalMaterial({color:0xb9dfe9,transparent:true,opacity:.22,roughness:.1,depthWrite:false}));magnifier.position.set(LM,y,lz);g.add(magnifier,box(.12,.055,.24,experimentMaterial(0x34444c),LM,.8275,lz));
 const fzs=paths.map(p=>p[4][1]),fmin=Math.min(...fzs),fmax=Math.max(...fzs);const filterZ=(fmin+fmax)/2,fw=fmax-fmin+.08,fh=.30;
 // Physische Tischfassung: Bodenplatte und zwei Führungsschienen; kein Glas ohne eingesetztes Objekt.
 const holder=new THREE.Group();holder.position.set(FM,.80,filterZ);g.add(holder);
 const mountMat=experimentMaterial(0x35434b);
 const mountBase=box(.13,.04,fw+.10,mountMat,0,.02,0);holder.add(mountBase);
 for(const x of [-.047,.047])holder.add(box(.025,.048,fw+.06,mountMat,x,.064,0));
 const slot=new THREE.Mesh(new THREE.BoxGeometry(.10,fh+.07,fw+.08),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));slot.position.y=.04+(fh+.07)/2;slot.visible=false;holder.add(slot);
 const ghost=new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(.025,fh,fw)),new THREE.LineBasicMaterial({color:0xffffff,transparent:true,opacity:.48,depthWrite:false}));ghost.position.y=.04+fh/2;ghost.visible=false;ghost.raycast=()=>{};holder.add(ghost);
 const filters=new Map();
 function aimMount(obj){engine.setRay();holder.updateWorldMatrix(true,true);const h=engine.ray.intersectObject(slot,false)[0];if(!h||h.distance>engine.interactionReach||!engine.withinReach(obj))return false;const target=holder.localToWorld(V(0,.04,0));if(target.distanceTo(engine.camera.position)>engine.interactionReach)return false;for(const hit of engine.ray.intersectObjects(engine.scene.children,true)){if(hit.distance>=h.distance-.008)break;if(!hit.object.isMesh||engine.related(hit.object,obj)||engine.related(hit.object,holder))continue;let visible=true;for(let n=hit.object;n;n=n.parent)if(!n.visible){visible=false;break;}if(visible&&hit.object.material?.transparent!==true)return false;}return true;}
 const palette=[['Rot',0xff0000],['Grün',0x00ff00],['Blau',0x0000ff],['Gelb',0xffff00],['Cyan',0x00ffff],['Magenta',0xff00ff]];
 palette.forEach(([name,color],i)=>{const obj=new THREE.Group();obj.name=name+'filter';const frame=experimentMaterial(0x38454e),glass=new THREE.MeshPhysicalMaterial({color,transparent:true,opacity:.43,roughness:.22,depthWrite:false,side:THREE.DoubleSide});
 const plate=box(.012,fh-.026,fw-.026,glass,0,fh/2,0);plate.castShadow=false;obj.add(plate);
 for(const z of [-fw/2+.006,fw/2-.006])obj.add(box(.025,fh,.012,frame,0,fh/2,z));for(const y of [.007,fh-.007])obj.add(box(.025,.014,fw,frame,0,y,0));obj.add(box(.066,.020,fw+.018,frame,0,.010,0));
 // Sechs Filter auf der seitlichen Tischverlängerung, ausserhalb des Strahlengangs.
 obj.position.copy(taskTable.localToWorld(V(-.43+(i%3)*.43,.80,-.28+Math.floor(i/3)*.18)));obj.quaternion.copy(taskTable.getWorldQuaternion(new THREE.Quaternion())).multiply(new THREE.Quaternion().setFromAxisAngle(V(0,1,0),PI/2));
 filters.set(obj,{name,color});engine.register(obj,{draggable:true,rotatable:false,solid:true,surface:'both',lift:.10,hoverHint:name+'filter',isMounted:()=>installedFilter===obj,onGrab(){if(installedFilter===obj){installedFilter=null;filter='Kein Filter';sync();}return true;},onHeldPlace(){if(!aimMount(obj))return null;if(installedFilter)return false;obj.position.copy(holder.localToWorld(V(0,.04,0)));obj.quaternion.copy(holder.getWorldQuaternion(new THREE.Quaternion()));installedFilter=obj;filter=name;ghost.visible=false;sync();return true;}});
 });
 function update(){const held=engine.held,f=filters.get(held);ghost.visible=!!f&&!installedFilter&&aimMount(held);if(ghost.visible)ghost.material.color.setHex(f.color);}

 const source=new THREE.SpotLight(0xffffff,0,1.22,.055,.08,1);source.position.set(-1.22,y,.05);source.target.position.set(0,y,.05);g.add(source,source.target);
 const light=new THREE.Group(),straight=new THREE.Group();g.add(light,straight);
 function whiteBeam(parent,a,b){const delta=b.clone().sub(a),mesh=new THREE.Mesh(new THREE.CylinderGeometry(.006,.006,delta.length(),12),new THREE.MeshBasicMaterial({color:0xffffff,toneMapped:false}));mesh.position.copy(a).lerp(b,.5);mesh.quaternion.setFromUnitVectors(V(0,1,0),delta.normalize());mesh.raycast=()=>{};parent.add(mesh);}
 whiteBeam(light,...paths[0].slice(0,2).map(([x,z])=>V(x,y,z)));
 rayLine(light,paths[30].slice(1,3).map(([x,z])=>V(x,y,z)),0xffffff,.8);
 const outgoing=[];wavelengths.forEach((w,i)=>{if(i%5!==0)return;const p=paths[i];rayLine(light,p.slice(2,5).map(([x,z])=>V(x,y,z)),spectralColor(w),.8);outgoing.push([w,rayLine(light,p.slice(4).map(([x,z])=>V(x,y,z)),spectralColor(w),.85)]);});
 const spec=document.createElement('canvas');spec.width=1024;spec.height=96;const sc=spec.getContext('2d'),tex=texture(spec);
 const spectrum=new THREE.Mesh(new THREE.PlaneGeometry(span,.16),new THREE.MeshBasicMaterial({map:tex,toneMapped:false,side:THREE.DoubleSide,transparent:true,alphaTest:.01}));spectrum.rotation.y=-PI/2;spectrum.position.set(SM+.001,y,midZ);light.add(spectrum);
 // Ohne Prisma durchläuft das Weisslicht den geraden Strahlengang.
 whiteBeam(straight,V(-1.22,y,.05),V(SM,y,.05));
 function sync(){light.visible=on&&mounted;straight.visible=on&&!mounted;source.intensity=on?2:0;lens.material.color.setHex(on?0xffffff:0x34434b);hint.visible=!mounted;outgoing.forEach(([w,o])=>o.visible=filterPass(filter,w));sc.clearRect(0,0,spec.width,spec.height);for(let i=0;i<spec.width;i++){const z=minZ+span*(i+.5)/spec.width;let j=0;while(j<zs.length-2&&zs[j+1]<z)j++;const f=(z-zs[j])/(zs[j+1]-zs[j]),w=wavelengths[j]+5*f;if(filterPass(filter,w)){sc.fillStyle='#'+spectralColor(w).getHexString();sc.fillRect(i,0,1,spec.height);}}tex.needsUpdate=true;}
 key(engine,t,-1.43,.38,'Weisslicht schalten',()=>{on=!on;sync();},{w:.50,d:.12});
 roomLight.add(t,1.49,.38);
 // Nur ein tatsächlicher Blicktreffer auf die Fassung in Reichweite rastet ein.
 const options=engine.objects.get(prism);Object.assign(options,{isMounted:()=>mounted,onGrab(){mounted=false;sync();return true;},onHeldPlace(){engine.setRay();const hits=engine.ray.intersectObject(pad,false);const h=hits[0];if(!h||h.distance>engine.interactionReach||!engine.withinReach(prism))return null;for(const hit of engine.ray.intersectObjects(engine.scene.children,true)){if(hit.distance>=h.distance-.004)break;if(!hit.object.isMesh||engine.related(hit.object,prism))continue;let visible=true;for(let node=hit.object;node;node=node.parent)if(!node.visible){visible=false;break;}if(visible&&hit.object!==hint&&hit.object.material?.transparent!==true)return null;}const target=g.localToWorld(V(0,.855,0));if(target.distanceTo(engine.camera.position)>engine.interactionReach)return false;prism.position.copy(target);prism.quaternion.copy(g.getWorldQuaternion(new THREE.Quaternion())).multiply(new THREE.Quaternion().setFromAxisAngle(V(0,1,0),PI));mounted=true;sync();return true;}});
 hint.raycast=()=>{};
 const rayMaterials=[];for(const root of [light,straight])root.traverse(o=>{if(o.isLine||o.isMesh&&o!==spectrum){const m=o.material;if(m){m.transparent=true;rayMaterials.push([m,m.opacity]);}}});
 roomLight.subscribe(bright=>{spectrum.material.opacity=bright?.22:1;for(const [m,opacity] of rayMaterials)m.opacity=opacity*(bright?.24:1);});
 const sorting=board(engine,-8.34,1.80,-7.04,PI/2,1.31,1.45,(c,W,H)=>{c.fillStyle='#192730';c.fillRect(0,0,W,H);text(c,'1 · Regenbogenfarben ordnen',W/2,H*.055,Math.min(64,H*.044),'#fff','center');});
 const pool=shuffle(RAINBOW.map((_,i)=>i)),order=[];const showDigit=digitDisplay(sorting,.53,.61,.032,digit);
 const rowH=.126,stackH=rowH*RAINBOW.length;
 const result=panel(.51,stackH,(c,W,H)=>{});result.position.set(.32,-.025,.028);sorting.add(result);
 function refresh(){const cv=result.material.map.image,c=cv.getContext('2d');for(let i=0;i<RAINBOW.length;i++){c.fillStyle=order[i]===undefined?'#41515b':rainbowHex[order[i]];const y0=Math.round(i*cv.height/RAINBOW.length),y1=Math.round((i+1)*cv.height/RAINBOW.length);c.fillRect(0,y0,cv.width,y1-y0);}result.material.map.needsUpdate=true;}
 pool.forEach((n,i)=>{const k=new THREE.Group();k.position.set(-.32,-.025+stackH/2-(i+.5)*rowH,.04);k.name=RAINBOW[n];k.add(box(.51,rowH,.022,experimentMaterial(0x46535b)));const f=panel(.51,rowH,(c,W,H)=>{c.fillStyle=rainbowHex[n];c.fillRect(0,0,W,H);text(c,RAINBOW[n],W/2,H/2,H*.35,'#101820','center');});f.position.z=.012;k.add(f);sorting.add(k);engine.register(k,{solid:false,interactive:true,hoverHint:RAINBOW[n],onClick(){if(done||!mounted)return;if(order.includes(n))order.splice(order.indexOf(n),1);else order.push(n);refresh();}});});
 key(engine,taskTable,-.38,.25,'Reihe prüfen',()=>{if(done)return;if(!mounted||!on){engine.showInteractionNotice('Finde das Prisma im Labor und schalte das Weisslicht ein.');return;}if(!rainbowCorrect(order)){engine.audio.play('error');engine.showInteractionNotice('Noch nicht richtig.');order.length=0;refresh();return;}done=true;showDigit();onSolved();engine.audio.play('confirm');},{w:.45,d:.12});
 key(engine,taskTable,.05,.25,'Zurücksetzen',()=>{if(!done){order.length=0;refresh();}},{w:.38,d:.12});refresh();sync();
 return {update};
}
// Vier unterschiedliche Filter pro Levelstart; Antwortpalette bleibt immer dieselbe.
export const FILTERS=Object.freeze([['Rot',0xff0000],['Grün',0x00ff00],['Blau',0x0000ff],['Gelb',0xffff00],['Cyan',0x00ffff],['Magenta',0xff00ff]].map(Object.freeze));
export function chooseFilterQuestions(random=Math.random){return shuffle(FILTERS.map(([name])=>name),random).slice(0,4);}
export function checkFilterAnswers(targets,answers){return targets.length===4&&answers.length===4&&targets.every((name,i)=>name===answers[i]);}
function paintFilterSpectrum(c,W,H,filter){
 const wavelengths=Array.from({length:61},(_,i)=>400+5*i),zs=wavelengths.map(w=>-enlargedRay(w)[5][1]);
 const min=Math.min(...zs),max=Math.max(...zs);c.fillStyle='#353b40';c.fillRect(0,0,W,H);
 for(let i=0;i<W;i++){const z=min+(max-min)*(i+.5)/W;let j=0;while(j<zs.length-2&&zs[j+1]<z)j++;const w=wavelengths[j]+5*(z-zs[j])/(zs[j+1]-zs[j]);if(filterPass(filter,w)){c.fillStyle='#'+spectralColor(w).getHexString();c.fillRect(i,0,1,H);}}
}
function filterStation(engine,digit,onSolved,roomLight){
 // Westwand: freie Nische zwischen Prisma- und Komplementärstation.
 const t=bench(engine,-7.91,-1.94,1.12,.90,PI/2);roomLight.add(t,.40,.30);
 const root=board(engine,-8.34,1.73,-1.94,PI/2,1.20,1.40,(c,W,H)=>{c.fillStyle='#192730';c.fillRect(0,0,W,H);text(c,'2 · Welcher Filter passt?',W/2,H*.065,H*.037,'#fff','center');});
 const targets=chooseFilterQuestions(),answers=Array(4).fill(null),choices=[];let done=false;
 const showDigit=digitDisplay(root,.48,.58,.04,digit);
 targets.forEach((name,i)=>{const y=.39-i*.27;const spec=panel(1.04,.10,(c,W,H)=>paintFilterSpectrum(c,W,H,name));spec.position.set(0,y+.035,.026);root.add(spec);const row=[];
  FILTERS.forEach(([filter,color],j)=>{const g=new THREE.Group();g.name=filter+'filter';g.position.set((j-2.5)*.175,y-.082,.045);const edge=basic(0x66737a);g.add(box(.151,.094,.025,edge),box(.126,.069,.012,basic(color),0,0,.016));root.add(g);row.push(edge);engine.register(g,{solid:false,interactive:true,hoverHint:filter+'filter',onClick(){if(done)return;answers[i]=filter;row.forEach((m,k)=>m.color.setHex(k===j?0xffffff:0x66737a));}});});choices.push(row);
 });
 key(engine,t,-.10,.30,'Antworten prüfen',()=>{if(done)return;if(roomLight.bright){engine.showInteractionNotice('Schalte das Raumlicht aus.');return;}if(!checkFilterAnswers(targets,answers)){engine.audio.play('error');engine.showInteractionNotice('Noch nicht richtig.');return;}done=true;showDigit();onSolved();engine.audio.play('confirm');},{w:.64,d:.12});
}
export function reflectedRGB(reflectance,illumination){return reflectance.map((r,i)=>r*illumination[i]);}
export function cubePermutation(pool,previous=null,random=Math.random){const a=shuffle(pool,random);if(previous&&a.every((v,i)=>v===previous[i]))[a[0],a[1]]=[a[1],a[0]];return a;}
// Idealisiert: keine weissen Glanzreflexe auf absorbierenden Farbkanälen.
function absorptionMaterial(){const m=experimentMaterial(0xffffff,{roughness:.75,metalness:.05,emissive:0x000000});m.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','outgoingLight *= diffuseColor.rgb;\n#include <opaque_fragment>');};m.customProgramCacheKey=()=>'lab4-absorption-mask-v1';return m;}
function bevelCube(){const a=.116,b=.011,sh=new THREE.Shape();sh.moveTo(-a,-a);sh.lineTo(a,-a);sh.lineTo(a,a);sh.lineTo(-a,a);sh.closePath();const geom=new THREE.ExtrudeGeometry(sh,{depth:2*a,bevelEnabled:true,bevelSize:b,bevelThickness:b,bevelSegments:2,steps:1});geom.translate(0,0,-a);geom.computeVertexNormals();return geom;}
function absorptionStation(engine,digit,onSolved,roomLight){
 const t=bench(engine,7.74,-4.75,3.4,1.20,-PI/2),g=new THREE.Group();t.add(g);roomLight.add(t,1.40,.43);
 const backdrop=experimentMaterial(0x14191e);g.add(box(3.26,.66,.05,backdrop,0,1.13,-.48),box(.045,.66,.96,backdrop,-1.64,1.13,0),box(.045,.66,.96,backdrop,1.64,1.13,0));
 const palette=[...shuffle([0,1,2,3,4,5]).slice(0,5),6,7];let order=cubePermutation(palette),state=[1,0,0],answers=Array(7).fill(null),reveal=0,done=false,revealTimer=null;
 const objects=[],fields=[],specimens=new THREE.Group();g.add(specimens);const geo=bevelCube();
 for(let i=0;i<7;i++){const x=(i-3)*.43,material=absorptionMaterial(),obj=new THREE.Mesh(geo,material);obj.position.set(x,.945,-.15);obj.castShadow=obj.receiveShadow=true;specimens.add(obj,box(.29,.018,.28,experimentMaterial(0x68727a),x,.809,-.15));objects.push(material);
  const row=[];for(let j=0;j<8;j++){const field=new THREE.Group();field.position.set(x+(j%4-1.5)*.086,.80,.075+Math.floor(j/4)*.087);field.name=`Würfel ${i+1}: ${samples[j][0]}`;const edge=basic(0x52616a);field.add(box(.082,.012,.082,edge,0,.006,0),box(.067,.004,.067,basic(samples[j][1]),0,.014,0));specimens.add(field);row.push(edge);engine.register(field,{solid:false,interactive:true,hoverHint:field.name,onClick(){if(done||reveal||roomLight.bright)return;answers[i]=j;drawFields();}});}fields.push(row);
 }
 function drawFields(){fields.forEach((row,i)=>row.forEach((m,j)=>m.color.setHex(answers[i]===j?0xffffff:0x52616a)));}
 // Lampenbalken und Träger an der Rückseite; Aufgabe an der Wand darüber.
 const lamp=box(2.98,.105,.20,experimentMaterial(0x46535b),0,1.89,-.47);g.add(lamp,box(.05,1.09,.05,experimentMaterial(0x45535e),-1.49,1.345,-.51),box(.05,1.09,.05,experimentMaterial(0x45535e),1.49,1.345,-.51));const lens=box(2.80,.015,.14,basic(0xff0000),0,1.828,-.47);g.add(lens);
 const lights=[];for(let i=0;i<3;i++){const light=new THREE.SpotLight(0xffffff,4.2,1.55,PI/3,.35,1.5);lights.push(light);light.position.set((i-1)*1.02,1.82,-.47);light.target.position.set((i-1)*1.02,.92,-.14);g.add(light,light.target);}
 // Blickdichte Stoffhaube über den Würfeln und Auswahlfeldern; leichte Falten.
 const cloth=new THREE.Group();cloth.name='Abdecktuch';g.add(cloth);const clothMat=experimentMaterial(0x4e545b,{roughness:1,metalness:0,side:THREE.DoubleSide});
 function clothPanel(a,b,point){const geom=new THREE.PlaneGeometry(a,b,64,12),pos=geom.getAttribute('position');for(let i=0;i<pos.count;i++){const x=pos.getX(i),y=pos.getY(i),v=point(x,y);pos.setXYZ(i,...v);}geom.computeVertexNormals();const mesh=new THREE.Mesh(geom,clothMat);mesh.castShadow=mesh.receiveShadow=true;cloth.add(mesh);}
 const cw=3.15,cd=.74,cy=1.18,cz=-.10,fold=x=>.013*Math.sin(x*42)+.006*Math.sin(x*81);
 clothPanel(cw,cd,(x,y)=>[x,cy+.012*Math.cos(x*5)+fold(x)*.36,cz+y]);
 for(const sign of [-1,1]){clothPanel(cw,.37,(x,y)=>[x,.995+y,cz+sign*(cd/2+fold(x))]);clothPanel(cd,.37,(x,y)=>[sign*(cw/2+fold(x)),.995+y,cz+x]);}
 const keys=[];function sync(){const bright=roomLight.bright;cloth.visible=bright;specimens.visible=!bright;lights.forEach(l=>{l.color.setRGB(...state);l.intensity=bright?0:4.2;});objects.forEach((material,i)=>{const c=new THREE.Color(samples[order[i]][1]);material.color.setRGB(...reflectedRGB([c.r,c.g,c.b],state));});lens.material.color.setRGB(...(bright?[0,0,0]:state));keys.forEach((m,i)=>m.color.setHex(state[i]&&!reveal&&!done?0xffffff:0x54616a));drawFields();}
 CHANNELS.forEach((name,i)=>{const btn=new THREE.Group();btn.position.set(-.65+i*.16,.80,.43);btn.name=name+'licht';const edge=basic(0x54616a);btn.add(box(.135,.012,.115,edge,0,.006,0),box(.112,.004,.092,basic(channels[i]),0,.014,0));t.add(btn);keys.push(edge);engine.register(btn,{solid:false,interactive:true,hoverHint:btn.name,onClick(){if(roomLight.bright){engine.showInteractionNotice('Schalte das Raumlicht aus.');return;}if(!done&&!reveal){state=[0,0,0];state[i]=1;sync();}}});});
 const task=board(engine,8.34,2.15,-4.75,-PI/2,3.0,.26,(c,W,H)=>{c.fillStyle='#192730';c.fillRect(0,0,W,H);text(c,'3 · Welche Farben haben die Würfel?',W/2,H/2,H*.49,'#fff','center');});const showDigit=digitDisplay(task,1.34,0,.035,digit);
 key(engine,t,.66,.43,'Antworten prüfen',()=>{if(done||reveal)return;if(roomLight.bright){engine.showInteractionNotice('Schalte das Raumlicht aus.');return;}if(answers.some(a=>a===null)){engine.showInteractionNotice('Wähle für jeden Würfel eine Farbe.');return;}const correct=answers.every((a,i)=>a===order[i]);state=[1,1,1];if(correct){done=true;showDigit();sync();engine.audio.play('confirm');onSolved();}else{reveal=performance.now()+2500;sync();revealTimer=setTimeout(resetRound,2500);engine.audio.play('error');}},{w:.62,d:.12});
 function resetRound(){if(!reveal)return;clearTimeout(revealTimer);revealTimer=null;reveal=0;order=cubePermutation(palette,order);answers.fill(null);state=[1,0,0];sync();}
 roomLight.subscribe(sync);
 return {update(dt){if(reveal>0&&performance.now()>=reveal)resetRound();},dispose(){clearTimeout(revealTimer);revealTimer=null;reveal=0;}};
}
// Additive Komplementärfarben: nur volle Kanäle (0/255), Summe = Weiss.
export const complement=levels=>levels.map(n=>2-n);
export function complementTargets(random=Math.random){return [[2,0,0],[0,2,0],[0,0,2]].map(a=>random()<.5?a:complement(a));}
function complementStation(engine,digit,onSolved,roomLight){
 const t=bench(engine,-7.85,.10,2.65,1.00,PI/2);roomLight.add(t,1.08,.35);
 const target=complementTargets(),entries=target.map(()=>[0,0,0]);let done=false;
 const root=new THREE.Group();root.position.set(-8.30,1.49,.10);root.rotation.y=PI/2;engine.add(root,{solid:false});
 const showDigit=digitDisplay(root,1.10,.43,.031,digit);
 const rim=experimentMaterial(0x475762);root.add(box(2.51,1.16,.06,rim,0,0,-.04),box(2.42,1.08,.04,experimentMaterial(0x26343e),0,0,0));
 const header=panel(2.35,.14,(c,W,H)=>{c.fillStyle='#253640';c.fillRect(0,0,W,H);text(c,'5 · Komplementärfarben · Ergänze zu Weiss',W/2,H/2,H*.62,'#eaf0f2','center');});header.position.set(0,.44,.025);root.add(header);
 const swatch=(levels,x,y)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(.27,.23),basic(0));m.position.set(x,y,.029);root.add(m);m.material.color.setRGB(...levels.map(n=>n/2),THREE.SRGBColorSpace);return m;};
 
 target.forEach((a,i)=>{const x=(i-1)*.78;swatch(a,x-.19,.20);const mix=swatch(entries[i],x+.19,.20);
  const plus=panel(.09,.12,(c,W,H)=>{c.fillStyle='#26343e';c.fillRect(0,0,W,H);text(c,'+',W/2,H/2,H*.8,'#fff','center');});plus.position.set(x,.20,.032);root.add(plus);
  // Die gewählte Farbe ist sichtbar; richtig/falsch erst nach Gesamtprüfung.
  for(let j=0;j<3;j++){const k=new THREE.Group();k.position.set(x+(j-1)*.19,-.09,.05);k.name=`Komplementärfarbe ${i+1} ${['R','G','B'][j]}`;const body=box(.15,.18,.04,experimentMaterial(0x42535e));k.add(body);const number=panel(.13,.14,(c,W,H)=>{c.fillStyle='#24313a';c.fillRect(0,0,W,H);text(c,['R','G','B'][j]+' 0',W/2,H/2,H*.45,['#ff7777','#75ef93','#8fb8ff'][j],'center');});number.position.z=.023;k.add(number);root.add(k);engine.register(k,{solid:false,interactive:true,hoverHint:k.name,onClick(){if(done)return;entries[i][j]=2-entries[i][j];const cv=number.material.map.image,c=cv.getContext('2d');c.fillStyle='#24313a';c.fillRect(0,0,cv.width,cv.height);text(c,['R','G','B'][j]+' '+entries[i][j],cv.width/2,cv.height/2,cv.height*.45,['#ff7777','#75ef93','#8fb8ff'][j],'center');number.material.map.needsUpdate=true;mix.material.color.setRGB(...entries[i].map(n=>n/2),THREE.SRGBColorSpace);}});}
 });
 const check=new THREE.Group();check.position.set(0,-.39,.052);check.add(box(.68,.17,.04,experimentMaterial(0x43545e)));const p=panel(.64,.14,(c,W,H)=>{c.fillStyle='#263c45';c.fillRect(0,0,W,H);text(c,'Farben prüfen',W/2,H/2,H*.64,'#edf5f6','center');});p.position.z=.023;check.add(p);root.add(check);engine.register(check,{solid:false,interactive:true,hoverHint:'Komplementärfarben prüfen',onClick(){if(done)return;if(!target.every((a,i)=>complement(a).every((n,j)=>n===entries[i][j]))){engine.audio.play('error');engine.showInteractionNotice('Noch nicht richtig.');return;}done=true;rim.color.setHex(0x22865a);rim.emissive.setHex(0x1ccd73);rim.emissiveIntensity=.7;showDigit();engine.audio.play('confirm');onSolved();}});
 board(engine,-8.34,2.85,.10,PI/2,2.6,.95,(c,W,H)=>{c.fillStyle='#192730';c.fillRect(0,0,W,H);text(c,'Additive Komplementärfarben',50,63,54);text(c,'Zwei Lichtfarben ergänzen sich zu weissem Licht.',50,139,36);const cy=H*.62;for(const [x,s,col] of [[W*.17,'A','#888'],[W*.42,'B','#888'],[W*.78,'Weiss','#fff']]){c.fillStyle=col;c.fillRect(x-85,cy-60,170,120);text(c,s,x,cy,39,'#17232c','center');}text(c,'+',W*.295,cy,70,'#fff','center');text(c,'=',W*.60,cy,70,'#fff','center');});
}
function rgbFlashlight(engine,x,z,yaw){
 const root=new THREE.Group();root.name='RGB-Taschenlampe';root.position.set(x,.878,z);root.rotation.y=yaw;
 const metal=experimentMaterial(0x434750,{metalness:.55}),dark=experimentMaterial(0x262b32),lens=experimentMaterial(0x27343d,{emissive:0x000000,emissiveIntensity:0});
 function tube(r,h,z,mat){const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,32),mat);o.rotation.x=PI/2;o.position.z=z;o.castShadow=o.receiveShadow=true;root.add(o);}
 tube(.055,.26,-.205,metal);tube(.078,.075,-.0395,dark);tube(.06,.006,-.003,lens);
 const rig=createShadowSpotLight(root,{color:0xff0000,intensity:9,distance:6,decay:1,angle:PI/7,penumbra:.10,near:.04,far:6});let mode=0;
 engine.register(root,{draggable:true,rotatable:true,interactive:true,compoundCollider:true,rotationStep:15,hoverHint:'RGB-Taschenlampe · Rechtsklick: Licht wechseln',onRightClick(){mode=(mode+1)%4;const color=mode?channels[mode-1]:0x000000;rig.light.color.setHex(color);rig.setOn(mode!==0);lens.emissive.setHex(color);lens.emissiveIntensity=mode?1.1:0;}});engine.trackSpotLight(rig.light,null);return {root,light:rig.light,get mode(){return mode;}};
}
function rearStation(engine,roomLight){
 const t=bench(engine,-4.65,7.57,4.6,1.55,PI);roomLight.add(t,1.92,.63);t.updateMatrixWorld(true);
 const at=(x,y,z)=>t.localToWorld(V(x,y,z));
 const rgbLamps=[];for(const x of [-1.95,-1.50,-1.05]){const p=at(x,.878,.52);rgbLamps.push(rgbFlashlight(engine,p.x,p.z,PI));}
 const prism=prismModel();prism.position.copy(at(1.88,.80,.12));prism.rotation.y=PI;engine.register(prism,{draggable:true,rotatable:false,solid:true,surface:'both',lift:.08,hoverHint:'Glasprisma'});
 const lamp=new THREE.Group();lamp.name='UV-Taschenlampe';lamp.position.copy(at(-.60,.878,.52));lamp.rotation.y=PI;
 const metal=experimentMaterial(0x434750,{metalness:.55}),dark=experimentMaterial(0x262b32),lensMat=experimentMaterial(0x312a48,{emissive:0x743bff,emissiveIntensity:0});
 function tube(r,h,z,mat){const o=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,32),mat);o.rotation.x=PI/2;o.position.z=z;o.castShadow=o.receiveShadow=true;lamp.add(o);}
 tube(.055,.26,-.205,metal);tube(.078,.075,-.0395,dark);tube(.06,.006,-.003,lensMat);
 const beam=createShadowSpotLight(lamp,{color:0x7750ff,intensity:.65,distance:5,decay:1,angle:PI/8,penumbra:.18,near:.04,far:5});let on=false;
 engine.register(lamp,{draggable:true,rotatable:true,interactive:true,compoundCollider:true,rotationStep:15,hoverHint:'UV-Taschenlampe · Rechtsklick: schalten',onRightClick(){on=!on;beam.setOn(on);lensMat.emissiveIntensity=on?.55:0;}});engine.trackSpotLight(beam.light,null);
 const items=[];const palette=[0xff0000,0x00ff00,0x0000ff,0xffff00,0x00ffff,0xff00ff,0xffffff,0x161616,0xe57a20,0x8541bc];
 const shapes=[()=>new THREE.SphereGeometry(.12,32,24),()=>new THREE.ConeGeometry(.13,.26,4),()=>new THREE.ConeGeometry(.13,.25,32),()=>new THREE.CylinderGeometry(.12,.12,.24,3),()=>new THREE.CylinderGeometry(.11,.11,.25,32)];
 palette.forEach((color,i)=>{const fluor=[0,0x65ff3f,0,0xffc338,0,0xff42cf,0x75ff28,0,0x5aff9c,0][i];const mat=experimentMaterial(color,{roughness:.75,metalness:.05,emissive:fluor,emissiveIntensity:0});mat.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>','outgoingLight = (outgoingLight - totalEmissiveRadiance) * step(vec3(0.00001), diffuseColor.rgb) + totalEmissiveRadiance;\n#include <opaque_fragment>');};mat.customProgramCacheKey=()=>'lab4-rear-mask-v1';const geometry=shapes[i%shapes.length]();geometry.computeBoundingBox();const o=new THREE.Mesh(geometry,mat);o.position.copy(at(-1.85+(i%5)*.76,.8-geometry.boundingBox.min.y,-.49+Math.floor(i/5)*.35));o.castShadow=o.receiveShadow=true;engine.register(o,{draggable:true,rotatable:true,surface:'both',hoverHint:'Farbprobe'});items.push({o,mat,fluor,base:new THREE.Color(color)});});
 // UV-Tinte: keine sichtbare Fläche und kein Hover im normalen Licht. Fragmentgenaue Kegelmaske.
 const c=document.createElement('canvas');c.width=1536;c.height=384;const ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);ctx.font='600 170px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#fff';ctx.fillText('für Olivia',768,192);
 const tex=texture(c),origin=V(),direction=V(0,0,1),uniforms={ink:{value:tex},lampOrigin:{value:origin},lampDirection:{value:direction},enabled:{value:0},blocked:{value:0}};
 const ink=new THREE.Mesh(new THREE.PlaneGeometry(2.30,.575),new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,toneMapped:false,vertexShader:'varying vec2 vUv; varying vec3 vP; void main(){vUv=uv;vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform sampler2D ink; uniform vec3 lampOrigin,lampDirection; uniform float enabled,blocked; varying vec2 vUv; varying vec3 vP; void main(){vec3 d=vP-lampOrigin;float l=length(d);float cone=smoothstep(0.92388,0.95106,dot(normalize(d),lampDirection));float a=texture2D(ink,vUv).a*cone*(1.-smoothstep(4.,5.,l))*enabled*(1.-blocked);if(a<0.005)discard;gl_FragColor=vec4(0.45,1.,0.54,a);}' }));ink.position.set(-8.375,1.65,5.35);ink.rotation.y=PI/2;ink.raycast=()=>{};ink.visible=false;engine.add(ink,{solid:false});
 const symbolsCanvas=document.createElement('canvas');symbolsCanvas.width=1024;symbolsCanvas.height=256;const sym=symbolsCanvas.getContext('2d');sym.clearRect(0,0,1024,256);sym.strokeStyle='#fff';sym.lineWidth=9;for(let i=0;i<3;i++){const x=180+i*330;sym.beginPath();for(let j=0;j<10;j++){const a=-PI/2+j*PI/5,r=j%2?37:83;const px=x+r*Math.cos(a),py=128+r*Math.sin(a);if(j===0)sym.moveTo(px,py);else sym.lineTo(px,py);}sym.closePath();sym.stroke();}
 const symbolUniforms={...uniforms,ink:{value:texture(symbolsCanvas)},blocked:{value:0}};const symbols=new THREE.Mesh(new THREE.PlaneGeometry(1.10,.275),new THREE.ShaderMaterial({uniforms:symbolUniforms,transparent:true,depthWrite:false,toneMapped:false,vertexShader:ink.material.vertexShader,fragmentShader:ink.material.fragmentShader}));symbols.position.copy(at(.63,.804,.52));symbols.rotation.set(-PI/2,0,0);symbols.raycast=()=>{};symbols.visible=false;engine.add(symbols,{solid:false});
 const cone=new THREE.Mesh(new THREE.ConeGeometry(Math.tan(PI/8)*5,5,48,1,true),new THREE.MeshBasicMaterial({color:0x7854ed,transparent:true,opacity:.012,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));cone.raycast=()=>{};cone.visible=false;engine.add(cone,{solid:false});
 const ray=new THREE.Raycaster(),up=V(0,1,0);function clearTo(p,target,from=origin,source=lamp){const delta=p.clone().sub(from),distance=delta.length();if(distance<.04)return true;ray.set(from,delta.normalize());ray.near=.025;ray.far=Math.max(.025,distance-.025);for(const h of ray.intersectObjects(engine.scene.children,true)){if(!h.object.isMesh)continue;let skip=false;for(let n=h.object;n;n=n.parent){if(!n.visible||n===source||n===cone||n===ink||n===symbols||n===target){skip=true;break;}}if(!skip&&h.object.material?.transparent!==true)return false;}return true;}
 function update(){if(on||rgbLamps.some(r=>r.mode))engine.scene.updateMatrixWorld(true);const activeRGB=rgbLamps.filter(r=>r.mode).map(r=>({root:r.root,origin:r.root.getWorldPosition(V()),direction:V(0,0,1).applyQuaternion(r.root.getWorldQuaternion(new THREE.Quaternion())).normalize(),channel:r.mode-1}));lamp.updateWorldMatrix(true,true);lamp.getWorldPosition(origin);direction.set(0,0,1).applyQuaternion(lamp.getWorldQuaternion(new THREE.Quaternion())).normalize();uniforms.enabled.value=on?(roomLight.bright?.18:1):0;ink.visible=on;symbols.visible=on;cone.visible=on;if(on){cone.position.copy(origin).addScaledVector(direction,2.5);cone.quaternion.setFromUnitVectors(up,direction.clone().negate());uniforms.blocked.value=clearTo(ink.position,ink)?0:1;symbolUniforms.blocked.value=clearTo(symbols.position,symbols)?0:1;}for(const {o,mat,fluor,base} of items){const p=o.getWorldPosition(V()),mask=[0,0,0];for(const r of activeRGB){const d=p.clone().sub(r.origin),len=d.length();if(len>0&&len<6&&d.dot(r.direction)/len>Math.cos(PI/7)&&clearTo(p,o,r.origin,r.root))mask[r.channel]=1;}mat.color.copy(base);if(!roomLight.bright&&mask.some(Boolean))mat.color.setRGB(...reflectedRGB([base.r,base.g,base.b],mask));const delta=p.clone().sub(origin),dist=delta.length(),dot=dist>0?delta.dot(direction)/dist:1;const strength=on&&fluor&&dist<5&&dot>Math.cos(PI/8)&&clearTo(p,o)?Math.min(1,Math.max(0,(dot-Math.cos(PI/8))/.06))*(1-dist/5):0;mat.emissiveIntensity=(roomLight.bright?.25:2.2)*strength;}}
 return {update,prism,dispose(){tex.dispose();symbolUniforms.ink.value.dispose();}};
}
function materialTable(engine,roomLight){
 const t=bench(engine,7.78,5.10,2.85,1.15,-PI/2);roomLight.add(t,1.14,.40);
 const colors=[0xb81919,0x22943a,0x2059b9,0xf3d322,0xf1f1ed,0x181a1d];
 colors.forEach((color,i)=>{const g=new THREE.Mesh(i%2?new THREE.BoxGeometry(.20,.19,.20):new THREE.SphereGeometry(.10,32,24),experimentMaterial(color));g.position.set(7.63,.8+(i%2?.095:.10),4.0+i*.32);g.castShadow=g.receiveShadow=true;engine.register(g,{draggable:true,rotatable:true,surface:'both',hoverHint:'Farbprobe'});});
 board(engine,8.34,2.1,5.10,-PI/2,2.75,1.15,(c,W,H)=>{c.fillStyle='#192730';c.fillRect(0,0,W,H);text(c,'Additive Farbmischung',50,66,59);text(c,'Lichtfarben überlagern sich.',50,142,38);c.fillStyle='#000';c.fillRect(450,188,500,H-235);c.globalCompositeOperation='lighter';const r=H*.205;for(const [x,y,col] of [[700,H*.49,'#f00'],[700-r*.55,H*.49+r*.85,'#0f0'],[700+r*.55,H*.49+r*.85,'#00f']]){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,2*PI);c.fill();}c.globalCompositeOperation='source-over';text(c,'Rot, Grün und Blau',50,H-41,36);});
}
export function installExperiments(engine,{digits,onSolved,roomLight}){const rear=rearStation(engine,roomLight);const prism=prismStation(engine,rear.prism,digits[0],()=>onSolved(0),roomLight);filterStation(engine,digits[1],()=>onSolved(1),roomLight);const absorption=absorptionStation(engine,digits[2],()=>onSolved(2),roomLight);complementStation(engine,digits[4],()=>onSolved(4),roomLight);materialTable(engine,roomLight);return {update(dt){prism.update();absorption.update(dt);rear.update();},dispose(){absorption.dispose();rear.dispose();}};}
