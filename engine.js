import * as THREE from 'three';
export { THREE };

// 1 Welt-Einheit = 1 Meter. Y ist die Höhe.
const ROOM = 8.5, CEILING = 7.5;
export const EYE = 1.70, WALK_SPEED = 4.0, REACH = 2.40, ROTATION_MS = 250;
const CONTACT_EPS = 1e-6;
const PLAYER_RADIUS = .22, DOOR_W = 2.65, DOOR_H = 3.65, DOOR_Z = -ROOM+.24;
const EXIT_Z = -ROOM-.45, FADE_MS = 1000;
// x und z sind Halbausdehnungen: 3.80 × 1.70 m, Oberkante 0.80 m.
export const TABLE = Object.freeze({ x: 1.90, z: .85, y: .80 });
// Unveränderliche Raumachsen; niemals aus Kamera oder Objekt ableiten.
const WORLD_TURNS = Object.freeze({
  Q: Object.freeze([0,1,0, 1]), E: Object.freeze([0,1,0,-1]),
  R: Object.freeze([1,0,0, 1]), F: Object.freeze([1,0,0,-1]),
  T: Object.freeze([0,0,1, 1]), G: Object.freeze([0,0,1,-1])
});
const clamp = THREE.MathUtils.clamp;
const v = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
const mat = (color, extra={}) => new THREE.MeshStandardMaterial({color, ...extra});

export function box(w,h,d,material,x=0,y=0,z=0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
  mesh.position.set(x,y,z); mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}

// Nahtlos wiederholbare, dunkle Epoxidharz-Laborfliesen (ohne externe Dateien).
// Dieselbe Fugengeometrie fuer Farbe und separate lineare Hoehenkarte.
export function createDarkLabFloorTexture({heightMap=false}={}) {
  const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
  const ctx=canvas.getContext('2d'), image=ctx.createImageData(512,512), data=image.data;
  const tile=256, colors=[[28,32,38],[32,36,43],[31,35,42],[35,40,48]];
  for(let y=0;y<512;y++)for(let x=0;x<512;x++){
    const i=(y*512+x)*4, tx=x%tile, ty=y%tile;
    const edge=Math.min(tx,tile-tx,ty,tile-ty);
    const grout=edge<2, bevel=THREE.MathUtils.smoothstep(edge,1,5);
    // Feines, reproduzierbares Korn; periodisches Muster, keine grossen Flecken.
    let hash=Math.imul(x+1,374761393)^Math.imul(y+1,668265263);
    hash=Math.imul(hash^(hash>>>13),1274126177);hash^=hash>>>16;
    const grain=((hash>>>0)/4294967295-.5)*2;
    const base=colors[Math.floor(y/tile)*2+Math.floor(x/tile)];
    if(heightMap){const h=grout?25:25+bevel*190+grain*2;data[i]=data[i+1]=data[i+2]=h;}
    else for(let c=0;c<3;c++)data[i+c]=grout?[17,19,23][c]:base[c]+grain*1.5-(1-bevel)*5;
    data[i+3]=255;
  }
  ctx.putImageData(image,0,0);
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=heightMap?THREE.NoColorSpace:THREE.SRGBColorSpace;
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.repeat.set(10,10);texture.anisotropy=4;
  return texture;
}
export function createDarkLabFloorMaterial(){
  return new THREE.MeshStandardMaterial({color:0xffffff,map:createDarkLabFloorTexture(),
    bumpMap:createDarkLabFloorTexture({heightMap:true}),bumpScale:.005,
    roughness:.65,metalness:.1,emissive:0x000000});
}


export const FLOOR_TYPES=Object.freeze(['terrazzo','slate','linoleum','planetarium','epoxy','limestone']);
function textureHash(x,y){let n=Math.imul(x+1,374761393)^Math.imul(y+1,668265263);n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967295;}
function museumCanvas(paint,{heightMap=false,repeat=[1,1]}={}){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
 const c=canvas.getContext('2d'),im=c.createImageData(512,512),d=im.data;
 for(let y=0;y<512;y++)for(let x=0;x<512;x++){
  const color=paint(x,y,heightMap),i=(y*512+x)*4;
  d[i]=color[0];d[i+1]=color[1];d[i+2]=color[2];d[i+3]=255;
 }
 c.putImageData(im,0,0);const t=new THREE.CanvasTexture(canvas);
 t.colorSpace=heightMap?THREE.NoColorSpace:THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(...repeat);t.anisotropy=4;return t;
}
const grey=n=>[n,n,n];
const grainAt=(x,y)=>textureHash(x,y)-.5;
function stoneWave(x,y){const a=x*Math.PI/256,b=y*Math.PI/256;return Math.sin(3*a+Math.sin(2*b)*1.2)*.45+Math.cos(4*b-a)*.25+Math.sin(7*a+3*b)*.15;}
export function createFloorTexture(type='epoxy',{heightMap=false}={}){
 if(type==='epoxy')return createDarkLabFloorTexture({heightMap});
 const settings={terrazzo:{base:[151,147,137],tile:512,repeat:8},slate:{base:[48,51,56],tile:256,repeat:9},linoleum:{base:[42,49,53],tile:512,repeat:8},planetarium:{base:[29,33,40],tile:256,repeat:7},limestone:{base:[181,172,151],tile:256,repeat:8}}[type];
 if(!settings)throw new RangeError('Unbekannter Bodentyp: '+type);
 return museumCanvas((x,y,h)=>{
  const {base,tile}=settings,grain=grainAt(x,y),wave=stoneWave(x,y),edge=Math.min(x%tile,tile-x%tile,y%tile,tile-y%tile);
  const grout=type!=='linoleum'&&edge<2,bevel=type==='linoleum'?1:THREE.MathUtils.smoothstep(edge,1,5);
  let variation=grain*3+wave*(type==='slate'?12:type==='limestone'?9:4);
  if(type==='terrazzo'){
   // Reproduzierbare, nahtlos periodische kleine Steinaggregate (Voronoi).
   let nearest=Infinity,seed=0;const cx=Math.floor(x/12),cy=Math.floor(y/12);
   for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){
    const ix=cx+i,iy=cy+j,sx=((ix%43)+43)%43,sy=((iy%43)+43)%43;
    const dx=x-(ix*12+textureHash(sx,sy)*11),dy=y-(iy*12+textureHash(sx+61,sy+27)*11),dist=dx*dx+dy*dy;
    if(dist<nearest){nearest=dist;seed=textureHash(sx+19,sy+8);}
   }
   if(nearest<8+seed*17)variation+=(seed<.25?-59:seed<.55?35:seed<.78?-24:16);
  }
  if(type==='slate')variation+=Math.sin(x*.11+Math.sin(y*.045)*2)*2.5;
  if(type==='limestone')variation+=Math.sin(x*.04+y*.065+wave*1.8)*2;
  if(h)return grey(grout?38:55+bevel*165+grain*2+(type==='slate'?wave*12:0));
  return grout?base.map(n=>n*.55):base.map(n=>n+variation-(1-bevel)*7);
 },{heightMap,repeat:[settings.repeat,settings.repeat]});
}
export function createFloorMaterial(type='epoxy'){
 if(type==='epoxy')return createDarkLabFloorMaterial();
 const roughness={terrazzo:.34,slate:.83,linoleum:.74,planetarium:.82,limestone:.54}[type];
 return mat(0xffffff,{map:createFloorTexture(type),bumpMap:createFloorTexture(type,{heightMap:true}),bumpScale:type==='slate'?.009:type==='terrazzo'?.0015:.003,roughness,metalness:0});
}
export function createMuseumWallMaterial(width=17,height=7.5){
 const repeat=[Math.max(1,Math.round(width/1.65)),Math.max(1,height/3.75)];
 function paint(x,y,h){const edge=Math.min(x,512-x),g=grainAt(x,y),w=stoneWave(x,y);if(h)return grey(edge<3?50:215+g*5+w*3);return edge<3?[45,46,48]:[104+g*7+w*5,103+g*7+w*5,100+g*7+w*5];}
 return mat(0xffffff,{map:museumCanvas(paint,{repeat}),bumpMap:museumCanvas(paint,{heightMap:true,repeat}),bumpScale:.004,roughness:.86,metalness:0});
}
function createMuseumCeilingMaterial(){
 const repeat=[12,12];function paint(x,y,h){const edge=Math.min(x%256,256-x%256,y%256,256-y%256),pore=x%9===4&&y%9===4,g=grainAt(x,y);return grey(h?(edge<4?40:pore?150:215):(edge<4?69:pore?139:175+g*5));}
 return mat(0xffffff,{map:museumCanvas(paint,{repeat}),bumpMap:museumCanvas(paint,{heightMap:true,repeat}),bumpScale:.004,roughness:.92});
}

// Sichtbares Glas; optische Strahlenrechnung ist unabhängig von der Kollisionsphysik.
export function glassMaterial({color=0xc4e7ee, transmission=.78, roughness=.12, ior=1.5, thickness=.12}={}) {
  return new THREE.MeshPhysicalMaterial({color, transmission:clamp(transmission,0,.98),
    roughness, ior, thickness, metalness:0, opacity:1, transparent:false});
}

// Wiederverwendbare Schattenlichtquelle. Lokales +Z ist die Lichtachse.
// Licht und Target sind Kinder desselben Rigs; bewegte Eltern verschieben
// und drehen deshalb Lichtursprung und Ziel gemeinsam.
export function createShadowSpotLight(rig, {
  color=0xfff3df, intensity=6, distance=8, decay=1,
  angle=Math.PI/5, penumbra=.2, near=.025, far=distance,
  origin=v(), target=v(0,0,1)
}={}) {
  const light=new THREE.SpotLight(color,intensity,distance,angle,penumbra,decay);
  light.position.copy(origin);light.target.position.copy(target);
  light.castShadow=true;light.shadow.mapSize.set(2048,2048);
  light.shadow.camera.near=near;light.shadow.camera.far=far;
  light.shadow.bias=-.000015;light.shadow.normalBias=0;light.shadow.radius=1;
  // SpotLightShadow.updateMatrices verwendet ansonsten light.distance als far.
  if(far!==distance){const original=light.shadow.updateMatrices;
    light.shadow.updateMatrices=function(l,...args){const d=l.distance;
      try{l.distance=far;return original.call(this,l,...args);}finally{l.distance=d;}};
  }
  rig.add(light,light.target);light.visible=false;light.intensity=0;
  return {light,setOn(on){light.visible=!!on;light.intensity=on?intensity:0;light.shadow.needsUpdate=true;}};
}

// Tragbare Taschenlampe nach der in Labor 1 verwendeten Konstruktion.
// Ursprung der Gruppe: Vorderseite der Linse. Keine kameraabhängige Lichtachse.
export function createLabFlashlight(engine,x,z,yaw=0) {
  const root=new THREE.Group();root.name='Taschenlampe';root.position.set(x,.878,z);root.rotation.y=yaw;
  const metal=mat(0x465862,{metalness:.65,roughness:.45}),dark=mat(0x28333b);
  const bulb=mat(0xf1d8a8,{emissive:0xffd08a,emissiveIntensity:0});
  function cylinder(r1,r2,h,m,z){const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,32),m);
    mesh.rotation.x=Math.PI/2;mesh.position.z=z;mesh.castShadow=mesh.receiveShadow=true;return mesh;}
  const body=cylinder(.055,.055,.26,metal,-.205),cap=cylinder(.078,.07,.075,dark,-.0395),lens=cylinder(.060,.060,.006,bulb,-.003);
  lens.castShadow=false;root.add(body,cap,lens);
  const beam=createShadowSpotLight(root,{color:0xffe3a4,intensity:6,distance:8,decay:1,angle:Math.PI/5,penumbra:.2,near:.1,far:6});
  let on=false;
  engine.register(root,{draggable:true,rotatable:true,rotationStep:15,interactive:true,compoundCollider:true,onRightClick(){on=!on;beam.setOn(on);bulb.emissiveIntensity=on?3:0;}});
  engine.trackSpotLight(beam.light,null);return root;
}

function textPanel(width,height,paint) {
  const canvas = document.createElement('canvas');
  canvas.width = 1024; canvas.height = Math.round(1024*height/width);
  const ctx = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width,height),
    new THREE.MeshBasicMaterial({map:texture}));
  function draw(value) { paint(ctx,canvas.width,canvas.height,value); texture.needsUpdate = true; }
  return {mesh,draw};
}

