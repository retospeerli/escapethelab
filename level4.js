// Optik-Labor – Level 4: Additive RGB-Farbmischung.
// Eigenständiges ES-Modul; der bestehende Level-Loader und Türübergang bleiben erhalten.
import {THREE, TABLE, box} from './engine.js';
import {installWallVideo} from './wall-video.js?v=5.28';
import {installExperiments} from './level4-experiments.js?v=5.29';

export const INSTRUCTIONS = 'Löse die vier Stationen: Prisma, Reflexion und Absorption, RGB-Farbmischung und Komplementärfarben. Lies die vier Ziffern ab und öffne das Türterminal.';
export const MEDIA = Object.freeze({videoSrc:'./assets/video4.mp4',videoTitle:'ADDITIVE RGB-FARBMISCHUNG',wikiPage:'lichtmodelle/das-wellenmodell/farben-mischen'});
export const RGB_VALUES = Object.freeze([0,128,255]);
const CHANNELS = ['Rot','Grün','Blau'];
const SHORT = ['R','G','B'];
const COLORS = [0xff0000,0x00ff00,0x0000ff];
const HEX = ['#ff6767','#62e986','#70aaff'];
const PI = Math.PI;
const V = (x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const M = (color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.72,...extra});
const W = 2.8, H = 2.1, SCREEN_Y = 1.65, SCREEN_Z = -2.75, LENS_Z = -.55;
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
function buildProjection(engine){
 const c=document.createElement('canvas');c.width=1400;c.height=1050;
 const ctx=c.getContext('2d'),image=ctx.createImageData(c.width,c.height),d=image.data;
 const count=c.width*c.height, coverage=new Uint8Array(count*3), pixel=W/c.width;
 for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
  const a=circleCoverage((x+.5)*pixel-W/2,H/2-(y+.5)*pixel,pixel);
  const i=(y*c.width+x)*3;for(let j=0;j<3;j++)coverage[i+j]=Math.round(a[j]*255);
 }
 const texture=canvasMap(c);texture.generateMipmaps=false;texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;
 const screen=new THREE.Mesh(new THREE.PlaneGeometry(W,H),new THREE.MeshBasicMaterial({map:texture,toneMapped:false,transparent:true,opacity:1,depthWrite:true}));
 screen.position.set(0,SCREEN_Y,SCREEN_Z);screen.renderOrder=20;screen.castShadow=screen.receiveShadow=false;
 // Vor der opaken Projektionsfläche wird die transparente Strahlendarstellung
 // gezeichnet. Die Fläche selbst bleibt dadurch in allen Innenbereichen farbexakt.
 engine.add(screen,{solid:false});
 function draw(levels){const [r,g,b]=rgbBytes(levels);for(let i=0,j=0,k=0;i<count;i++,j+=3,k+=4){d[k]=Math.round(coverage[j]*r/255);d[k+1]=Math.round(coverage[j+1]*g/255);d[k+2]=Math.round(coverage[j+2]*b/255);d[k+3]=255;}ctx.putImageData(image,0,0);texture.needsUpdate=true;}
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
function buildProjector(engine,projection){
 const state=[0,0,0],root=new THREE.Group();root.name='RGB-Projektor';
 const shell=M(0x35414b,{metalness:.28,roughness:.48}),trim=M(0x19232c,{metalness:.35}),metal=M(0x79838d,{metalness:.6,roughness:.38});
 root.add(box(1.16,.44,.81,shell,0,1.04,-.065));
 root.add(box(1.12,.40,.025,trim,0,1.04,.353));
 for(const x of [-.46,.46])for(const z of [-.38,.24])root.add(box(.12,.025,.12,trim,x,.8125,z));
 engine.add(root,{solid:true});
 const lights=[],lenses=[],beams=[],dials=[];
 for(let i=0;i<3;i++){
  const x=(i-1)*.36,y=1.12,origin=V(x,y,LENS_Z),target=V(CIRCLES[i][0],SCREEN_Y+CIRCLES[i][1],SCREEN_Z);
  const ring=cylinder(.091,.075,metal);ring.rotation.x=PI/2;ring.position.set(x,y,-.506);root.add(ring);
  const recess=cylinder(.072,.024,trim);recess.rotation.x=PI/2;recess.position.set(x,y,-.535);root.add(recess);
  const lens=new THREE.Mesh(new THREE.CircleGeometry(.060,48),new THREE.MeshBasicMaterial({color:0x101820,toneMapped:false}));lens.rotation.y=PI;lens.position.copy(origin);root.add(lens);lenses.push(lens);
  const light=new THREE.SpotLight(COLORS[i],0,3.3,Math.atan(RADIUS/origin.distanceTo(target)),.08,1.5);
  light.position.copy(origin);light.target.position.copy(target);root.add(light,light.target);lights.push(light);
  const beam=beamMesh(origin,target,COLORS[i]);engine.add(beam,{solid:false});beams.push(beam);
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
   beams[i].visible=s>0;beams[i].material.opacity=.035*strength;
  }
  projection.draw(state);
 }
 sync();
}
function buildCodeBoard(engine,targets,digit,onSolved){
 const board=new THREE.Group();board.position.set(2.87,1.60,SCREEN_Z);board.name='Code-Tafel';
 const border=M(0x425460,{emissive:0x17242a,emissiveIntensity:.20}),back=M(0x222d36);
 face(board,.18,.12,"3",-1.10,-.48,.043,{size:.75});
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
function installResearchComputer(engine){
 // Dieselben Monitorproportionen und dieselbe Browser-UI wie in Level 3.
 const desk=new THREE.Group();desk.position.set(5.3,0,1.4);desk.rotation.y=-PI/2;
 const dark=M(0x26333e,{roughness:.48}),metal=M(0x586672,{metalness:.55}),keys=M(0x53616d);
 desk.add(box(1.65,.10,.85,M(0x8b7358),0,.75,0));
 for(const x of [-.72,.72])for(const z of [-.32,.32])desk.add(box(.09,.70,.09,metal,x,.35,z));
 furniture(engine,desk);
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
 engine.setCleanup(()=>{experiments?.dispose();engine.wallMedia?.dispose();engine.ambientLight.intensity=previous.ambient;engine.mainLight.intensity=previous.main;engine.fillLight.intensity=previous.fill;engine.ceilingLightMaterial.emissiveIntensity=previous.ceiling;});
 engine.ambientLight.intensity=.24;engine.mainLight.intensity=13;engine.fillLight.intensity=6;engine.ceilingLightMaterial.emissiveIntensity=.18;
 // Zentraler Originaltisch, freistehende Projektionswand mit begehbaren Seiten.
 // Projektionsfläche 2,20 m vor den Linsen. Das weisse Trägermaterial ist matt;
 // das exakte, unbeleuchtete Abbild liegt unmittelbar davor.
 const wall=new THREE.Group();wall.add(box(5.98,2.86,.16,M(0x35414a),1.38,1.43,SCREEN_Z-.12));
 wall.add(box(W+.12,H+.12,.04,M(0xf2f2f2,{roughness:1,metalness:0}),0,SCREEN_Y,SCREEN_Z-.024));
 furniture(engine,wall);
 const projection=buildProjection(engine);buildProjector(engine,projection);
 const digits=Array.from({length:4},()=>String(Math.floor(Math.random()*10))),done=Array(4).fill(false);
 const mark=i=>{done[i]=true;};
 buildCodeBoard(engine,chooseTargets(),digits[2],()=>{mark(2);engine.audio.play('confirm');});
 experiments=installExperiments(engine,{digits,onSolved:mark});engine.setUpdate(dt=>experiments.update(dt));
 const terminal=new THREE.Group();terminal.name='Tür-Keypad';terminal.position.set(1.99,1.66,-8.16);terminal.add(box(.65,.78,.18,M(0x263740)));face(terminal,.55,.12,'PIN · ••••',0,.29,.092,{bg:'#0b2523',fg:'#8be2b9'});
 for(let i=0;i<12;i++){const x=(i%3-1)*.165,y=.10-Math.floor(i/3)*.14;terminal.add(box(.13,.108,.036,M(0x697c83),x,y,.10));face(terminal,.11,.087,['1','2','3','4','5','6','7','8','9','C','0','OK'][i],x,y,.121);}
 engine.register(terminal,{interactive:true,hoverHint:'Tür-Keypad',onClick(){engine.requestCode({title:'Tür-Keypad · Labor 4',numeric:true,length:4,source:terminal,check:value=>done.every(Boolean)&&value===digits.join('')});}});
 installResearchComputer(engine);
 installWallVideo(engine,{videoSrc:MEDIA.videoSrc,videoTitle:MEDIA.videoTitle,compact:true,clickToPower:true,nativeFallback:true});
}
