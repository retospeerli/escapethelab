// Wandgebundener YouTube-Player. CSS3D und WebGL verwenden dieselbe Kamera.
// Das Video wird erst nach einem ausdrücklichen Klick auf die Leinwand geladen.
import {THREE,box} from './engine.js';
import {CSS3DRenderer,CSS3DObject} from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/renderers/CSS3DRenderer.js';

const M=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.6,...extra});
function label(text,w,h,bg='#14242d',fg='#edf6f7'){
 const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*h/w);
 const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);
 ctx.font=`bold ${Math.round(c.height*.48)}px system-ui`;ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,c.width/2,c.height/2,c.width*.94);
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
 return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));
}
function readyTexture(){
 const c=document.createElement('canvas');c.width=1024;c.height=576;const ctx=c.getContext('2d');
 ctx.fillStyle='#eef1ef';ctx.fillRect(0,0,1024,576);ctx.fillStyle='#233741';ctx.textAlign='center';ctx.font='bold 36px system-ui';ctx.fillText('LICHT UND SCHATTEN',512,105);
 ctx.fillStyle='#263d49';ctx.beginPath();ctx.roundRect(432,190,160,112,18);ctx.fill();ctx.fillStyle='white';ctx.beginPath();ctx.moveTo(495,217);ctx.lineTo(495,275);ctx.lineTo(548,246);ctx.closePath();ctx.fill();
 ctx.fillStyle='#233741';ctx.font='28px system-ui';ctx.fillText('Leinwand anklicken',512,365);ctx.font='23px system-ui';ctx.fillText('Danach Wiedergabe im Video starten.',512,415);ctx.fillText('Beamer an/aus: Schalter neben der Leinwand',512,477);
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;return tex;
}