// Rein synthetische Sounds; Audio startet erst nach Benutzerinteraktion.
export class LabAudio {
  unlock() {
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      this.ctx ??= new Audio();
      if (this.ctx.state === 'suspended') this.ctx.resume().catch(()=>{});
    } catch { /* Audio ist optional. */ }
  }
  tone(from,to,duration,volume=.045,type='sine',delay=0) {
    const c = this.ctx;
    if (!c || c.state !== 'running') return;
    const osc=c.createOscillator(), gain=c.createGain(), t=c.currentTime+delay;
    osc.type=type; osc.frequency.setValueAtTime(from,t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20,to),t+duration);
    gain.gain.setValueAtTime(.0001,t);
    gain.gain.exponentialRampToValueAtTime(volume,t+.008);
    gain.gain.exponentialRampToValueAtTime(.0001,t+duration);
    osc.connect(gain); gain.connect(c.destination);
    osc.start(t); osc.stop(t+duration+.02);
    osc.onended=()=>{osc.disconnect();gain.disconnect();};
  }
  switchClick(volume=.105) {
    const c=this.ctx;if(!c||c.state!=='running')return;
    // Kurzer mechanischer Kontakt mit Rückfederung, kein elektronischer Signalton.
    const length=Math.round(c.sampleRate*.048),buffer=c.createBuffer(1,length,c.sampleRate),data=buffer.getChannelData(0);
    for(let i=0;i<length;i++){const t=i/c.sampleRate;const a=Math.exp(-t*260),b=t>.019?Math.exp(-(t-.019)*390):0;
      data[i]=(Math.random()*2-1)*(a*.72+b*.28)+Math.sin(t*2*Math.PI*610)*a*.36+Math.sin(t*2*Math.PI*1450)*b*.19;}
    const src=c.createBufferSource(),high=c.createBiquadFilter(),low=c.createBiquadFilter(),gain=c.createGain();
    src.buffer=buffer;high.type='highpass';high.frequency.value=340;low.type='lowpass';low.frequency.value=6500;gain.gain.value=volume;
    src.connect(high);high.connect(low);low.connect(gain);gain.connect(c.destination);src.start();src.onended=()=>{src.disconnect();high.disconnect();low.disconnect();gain.disconnect();};
  }
  play(name) {
    const t=(...args)=>this.tone(...args);
    switch(name) {
      case 'confirm': t(523,523,.10,.045,'triangle'); t(784,784,.16,.055,'triangle',.10); break;
      case 'error': t(330,260,.13,.025,'sine'); break;
      case 'key': this.switchClick(.065); break;
      case 'click': this.switchClick(); break;
      case 'drop': t(145,45,.14,.075,'triangle'); break;
      case 'unlock': t(115,48,.19,.075,'triangle'); [392,523,659].forEach((f,i)=>t(f,f,.2,.045,'triangle',.13+i*.13)); break;
    }
  }
}

// Planetariumslicht: Lichtquellen im gesamten Raum erfassen, nicht nur die
// drei bekannten Standardlampen. Die Modellsonne wird explizit ausgenommen.
export function createRoomDimmer(scene,{exclude=[],ambient=.018}={}) {
  const protectedLights=new Set(exclude), saved=new Map();
  let dark=false;
  return {
    setDimmed(on){
      on=!!on;if(on===dark)return;
      if(on){
        const lights=[];scene.traverse(o=>{if(o.isLight&&!protectedLights.has(o)&&!o.userData.independentUV)lights.push(o);});
        const activeAmbient=lights.filter(o=>o.isAmbientLight&&o.visible&&o.intensity>0);
        for(const light of lights){
          saved.set(light,light.intensity);
          light.intensity=activeAmbient.includes(light)?ambient/activeAmbient.length:0;
        }
      }else{for(const [light,intensity] of saved)light.intensity=intensity;saved.clear();}
      dark=on;
    },
    restore(){this.setDimmed(false);},
    get dimmed(){return dark;}
  };
}

// Eine umlaufende, transparente Landschaft als sofort verfügbare Rückfallebene.
// Periodische Funktionen ergeben an der Zylindernaht dieselbe Höhe und Farbe.
function horizonFallback(kind){
  const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=192;
  const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height,moon=kind==='moon';
  const ridge=x=>{const a=x/W*Math.PI*2;return 10+7*Math.sin(5*a)+4*Math.cos(9*a)+3*Math.sin(17*a);};
  const gradient=c.createLinearGradient(0,0,0,H);
  gradient.addColorStop(0,moon?'#a09a92':'#566e4e');gradient.addColorStop(1,moon?'#4d4945':'#253b2b');
  c.beginPath();c.moveTo(0,H);for(let x=0;x<=W;x+=4)c.lineTo(x,ridge(x));c.lineTo(W,H);c.closePath();
  c.fillStyle=gradient;c.fill();c.save();c.clip();
  for(let i=0;i<120;i++){
    const x=(i*137+23)%W,y=30+(i*73)%158,r=4+(i*19)%31;
    for(const xx of [x-W,x,x+W]){
      if(moon){c.beginPath();c.ellipse(xx,y,r,r*.25,0,0,Math.PI*2);c.fillStyle='#55514e';c.fill();c.strokeStyle='#9c958c';c.lineWidth=2;c.stroke();}
      else{c.beginPath();c.moveTo(xx-r,y+8);c.lineTo(xx,y-8-i%12);c.lineTo(xx+r,y+8);c.closePath();c.fillStyle=i%2?'#354c38':'#718365';c.fill();}
    }
  }
  c.restore();return canvas;
}

// Vorhandene PNG-Transparenz bleibt erhalten. Nur bei deckendem Himmel wird
// ein zusammenhängender, vom oberen Bildrand aus erreichbarer Hintergrund
// entfernt. Graue Mondkrater unterhalb der Horizontlinie bleiben unangetastet.
export function prepareHorizonCanvas(image){
  const source=document.createElement('canvas');
  const iw=image.naturalWidth||image.width,ih=image.naturalHeight||image.height;
  if(!iw||!ih)throw new Error('Horizontbild ohne Abmessungen');
  const scale=Math.min(1,2048/iw,1024/ih),W=Math.max(1,Math.round(iw*scale)),H=Math.max(1,Math.round(ih*scale));
  source.width=W;source.height=H;
  const c=source.getContext('2d',{willReadFrequently:true});c.drawImage(image,0,0,W,H);
  const pixels=c.getImageData(0,0,W,H),d=pixels.data;
  let clearTop=0;for(let x=0;x<W;x++)if(d[x*4+3]<16)clearTop++;
  if(clearTop<W*.5){
    // Farbwerte des oberen Randes als lokale Referenz; kein globaler Grau-Filter.
    // Flutfüllung verhindert, dass isolierte graue Flächen im Vordergrund verschwinden.
    const seen=new Uint8Array(W*H),queue=new Int32Array(W*H);let head=0,tail=0;
    function visit(i){
      if(seen[i])return;seen[i]=1;const k=i*4,x=i%W,t=x*4;
      const dr=d[k]-d[t],dg=d[k+1]-d[t+1],db=d[k+2]-d[t+2];
      if(d[k+3]<16||Math.hypot(dr,dg,db)<55){queue[tail++]=i;d[k+3]=0;}
    }
    for(let x=0;x<W;x++)visit(x);
    while(head<tail){const i=queue[head++],x=i%W;if(x>0)visit(i-1);if(x<W-1)visit(i+1);if(i>=W)visit(i-W);if(i<W*(H-1))visit(i+W);}
    // Ein nicht trennbarer Hintergrund ist kein brauchbares Panorama.
    if(tail>W*H*.97)throw new Error('Horizont nicht eindeutig vom Himmel trennbar');
  }
  let top=H,bottom=-1;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
    const i=(y*W+x)*4;if(d[i+3]<16)d[i+3]=0;
    else{top=Math.min(top,y);bottom=Math.max(bottom,y);}
  }
  if(bottom<top||bottom-top<2)throw new Error('Horizontbild ohne sichtbaren Vordergrund');
  c.putImageData(pixels,0,0);
  // Leeren Himmel wegschneiden: die höchste Geländekante liegt damit an
  // der oberen Zylinderkante. Die übrigen Himmelsbereiche bleiben transparent.
  const result=document.createElement('canvas');result.width=2048;result.height=192;
  result.getContext('2d').drawImage(source,0,top,W,bottom-top+1,0,0,result.width,result.height);
  return result;
}

