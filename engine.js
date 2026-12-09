import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
export { THREE };

// Koordinaten: Y = Höhe, Tischplatte bei Y = 1.25.
const ROOM = 8.5, CEILING = 7.5;
export const TABLE = Object.freeze({ x: 2.65, z: 1.55, y: 1.25 });
const clamp = THREE.MathUtils.clamp;
const v = (x=0,y=0,z=0) => new THREE.Vector3(x,y,z);
const mat = (color, extra={}) => new THREE.MeshStandardMaterial({color, ...extra});

export function box(w,h,d,material,x=0,y=0,z=0) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);
  mesh.position.set(x,y,z); mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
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
  play(name) {
    const t=(...args)=>this.tone(...args);
    switch(name) {
      case 'key': t(510,390,.045,.024,'square'); break;
      case 'click': t(680,200,.065,.038,'triangle'); break;
      case 'drop': t(145,45,.14,.075,'triangle'); break;
      case 'tick': t(850,650,.045,.022); break;
      case 'urgent': t(1250,900,.10,.04,'triangle'); break;
      case 'alarm': t(430,940,.42,.08,'sawtooth'); break;
      case 'unlock': t(115,48,.19,.075,'triangle'); [392,523,659].forEach((f,i)=>t(f,f,.2,.045,'triangle',.13+i*.13)); break;
    }
  }
}