export function installWallVideo(engine,{videoId='eR8DMdhOB_E'}={}){
 if(!/^[A-Za-z0-9_-]{11}$/.test(videoId))throw new Error('Ungültige YouTube-ID');
 const width=3.20,height=width*9/16,center=new THREE.Vector3(0,2.0,8.30),yaw=Math.PI;
 const panel=new THREE.Group();panel.name='Beamer-Leinwand';panel.position.copy(center);panel.rotation.y=yaw;
 const frame=M(0x26343a), white=M(0xd8dedc);
 panel.add(box(width+.14,height+.14,.075,frame,0,0,-.025));
 const idle=new THREE.MeshBasicMaterial({color:0xd4dad8,toneMapped:false});
 const ready=new THREE.MeshBasicMaterial({map:readyTexture(),toneMapped:false});
 // NoBlending schreibt Alpha=0 in den WebGL-Framebuffer. Die Leinwand
 // wird zum Fenster auf die CSS3D-Ebene; der Tiefentest lässt Möbel und
 // andere davor liegende Körper weiterhin korrekt verdecken.
 const aperture=new THREE.MeshBasicMaterial({color:0x000000,opacity:0,transparent:false,blending:THREE.NoBlending,depthTest:true,depthWrite:true,toneMapped:false});
 const screen=new THREE.Mesh(new THREE.PlaneGeometry(width,height),idle);screen.position.z=.023;screen.castShadow=false;screen.receiveShadow=false;panel.add(screen);
 engine.register(panel,{solid:true,interactive:true,onClick:()=>openControls()});
 const title=label('LERNVIDEO · LICHT UND SCHATTEN',3.34,.20);title.position.set(0,1.12,.025);panel.add(title);
 // Schalter an derselben Wand, auf bequemer Greifhöhe.
 const sw=new THREE.Group();sw.name='Beamer an/aus';sw.position.set(-2.08,1.24,8.28);sw.rotation.y=yaw;
 const led=M(0x743d35,{emissive:0x9b3229,emissiveIntensity:.4});
 sw.add(box(.34,.38,.10,frame),box(.22,.17,.055,M(0x71848b),0,-.035,.075),box(.09,.055,.03,led,0,.115,.065));
 const switchLabel=label('BEAMER AN/AUS',.80,.18);switchLabel.position.set(0,.32,.06);sw.add(switchLabel);
 engine.register(sw,{interactive:true,onClick:()=>setPower(!powered)});
 // Wandmontierter Kurzdistanz-Beamer; die Videofläche ist eine DOM-Projektion,
 // keine vorgetäuschte VideoTexture eines fremden YouTube-Streams.
 const projector=new THREE.Group();projector.position.set(0,3.45,7.48);projector.lookAt(center);
 const caseMat=M(0xd2d9da),dark=M(0x17252d),lensMat=M(0x416d85,{metalness:.45,emissive:0x7ac9ff,emissiveIntensity:0});
 projector.add(box(.48,.16,.32,caseMat),box(.16,.12,.045,dark,.11,0,.18));
 const lens=new THREE.Mesh(new THREE.CylinderGeometry(.052,.052,.04,24),lensMat);lens.rotation.x=Math.PI/2;lens.position.set(.11,0,.215);projector.add(lens);
 for(let i=0;i<6;i++)projector.add(box(.012,.055,.012,dark,-.18+i*.026,.025,.167));
 engine.add(projector);engine.add(box(.09,.09,.80,frame,0,3.62,7.94));engine.add(box(.09,.22,.09,frame,0,3.54,7.58));
 const projectorLabel=label('BEAMER',.43,.12);projectorLabel.position.set(0,3.68,7.28);projectorLabel.rotation.y=yaw;engine.add(projectorLabel,{solid:false});

 let powered=false,interacting=false,disposed=false,iframe=null,css=null,cssScene=null,cssObject=null,wrapper=null;
 const controls=document.getElementById('videoControls'),close=document.getElementById('videoBack'),external=document.getElementById('videoExternal');
 if(!controls||!close||!external)throw new Error('Video-Bedienleiste fehlt in index.html');
 external.href=`https://www.youtube.com/watch?v=${videoId}`;
 function setPower(on){
  if(disposed)return;
  powered=on;led.color.setHex(on?0x2e8d60:0x743d35);led.emissive.setHex(on?0x50d994:0x9b3229);lensMat.emissiveIntensity=on?2:0;
  if(!on){closeControls(false);removePlayer();screen.material=idle;}
  else screen.material=iframe?aperture:ready;
 }
 function ensurePlayer(){
  if(iframe)return;
  css=new CSS3DRenderer();cssScene=new THREE.Scene();
  Object.assign(css.domElement.style,{position:'absolute',inset:'0',zIndex:'0',pointerEvents:'none',overflow:'hidden'});
  engine.container.insertBefore(css.domElement,engine.canvas);
  wrapper=document.createElement('div');Object.assign(wrapper.style,{width:'960px',height:'540px',background:'#000',overflow:'hidden',pointerEvents:'none'});
  iframe=document.createElement('iframe');iframe.title='Lernvideo: Licht und Schatten';iframe.width='960';iframe.height='540';
  iframe.setAttribute('allow','encrypted-media; fullscreen; picture-in-picture');iframe.allowFullscreen=true;iframe.referrerPolicy='strict-origin-when-cross-origin';
  Object.assign(iframe.style,{display:'block',border:'0',width:'100%',height:'100%',pointerEvents:'none'});
  iframe.src=`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=0&playsinline=1&rel=0`;
  wrapper.append(iframe);cssObject=new CSS3DObject(wrapper);cssObject.position.copy(center);cssObject.position.z-=.023;cssObject.rotation.y=yaw;cssObject.scale.setScalar(width/960);cssScene.add(cssObject);
  css.setSize(engine.container.clientWidth,engine.container.clientHeight);screen.material=aperture;
 }
 function openControls(){
  if(!powered||disposed||engine.dialogOpen||!engine.withinReach(panel))return;
  ensurePlayer();interacting=true;engine.dialogOpen=true;engine.select(null);engine.releaseMouse();engine.syncHUD();
  engine.canvas.style.pointerEvents='none';wrapper.style.pointerEvents='auto';iframe.style.pointerEvents='auto';controls.hidden=false;close.focus();
 }
 function closeControls(recapture=true){
  if(!interacting)return;interacting=false;controls.hidden=true;engine.canvas.style.pointerEvents='';
  if(wrapper)wrapper.style.pointerEvents='none';if(iframe)iframe.style.pointerEvents='none';
  engine.dialogOpen=false;engine.syncHUD();if(recapture)engine.captureMouse();
 }
 function removePlayer(){
  if(iframe){iframe.src='about:blank';iframe.remove();}iframe=null;cssObject?.removeFromParent();css?.domElement.remove();css=null;cssScene=null;cssObject=null;wrapper=null;
 }
 const back=()=>closeControls(true),esc=e=>{if(e.key==='Escape'&&interacting){e.preventDefault();closeControls(true);}};
 close.addEventListener('click',back);document.addEventListener('keydown',esc);
 const media={
  render(){if(!css||disposed)return;const w=engine.container.clientWidth,h=engine.container.clientHeight;if(w!==this.w||h!==this.h){css.setSize(w,h);this.w=w;this.h=h;}css.render(cssScene,engine.camera);},
  powerOff(){setPower(false);},
  dispose(){if(disposed)return;setPower(false);disposed=true;close.removeEventListener('click',back);document.removeEventListener('keydown',esc);for(const m of [idle,ready,aperture]){m.map?.dispose();m.dispose();}if(engine.wallMedia===media)engine.wallMedia=null;}
 };
 engine.wallMedia=media;return media;
}