export class LabEngine {
  constructor(container, {onWin=()=>{}, onExit=()=>{}, onTask=()=>{}, onCode=()=>{}, onQuiz=()=>{}, onResearch=()=>null}={}) {
    this.container=container; this.onWin=onWin; this.onExit=onExit; this.onTask=onTask; this.onCode=onCode; this.onQuiz=onQuiz; this.onResearch=onResearch;
    this.audio=new LabAudio(); this.scene=new THREE.Scene();
    this.scene.background=new THREE.Color(0x151d24);
    this.camera=new THREE.PerspectiveCamera(62,1,.06,70);
    this.renderer=new THREE.WebGLRenderer({antialias:true,alpha:true});
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,1.75));
    this.renderer.shadowMap.enabled=true;
    this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace=THREE.SRGBColorSpace;
    this.renderer.toneMapping=THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure=1.25;
    this.canvas=this.renderer.domElement; this.canvas.tabIndex=0;
    this.canvas.style.position="absolute";this.canvas.style.inset="0";this.canvas.style.zIndex="1";
    this.wallMedia=null;
    this.opticalRigs=new Set();
    this.rideTargets=new Map(); this.ride=null;
    this.rideBanner=document.getElementById('rideBanner');
    // Auch bei einem alten index.html darf kein 2D-Horizont mehr sichtbar sein.
    document.getElementById('rideHorizon')?.remove();
    container.appendChild(this.canvas);
    this.keys=new Set(); this.selected=null; this.dialogOpen=false; this.motion={forward:0,back:0,left:0,right:0,look:0}; this.yaw=0; this.pitch=0; this.held=null;
    this.carryDistance=1.15; this.lockPending=false; this.interactionReach=REACH;
    this.camera.rotation.order='YXZ';
    this.crosshair=document.getElementById('crosshair');
    this.captureHint=document.getElementById('captureHint');
    this.reachHint=document.getElementById('reachHint');
    this.levelRoot=new THREE.Group(); this.levelRoot.name='Level objects'; this.scene.add(this.levelRoot);
    this.objects=new Map(); this.solids=new Set(); this.furniture=[]; this.furnitureParts=[]; this.falling=new Map(); this.rotations=new Map(); this.ray=new THREE.Raycaster();
    this.pointer=new THREE.Vector2(0,0);
    this.selectionBox=new THREE.Box3Helper(new THREE.Box3(),0x8ee7d8);
    this.selectionBox.visible=false; this.selectionBox.material.depthTest=true; this.scene.add(this.selectionBox);
    this.rotationHint=document.getElementById('rotationHint');
    this.state='idle'; this.lastFrame=performance.now();
    this.buildRoom(); this.bindInput(); this.resetRoom();
    this.resizeObserver=new ResizeObserver(()=>this.resize());
    this.resizeObserver.observe(container); this.resize();
    this.renderer.setAnimationLoop(now=>this.frame(now));
  }

  buildRoom() {
    const room=new THREE.Group(); this.scene.add(room);
    this.roomHalf=ROOM; this.doorShiftZ=0;
    const floor=createFloorMaterial('terrazzo');
    this.floorMaterials=new Map([['terrazzo',floor]]);
    const wall=createMuseumWallMaterial(ROOM*2,CEILING), ceiling=createMuseumCeilingMaterial();
    const trim=mat(0x202a32,{metalness:.45,roughness:.5});
    const steel=mat(0x53626b,{metalness:.65,roughness:.38});
    const top=mat(0xabb8ba,{roughness:.55});
    this.museumFloor=box(ROOM*2,.22,ROOM*2,floor,0,-.11,0);this.museumFloor.receiveShadow=true;room.add(this.museumFloor);
    room.add(box(ROOM*2,.18,ROOM*2,ceiling,0,CEILING+.09,0));
    room.add(box(ROOM*2,CEILING,.22,wall,0,CEILING/2,ROOM));
    // Die Rückwand besitzt eine echte Öffnung; keine unsichtbare Wand in der Tür.
    const opening=DOOR_W+.30, wing=ROOM-opening/2, lintel=DOOR_H+.26;
    const wingMaterial=createMuseumWallMaterial(wing,CEILING);
    for(const sign of [-1,1]) room.add(box(wing,CEILING,.22,wingMaterial,sign*(opening/2+wing/2),CEILING/2,-ROOM));
    room.add(box(opening,CEILING-lintel,.22,createMuseumWallMaterial(opening,CEILING-lintel),0,(CEILING+lintel)/2,-ROOM));
    for (const x of [-ROOM,ROOM]) room.add(box(.22,CEILING,ROOM*2,wall,x,CEILING/2,0));
    // Die Fugen der Bodentextur ersetzen das bisherige helle Bodenraster.
    room.add(box(ROOM*2,.22,.10,trim,0,.11,ROOM-.16));
    for(const sign of [-1,1])room.add(box(wing,.22,.10,trim,sign*(opening/2+wing/2),.11,-ROOM+.16));
    for(const x of [-ROOM+.16,ROOM-.16]) room.add(box(.10,.22,ROOM*2,trim,x,.11,0));
    const lightMat=mat(0xe4faff,{emissive:0xc6f4ff,emissiveIntensity:1.3}); this.ceilingLightMaterial=lightMat;
    for(const x of [-4.5,0,4.5])for(const z of [-4.5,0,4.5]) {
      const frame=box(2.25,.035,1.15,trim,x,CEILING-.025,z);frame.castShadow=false;room.add(frame);
      const pane=box(2.12,.016,1.02,lightMat,x,CEILING-.051,z);pane.castShadow=false;room.add(pane);
    }
    // Deckenvoute mit verdeckter Lichtkante, ohne zusätzliche Schatten-Lichtquellen.
    for(const sign of [-1,1]){
      for(const [w,d,x,z] of [[ROOM*2-.3,.16,0,sign*(ROOM-.32)],[.16,ROOM*2-.3,sign*(ROOM-.32),0]]){
        const edge=box(w,.16,d,trim,x,CEILING-.18,z);edge.castShadow=false;room.add(edge);
        const glow=box(w,.027,d,lightMat,x,CEILING-.083,z);glow.castShadow=false;room.add(glow);
      }
    }
    this.roomShell=room.children.slice();
    // Arbeitstisch, inkl. vier massiver Beine und Unterzügen.
    this.tableTop=box(TABLE.x*2,.14,TABLE.z*2,top,0,TABLE.y-.07,0);
    this.mainTable=new THREE.Group();room.add(this.mainTable);this.mainTable.add(this.tableTop);
    this.mainTableHalf={x:TABLE.x,z:TABLE.z};
    const legH=TABLE.y-.14;
    for(const x of [-TABLE.x+.20,TABLE.x-.20]) for(const z of [-TABLE.z+.16,TABLE.z-.16])
      this.mainTable.add(box(.16,legH,.16,steel,x,legH/2,z));
    this.mainTable.add(box(TABLE.x*2-.40,.11,.12,steel,0,legH-.12,-TABLE.z+.16));
    // Schwere Tür mit Scharnier-Pivot. Hinter der geöffneten Tür liegt ein dunkler Durchgang.
    const portalStart=room.children.length;
    const doorZ=DOOR_Z, doorW=DOOR_W, doorH=DOOR_H;
    const dark=mat(0x080e13,{roughness:1}), depth=3.6, tunnelW=doorW+.30;
    room.add(box(tunnelW,.22,depth,dark,0,-.11,-ROOM-depth/2));
    room.add(box(tunnelW,.18,depth,dark,0,doorH+.35,-ROOM-depth/2));
    for(const sign of [-1,1])room.add(box(.18,doorH+.26,depth,dark,sign*(tunnelW/2+.09),(doorH+.26)/2,-ROOM-depth/2));
    room.add(box(tunnelW,doorH+.26,.18,dark,0,(doorH+.26)/2,-ROOM-depth));
    for(const x of [-doorW/2-.13,doorW/2+.13]) room.add(box(.24,doorH+.26,.31,trim,x,(doorH+.26)/2,doorZ));
    room.add(box(doorW+.50,.24,.31,trim,0,doorH+.13,doorZ));
    this.door=new THREE.Group(); this.door.position.set(-doorW/2,.035,doorZ+.18); room.add(this.door);
    this.door.add(box(doorW-.04,doorH-.06,.22,steel,doorW/2,doorH/2,0));
    for(const y of [.42,3.22]) this.door.add(box(doorW-.12,.16,.12,trim,doorW/2,y,.16));
    this.door.add(box(.22,.42,.12,trim,doorW-.36,1.68,.17));
    this.door.add(box(.36,.08,.14,mat(0xa8b7b8,{metalness:.8}),doorW-.49,1.68,.28));
    for(const y of [.6,1.8,3.05]) this.door.add(box(.17,.26,.31,trim,.08,y,.03));
    this.lockMaterial=mat(0x9a1818,{emissive:0xff2020,emissiveIntensity:1.3});
    this.door.add(box(.14,.14,.04,this.lockMaterial,doorW-.36,1.99,.25));
    // Ruhige Statusanzeige als echte Textur auf dem 3D-Display.
    room.add(box(2.78,.90,.24,trim,0,4.47,doorZ));
    this.roomStatus=textPanel(2.55,.70,(ctx,w,h,value)=>{
      ctx.fillStyle='#0a0a0c'; ctx.fillRect(0,0,w,h);
      ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.font=`bold ${Math.floor(h*.56)}px monospace`;
      const color=value==='ENTRIEGELT'?'#8de4b8':'#8bc9ec';
      ctx.shadowColor=color; ctx.shadowBlur=9; ctx.fillStyle=color;
      ctx.fillText(value,w/2,h/2,w*.92); ctx.shadowBlur=0;
    });
    this.roomStatus.mesh.position.set(0,4.47,doorZ+.13); room.add(this.roomStatus.mesh);
    this.sign=textPanel(2.55,.42,(ctx,w,h,value)=>{
      ctx.fillStyle='#17252e';ctx.fillRect(0,0,w,h);
      ctx.fillStyle='#d9e7e9';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font=`bold ${Math.floor(h*.52)}px sans-serif`;ctx.fillText(value,w/2,h/2);
    });
    this.sign.mesh.position.set(0,5.28,doorZ+.05);room.add(this.sign.mesh);
    this.portalParts=room.children.slice(portalStart).map(object=>({object,z:object.position.z}));
    this.ambientLight=new THREE.HemisphereLight(0xdff4ff,0x48515b,2.0);room.add(this.ambientLight);
    const main=new THREE.SpotLight(0xf2faff,120,25,Math.PI/3,.7,1.5);
    main.position.set(-3,6.8,3);main.target.position.set(0,.8,0);main.castShadow=true;
    main.shadow.mapSize.set(1024,1024);main.shadow.bias=-.0003;main.shadow.normalBias=.025;
    this.mainLight=main;room.add(main,main.target);
    const fill=new THREE.PointLight(0xcce5ff,55,20,1.5); fill.position.set(4,5,-4);this.fillLight=fill;room.add(fill);
  }

  resize() {
    const w=this.container.clientWidth,h=this.container.clientHeight;
    if(!w||!h)return; this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.renderer.setSize(w,h,false);
  }
  resetView() {
    this.camera.position.set(0,EYE,2.65);
    this.yaw=0; this.pitch=-.25; this.applyView();
  }
  applyView() {
    if(this.ride){this.updateRideCamera();return;}
    this.camera.rotation.set(this.pitch,this.yaw,0,'YXZ');
    this.camera.updateMatrixWorld(true);
  }
  resetRoom() {
    this.stop(); this.resetView(); this.door.rotation.y=0; this.doorOpen=false;
    this.lockMaterial.color.setHex(0x9a1818);this.lockMaterial.emissive.setHex(0xff2020);
    this.levelNumber=null;
    this.roomStatus.draw('BEREIT');this.sign.draw('OPTIK-LABOR');
  }
  setLevelNumber(number) {
    this.levelNumber=number;
    const floorType=FLOOR_TYPES[number]||'epoxy';
    if(!this.floorMaterials.has(floorType))this.floorMaterials.set(floorType,createFloorMaterial(floorType));
    this.museumFloor.material=this.floorMaterials.get(floorType);
    this.sign.draw(number===0?'TUTORIAL':`LABOR ${number} / 5`);
    this.roomStatus.draw(number===0?'TUTORIAL':`LABOR ${String(number).padStart(2,'0')}`);
  }
  setTask(step,text) { this.onTask(step,text); }
  select(obj) {
    this.selected=this.objects.get(obj)?.rotatable?obj:null;
    this.updateSelection();
  }
  updateSelection() {
    if(this.selected&&!this.withinReach(this.selected))this.selected=null;
    const visible=!!this.selected&&this.state==='playing'&&!this.dialogOpen;
    this.selectionBox.visible=visible;
    if(visible)this.selectionBox.box.copy(this.bounds(this.selected)).expandByScalar(.035);
    if(this.rotationHint){
      this.rotationHint.hidden=!visible;
      if(visible){
        const heading=this.rotationHint.querySelector('strong');
        const option=this.objects.get(this.selected);
        const text=option.slideStep?(option.slideLabel?.()||'Papier verschieben · Rastpunkte'):`${option.rotationLabel||'Objekt drehen'} · ${option.rotationStep}°`;
        this.rotationHint.classList.toggle('slide',!!option.slideStep);
        const zLegend=this.rotationHint.querySelector('#rotationZ');if(zLegend)zLegend.hidden=!!option.rotationKeys&&!option.rotationKeys.includes('T');
        if(heading&&heading.textContent!==text)heading.textContent=text;
      }
    }
  }
  requestCode({title='Türöffner',check,numeric=false,length=4,source=null,label=null}) {
    if(this.state!=='playing'||this.dialogOpen||(source&&!this.withinReach(source)))return;
    this.dialogOpen=true;this.releaseMouse();this.syncHUD();
    this.onCode({title,numeric,length,label,submit:value=>{
      if(!this.dialogOpen||this.state!=='playing')return false;
      if((source&&!this.withinReach(source))||!check(value)){this.audio.play('error');return false;}
      this.dialogOpen=false;return this.completeLevel();
    },cancel:()=>{this.dialogOpen=false;this.syncHUD();this.captureMouse();}});
  }

  showMuseumProfile(source,{name,dates,description}) {
    if(this.state!=='playing'||this.dialogOpen||this.ride||!source||this.bounds(source).distanceToPoint(this.camera.position)>1.8)return;
    if(this.museumProfile?.source===source){this.closeMuseumProfile();return;}
    this.closeMuseumProfile();
    const card=document.createElement('aside');card.setAttribute('aria-label',name);card.setAttribute('role','region');
    Object.assign(card.style,{position:'fixed',zIndex:'20',right:'20px',top:'76px',width:'min(340px, 85vw)',padding:'18px',background:'rgba(22,31,39,.97)',color:'#f3f4f5',border:'1px solid #78848c',borderRadius:'9px',boxShadow:'0 8px 28px #0005',font:'15px system-ui',pointerEvents:'auto'});
    const close=document.createElement('button');close.type='button';close.textContent='×';close.setAttribute('aria-label','Steckbrief schliessen');Object.assign(close.style,{float:'right',fontSize:'23px',lineHeight:'1',padding:'3px 7px',cursor:'pointer'});
    const heading=document.createElement('h3');heading.textContent=name;heading.style.margin='0 28px 7px 0';
    const years=document.createElement('div');years.textContent=dates;years.style.color='#b5c5ce';
    const info=document.createElement('p');info.textContent=description;info.style.margin='12px 0 0';info.style.lineHeight='1.5';
    card.append(close,heading,years,info);document.body.append(card);
    close.addEventListener('click',()=>{this.closeMuseumProfile();this.captureMouse();});
    this.museumProfile={source,card};this.releaseMouse();
    // Nicht modal: Bewegung und Mausblick bleiben während des Lesens möglich.
  }
  closeMuseumProfile(){this.museumProfile?.card.remove();this.museumProfile=null;}
  updateMuseumProfile(){const p=this.museumProfile;if(p&&(this.dialogOpen||this.ride||!p.source.parent||Math.hypot(this.camera.position.x-p.source.position.x,this.camera.position.z-p.source.position.z)>2.20))this.closeMuseumProfile();}

  // Optionaler Sperrhinweis für Level-Objekte. Keine dauerhafte Einblendung.
  showInteractionNotice(message) {
    if(!message||this.state!=='playing'||this.dialogOpen)return;
    this.dialogOpen=true;this.releaseMouse();this.syncHUD();
    const d=document.createElement('dialog');
    d.setAttribute('aria-label',message);
    Object.assign(d.style,{maxWidth:'min(90vw, 460px)',padding:'20px',background:'#192b35',color:'#edf6f7',border:'1px solid #607780',borderRadius:'8px'});
    const text=document.createElement('p');text.textContent=message;
    const ok=document.createElement('button');ok.type='button';ok.textContent='OK';
    d.append(text,ok);document.body.append(d);
    const close=(resume=true)=>{if(this.interactionNoticeClose!==close)return;this.interactionNoticeClose=null;d.remove();this.dialogOpen=false;this.syncHUD();if(resume&&this.state==='playing')this.captureMouse();};
    this.interactionNoticeClose=close;ok.addEventListener('click',()=>close());
    d.addEventListener('cancel',e=>{e.preventDefault();close();});
    try{d.showModal();ok.focus();}catch{close(false);}
  }

  // Recherche-PC: hält die Laborsteuerung an und gibt die Maus frei.
  // Die UI liefert eine Aufräumfunktion zurück (auch für Neustart/Levelwechsel).
  requestResearch(source,{page=null}={}) {
    if(this.state!=='playing'||this.dialogOpen||this.held||this.ride||!source||!this.withinReach(source))return false;
    this.dialogOpen=true;this.releaseMouse();this.syncHUD();
    let dismiss=null;
    const close=(resume=true)=>{
      if(this.researchClose!==close)return;
      this.researchClose=null;
      try{dismiss?.();}finally{
        this.dialogOpen=false;this.syncHUD();
        if(resume&&this.state==='playing')this.captureMouse();
      }
    };
    this.researchClose=close;
    try{
      dismiss=this.onResearch({close,page});
      if(typeof dismiss!=='function'){close(false);return false;}
      return true;
    }catch(error){close(false);console.error(error);return false;}
  }

  // Lernterminals: gleiche Interaktionsdistanz und Pointer-Lock-Logik wie Türterminal.
  requestQuiz({title,description='',items,source,check,completed=null}) {
    if(this.state!=='playing'||this.dialogOpen||this.held||!source||!this.withinReach(source))return;
    this.dialogOpen=true;this.releaseMouse();this.syncHUD();
    let open=true;
    this.onQuiz({title,description,items,completed,submit:answers=>{
      if(!open||!this.dialogOpen||this.state!=='playing'||!this.withinReach(source))return {ok:false,message:'Gehe wieder zum Lernterminal.'};
      const result=check(answers);this.audio.play(result.ok?'confirm':'error');return result;
    },cancel:()=>{if(!open)return;open=false;this.dialogOpen=false;this.syncHUD();this.captureMouse();}});
  }

  // Öffentliche Level-Schnittstelle. Objektursprung am Boden des Objekts.
  // Statische Gegenstände sind standardmässig solide. Bodenmarkierungen und
  // Lichtstrahlen ausdrücklich mit {solid:false} hinzufügen.
  add(object,{solid=true}={}) {
    this.levelRoot.add(object);
    if(solid)this.solids.add(object);else this.solids.delete(object);
    return object;
  }
  // Zusätzliche feste Möbel: Spieler und Gegenstände kollidieren mit dem Möbel.
  setMainTableSize(width=TABLE.x*2,depth=TABLE.z*2) {
    if(!Number.isFinite(width)||!Number.isFinite(depth)||width<1||depth<1||width>6||depth>4)throw new RangeError("Ungültige Tischmasse");
    this.mainTableHalf={x:width/2,z:depth/2};
    this.mainTable.scale.set(width/(2*TABLE.x),1,depth/(2*TABLE.z));
    this.mainTable.updateWorldMatrix(true,true);
  }
  setMainTableVisible(visible) { this.mainTable.visible=!!visible; }
  // Nur das Planetarium verwendet eine eigene Raumgrösse. Türbreite und Höhe
  // bleiben unverändert; der gesamte Ausgang samt Durchgang wird verschoben.
  setPlanetariumMode(enabled=false,half=5.5) {
    this.roomHalf=enabled?clamp(half,5.5,ROOM):ROOM;
    this.doorShiftZ=ROOM-this.roomHalf;
    for(const part of this.roomShell)part.visible=!enabled;
    for(const {object,z} of this.portalParts)object.position.z=z+this.doorShiftZ;
    this.scene.updateMatrixWorld(true);
  }

  mainTableBounds() {const {x,z}=this.mainTableHalf;return new THREE.Box3(v(-x,0,-z),v(x,TABLE.y,z));}
  tableSurfaces() {return [...(this.mainTable.visible?[this.mainTableBounds()]:[]),...this.furniture.filter(b=>Math.abs(b.max.y-(this.modelTableHeight??TABLE.y))<.01)];}
  addFurniture(object, bounds) {
    this.add(object,{solid:false});this.furniture.push(bounds.clone());
    this.furnitureParts.push(...this.meshBounds(object));return object;
  }
  register(object, options={}) {
    let ancestor=object;
    while(ancestor&&ancestor!==this.levelRoot)ancestor=ancestor.parent;
    if(!ancestor)this.levelRoot.add(object);
    const o={draggable:false,rotatable:false,interactive:false,radius:.2,
      lift:.24,surface:'both',rotationStep:90,solid:true,lightTransmission:0,
      onClick:null,onDrop:null,onRotate:null,...options};
    // Winkel in Grad. Unter 180°, damit Slerp eindeutig dem befohlenen Drehsinn folgt.
    if(o.rotatable&&(!Number.isFinite(o.rotationStep)||o.rotationStep<=0||o.rotationStep>=180)){
      throw new RangeError('rotationStep muss in Grad angegeben werden: 0 < rotationStep < 180');
    }
    this.objects.set(object,o);
    if(o.solid)this.solids.add(object);else this.solids.delete(object);
    return object;
  }
  // Optische Weltobjekte sind nicht Teil der tragbaren Kollisionskörper.
  // ?debugLight=1 zeigt die echten Three.js-Lichtkegel zur Kontrolle.
  trackSpotLight(light, sync, {external=false}={}) {
    if(external)this.scene.add(light,light.target);
    const debug=new URLSearchParams(window.location.search).get('debugLight')==='1';
    const helper=debug?new THREE.SpotLightHelper(light,0x65eaff):null;
    if(helper)this.scene.add(helper);
    const rig={light,sync,external,helper};this.opticalRigs.add(rig);
    sync?.();return rig;
  }
  syncOptics() {
    for(const rig of this.opticalRigs){
      rig.sync?.();
      rig.light.updateWorldMatrix(true,false);
      rig.light.target.updateWorldMatrix(true,false);
      if(rig.helper){rig.helper.visible=rig.light.intensity>0;rig.helper.update();}
    }
  }
  clearOptics() {
    for(const {light,external,helper} of this.opticalRigs){
      if(helper){helper.removeFromParent();helper.dispose();}
      if(external){light.removeFromParent();light.target.removeFromParent();light.dispose();}
    }
    this.opticalRigs.clear();
  }
  setUpdate(fn) { this.levelUpdate=fn; }
  setCleanup(fn) { this.levelCleanup=fn; }
  clearLevel() {
    this.closeMuseumProfile();
    this.sharedUV?.dispose?.();this.sharedUV=null;
    this.researchClose?.(false);
    this.interactionNoticeClose?.(false);
    this.leaveRide();this.rideTargets.clear();
    this.cancelPointer(); this.falling.clear(); this.rotations.clear(); this.setTask(null,'');
    this.levelCleanup?.();this.roomLighting=null;this.roomLightMode=null;this.levelCleanup=null;this.levelUpdate=null;this.clearOptics();
    this.objects.clear();this.solids.clear();this.furniture.length=0;this.furnitureParts.length=0;this.setMainTableSize();this.setMainTableVisible(true);this.setPlanetariumMode(false);this.interactionReach=REACH;
    const geometries=new Set(),materials=new Set(),textures=new Set();
    this.levelRoot.traverse(o=>{
      if(o.geometry)geometries.add(o.geometry);
      if(o.material)for(const m of (Array.isArray(o.material)?o.material:[o.material])){
        materials.add(m);for(const value of Object.values(m))if(value?.isTexture)textures.add(value);
      }
      if(o.shadow?.map)o.shadow.map.dispose();
    });
    this.levelRoot.clear();textures.forEach(t=>t.dispose());materials.forEach(m=>m.dispose());geometries.forEach(g=>g.dispose());
  }
  // Mitbewegtes Bezugssystem. Der Anker muss die sichtbare Eigenrotation
  // des Himmelskörpers enthalten (Erde: spin, Mond: moon).
  registerRideTarget(object,{anchor=object,radius,name,reach=2.20,eye=.04,latitude=null,longitude=0,heading=0,initialPitch=0,horizon=null,onEnter=null,onLeave=null}={}) {
    if(!Number.isFinite(radius)||radius<=0||!Number.isFinite(eye)||eye<=0)throw new RangeError('Ungültige Körpermasse');
    this.rideTargets.set(object,{anchor,radius,name,reach,eye,latitude,longitude,heading,initialPitch,horizon,onEnter,onLeave});
  }
  rideReach(hit) {
    if(!hit?.ride)return false;
    const {anchor,radius,reach}=hit.ride;
    const center=anchor.getWorldPosition(v());
    return hit.distance<=reach+1e-6 && this.camera.position.distanceTo(center)-radius<=reach+1e-6;
  }
  enterRide(hit) {
    if(this.ride||this.held||this.state!=='playing'||!this.rideReach(hit))return false;
    const target=hit.ride;
    target.anchor.updateWorldMatrix(true,false);
    const lat=THREE.MathUtils.degToRad(target.latitude??0),lon=THREE.MathUtils.degToRad(target.longitude);
    const up=target.latitude===null?target.anchor.worldToLocal(hit.point.clone()).normalize():v(Math.cos(lat)*Math.sin(lon),Math.sin(lat),Math.cos(lat)*Math.cos(lon));
    if(up.lengthSq()<.99)return false;
    // Tangente in Richtung Körper-Nordpol; an den Polen eine Ersatzrichtung.
    const north=v(0,1,0).addScaledVector(up,-up.y);
    if(north.lengthSq()<1e-8)north.set(0,0,1).addScaledVector(up,-up.z);
    north.normalize();
    this.ride={...target,up,north,position:this.camera.position.clone(),yaw:this.yaw,pitch:this.pitch,near:this.camera.near};
    this.keys.clear();this.select(null);this.yaw=target.heading;this.pitch=target.initialPitch;
    this.camera.near=.0008;this.camera.updateProjectionMatrix();
    this.setReachHint();this.crosshair?.classList.remove('hand','holding','distant');
    if(this.rideBanner){this.rideBanner.textContent=`Standort: ${target.name} (Mitbewegtes Bezugssystem) – LEERTASTE oder ESC: zurück ins Labor`;this.rideBanner.hidden=false;}
    target.onEnter?.();this.showRideHorizon(target.horizon);this.updateRideCamera();this.syncHUD();return true;
  }
  showRideHorizon(kind) {
    const r=this.ride;if(!r||!kind)return;
    const tex=new THREE.CanvasTexture(horizonFallback(kind));
    tex.colorSpace=THREE.SRGBColorSpace;tex.wrapS=THREE.RepeatWrapping;
    tex.wrapT=THREE.ClampToEdgeWrapping;tex.anisotropy=Math.min(8,this.renderer.capabilities.getMaxAnisotropy());
    const mesh=new THREE.Mesh(
      new THREE.CylinderGeometry(0.12,0.12,0.045,64,1,true),
      new THREE.MeshBasicMaterial({map:tex,side:THREE.BackSide,transparent:true,
        alphaTest:.005,depthWrite:false,depthTest:true,toneMapped:false})
    );
    mesh.name='Mitbewegter 3D-Horizont';mesh.castShadow=mesh.receiveShadow=false;
    mesh.raycast=()=>{};
    // Anker ist der rotierende Himmelskörper, nicht die Kamera. Der Zylinder
    // hat deshalb weder die Blickrichtung noch die Neigung der Kamera.
    const observer=new THREE.Group();observer.name='Lokaler Horizontanker';
    observer.add(mesh);mesh.position.y=-.045/2;
    r.anchor.add(observer);r.horizonObject={observer,mesh,tex};
    const src=kind==='moon'?'./textures/horizon_moon.png':'./textures/horizon_earth.png';
    new THREE.TextureLoader().load(src,loaded=>{
      try{
        // Spätes Ladeereignis nach Rückkehr/Levelwechsel darf nichts ändern.
        if(this.ride!==r||r.horizonObject?.mesh!==mesh)return;
        tex.image=prepareHorizonCanvas(loaded.image);tex.needsUpdate=true;
      }catch(error){console.warn('Horizont: Landschafts-Fallback bleibt aktiv.',error);}
      finally{loaded.dispose();}
    },undefined,()=>{});
  }
  disposeRideHorizon(r) {
    const h=r?.horizonObject;if(!h)return;
    r.horizonObject=null;h.observer.visible=false;h.observer.removeFromParent();
    h.mesh.geometry.dispose();h.mesh.material.dispose();h.tex.dispose();
  }
  updateRideCamera() {
    const r=this.ride;if(!r)return;
    r.anchor.updateWorldMatrix(true,false);
    const east=r.north.clone().cross(r.up).normalize();
    const basis=new THREE.Matrix4().makeBasis(east,r.up,r.north.clone().negate());
    const localFrame=new THREE.Quaternion().setFromRotationMatrix(basis);
    const look=new THREE.Quaternion().setFromEuler(new THREE.Euler(this.pitch,this.yaw,0,'YXZ'));
    const observerPosition=r.up.clone().multiplyScalar(r.radius+r.eye);
    if(r.horizonObject){
      const observer=r.horizonObject.observer;
      observer.position.copy(observerPosition);observer.quaternion.copy(localFrame);
      observer.updateWorldMatrix(true,true);
    }
    this.camera.position.copy(r.anchor.localToWorld(observerPosition));
    this.camera.quaternion.copy(r.anchor.getWorldQuaternion(new THREE.Quaternion())).multiply(localFrame).multiply(look).normalize();
    this.camera.updateMatrixWorld(true);
  }
  moveRide(dt) {
    const r=this.ride;if(!r)return;
    const down=(...codes)=>codes.some(code=>this.keys.has(code));
    const f=Number(down('ArrowUp','KeyW'))-Number(down('ArrowDown','KeyS'));
    const s=Number(down('ArrowRight','KeyD'))-Number(down('ArrowLeft','KeyA'));
    if(!f&&!s)return;
    const east=r.north.clone().cross(r.up).normalize();
    const forward=r.north.clone().multiplyScalar(Math.cos(this.yaw)).addScaledVector(east,-Math.sin(this.yaw));
    const right=east.clone().multiplyScalar(Math.cos(this.yaw)).addScaledVector(r.north,Math.sin(this.yaw));
    const travel=forward.multiplyScalar(f).addScaledVector(right,s).normalize();
    // Geodätische Bewegung: auf der Kugel, nicht durch sie hindurch.
    const axis=r.up.clone().cross(travel).normalize();
    const turn=new THREE.Quaternion().setFromAxisAngle(axis,.55*dt);
    r.up.applyQuaternion(turn).normalize();r.north.applyQuaternion(turn).addScaledVector(r.up,-r.north.dot(r.up)).normalize();
  }
  leaveRide() {
    const r=this.ride;if(!r)return false;
    this.disposeRideHorizon(r);this.ride=null;r.onLeave?.();this.keys.clear();this.camera.near=r.near;this.camera.updateProjectionMatrix();
    this.camera.position.copy(r.position);this.camera.position.y=EYE;
    this.yaw=r.yaw;this.pitch=r.pitch;this.applyView();
    if(this.rideBanner){this.rideBanner.hidden=true;this.rideBanner.textContent='';}
    this.setReachHint();this.syncHUD();return true;
  }
  // First-person camera: horizontal movement, no flying and no walking through the table.
  get locked() { return document.pointerLockElement===this.canvas; }
  get canMove() { return (this.state==='playing'||this.state==='escaping')&&!this.dialogOpen; }
  withinReach(obj) { return !!obj&&this.bounds(obj).distanceToPoint(this.camera.position)<=this.interactionReach+1e-6; }
  isRotating(obj) { return this.rotations.has(obj)||this.rotations.has(this.objects.get(obj)?.rotationTarget); }
  setReachHint(text='') { if(this.reachHint){this.reachHint.textContent=text;this.reachHint.hidden=!text;} }
  syncHUD() {
    const playing=this.canMove;
    this.updateSelection();
    if(this.crosshair) this.crosshair.hidden=!!this.ride || !playing || !this.locked;
    if(this.captureHint) this.captureHint.hidden=!!this.ride || !playing || this.locked;
    if(!playing || !this.locked) {this.crosshair?.classList.remove('hand','holding','distant');this.setReachHint();}
  }
  captureMouse() {
    if(!this.canMove||this.locked||this.lockPending)return;
    this.canvas.focus({preventScroll:true});
    if(!this.canvas.requestPointerLock){
      if(this.captureHint)this.captureHint.textContent='Dieser Browser unterstützt die Maussteuerung nicht. Bitte Chrome, Edge oder Firefox verwenden.';
      return;
    }
    this.lockPending=true;
    if(this.captureHint)this.captureHint.textContent='Ins Labor klicken, um die Maussteuerung zu aktivieren.';
    try {
      const result=this.canvas.requestPointerLock();
      result?.catch(()=>this.captureFailed());
    } catch {this.captureFailed();}
  }
  captureFailed() {
    this.lockPending=false;
    if(this.captureHint)this.captureHint.textContent='Maussteuerung nicht aktiviert. Klicke erneut ins Labor.';
    this.syncHUD();
  }
  releaseMouse() {
    this.keys.clear(); this.lockPending=false;
    if(this.locked)document.exitPointerLock();
    this.syncHUD();
  }
  movePlayer(dt) {
    const down=(...codes)=>codes.some(code=>this.keys.has(code));
    const forward=Number(down('ArrowUp','KeyW'))-Number(down('ArrowDown','KeyS'));
    const strafe=Number(down('ArrowRight','KeyD'))-Number(down('ArrowLeft','KeyA'));
    if(!forward&&!strafe)return;
    const f=v(-Math.sin(this.yaw),0,-Math.cos(this.yaw));
    const r=v(Math.cos(this.yaw),0,-Math.sin(this.yaw));
    const step=f.clone().multiplyScalar(forward).addScaledVector(r,strafe).normalize().multiplyScalar(WALK_SPEED*dt);
    const pos=this.camera.position, before=pos.clone(), edge=this.roomHalf-.14-PLAYER_RADIUS;
    // Ausschliesslich Raum und Tisch blockieren den Spieler, niemals Level-Gegenstände.
    const blocked=(x,z)=>{
      // Runder Spielerkörper gegen sichtbare Tischgrundrisse: keine unsichtbaren Eckquader.
      if([...(this.mainTable.visible?[this.mainTableBounds()]:[]),...this.furniture].some(b=>{
        const dx=x-clamp(x,b.min.x,b.max.x),dz=z-clamp(z,b.min.z,b.max.z);
        return dx*dx+dz*dz<PLAYER_RADIUS*PLAYER_RADIUS;
      }))return true;
      const gateHalf=DOOR_W/2-.12-PLAYER_RADIUS;
      if(z < -edge && (!this.doorOpen||Math.abs(x)>gateHalf))return true;
      // Geschlossenes Türblatt steht vor der Wand; der Spieler darf es nicht durchlaufen.
      if(!this.doorOpen&&Math.abs(x)<DOOR_W/2+PLAYER_RADIUS&&z<DOOR_Z+this.doorShiftZ+.18+.11+PLAYER_RADIUS)return true;
      return false;
    };
    const x=clamp(pos.x+step.x,-edge,edge);
    if(!blocked(x,pos.z))pos.x=x;
    const z=clamp(pos.z+step.z,this.doorOpen?EXIT_Z+this.doorShiftZ-.30:-edge,edge);
    if(!blocked(pos.x,z))pos.z=z;
    const delta=pos.clone().sub(before), df=delta.dot(f), ds=delta.dot(r);
    if(forward>0)this.motion.forward+=Math.max(0,df);
    if(forward<0)this.motion.back+=Math.max(0,-df);
    if(strafe>0)this.motion.right+=Math.max(0,ds);
    if(strafe<0)this.motion.left+=Math.max(0,-ds);
    this.applyView();
    if(this.state==='escaping'&&this.doorOpen&&before.z>EXIT_Z+this.doorShiftZ&&pos.z<=EXIT_Z+this.doorShiftZ&&Math.abs(pos.x)<=DOOR_W/2-.12-PLAYER_RADIUS)this.beginExit();
  }
  setRay() {
    this.camera.updateMatrixWorld(true);this.scene.updateMatrixWorld(true);
    this.ray.setFromCamera(this.pointer,this.camera);
  }
  aimTarget() {
    this.setRay();
    // Der nächste sichtbare Mesh-Treffer entscheidet; auch entfernte Ziele erkennen.
    for(const hit of this.ray.intersectObjects(this.scene.children,true)){
      if(!hit.object.isMesh)continue;
      let visible=true;for(let n=hit.object;n;n=n.parent)if(!n.visible){visible=false;break;}
      if(!visible)continue;
      let node=hit.object;
      while(node){
        if(this.rideTargets.has(node))return {object:node,distance:hit.distance,point:hit.point.clone(),ride:this.rideTargets.get(node)};
        if(this.objects.has(node)){
          const o=this.objects.get(node);
          return o.draggable||o.interactive||o.rotatable?{object:node,distance:hit.distance}:null;
        }
        node=node.parent;
      }
      return null;
    }
    return null;
  }
  pick() {
    const hit=this.aimTarget();
    return hit&&!hit.ride&&hit.distance<=this.interactionReach&&this.withinReach(hit.object)?hit.object:null;
  }
  bindInput() {
    const c=this.canvas;
    c.addEventListener('contextmenu',e=>e.preventDefault());
    c.addEventListener('mousedown',e=>{
      if(!this.canMove)return;
      e.preventDefault();this.audio.unlock();
      if(!this.locked){if(e.button===0)this.captureMouse();return;}
      if(this.state!=='playing'||this.ride)return;
      if(e.button===0&&!this.held&&this.rideTargets.size){const hit=this.aimTarget();if(hit?.ride){this.enterRide(hit);this.updateCrosshair();return;}}
      const obj=this.held||this.pick(),o=this.objects.get(obj);
      if(!this.held&&(e.button===0||e.button===2)){
        const notice=o?.lockedHint?.();if(notice){this.showInteractionNotice(notice);return;}
      }
      if(e.button===0){
        if(this.held){
          if(this.isRotating(this.held))return;
          const held=this.held, options=this.objects.get(held);
          // Level-spezifische Halterungen: Ziel vor normalem Absetzen prüfen.
          const mounted=options?.onHeldPlace?.(held,this);
          if(mounted===true){this.held=null;this.falling.delete(held);this.audio.play('drop');}
          else if(mounted!==false){this.moveHeld(true);if(this.held===held&&this.drop(held,options))this.held=null;}
        }
        else if(o?.draggable&&!this.isRotating(obj)){this.select(obj);this.grab(obj);}
        else if(o?.interactive){this.select(obj);this.audio.play('click');o.onClick?.(obj,this);}
        else this.select(obj);
      } else if(e.button===2&&o?.interactive&&this.withinReach(obj)){this.select(obj);this.audio.play('click');(o.onRightClick||o.onClick)?.(obj,this);}
      this.updateCrosshair();
    });
    document.addEventListener('mousemove',e=>{
      if(!this.canMove||!this.locked)return;
      const oldPitch=this.pitch; this.yaw-=e.movementX*.0022;
      this.pitch=clamp(this.pitch-e.movementY*.0022,-Math.PI/2+.025,Math.PI/2-.025);
      this.motion.look+=Math.hypot(e.movementX*.0022,this.pitch-oldPitch);
      this.applyView();
    });
    document.addEventListener('pointerlockchange',()=>{
      this.lockPending=false;
      if(this.locked&&!this.canMove){this.releaseMouse();return;}
      if(!this.locked){this.keys.clear();if(this.ride)this.leaveRide();}
      this.syncHUD();
    });
    document.addEventListener('pointerlockerror',()=>this.captureFailed());
    c.addEventListener('wheel',e=>{
      if(this.state!=='playing'||this.dialogOpen||!this.locked||!this.held)return;
      e.preventDefault();this.carryDistance=clamp(this.carryDistance+Math.sign(e.deltaY)*.15,.65,this.interactionReach-.15);
    },{passive:false});
    window.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&this.museumProfile)this.closeMuseumProfile();
      if(this.ride&&(e.code==='Space'||e.code==='Escape'||e.key==='Escape')){e.preventDefault();if(!e.repeat)this.leaveRide();return;}
      if(!this.canMove||(!this.locked&&!this.museumProfile))return;
      if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD'].includes(e.code)){
        e.preventDefault();this.keys.add(e.code);return;
      }
      if(this.state!=='playing'||this.ride||!this.locked)return;
      const rotations={KeyQ:'Q',KeyE:'E',KeyR:'R',KeyF:'F',KeyT:'T',KeyG:'G',Space:'E',ControlLeft:'F',ControlRight:'F'};
      if(rotations[e.code]){
        e.preventDefault();if(e.repeat)return;
        const selected=this.withinReach(this.selected)?this.selected:null;
        const legacy=e.code==='Space'||e.code.startsWith('Control');
        const obj=this.held||selected||(legacy?this.pick():null);
        if(obj)this.rotate(obj,rotations[e.code]);
      }
    });
    window.addEventListener('keyup',e=>{
      this.keys.delete(e.code);if(e.code.startsWith('Control')&&!e.ctrlKey)this.keys.delete('Control');
    });
    window.addEventListener('blur',()=>this.keys.clear());
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.keys.clear();});
  }
  updateCrosshair() {
    if(!this.crosshair||!this.locked)return;
    if(this.ride){this.crosshair.classList.remove('hand','holding','distant');this.setReachHint();return;}
    const hit=this.state==='playing'&&!this.held?this.aimTarget():null;
    const distant=!!hit&&(hit.ride?!this.rideReach(hit):(hit.distance>this.interactionReach||!this.withinReach(hit.object)));
    this.crosshair.classList.toggle('hand',!!hit&&!distant);
    this.crosshair.classList.toggle('holding',this.state==='playing'&&!!this.held);
    this.crosshair.classList.toggle('distant',distant);
    const options=!distant&&hit&&!hit.ride?this.objects.get(hit.object):null;
    const notice=options?.lockedHint?.()||options?.hoverHint||'';
    this.setReachHint(distant?'Zu weit entfernt – geh näher heran':notice|| (hit?.ride?`${hit.ride.name} · Linksklick zum Mitfahren`:''));
  }
  bounds(obj) {
    obj.updateWorldMatrix(true,true);
    return new THREE.Box3().setFromObject(this.objects.get(obj)?.boundsMesh||obj,!!this.objects.get(obj)?.boundsMesh);
  }
  // Einzelne sichtbare Bauteile statt einer grossen Hüllbox um leere Luft.
  meshBounds(obj) {
    obj.updateWorldMatrix(true,true);const parts=[];
    obj.traverse(n=>{if(!n.isMesh||n.userData.noCollider)return;
      if(!n.geometry.boundingBox)n.geometry.computeBoundingBox();
      const b=n.geometry.boundingBox.clone().applyMatrix4(n.matrixWorld);
      if(!b.isEmpty())parts.push(b);
    });return parts;
  }
  collisionBoxes(obj) {
    return this.objects.get(obj)?.compoundCollider?this.meshBounds(obj):[this.bounds(obj)];
  }
  validObject(obj,obstacles=this.obstacles(obj)) {
    return this.collisionBoxes(obj).every(b=>this.validBounds(b,obstacles));
  }
  grab(obj) {
    if(!this.withinReach(obj)||this.isRotating(obj))return;
    if(this.objects.get(obj)?.onGrab?.(obj,this)===false)return;
    this.falling.delete(obj);this.held=obj;
    this.carryDistance=clamp(this.bounds(obj).getCenter(v()).distanceTo(this.camera.position),.65,this.interactionReach-.15);
    this.audio.play('click');this.moveHeld();
  }
  // Aiming at an accessible floor/table surface previews a placement there.
  // Otherwise the object floats along the viewing ray at the selected distance.
  aimedSurface(o) {
    const ray=this.ray.ray;
    if(ray.direction.y>=-.045)return null;
    const tableY=this.modelTableHeight??TABLE.y;
    for(const y of [tableY,0]){
      if(y===0&&o.surface==='table'||y===tableY&&o.surface==='floor')continue;
      const t=(y-ray.origin.y)/ray.direction.y;
      if(t<.45||t>this.interactionReach)continue;
      const p=ray.at(t,v());
      if(Math.abs(p.x)>this.roomHalf-.2||Math.abs(p.z)>this.roomHalf-.2)continue;
      const table=this.tableSurfaces().some(b=>p.x>=b.min.x&&p.x<=b.max.x&&p.z>=b.min.z&&p.z<=b.max.z);
      if((y===tableY&&table)||(y===0&&!table))return p;
    }
    return null;
  }
  // Konservative AABB-Kollisionen: Sichtmaterial und Physik sind unabhängig.
  // Berührung ist erlaubt, eine positive Überlappung in allen drei Achsen nicht.
  overlaps(a,b) {
    return ['x','y','z'].every(k=>a.max[k]>b.min[k]+CONTACT_EPS&&a.min[k]<b.max[k]-CONTACT_EPS);
  }
  related(a,b) {
    for(let n=a;n;n=n.parent)if(n===b)return true;
    for(let n=b;n;n=n.parent)if(n===a)return true;
    return false;
  }
  obstacles(obj) {
    const list=[...(this.mainTable.visible?this.meshBounds(this.mainTable):[]),...this.furnitureParts];
    for(const other of (this.objects.get(obj)?.solid===false?[]:this.solids)){
      if(this.related(obj,other))continue;
      // Nur die oberste solide Gruppe verwenden (z.B. Lampe samt Schalter).
      let nested=false;
      for(let n=other.parent;n;n=n.parent)if(this.solids.has(n)&&!this.related(obj,n)){nested=true;break;}
      if(nested)continue;
      const b=this.rotations.get(other)?.reserve?.clone()||this.bounds(other);
      const childReserve=this.rotations.get(this.objects.get(other)?.rotationTarget)?.reserve;if(childReserve)b.union(childReserve);
      if(!b.isEmpty()){if(this.objects.get(other)?.compoundCollider&&!childReserve&&!this.rotations.has(other))list.push(...this.collisionBoxes(other));else list.push(b);}
    }
    return list;
  }
  roomLimits() {return new THREE.Box3(v(-this.roomHalf+.15,0,-this.roomHalf+.15),v(this.roomHalf-.15,CEILING-.15,this.roomHalf-.15));}
  validBounds(b,obstacles) {
    const room=this.roomLimits();
    return ['x','y','z'].every(k=>b.min[k]>=room.min[k]-CONTACT_EPS&&b.max[k]<=room.max[k]+CONTACT_EPS)
      &&!obstacles.some(other=>this.overlaps(b,other));
  }
  // Swept AABB je Achse: auch grosse Bewegungen können kein Hindernis überspringen.
  moveSolid(obj,delta) {
    const parts=this.collisionBoxes(obj), b=this.bounds(obj), obstacles=this.obstacles(obj), room=this.roomLimits(), moved=v();
    const axes=delta.y>0?['y','x','z']:['x','z','y'];
    for(const axis of axes){
      const amount=delta[axis];if(Math.abs(amount)<CONTACT_EPS)continue;
      let d=amount>0?Math.min(amount,Math.max(0,room.max[axis]-b.max[axis])):
        Math.max(amount,Math.min(0,room.min[axis]-b.min[axis]));
      for(const part of parts)for(const other of obstacles){
        const lateral=['x','y','z'].filter(k=>k!==axis);
        if(!lateral.every(k=>part.max[k]>other.min[k]+CONTACT_EPS&&part.min[k]<other.max[k]-CONTACT_EPS))continue;
        if(d>0&&part.max[axis]<=other.min[axis]+CONTACT_EPS)d=Math.min(d,Math.max(0,other.min[axis]-part.max[axis]));
        else if(d<0&&part.min[axis]>=other.max[axis]-CONTACT_EPS)d=Math.max(d,Math.min(0,other.max[axis]-part.min[axis]));
        else if(this.overlaps(part,other)){
          // Bei fehlerhaft platzierten Startobjekten nur Bewegung aus der Überlappung zulassen.
          const bc=(part.min[axis]+part.max[axis])/2,oc=(other.min[axis]+other.max[axis])/2;
          if((bc-oc)*d<=0)d=0;
        }
      }
      if(d){const shift=v();shift[axis]=d;this.translateWorld(obj,shift);b.translate(shift);for(const part of parts)part.translate(shift);moved[axis]=d;}
    }
    return moved;
  }
  placement(obj,o,x,z,preferTable=false) {
    const b=this.bounds(obj),size=b.getSize(v()),rx=size.x/2,rz=size.z/2;
    x=clamp(x,-this.roomHalf+.15+rx,this.roomHalf-.15-rx);z=clamp(z,-this.roomHalf+.15+rz,this.roomHalf-.15-rz);
    const tableY=this.modelTableHeight??TABLE.y;
    const surfaces=this.tableSurfaces();
    const extra=surfaces.find(b=>x>=b.min.x&&x<=b.max.x&&z>=b.min.z&&z<=b.max.z);
    const table=o.surface==='table'||(o.surface!=='floor'&&(preferTable||!!extra));
    if(table){const limits=extra||surfaces.reduce((a,b)=>a.distanceToPoint(v(x,tableY,z))<=b.distanceToPoint(v(x,tableY,z))?a:b);const mx=Math.min(rx,(limits.max.x-limits.min.x)/2),mz=Math.min(rz,(limits.max.z-limits.min.z)/2);x=clamp(x,limits.min.x+mx,limits.max.x-mx);z=clamp(z,limits.min.z+mz,limits.max.z-mz);}
    return {x,z,y:table?tableY:0};
  }
  moveHeld(final=false) {
    const obj=this.held;if(!obj||this.isRotating(obj))return;
    const o=this.objects.get(obj);if(!o)return;
    this.setRay();const b=this.bounds(obj),center=b.getCenter(v()),size=b.getSize(v());
    let desired=this.ray.ray.at(this.carryDistance,v());
    const surface=this.aimedSurface(o);
    if(surface){
      const anchor=o.placementAnchor?center.clone().sub(obj.getWorldPosition(v())):null;
      if(anchor){
        // Standfuss statt ausladendem Lampenschirm positionieren.
        const support=this.tableSurfaces().find(t=>surface.x>=t.min.x&&surface.x<=t.max.x&&surface.z>=t.min.z&&surface.z<=t.max.z);
        const r=o.footRadius||.18;
        const x=support?clamp(surface.x,support.min.x+r,support.max.x-r):surface.x;
        const z=support?clamp(surface.z,support.min.z+r,support.max.z-r):surface.z;
        desired.set(x+anchor.x,surface.y+size.y/2+o.lift,z+anchor.z);
      }else{
        const p=this.placement(obj,o,surface.x,surface.z,surface.y===(this.modelTableHeight??TABLE.y));
        desired.set(p.x,p.y+size.y/2+o.lift,p.z);
      }
    } else {
      desired.x=clamp(desired.x,-this.roomHalf+.15+size.x/2,this.roomHalf-.15-size.x/2);
      desired.z=clamp(desired.z,-this.roomHalf+.15+size.z/2,this.roomHalf-.15-size.z/2);
      const aboveTable=this.tableSurfaces().some(b=>desired.x>b.min.x-size.x/2&&desired.x<b.max.x+size.x/2&&desired.z>b.min.z-size.z/2&&desired.z<b.max.z+size.z/2);
      desired.y=clamp(desired.y,(aboveTable?(this.modelTableHeight??TABLE.y):0)+size.y/2+o.lift,CEILING-.15-size.y/2);
    }
    // Optionaler, level-spezifischer Stellplatz: nie durch Hindernisse teleportieren.
    const snap=o.snapPlacement?.(obj,this,this.ray.ray);
    if(snap){
      desired.set(snap.x,snap.y+size.y/2+o.lift,snap.z);
      // Sanftes Einrasten während des Tragens; beim Absetzen exakte Position.
      if(!final)desired.copy(center.clone().lerp(desired,.42));
    }
    if(Number.isFinite(o.carryMinBottom))desired.y=Math.max(desired.y,o.carryMinBottom+size.y/2);
    // Auch bei angehobenen Gegenständen bleibt die Mitte innerhalb der Greifdistanz.
    const eye=this.camera.position;
    if(desired.distanceTo(eye)>this.interactionReach){
      const offset=desired.clone().sub(eye), maxXZ=Math.sqrt(Math.max(0,this.interactionReach*this.interactionReach-offset.y*offset.y));
      const horizontal=Math.hypot(offset.x,offset.z);
      if(horizontal>maxXZ&&horizontal>0){offset.x*=maxXZ/horizontal;offset.z*=maxXZ/horizontal;}
      desired.copy(eye).add(offset);
    }
    this.moveSolid(obj,desired.sub(center));
    // Ein an einem Hindernis hängen gebliebenes Objekt nicht aus der Ferne festhalten.
    if(!this.withinReach(obj)){this.held=null;if(!o.onCarryLost?.(obj,this))this.falling.set(obj,{velocity:0,o});return;}
    o.onMove?.(obj,this);
  }
  cancelPointer() {
    this.held=null;this.keys.clear();this.select(null);
    this.crosshair?.classList.remove('hand','holding','distant');this.setReachHint();
  }
  drop(obj,o) {
    if(!o||!this.withinReach(obj)||this.isRotating(obj))return false;
    // Kein Versetzen beim Loslassen: ab hier nur Schwerkraft und Kollisionen.
    const b=this.bounds(obj);
    const overTable=this.tableSurfaces().some(f=>b.max.x>f.min.x&&b.min.x<f.max.x&&b.max.z>f.min.z&&b.min.z<f.max.z);
    if(o.surface==='table'&&!overTable||o.surface==='floor'&&overTable)return false;
    this.falling.set(obj,{velocity:0,o});return true;
  }
  updateGravity(dt) {
    if(dt<=0)return;
    for(const [obj,o] of this.objects){
      if(!o.draggable||obj===this.held||this.isRotating(obj)||o.isMounted?.(obj,this))continue;
      if(!this.falling.has(obj)){
        const b=this.bounds(obj);
        if(Math.abs(b.min.y)<CONTACT_EPS)continue;
        if(Math.abs(b.min.y-(this.modelTableHeight??TABLE.y))<CONTACT_EPS&&this.collisionBoxes(obj).some(part=>
          this.tableSurfaces().some(t=>Math.abs(part.min.y-t.max.y)<CONTACT_EPS&&part.max.x>t.min.x&&part.min.x<t.max.x&&part.max.z>t.min.z&&part.min.z<t.max.z)))continue;
      }
      const f=this.falling.get(obj)||{velocity:0,o};
      f.velocity+=9.81*dt;
      const distance=f.velocity*dt;
      const moved=this.moveSolid(obj,v(0,-distance,0));
      if(-moved.y<distance-CONTACT_EPS){
        if(this.falling.delete(obj)){
          this.audio.play('drop');if(this.state==='playing')o.onDrop?.(obj,this);
        }
      }else this.falling.set(obj,f);
    }
  }
  rotate(obj,mode) {
    const o=this.objects.get(obj);
    if(this.state!=='playing'||!o?.rotatable||!this.withinReach(obj)||this.isRotating(obj)||this.falling.has(obj))return false;
    // Auch ältere Aufrufer von 'away' verwenden jetzt eine feste Raumachse.
    if(mode==='away')mode='F';
    if(o.onTurnCommand)return !!o.onTurnCommand(mode,obj,this);
    // Movable lamps are one rigid carry group; only their head is articulated.
    const owner=obj;obj=o.rotationTarget||obj;
    if(!this.withinReach(obj)||this.isRotating(obj))return false;
    if(!Object.hasOwn(WORLD_TURNS,mode)||(o.rotationKeys&&!o.rotationKeys.includes(mode)))return false;
    const [x,y,z,sign]=WORLD_TURNS[mode];
    const worldAxis=v(x,y,z);
    const angle=THREE.MathUtils.degToRad(sign*o.rotationStep);
    obj.updateWorldMatrix(true,false);
    const from=obj.getWorldQuaternion(new THREE.Quaternion()).normalize();
    // Vor-Multiplikation: neue Drehung wirkt auf die WELT-Ausrichtung.
    const to=new THREE.Quaternion().setFromAxisAngle(worldAxis,angle).multiply(from).normalize();
    const b=this.bounds(obj);
    const a={from,to,elapsed:0,center:b.getCenter(v()),bottom:b.min.y,o,mode,owner,
      carried:this.held===owner,position:obj.position.clone(),local:obj.quaternion.clone(),reserve:this.bounds(owner).clone()};
    const obstacles=this.obstacles(owner);
    // Vorprüfung aller Zwischenstellungen, nicht nur der 90°-Endstellung.
    // Der reservierte Raum verhindert, dass andere Objekte währenddessen hineinfallen.
    const samples=Math.max(2,Math.ceil(o.rotationStep/2));
    let valid=true;
    for(let i=1;i<=samples;i++){
      this.rotationPose(obj,a,i/samples);
      const bounds=this.bounds(owner);a.reserve.union(bounds);
      if(!this.validObject(owner,obstacles)){valid=false;break;}
    }
    obj.position.copy(a.position);obj.quaternion.copy(a.local);obj.updateWorldMatrix(true,true);a.o.onRotationPose?.(owner,this);
    if(!valid){this.audio.play('key');return false;}
    this.rotations.set(obj,a);this.audio.play('click');return true;
  }
  rotationPose(obj,a,t) {
    const world=t===1?a.to.clone():a.from.clone().slerp(a.to,t).normalize();
    if(obj.parent){
      obj.parent.updateWorldMatrix(true,false);
      obj.quaternion.copy(obj.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(world)).normalize();
    }else obj.quaternion.copy(world).normalize();
    obj.position.copy(a.position);
    if(a.o.fixedPivot){obj.updateWorldMatrix(true,true);a.o.onRotationPose?.(a.owner,this);return;}
    const b=this.bounds(obj),c=b.getCenter(v());
    this.translateWorld(obj,v(a.center.x-c.x,a.carried?a.center.y-c.y:a.bottom-b.min.y,a.center.z-c.z));
  }
  updateRotations(dt) {
    for(const [obj,a] of this.rotations){
      a.elapsed+=dt*1000;
      const t=clamp(a.elapsed/ROTATION_MS,0,1), smooth=t*t*(3-2*t);
      this.rotationPose(obj,a,smooth);
      if(!this.validObject(a.owner)){
        obj.position.copy(a.position);obj.quaternion.copy(a.local);obj.updateWorldMatrix(true,true);a.o.onRotationPose?.(a.owner,this);
        this.rotations.delete(obj);this.audio.play('key');continue;
      }
      if(t===1){
        this.rotations.delete(obj);
        if(this.state==='playing')a.o.onRotate?.(a.owner,this,a.mode);
        else if(this.held===a.owner){this.held=null;this.falling.set(a.owner,{velocity:0,o:a.o});}
      }
    }
  }
  translateWorld(obj,delta) {
    if(!obj.parent){obj.position.add(delta);return;}
    obj.parent.updateWorldMatrix(true,false);
    const world=obj.getWorldPosition(v()).add(delta);
    obj.position.copy(obj.parent.worldToLocal(world));
    obj.updateWorldMatrix(true,true);
  }

  start() {
    this.state='playing';this.dialogOpen=false;
    this.motion={forward:0,back:0,left:0,right:0,look:0};
    this.lastFrame=performance.now();
    this.syncHUD();this.captureMouse();
  }
  stop() {
    this.closeMuseumProfile();
    this.researchClose?.(false);
    this.leaveRide();
    this.wallMedia?.powerOff();
    this.state='idle';this.dialogOpen=false;this.cancelPointer();this.releaseMouse();this.falling.clear();this.rotations.clear();
    this.transitionAt=0;
  }
  completeLevel() {
    if(this.state!=='playing')return false;
    const now=performance.now();
    // Rätsel gelöst: Tür öffnen, Spieler bleibt in Kontrolle.
    this.state='escaping';this.roomStatus.draw('ENTRIEGELT');
    if(this.held&&!this.isRotating(this.held)){const obj=this.held;this.held=null;this.falling.set(obj,{velocity:0,o:this.objects.get(obj)});}
    this.select(null);this.crosshair?.classList.remove('hand','holding','distant');this.setReachHint();
    this.lockMaterial.color.setHex(0x16b96a);this.lockMaterial.emissive.setHex(0x1dff87);
    this.audio.play('unlock');this.transitionAt=now;
    this.setTask('exit','Die Tür öffnet sich. Gehe selbst durch den Türrahmen.');this.syncHUD();return true;
  }
  beginExit() {
    if(this.state!=='escaping'||!this.doorOpen)return;
    this.wallMedia?.powerOff();
    this.state='transitioning';this.transitionAt=performance.now();this.cancelPointer();this.releaseMouse();
    this.setTask(null,'');this.onExit();
  }
  frame(now) {
    const elapsed=Math.max(0,(now-this.lastFrame)/1000);
    const dt=clamp(elapsed,0,.05);this.lastFrame=now;
    if(this.canMove&&(this.locked||this.museumProfile)){if(this.ride)this.moveRide(dt);else this.movePlayer(dt);}
    if(this.state==='playing'||this.state==='escaping')this.updateRotations(elapsed);
    if(this.state==='playing'){
      if(this.locked&&!this.dialogOpen){this.moveHeld();this.updateCrosshair();}
      this.updateSelection();
    }
    if(this.state==='playing'||this.state==='escaping')this.updateGravity(dt);
    if(this.state==='playing'&&!this.dialogOpen)this.levelUpdate?.(dt,this);
    if(this.state==='escaping'){
      const t=clamp((now-this.transitionAt)/1150,0,1),smooth=t*t*(3-2*t);
      // Öffnet vom Spieler weg in den echten Durchgang.
      this.door.rotation.y=Math.PI/2*smooth;
      if(t===1&&!this.doorOpen){this.doorOpen=true;this.setTask('exit','Gehe durch die offene Tür ins nächste Labor.');}
      this.updateCrosshair();
    }
    if(this.state==='transitioning'&&now-this.transitionAt>=FADE_MS){this.state='won';this.onWin();}
    if(this.ride)this.updateRideCamera(); // nach der Modellbewegung, ohne Frame-Verzögerung
    this.syncOptics();
    if(this.state==='playing'||this.state==='escaping'){this.updateMuseumProfile();this.sharedUV?.update();this.roomLighting?.update();}
    this.renderer.render(this.scene,this.camera);
  }
}