export class LabEngine {
  constructor(container, {onWin=()=>{}, onGameOver=()=>{}}={}) {
    this.container=container; this.onWin=onWin; this.onGameOver=onGameOver;
    this.audio=new LabAudio(); this.scene=new THREE.Scene();
    this.scene.background=new THREE.Color(0x151d24);
    this.camera=new THREE.PerspectiveCamera(62,1,.06,70);
    this.renderer=new THREE.WebGLRenderer({antialias:true});
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,1.75));
    this.renderer.shadowMap.enabled=true;
    this.renderer.shadowMap.type=THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace=THREE.SRGBColorSpace;
    this.renderer.toneMapping=THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure=1.25;
    this.canvas=this.renderer.domElement; this.canvas.tabIndex=0;
    container.appendChild(this.canvas);
    this.controls=new OrbitControls(this.camera,this.canvas);
    this.controls.enableDamping=true; this.controls.dampingFactor=.1;
    this.controls.enablePan=false; this.controls.minDistance=2.1;
    this.controls.maxDistance=7.5; this.controls.minPolarAngle=.72;
    this.controls.maxPolarAngle=1.49;
    this.controls.mouseButtons.RIGHT=THREE.MOUSE.ROTATE;
    this.levelRoot=new THREE.Group(); this.levelRoot.name='Level objects'; this.scene.add(this.levelRoot);
    this.objects=new Map(); this.falling=new Map(); this.ray=new THREE.Raycaster();
    this.pointer=new THREE.Vector2(); this.dragPlane=new THREE.Plane();
    this.state='idle'; this.lastFrame=performance.now(); this.lastSecond=-1;
    this.buildRoom(); this.bindInput(); this.resetRoom();
    this.resizeObserver=new ResizeObserver(()=>this.resize());
    this.resizeObserver.observe(container); this.resize();
    this.renderer.setAnimationLoop(now=>this.frame(now));
  }

  buildRoom() {
    const room=new THREE.Group(); this.scene.add(room);
    const wall=mat(0x66757e,{roughness:.9}), floor=mat(0x424d54,{roughness:.75});
    const trim=mat(0x202a32,{metalness:.45,roughness:.5});
    const steel=mat(0x53626b,{metalness:.65,roughness:.38});
    const top=mat(0xabb8ba,{roughness:.55});
    room.add(box(ROOM*2,.22,ROOM*2,floor,0,-.11,0));
    room.add(box(ROOM*2,.18,ROOM*2,wall,0,CEILING+.09,0));
    for (const z of [-ROOM,ROOM]) room.add(box(ROOM*2,CEILING,.22,wall,0,CEILING/2,z));
    for (const x of [-ROOM,ROOM]) room.add(box(.22,CEILING,ROOM*2,wall,x,CEILING/2,0));
    // Bodenraster, Sockelleisten, Deckenleuchten: räumliche Orientierung.
    const grid=new THREE.GridHelper(ROOM*2,17,0x53646d,0x53646d);
    grid.position.y=.003; room.add(grid);
    for(const z of [-ROOM+.16,ROOM-.16]) room.add(box(ROOM*2,.22,.10,trim,0,.11,z));
    for(const x of [-ROOM+.16,ROOM-.16]) room.add(box(.10,.22,ROOM*2,trim,x,.11,0));
    const lightMat=mat(0xe4faff,{emissive:0xc6f4ff,emissiveIntensity:1.3});
    for(const z of [-3,3]) {
      room.add(box(4.7,.18,.45,trim,0,CEILING-.12,z));
      room.add(box(4.4,.09,.30,lightMat,0,CEILING-.24,z));
    }
    // Arbeitstisch, inkl. vier massiver Beine und Unterzügen.
    room.add(box(TABLE.x*2,.14,TABLE.z*2,top,0,TABLE.y-.07,0));
    for(const x of [-2.37,2.37]) for(const z of [-1.29,1.29])
      room.add(box(.22,1.11,.22,steel,x,.555,z));
    room.add(box(4.8,.16,.15,steel,0,.88,-1.29));
    // Schwere Tür mit Scharnier-Pivot. Hinter der geöffneten Tür liegt ein dunkler Durchgang.
    const doorZ=-ROOM+.24, doorW=2.65, doorH=3.65;
    room.add(box(doorW+.32,doorH+.26,.13,mat(0x080e13),0,doorH/2,doorZ-.10));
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
    // Countdown als echte Textur auf einem 3D-Display, nicht als HUD.
    room.add(box(2.78,.90,.24,trim,0,4.47,doorZ));
    this.clock=textPanel(2.55,.70,(ctx,w,h,value)=>{
      ctx.fillStyle='#0a0a0c'; ctx.fillRect(0,0,w,h);
      ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.font=`bold ${Math.floor(h*.79)}px monospace`;
      ctx.shadowColor='#ff2323'; ctx.shadowBlur=24; ctx.fillStyle='#ff3c3c';
      ctx.fillText(value,w/2,h/2+4); ctx.shadowBlur=0;
    });
    this.clock.mesh.position.set(0,4.47,doorZ+.13); room.add(this.clock.mesh);
    this.sign=textPanel(2.55,.42,(ctx,w,h,value)=>{
      ctx.fillStyle='#17252e';ctx.fillRect(0,0,w,h);
      ctx.fillStyle='#d9e7e9';ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.font=`bold ${Math.floor(h*.52)}px sans-serif`;ctx.fillText(value,w/2,h/2);
    });
    this.sign.mesh.position.set(0,5.28,doorZ+.05);room.add(this.sign.mesh);
    room.add(new THREE.HemisphereLight(0xdff4ff,0x48515b,2.0));
    const main=new THREE.SpotLight(0xf2faff,120,25,Math.PI/3,.7,1.5);
    main.position.set(-3,6.8,3);main.target.position.set(0,.8,0);main.castShadow=true;
    main.shadow.mapSize.set(1024,1024);main.shadow.bias=-.0003;main.shadow.normalBias=.025;
    room.add(main,main.target);
    const fill=new THREE.PointLight(0xcce5ff,55,20,1.5); fill.position.set(4,5,-4);room.add(fill);
    this.alarm=new THREE.PointLight(0xff0808,0,25,1.3); this.alarm.position.set(0,5.85,-5.9); room.add(this.alarm);
    this.alarmMaterial=mat(0x521313,{emissive:0xff0000,emissiveIntensity:.1});
    const beacon=new THREE.Mesh(new THREE.SphereGeometry(.17,24,16),this.alarmMaterial);
    beacon.position.set(0,5.85,doorZ+.2);room.add(beacon);
  }

  resize() {
    const w=this.container.clientWidth,h=this.container.clientHeight;
    if(!w||!h)return; this.camera.aspect=w/h;this.camera.updateProjectionMatrix();this.renderer.setSize(w,h,false);
  }
  resetView() {
    this.inspection=null;
    const damping=this.controls.enableDamping;this.controls.enableDamping=false;this.controls.update();
    this.controls.target.set(0,1.65,-.65);
    this.camera.position.set(3.25,3.8,5.25);this.controls.update();this.controls.enableDamping=damping;
  }
  resetRoom() {
    this.stop(); this.resetView(); this.door.rotation.y=0;
    this.lockMaterial.color.setHex(0x9a1818);this.lockMaterial.emissive.setHex(0xff2020);
    this.alarm.intensity=0;this.alarmMaterial.emissiveIntensity=.1;
    this.clock.draw('03:00');this.sign.draw('OPTIK-LABOR');
  }
  setLevelNumber(number) { this.sign.draw(`LABOR ${number} / 5`); }

  // Öffentliche Level-Schnittstelle. Objektursprung am Boden des Objekts.
  add(object) { this.levelRoot.add(object);return object; }
  register(object, options={}) {
    if(object.parent!==this.levelRoot) this.levelRoot.add(object);
    const o={draggable:false,rotatable:false,interactive:false,radius:.2,
      lift:.24,surface:'both',rotationAxis:'y',rotationStep:Math.PI/12,
      onClick:null,onDrop:null,onRotate:null,...options};
    this.objects.set(object,o);return object;
  }
  setUpdate(fn) { this.levelUpdate=fn; }
  setCleanup(fn) { this.levelCleanup=fn; }
  clearLevel() {
    this.cancelPointer(); this.selected=null;this.inspection=null;this.falling.clear();
    this.levelCleanup?.();this.levelCleanup=null;this.levelUpdate=null;
    this.objects.clear();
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
  // Höhe der Ablage. Nahe der Tischkante werden Gegenstände auf den Tisch geklemmt.
  surfaceAt(x,z,options) {
    if(options.surface==='floor') return 0;
    if(options.surface==='table' || (Math.abs(x)<=TABLE.x && Math.abs(z)<=TABLE.z)) return TABLE.y;
    return 0;
  }
  constrain(object,o,x,z) {
    const r=Math.min(o.radius,TABLE.z-.05);
    x=clamp(x,-ROOM+.35+o.radius,ROOM-.35-o.radius);
    z=clamp(z,-ROOM+.35+o.radius,ROOM-.35-o.radius);
    const y=this.surfaceAt(x,z,o);
    if(y===TABLE.y){x=clamp(x,-TABLE.x+r,TABLE.x-r);z=clamp(z,-TABLE.z+r,TABLE.z-r);}
    // Floor-only objects cannot fall through the solid tabletop.
    if(y===0 && Math.abs(x)<TABLE.x+o.radius && Math.abs(z)<TABLE.z+o.radius){
      const dx=TABLE.x+o.radius-Math.abs(x),dz=TABLE.z+o.radius-Math.abs(z);
      if(dx<dz)x=(Math.sign(x)||1)*(TABLE.x+o.radius);else z=(Math.sign(z)||1)*(TABLE.z+o.radius);
    }
    object.position.x=x;object.position.z=z;return y;
  }

  setRay(e) {
    const r=this.canvas.getBoundingClientRect();
    this.pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);
    this.ray.setFromCamera(this.pointer,this.camera);
  }
  pick(e) {
    this.setRay(e);
    // Room geometry blocks picking through walls, table and other objects.
    const hits=this.ray.intersectObjects(this.scene.children,true);
    for(const hit of hits){
      if(!hit.object.isMesh)continue;
      let node=hit.object;
      while(node){if(this.objects.has(node))return node;node=node.parent;}
      return null;
    }
    return null;
  }
  bindInput() {
    const c=this.canvas;
    // Capture phase: intercept object input before OrbitControls sees it.
    c.addEventListener('pointerdown',e=>this.pointerDown(e),true);
    c.addEventListener('pointermove',e=>this.pointerMove(e),true);
    c.addEventListener('pointerup',e=>this.pointerUp(e),true);
    c.addEventListener('pointercancel',e=>{if(this.gesture?.id===e.pointerId)this.cancelPointer(true);},true);
    c.addEventListener('lostpointercapture',e=>{if(this.gesture?.id===e.pointerId)this.cancelPointer(true);});
    c.addEventListener('wheel',e=>{
      if(this.state!=='playing')return;
      const obj=this.pick(e);
      if(!obj || !this.objects.get(obj)?.rotatable)return;
      e.preventDefault();e.stopImmediatePropagation();
      this.selected=obj;this.rotate(obj,Math.sign(e.deltaY));
    },{capture:true,passive:false});
    c.addEventListener('dblclick',e=>{
      if(this.state!=='playing')return;const obj=this.pick(e);
      if(obj){this.selected=obj;this.inspect(obj);}
    });
    window.addEventListener('keydown',e=>{
      if(this.state!=='playing'||e.target instanceof HTMLInputElement||this.gesture)return;
      const key=e.key.toLowerCase();
      if(key==='escape'&&this.inspection){this.exitInspection();e.preventDefault();}
      if(key==='i'&&this.selected){this.inspect(this.selected);e.preventDefault();}
      if(key==='q'||key==='e'){if(this.selected){this.rotate(this.selected,key==='q'?-1:1);e.preventDefault();}}
    });
    window.addEventListener('blur',()=>this.cancelPointer(true));
    document.addEventListener('visibilitychange',()=>{if(document.hidden)this.cancelPointer(true);});
  }
  pointerDown(e) {
    if(this.state!=='playing'||e.button!==0||this.gesture)return;
    const obj=this.pick(e);
    if(!obj){this.selected=null;return;}
    const o=this.objects.get(obj);this.selected=obj;
    if(!o.draggable&&!o.interactive&&!o.rotatable)return;
    e.stopImmediatePropagation();e.preventDefault();
    this.audio.unlock();this.controls.enabled=false;this.canvas.focus({preventScroll:true});
    // Mauszeiger bezeichnet den Absetzpunkt auf der Ablagefläche.
    const planeY=o.surface==='floor'?0:TABLE.y+.035;
    this.dragPlane.setFromNormalAndCoplanarPoint(v(0,1,0),v(0,planeY,0));
    this.gesture={id:e.pointerId,obj,o,x:e.clientX,y:e.clientY,moved:false,planeY};
    this.canvas.setPointerCapture(e.pointerId);this.canvas.style.cursor=o.draggable?'grab':'pointer';
  }
  pointerMove(e) {
    const g=this.gesture;
    if(!g){if(this.state==='playing'&&e.buttons===0){const o=this.objects.get(this.pick(e));this.canvas.style.cursor=o?.draggable?'grab':o?.interactive||o?.rotatable?'pointer':'default';}return;}
    if(g.id!==e.pointerId)return;
    e.stopImmediatePropagation();e.preventDefault();
    if(!g.moved && Math.hypot(e.clientX-g.x,e.clientY-g.y)>5)g.moved=true;
    if(!g.moved||!g.o.draggable)return;
    this.falling.delete(g.obj);this.setRay(e);
    let hit=this.ray.ray.intersectPlane(this.dragPlane,v());if(!hit)return;
    if(g.o.surface==='both' && this.surfaceAt(hit.x,hit.z,g.o)===0){
      const floorPlane=new THREE.Plane(v(0,1,0),0);
      hit=this.ray.ray.intersectPlane(floorPlane,v())||hit;
    }
    const y=this.constrain(g.obj,g.o,hit.x,hit.z);
    g.obj.position.y=Math.max(g.planeY,y)+g.o.lift;this.canvas.style.cursor='grabbing';
  }
  pointerUp(e) {
    const g=this.gesture;if(!g||g.id!==e.pointerId)return;
    e.stopImmediatePropagation();e.preventDefault();this.cancelPointer();
    if(g.moved&&g.o.draggable)this.drop(g.obj,g.o);
    else if(!g.moved&&g.o.interactive){this.audio.play('click');g.o.onClick?.(g.obj,this);}
  }
  cancelPointer(settle=false) {
    const g=this.gesture;this.gesture=null;
    if(g&&this.canvas.hasPointerCapture(g.id))this.canvas.releasePointerCapture(g.id);
    this.controls.enabled=this.state==='playing'||this.state==='idle';this.canvas.style.cursor='default';
    if(settle&&g?.moved&&g.o.draggable&&this.state==='playing')this.drop(g.obj,g.o);
  }
  drop(obj,o) {
    const y=this.constrain(obj,o,obj.position.x,obj.position.z);
    this.falling.set(obj,{y,velocity:0,o});
  }
  rotate(obj,direction) {
    const o=this.objects.get(obj);if(!o?.rotatable||this.gesture)return;
    obj.rotation[o.rotationAxis]+=direction*o.rotationStep;
    this.audio.play('click');o.onRotate?.(obj,this);
  }
  inspect(obj) {
    if(this.gesture)return;
    if(!this.inspection)this.inspection={position:this.camera.position.clone(),target:this.controls.target.clone()};
    const center=new THREE.Box3().setFromObject(obj).getCenter(v());
    const dir=this.camera.position.clone().sub(this.controls.target).normalize();
    this.controls.target.copy(center);this.camera.position.copy(center).addScaledVector(dir,2.5);
    this.controls.update();
  }
  exitInspection() {
    if(!this.inspection)return;
    this.camera.position.copy(this.inspection.position);this.controls.target.copy(this.inspection.target);
    this.inspection=null;this.controls.update();
  }

  start(seconds=180) {
    this.state='playing';this.controls.enabled=true;this.lastSecond=-1;
    this.deadline=performance.now()+seconds*1000;this.updateTimer(performance.now());
  }
  stop() {
    this.state='idle';this.cancelPointer();this.falling.clear();this.deadline=0;
    this.transitionAt=0;this.lastAlarm=-Infinity;
  }
  updateTimer(now) {
    if(this.state!=='playing')return;
    const remaining=Math.max(0,Math.ceil((this.deadline-now)/1000));
    if(remaining!==this.lastSecond){
      this.clock.draw(`${String(Math.floor(remaining/60)).padStart(2,'0')}:${String(remaining%60).padStart(2,'0')}`);
      if(this.lastSecond!==-1&&remaining>0)this.audio.play(remaining<=15?'urgent':'tick');
      this.lastSecond=remaining;
    }
    if(now>=this.deadline)this.gameOver(now);
  }
  completeLevel() {
    if(this.state!=='playing')return false;
    // A drop arriving at the exact deadline must not count as a win.
    const now=performance.now();if(now>=this.deadline){this.gameOver(now);return false;}
    this.state='winning';this.cancelPointer();this.falling.clear();this.resetView();
    this.controls.enabled=false;this.lockMaterial.color.setHex(0x16b96a);this.lockMaterial.emissive.setHex(0x1dff87);
    this.audio.play('unlock');this.transitionAt=now;return true;
  }
  gameOver(now=performance.now()) {
    if(this.state!=='playing')return;
    this.state='losing';this.clock.draw('00:00');this.cancelPointer();this.falling.clear();this.resetView();
    this.controls.enabled=false;this.transitionAt=now;this.lastAlarm=-Infinity;
  }
  frame(now) {
    const dt=clamp((now-this.lastFrame)/1000,0,.05);this.lastFrame=now;
    if(this.state==='playing'){
      this.updateTimer(now);
      if(this.state==='playing'){
        for(const [obj,f] of this.falling){
          f.velocity+=9.81*dt;obj.position.y=Math.max(f.y,obj.position.y-f.velocity*dt);
          if(obj.position.y<=f.y){this.falling.delete(obj);this.audio.play('drop');f.o.onDrop?.(obj,this);if(this.state!=='playing')break;}
        }
        if(this.state==='playing')this.levelUpdate?.(dt,this);
      }
    }
    if(this.state==='winning'){
      const t=clamp((now-this.transitionAt)/1150,0,1),s=t*t*(3-2*t);
      this.door.rotation.y=-Math.PI*.54*s;
      if(t===1){this.state='won';this.onWin();}
    }
    if(this.state==='losing'||this.state==='lost'){
      const pulse=.5+.5*Math.sin(now*.012);this.alarm.intensity=35+150*pulse;this.alarmMaterial.emissiveIntensity=.4+4*pulse;
      if(this.state==='losing'&&now-this.lastAlarm>530){this.audio.play('alarm');this.lastAlarm=now;}
      if(this.state==='losing'&&now-this.transitionAt>=1450){this.state='lost';this.onGameOver();}
    }
    if(this.controls.enabled)this.controls.update();
    // Kamera bleibt innerhalb des geschlossenen Raums, auch in der Inspektion.
    this.camera.position.x=clamp(this.camera.position.x,-ROOM+.35,ROOM-.35);
    this.camera.position.z=clamp(this.camera.position.z,-ROOM+.35,ROOM-.35);
    this.camera.position.y=clamp(this.camera.position.y,.45,CEILING-.35);
    this.renderer.render(this.scene,this.camera);
  }
}
