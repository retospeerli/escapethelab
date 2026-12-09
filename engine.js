import * as THREE from 'three';
export { THREE };

// Koordinaten: Y = Höhe, Tischplatte bei Y = 1.25.
const ROOM = 8.5, CEILING = 7.5;
const EYE = 1.95, PLAYER_RADIUS = .35, WALK_SPEED = 3.1, REACH = 5.5;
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
      case 'confirm': t(523,523,.10,.045,'triangle'); t(784,784,.16,.055,'triangle',.10); break;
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
  constructor(container, {onWin=()=>{}, onGameOver=()=>{}, onTask=()=>{}, onCode=()=>{}}={}) {
    this.container=container; this.onWin=onWin; this.onGameOver=onGameOver; this.onTask=onTask; this.onCode=onCode;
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
    this.keys=new Set(); this.selected=null; this.dialogOpen=false; this.motion={forward:0,back:0,left:0,right:0,look:0}; this.yaw=0; this.pitch=0; this.held=null;
    this.carryDistance=2.5; this.lockPending=false;
    this.camera.rotation.order='YXZ';
    this.crosshair=document.getElementById('crosshair');
    this.captureHint=document.getElementById('captureHint');
    this.levelRoot=new THREE.Group(); this.levelRoot.name='Level objects'; this.scene.add(this.levelRoot);
    this.objects=new Map(); this.falling=new Map(); this.ray=new THREE.Raycaster();
    this.pointer=new THREE.Vector2(0,0);
    this.selectionBox=new THREE.Box3Helper(new THREE.Box3(),0x8ee7d8);
    this.selectionBox.visible=false; this.selectionBox.material.depthTest=true; this.scene.add(this.selectionBox);
    this.rotationHint=document.getElementById('rotationHint');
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
    this.tableTop=box(TABLE.x*2,.14,TABLE.z*2,top,0,TABLE.y-.07,0);
    room.add(this.tableTop);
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
    this.camera.position.set(0,EYE,4.2);
    this.yaw=0; this.pitch=-.12; this.applyView();
  }
  applyView() {
    this.camera.rotation.set(this.pitch,this.yaw,0,'YXZ');
    this.camera.updateMatrixWorld(true);
  }
  faceDoor() {
    this.camera.position.set(0,EYE,3.8);
    this.yaw=0; this.pitch=.10; this.applyView();
  }
  resetRoom() {
    this.stop(); this.resetView(); this.door.rotation.y=0;
    this.lockMaterial.color.setHex(0x9a1818);this.lockMaterial.emissive.setHex(0xff2020);
    this.alarm.intensity=0;this.alarmMaterial.emissiveIntensity=.1;
    this.clock.draw('03:00');this.sign.draw('OPTIK-LABOR');
  }
  setLevelNumber(number) { this.levelNumber=number; this.sign.draw(number===0?'TUTORIAL':`LABOR ${number} / 5`); }
  setTask(step,text) { this.onTask(step,text); }
  select(obj) {
    this.selected=this.objects.get(obj)?.rotatable?obj:null;
    this.updateSelection();
  }
  updateSelection() {
    const visible=!!this.selected&&this.state==='playing'&&!this.dialogOpen;
    this.selectionBox.visible=visible;
    if(visible)this.selectionBox.box.copy(this.bounds(this.selected)).expandByScalar(.035);
    if(this.rotationHint)this.rotationHint.hidden=!visible;
  }
  requestCode({title='Türöffner',check}) {
    if(this.state!=='playing'||this.dialogOpen)return;
    this.dialogOpen=true;this.releaseMouse();this.syncHUD();
    this.onCode({title,submit:value=>{
      if(!this.dialogOpen||this.state!=='playing')return false;
      if(!check(value))return false;
      this.dialogOpen=false;this.syncHUD();this.completeLevel();return true;
    },cancel:()=>{this.dialogOpen=false;this.syncHUD();this.captureMouse();}});
  }

  // Öffentliche Level-Schnittstelle. Objektursprung am Boden des Objekts.
  add(object) { this.levelRoot.add(object);return object; }
  register(object, options={}) {
    let ancestor=object;
    while(ancestor&&ancestor!==this.levelRoot)ancestor=ancestor.parent;
    if(!ancestor)this.levelRoot.add(object);
    const o={draggable:false,rotatable:false,interactive:false,radius:.2,
      lift:.24,surface:'both',
      onClick:null,onDrop:null,onRotate:null,...options};
    this.objects.set(object,o);return object;
  }
  setUpdate(fn) { this.levelUpdate=fn; }
  setCleanup(fn) { this.levelCleanup=fn; }
  clearLevel() {
    this.cancelPointer(); this.falling.clear(); this.setTask(null,'');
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
  // First-person camera: horizontal movement, no flying and no walking through the table.
  get locked() { return document.pointerLockElement===this.canvas; }
  syncHUD() {
    const playing=this.state==='playing'&&!this.dialogOpen;
    this.updateSelection();
    if(this.crosshair) this.crosshair.hidden=!playing || !this.locked;
    if(this.captureHint) this.captureHint.hidden=!playing || this.locked;
    if(!playing || !this.locked) this.crosshair?.classList.remove('hand','holding');
  }
  captureMouse() {
    if(this.state!=='playing'||this.dialogOpen||this.locked||this.lockPending)return;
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
    const pos=this.camera.position, before=pos.clone(), edge=ROOM-.14-PLAYER_RADIUS;
    const blocked=(x,z)=>Math.abs(x)<TABLE.x+PLAYER_RADIUS && Math.abs(z)<TABLE.z+PLAYER_RADIUS;
    const x=clamp(pos.x+step.x,-edge,edge);
    if(!blocked(x,pos.z))pos.x=x;
    const z=clamp(pos.z+step.z,-edge,edge);
    if(!blocked(pos.x,z))pos.z=z;
    const delta=pos.clone().sub(before), df=delta.dot(f), ds=delta.dot(r);
    if(forward>0)this.motion.forward+=Math.max(0,df);
    if(forward<0)this.motion.back+=Math.max(0,-df);
    if(strafe>0)this.motion.right+=Math.max(0,ds);
    if(strafe<0)this.motion.left+=Math.max(0,-ds);
    this.applyView();
  }
  setRay() {
    this.camera.updateMatrixWorld(true);this.scene.updateMatrixWorld(true);
    this.ray.setFromCamera(this.pointer,this.camera);
  }
  pick() {
    this.setRay();
    // Only the first solid visible mesh counts; no interaction through the table or walls.
    for(const hit of this.ray.intersectObjects(this.scene.children,true)){
      if(!hit.object.isMesh)continue;
      if(hit.distance>REACH)return null;
      let node=hit.object;
      while(node){
        if(this.objects.has(node)){
          const o=this.objects.get(node);
          return o.draggable||o.interactive||o.rotatable?node:null;
        }
        node=node.parent;
      }
      return null;
    }
    return null;
  }
  bindInput() {
    const c=this.canvas;
    c.addEventListener('contextmenu',e=>e.preventDefault());
    c.addEventListener('mousedown',e=>{
      if(this.state!=='playing'||this.dialogOpen)return;
      e.preventDefault();this.audio.unlock();
      if(!this.locked){if(e.button===0)this.captureMouse();return;}
      const obj=this.held||this.pick(),o=this.objects.get(obj);
      if(e.button===0){
        if(this.held){this.moveHeld();const held=this.held;this.held=null;this.drop(held,this.objects.get(held));}
        else if(o?.draggable){this.select(obj);this.grab(obj);}
        else if(o?.interactive){this.select(obj);this.audio.play('click');o.onClick?.(obj,this);}
        else this.select(obj);
      } else if(e.button===2&&o?.interactive){this.audio.play('click');o.onClick?.(obj,this);}
      this.updateCrosshair();
    });
    document.addEventListener('mousemove',e=>{
      if(this.state!=='playing'||this.dialogOpen||!this.locked)return;
      const oldPitch=this.pitch; this.yaw-=e.movementX*.0022;
      this.pitch=clamp(this.pitch-e.movementY*.0022,-Math.PI/2+.025,Math.PI/2-.025);
      this.motion.look+=Math.hypot(e.movementX*.0022,this.pitch-oldPitch);
      this.applyView();
    });
    document.addEventListener('pointerlockchange',()=>{
      this.lockPending=false;
      if(this.locked&&(this.state!=='playing'||this.dialogOpen)){this.releaseMouse();return;}
      if(!this.locked)this.keys.clear();
      this.syncHUD();
    });
    document.addEventListener('pointerlockerror',()=>this.captureFailed());
    c.addEventListener('wheel',e=>{
      if(this.state!=='playing'||this.dialogOpen||!this.locked||!this.held)return;
      e.preventDefault();this.carryDistance=clamp(this.carryDistance+Math.sign(e.deltaY)*.25,.9,REACH);
    },{passive:false});
    window.addEventListener('keydown',e=>{
      if(this.state!=='playing'||this.dialogOpen||!this.locked)return;
      if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyW','KeyA','KeyS','KeyD'].includes(e.code)){
        e.preventDefault();this.keys.add(e.code);return;
      }
      const rotations={KeyQ:'Q',KeyE:'E',KeyR:'R',KeyF:'F',KeyT:'T',KeyG:'G',Space:'E',ControlLeft:'away',ControlRight:'away'};
      if(rotations[e.code]){
        e.preventDefault();if(e.repeat)return;
        const selected=this.selected&&this.bounds(this.selected).distanceToPoint(this.camera.position)<=REACH?this.selected:null;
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
    const target=this.held||this.pick();
    this.crosshair.classList.toggle('hand',!!target&&!this.held);
    this.crosshair.classList.toggle('holding',!!this.held);
  }
  bounds(obj) {
    obj.updateWorldMatrix(true,true);
    return new THREE.Box3().setFromObject(obj);
  }
  grab(obj) {
    this.falling.delete(obj);this.held=obj;
    this.carryDistance=clamp(this.bounds(obj).getCenter(v()).distanceTo(this.camera.position),.9,REACH);
    this.audio.play('click');this.moveHeld();
  }
  // Aiming at an accessible floor/table surface previews a placement there.
  // Otherwise the object floats along the viewing ray at the selected distance.
  aimedSurface(o) {
    const ray=this.ray.ray;
    if(ray.direction.y>=-.045)return null;
    for(const y of [TABLE.y,0]){
      if(y===0&&o.surface==='table'||y===TABLE.y&&o.surface==='floor')continue;
      const t=(y-ray.origin.y)/ray.direction.y;
      if(t<.45||t>REACH)continue;
      const p=ray.at(t,v());
      if(Math.abs(p.x)>ROOM-.2||Math.abs(p.z)>ROOM-.2)continue;
      const table=Math.abs(p.x)<=TABLE.x&&Math.abs(p.z)<=TABLE.z;
      if((y===TABLE.y&&table)||(y===0&&!table))return p;
    }
    return null;
  }
  placement(obj,o,x,z,preferTable=false) {
    const b=this.bounds(obj),size=b.getSize(v());
    const rx=Math.max(.05,size.x/2),rz=Math.max(.05,size.z/2);
    x=clamp(x,-ROOM+.15+rx,ROOM-.15-rx);z=clamp(z,-ROOM+.15+rz,ROOM-.15-rz);
    let table=o.surface==='table'||(o.surface!=='floor'&&(preferTable||(Math.abs(x)<=TABLE.x&&Math.abs(z)<=TABLE.z)));
    if(table){
      x=clamp(x,-TABLE.x+Math.min(rx,TABLE.x),TABLE.x-Math.min(rx,TABLE.x));
      z=clamp(z,-TABLE.z+Math.min(rz,TABLE.z),TABLE.z-Math.min(rz,TABLE.z));
    } else if(Math.abs(x)<TABLE.x+rx&&Math.abs(z)<TABLE.z+rz){
      // Do not let an object fall through the side of the tabletop.
      if(TABLE.x+rx-Math.abs(x)<TABLE.z+rz-Math.abs(z))x=(Math.sign(x)||1)*(TABLE.x+rx);
      else z=(Math.sign(z)||1)*(TABLE.z+rz);
    }
    return {x,z,y:table?TABLE.y:0};
  }
  moveHeld() {
    const obj=this.held;if(!obj)return;
    const o=this.objects.get(obj);if(!o)return;
    this.setRay();const b=this.bounds(obj),center=b.getCenter(v()),size=b.getSize(v());
    let desired=this.ray.ray.at(this.carryDistance,v());
    const surface=this.aimedSurface(o);
    if(surface){
      const p=this.placement(obj,o,surface.x,surface.z,surface.y===TABLE.y);
      desired.set(p.x,p.y+size.y/2+o.lift,p.z);
    } else {
      desired.x=clamp(desired.x,-ROOM+.15+size.x/2,ROOM-.15-size.x/2);
      desired.z=clamp(desired.z,-ROOM+.15+size.z/2,ROOM-.15-size.z/2);
      const aboveTable=Math.abs(desired.x)<TABLE.x+size.x/2&&Math.abs(desired.z)<TABLE.z+size.z/2;
      desired.y=clamp(desired.y,(aboveTable?TABLE.y:0)+size.y/2+o.lift,CEILING-.15-size.y/2);
    }
    obj.position.add(desired.sub(center));
    obj.updateWorldMatrix(true,true);
    o.onMove?.(obj,this);
  }
  cancelPointer() {
    this.held=null;this.keys.clear();this.select(null);
    this.crosshair?.classList.remove('hand','holding');
  }
  drop(obj,o) {
    if(!o)return;
    const b=this.bounds(obj),center=b.getCenter(v());
    const p=this.placement(obj,o,center.x,center.z);
    obj.position.x+=p.x-center.x;obj.position.z+=p.z-center.z;
    // Rotation may move the bottom below/above the object's origin.
    // Land using the bounding box, not the origin.
    const y=obj.position.y+p.y-b.min.y;
    obj.position.y=Math.max(obj.position.y,y);
    this.falling.set(obj,{y,velocity:0,o});
  }
  rotate(obj,mode) {
    const o=this.objects.get(obj);if(!o?.rotatable)return;
    const before=this.bounds(obj),center=before.getCenter(v());
    // Feste Weltachsen: Y = hoch, X = rechts, Z = vorne.
    const rotations={Q:[v(0,1,0),1],E:[v(0,1,0),-1],R:[v(1,0,0),1],F:[v(1,0,0),-1],T:[v(0,0,1),1],G:[v(0,0,1),-1],away:[v(Math.cos(this.yaw),0,-Math.sin(this.yaw)),-1]};
    const [axis,sign]=rotations[mode]||rotations.E;
    obj.rotateOnWorldAxis(axis,sign*Math.PI/2);obj.quaternion.normalize();
    const after=this.bounds(obj);
    obj.position.add(center.sub(after.getCenter(v())));
    if(this.held!==obj){
      const pendingDrop=this.falling.delete(obj);
      const b=this.bounds(obj),c=b.getCenter(v()),p=this.placement(obj,o,c.x,c.z);
      obj.position.x+=p.x-c.x;obj.position.z+=p.z-c.z;obj.position.y+=p.y-b.min.y;
      if(pendingDrop){this.audio.play('drop');o.onDrop?.(obj,this);if(this.state!=='playing')return;}
    }
    this.audio.play('click');this.updateSelection();o.onRotate?.(obj,this,mode);
  }

  start(seconds=180) {
    this.state='playing';this.lastSecond=-1;this.dialogOpen=false;
    this.motion={forward:0,back:0,left:0,right:0,look:0};
    this.deadline=seconds===null?null:performance.now()+seconds*1000;
    if(seconds===null)this.clock.draw('ÜBEN');this.updateTimer(performance.now());
    this.syncHUD();this.captureMouse();
  }
  stop() {
    this.state='idle';this.dialogOpen=false;this.cancelPointer();this.releaseMouse();this.falling.clear();this.deadline=0;
    this.transitionAt=0;this.lastAlarm=-Infinity;
  }
  updateTimer(now) {
    if(this.state!=='playing'||this.deadline===null)return;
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
    const now=performance.now();if(this.deadline!==null&&now>=this.deadline){this.gameOver(now);return false;}
    this.state='winning';this.setTask(null,'');this.cancelPointer();this.releaseMouse();this.falling.clear();this.faceDoor();
    this.lockMaterial.color.setHex(0x16b96a);this.lockMaterial.emissive.setHex(0x1dff87);
    this.audio.play('unlock');this.transitionAt=now;return true;
  }
  gameOver(now=performance.now()) {
    if(this.state!=='playing')return;
    this.state='losing';this.clock.draw('00:00');this.cancelPointer();this.releaseMouse();this.falling.clear();this.faceDoor();
    this.transitionAt=now;this.lastAlarm=-Infinity;
  }
  frame(now) {
    const dt=clamp((now-this.lastFrame)/1000,0,.05);this.lastFrame=now;
    if(this.state==='playing'){
      this.updateTimer(now);
      if(this.state==='playing'){
        if(this.locked&&!this.dialogOpen){this.movePlayer(dt);this.moveHeld();this.updateCrosshair();}
        this.updateSelection();
        for(const [obj,f] of this.falling){
          f.velocity+=9.81*dt;obj.position.y=Math.max(f.y,obj.position.y-f.velocity*dt);
          if(obj.position.y<=f.y){this.falling.delete(obj);this.audio.play('drop');f.o.onDrop?.(obj,this);if(this.state!=='playing')break;}
        }
        if(this.state==='playing'&&!this.dialogOpen)this.levelUpdate?.(dt,this);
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
    this.renderer.render(this.scene,this.camera);
  }
}