// Gemeinsames UV-Experiment. Die violette SpotLight-Farbe ist nur ein sichtbarer
// Stellvertreter für UV; Fluoreszenz wird als didaktische Emission simuliert.
export function installRoomUV(engine,number){
 if(number===4)return null; // vorhandene RGB/UV-Station und Widmung nicht duplizieren.
 const planet=number===3,lab1=number===1, x=lab1?3.82:planet?2.02:5.90,z=lab1?1.80:planet?engine.roomHalf-.60:6.25,w=planet?.76:1.25,d=planet?.52:.82;
 const root=new THREE.Group();root.name='UV-Experimentiertisch';root.position.set(x,0,z);
 const steel=mat(0x49545c,{metalness:.45,roughness:.58});
 root.add(box(w,.10,d,mat(0x82786b,{roughness:.74}),0,.75,0));
 for(const a of [-w/2+.09,w/2-.09])for(const b of [-d/2+.09,d/2-.09])root.add(box(.065,.70,.065,steel,a,.35,b));
 if(!lab1){root.updateMatrixWorld(true);engine.addFurniture(root,new THREE.Box3().setFromObject(root));}else{root.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});}
 const lamp=new THREE.Group();lamp.name='UV-Taschenlampe';lamp.position.set(x-w*.23,.878,z+.12);lamp.rotation.y=Math.PI;
 const body=mat(0x41464e,{metalness:.55,roughness:.48}),dark=mat(0x292c34),lensMat=mat(0x3d3051,{emissive:0x7540ff,emissiveIntensity:0});
 function tube(r,h,z,m){const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,32),m);mesh.rotation.x=Math.PI/2;mesh.position.z=z;mesh.castShadow=mesh.receiveShadow=true;lamp.add(mesh);}
 tube(.055,.26,-.205,body);tube(.078,.075,-.0395,dark);tube(.060,.006,-.003,lensMat);
 const beam=createShadowSpotLight(lamp,{color:0x7750ff,intensity:.65,distance:5,decay:1,angle:Math.PI/8,penumbra:.18,near:.04,far:5});beam.light.userData.independentUV=true;
 let on=false;
 engine.register(lamp,{draggable:true,rotatable:true,interactive:true,compoundCollider:true,rotationStep:15,hoverHint:'UV-Taschenlampe · Rechtsklick: schalten',onRightClick(){on=!on;beam.setOn(on);lensMat.emissiveIntensity=on?.55:0;}});engine.trackSpotLight(beam.light,null);
 const sample=new THREE.Mesh(new THREE.IcosahedronGeometry(.105,1),mat(0xaaa9a3,{roughness:.75,metalness:0,emissive:0x65ff35,emissiveIntensity:0}));sample.name='Mineralprobe';sample.position.set(x+w*.24,.905,z-.07);sample.castShadow=sample.receiveShadow=true;engine.register(sample,{draggable:true,rotatable:true,surface:'both',hoverHint:'Mineralprobe'});
 const c=document.createElement('canvas');c.width=1536;c.height=384;const ctx=c.getContext('2d');ctx.clearRect(0,0,c.width,c.height);ctx.fillStyle=ctx.strokeStyle='#fff';ctx.textAlign='center';ctx.textBaseline='middle';
 const messages=['😊','Für meine Carmen','Gruss an Maria!','Gruss an Olivia!',null,'E = h · f'];
 if(number===0){ // Gezeichnetes Smiley statt plattformabhängiger Emoji-Glyphe.
  ctx.lineWidth=17;ctx.lineCap='round';ctx.beginPath();ctx.arc(768,192,130,0,Math.PI*2);ctx.stroke();for(const dx of [-48,48]){ctx.beginPath();ctx.arc(768+dx,153,14,0,Math.PI*2);ctx.fill();}ctx.beginPath();ctx.arc(768,186,71,.17,Math.PI-.17);ctx.stroke();
 }else{paintGraffiti(ctx,c.width,c.height,messages[number]);}
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
 const origin=v(),direction=v(0,0,1),uniforms={ink:{value:tex},lampOrigin:{value:origin},lampDirection:{value:direction},enabled:{value:0},blocked:{value:0}};
 const ink=new THREE.Mesh(new THREE.PlaneGeometry(planet?1.80:2.50,planet?.45:.625),new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false,
 vertexShader:'varying vec2 vUv; varying vec3 vP; void main(){vUv=uv;vP=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`uniform sampler2D ink; uniform vec3 lampOrigin,lampDirection; uniform float enabled,blocked; varying vec2 vUv; varying vec3 vP; void main(){vec3 d=vP-lampOrigin;float l=length(d);float cone=smoothstep(0.92388,0.95106,dot(normalize(d),lampDirection));float a=texture2D(ink,vUv).a*cone*(1.-smoothstep(4.,5.,l))*enabled*(1.-blocked);if(a<0.005)discard;gl_FragColor=vec4(${['0.35,1.,0.38','1.,0.24,0.74','1.,0.93,0.15','0.30,0.68,1.','1.,0.25,0.75','1.,0.45,0.17'][number]||'0.4,1.,0.45'},a);}` }));
 // Freie Wandabschnitte, keine Lehrtafeln oder Video-Leinwände überdecken.
 if(planet){ink.position.set(engine.roomHalf-.125,.58,.70);ink.rotation.y=-Math.PI/2;}
 else if(lab1){ink.position.set(8.378,1.65,4.5);ink.rotation.y=-Math.PI/2;}
 else {ink.position.set(5.0,1.65,8.378);ink.rotation.y=Math.PI;}
 ink.raycast=()=>{};ink.visible=false;engine.add(ink,{solid:false});
 const cone=new THREE.Mesh(new THREE.ConeGeometry(Math.tan(Math.PI/8)*5,5,48,1,true),new THREE.MeshBasicMaterial({color:0x7854ed,transparent:true,opacity:.012,side:THREE.DoubleSide,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));cone.raycast=()=>{};cone.visible=false;engine.add(cone,{solid:false});
 const ray=new THREE.Raycaster(),up=v(0,1,0);
 function clearTo(p,target){const delta=p.clone().sub(origin),distance=delta.length();if(distance<.04)return true;ray.set(origin,delta.normalize());ray.near=.025;ray.far=Math.max(.025,distance-.025);
  for(const h of ray.intersectObjects(engine.scene.children,true)){if(!h.object.isMesh)continue;let skip=false;for(let n=h.object;n;n=n.parent){if(!n.visible||n===lamp||n===cone||n===ink||n===target){skip=true;break;}}if(!skip&&h.object.material?.transparent!==true)return false;}return true;}
 return {dispose(){tex.dispose();},update(){
  // Ride-Visibility speichert und restauriert die Szenenobjekte selbst. Nicht
  // während des Mitfahrens die versteckten Objekte wieder sichtbar schalten.
  if(engine.ride)return;
  ink.visible=on;cone.visible=on;uniforms.enabled.value=on?1:0;
  if(!on){sample.material.emissiveIntensity=0;return;}
  engine.scene.updateMatrixWorld(true);lamp.getWorldPosition(origin);direction.set(0,0,1).applyQuaternion(lamp.getWorldQuaternion(new THREE.Quaternion())).normalize();
  cone.position.copy(origin).addScaledVector(direction,2.5);cone.quaternion.setFromUnitVectors(up,direction.clone().negate());
  uniforms.blocked.value=clearTo(ink.position,ink)?0:1;
  const p=sample.getWorldPosition(v()),delta=p.clone().sub(origin),dist=delta.length(),dot=dist>0?delta.dot(direction)/dist:1;
  const strength=dist<5&&dot>Math.cos(Math.PI/8)&&clearTo(p,sample)?Math.min(1,Math.max(0,(dot-Math.cos(Math.PI/8))/.06))*(1-dist/5):0;
  sample.material.emissiveIntensity=2.5*strength;
 }};
}


// Eine gemeinsame Raumlicht-Steuerung mit identischen, synchronisierten Wippschaltern.
// Level-spezifische Lichtmodelle (Farbenlabor, Planetarium, Bio-Labor) bleiben erhalten.
export function installGlobalRoomLighting(engine,number){
 const lights=[engine.ambientLight,engine.mainLight,engine.fillLight];
 const original=lights.map(l=>l.intensity),ceiling=engine.ceilingLightMaterial,originalEmission=ceiling.emissiveIntensity;
 let bright=true;const own=!engine.roomLightMode;
 const control=engine.roomLightMode||{get bright(){return bright;},toggle(){bright=!bright;apply();}};
 function apply(){const base=number===2?[.85,30,13]:number===1?[.60,24,12]:original;const low=number===2?[.28,9,4]:base.map((n,i)=>n*[.24,.15,.18][i]);lights.forEach((l,i)=>l.intensity=(bright?base:low)[i]);ceiling.emissiveIntensity=bright?originalEmission:Math.max(.14,originalEmission*.17);}
 if(own)apply();
 const all=[],seen=new Set();let lastBright=null;
 function make(x,y,z,yaw,wall=false){
  const root=new THREE.Group();root.name='Raumlicht';root.position.set(x,y,z);root.rotation.y=yaw;
  const frame=mat(0x555d61,{roughness:.72}),orange=mat(0xbc6326,{roughness:.72,emissive:0xff7918,emissiveIntensity:0});
  const w=wall?.17:.14,h=wall?.19:.105;
  const base=box(w*1.4,h+.055,.025,frame,0,wall?.021:-.021,.0125);base.castShadow=false;root.add(base);
  const rocker=new THREE.Group();rocker.position.z=.032;const key=box(w*.74,h*.76,.025,orange);key.castShadow=false;rocker.add(key);root.add(rocker);
  const tag=textPanel(w*1.36,.041,(ctx,W,H)=>{ctx.fillStyle='#354049';ctx.fillRect(0,0,W,H);ctx.fillStyle='#e5e8e3';ctx.font=`600 ${Math.floor(H*.62)}px system-ui`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('Raumlicht',W/2,H/2);});tag.draw();tag.mesh.position.set(0,wall?h/2+.04:-h/2-.022,.026);tag.mesh.castShadow=false;root.add(tag.mesh);
  const halo=new THREE.Mesh(new THREE.PlaneGeometry(w*2.1,h*2.0),new THREE.MeshBasicMaterial({map:glowTexture,color:0xff7016,transparent:true,opacity:.50,depthWrite:false,blending:THREE.AdditiveBlending,toneMapped:false}));halo.position.z=.049;halo.raycast=()=>{};halo.userData.laserIgnore=true;root.add(halo);
  engine.register(root,{solid:false,interactive:true,hoverHint:'Raumlicht ein/aus',onClick(){control.toggle();update();}});all.push({orange,rocker,halo});
 }
 const c=document.createElement('canvas');c.width=c.height=64;const ctx=c.getContext('2d'),g=ctx.createRadialGradient(32,32,3,32,32,32);g.addColorStop(0,'rgba(255,255,255,.85)');g.addColorStop(.5,'rgba(255,255,255,.25)');g.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=g;ctx.fillRect(0,0,64,64);const glowTexture=new THREE.CanvasTexture(c);
 const half=engine.roomHalf||ROOM;
 if(number===3){const post=box(.22,.43,.12,mat(0x454f55),-2.14,1.24,-half+.10);post.castShadow=false;engine.add(post,{solid:false});}
 make(-2.14,1.36,-half+(number===3?.17:.14),0,true);
 // An der freien, zum Raum gerichteten Tischkante, unterhalb der Tischplatte.
 for(const b of (number>=8 ? engine.furniture.filter(b=>Math.abs(b.max.y-.58)<.01) : engine.tableSurfaces())){
  const switchY=number>=8?b.max.y-.056:.744;
  const cx=(b.min.x+b.max.x)/2,cz=(b.min.z+b.max.z)/2,w=b.max.x-b.min.x,d=b.max.z-b.min.z;
  if(w<.48||d<.38)continue;const id=[cx,cz,w,d].map(n=>Math.round(n*100)).join(':');if(seen.has(id))continue;seen.add(id);
  if(Math.abs(cx)>half-2&&Math.abs(cx)>Math.abs(cz)){const side=cx>0?-1:1;make((side<0?b.min.x:b.max.x)+side*.012,switchY,cz+Math.min(.27,d*.25),side*Math.PI/2);}
  else {const side=(number>=8?cz>0:cz>half-2)?-1:1;make(cx-Math.min(.33,w*.27),switchY,(side<0?b.min.z:b.max.z)+side*.012,side<0?Math.PI:0);}
 }
 function update(){const on=control.bright!==false;if(on===lastBright)return;lastBright=on;for(const {orange,rocker,halo} of all){orange.color.setHex(on?0xbc6326:0xff9b37);orange.emissiveIntensity=on?0:1.35;rocker.rotation.x=on?-.095:.095;halo.visible=!on;}}
 const previous=engine.levelCleanup;engine.setCleanup(()=>{if(own){lights.forEach((l,i)=>l.intensity=original[i]);ceiling.emissiveIntensity=originalEmission;}previous?.();});
 engine.roomLighting={get bright(){return control.bright!==false;},update};update();return engine.roomLighting;
}

// Freihandartige, leicht unregelmässige UV-Schrift mit Sprühsaum.
export function paintGraffiti(ctx,W,H,message){
 const text=String(message||'');ctx.textAlign='center';ctx.textBaseline='middle';ctx.font=`italic bold ${Math.round(H*.43)}px "Segoe Print", "Bradley Hand", "Comic Sans MS", cursive`;
 ctx.save();ctx.translate(W/2,H/2);ctx.rotate(-.018);ctx.shadowColor='#fff';ctx.shadowBlur=H*.045;ctx.fillStyle='rgba(255,255,255,.65)';ctx.fillText(text,0,0,W*.91);ctx.shadowBlur=H*.006;ctx.fillStyle='#fff';ctx.fillText(text,0,0,W*.91);ctx.restore();
 const data=ctx.getImageData(0,0,W,H).data;let seed=4357;const r=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};for(let i=0;i<6000;i++){const x=Math.floor(r()*W),y=Math.floor(r()*H);if(data[(y*W+x)*4+3]<170)continue;ctx.fillStyle=`rgba(255,255,255,${.04+r()*.20})`;ctx.beginPath();ctx.arc(x+(r()-.5)*22,y+(r()-.5)*22,.5+r()*1.4,0,Math.PI*2);ctx.fill();}
}
