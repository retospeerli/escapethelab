// Lokales Lernvideo als echte Three.js-VideoTexture auf der Laborwand.
import {THREE,box} from './engine.js?v=5.76';

const M=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.6,...extra});
function label(text,w,h,bg='#14242d',fg='#edf6f7'){
 const c=document.createElement('canvas');c.width=1024;c.height=Math.round(1024*h/w);
 const ctx=c.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,c.width,c.height);
 ctx.font=`bold ${Math.round(c.height*.48)}px system-ui`;ctx.fillStyle=fg;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,c.width/2,c.height/2,c.width*.94);
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
 return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));
}
function messageTexture(title,lines,playIcon=false){
 const c=document.createElement('canvas');c.width=1024;c.height=576;const ctx=c.getContext('2d');
 ctx.fillStyle='#eef1ef';ctx.fillRect(0,0,1024,576);ctx.fillStyle='#233741';ctx.textAlign='center';ctx.font='bold 36px system-ui';ctx.fillText(title,512,105,950);
 if(playIcon){ctx.fillStyle='#263d49';ctx.beginPath();ctx.roundRect(432,190,160,112,18);ctx.fill();ctx.fillStyle='white';ctx.beginPath();ctx.moveTo(495,217);ctx.lineTo(495,275);ctx.lineTo(548,246);ctx.closePath();ctx.fill();}
 ctx.fillStyle='#233741';ctx.font='27px system-ui';lines.forEach((line,i)=>ctx.fillText(line,512,(playIcon?365:235)+i*45,960));
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;return tex;
}
const statusMaterial=(title,lines,play=false)=>new THREE.MeshBasicMaterial({map:messageTexture(title,lines,play),toneMapped:false});

export function installWallVideo(engine,{videoSrc='./assets/video1.mp4',videoTitle='LICHT UND SCHATTEN',sources=null,wallZ=8.30,wallX=0,wallYaw=Math.PI,centerY=2.0,projectorY=3.45,switchSide=-1,switchUnder=false,compact=false,clickToPower=true,nativeFallback=true}={}){
 const playlist=(sources?.length?sources:[{src:videoSrc,label:'Video',title:videoTitle}]).map((item,i)=>({
  src:item.src||videoSrc,
  label:item.label||`Video ${i+1}`,
  title:item.title||item.label||videoTitle
 }));
 let currentIndex=0;
 const active=()=>playlist[currentIndex];

 const width=3.20,height=width*9/16,center=new THREE.Vector3(wallX,centerY,wallZ),yaw=wallYaw;
 // Alle Wandgeräte werden relativ zur sichtbaren Leinwandseite montiert.
 // Bei yaw=PI stimmen die bisherigen Positionen an der +Z-Wand unverändert.
 const wallPoint=(lateral,y,depth)=>new THREE.Vector3(
  wallX-lateral*Math.cos(yaw)+depth*Math.sin(yaw),y,
  wallZ+lateral*Math.sin(yaw)+depth*Math.cos(yaw));
 function wallMount(w,h,d,material,y,depth){
  const m=box(w,h,d,material);m.position.copy(wallPoint(0,y,depth));m.rotation.y=yaw;return m;
 }
 const panel=new THREE.Group();panel.name='Beamer-Leinwand';panel.position.copy(center);panel.rotation.y=yaw;
 const frame=M(0x26343a), white=M(0xd8dedc);
 panel.add(box(width+.14,height+.14,.075,frame,0,0,-.025));
 const idle=new THREE.MeshBasicMaterial({color:0xd4dad8,toneMapped:false});
 let ready=statusMaterial(active().title,compact?[]:['Leinwand anklicken: Video starten','Erneut anklicken: Pause / Fortsetzen','Beamer an/aus: Schalter neben der Leinwand'],true);
 let failed=statusMaterial('VIDEO NICHT VERFÜGBAR',[`Datei ${active().src.replace(/^\.\//,'')} prüfen.`,'MP4 mit H.264-Video und AAC-Ton verwenden.',nativeFallback?'Rechtsklick: MP4-Player öffnen.':'Leinwand anklicken: erneut versuchen.']);
 let denied=statusMaterial('WIEDERGABE NICHT GESTARTET',['Leinwand nochmals anklicken.','Bei Bedarf Browser-Medienfreigabe prüfen.'],true);
 let loading=statusMaterial('VIDEO WIRD GELADEN',['Das Lernvideo wird vorbereitet.']);
 const black=new THREE.MeshBasicMaterial({color:0x000000,toneMapped:false});
 const screen=new THREE.Mesh(new THREE.PlaneGeometry(width,height),idle);screen.position.z=.023;screen.castShadow=false;screen.receiveShadow=false;panel.add(screen);
 const picture=new THREE.Mesh(new THREE.PlaneGeometry(width,height),black);picture.position.z=.025;picture.castShadow=false;picture.receiveShadow=false;picture.visible=false;panel.add(picture);
 engine.register(panel,{solid:true,interactive:true,hoverHint:nativeFallback?'Lernvideo starten / pausieren · Rechtsklick: MP4-Player':'Lernvideo starten / pausieren',onClick:togglePlayback,...(nativeFallback?{onRightClick:openNativePlayer}:{})});
 if(!compact){const title=label('LERNVIDEO · '+videoTitle,3.34,.20);title.position.set(0,1.12,.025);panel.add(title);}
 // Schalter an derselben Wand, auf bequemer Greifhöhe.
 const sw=new THREE.Group();sw.name='Beamer an/aus';sw.position.copy(wallPoint(switchUnder?0:switchSide*2.08,switchUnder?.78:1.24,.02));sw.rotation.y=yaw;
 const led=M(0x743d35,{emissive:0x9b3229,emissiveIntensity:.4});
 sw.add(box(.34,.38,.10,frame),box(.22,.17,.055,M(0x71848b),0,-.035,.075),box(.09,.055,.03,led,0,.115,.065));
 const switchLabel=label('BEAMER AN/AUS',.80,.18);switchLabel.position.set(0,switchUnder?-.32:.32,.06);sw.add(switchLabel);
 engine.register(sw,{interactive:true,...(compact?{hoverHint:'Beamer umschalten'}:{}),onClick:()=>setPower(!powered)});
 // Wandmontierter Kurzdistanz-Beamer; lokale Videodatei als WebGL-Textur.
 const projector=new THREE.Group();projector.position.copy(wallPoint(0,projectorY,.82));projector.lookAt(center);
 const caseMat=M(0xd2d9da),dark=M(0x17252d),lensMat=M(0x416d85,{metalness:.45,emissive:0x7ac9ff,emissiveIntensity:0});
 projector.add(box(.48,.16,.32,caseMat),box(.16,.12,.045,dark,.11,0,.18));
 const lens=new THREE.Mesh(new THREE.CylinderGeometry(.052,.052,.04,24),lensMat);lens.rotation.x=Math.PI/2;lens.position.set(.11,0,.215);projector.add(lens);
 for(let i=0;i<6;i++)projector.add(box(.012,.055,.012,dark,-.18+i*.026,.025,.167));
 engine.add(projector);engine.add(wallMount(.09,.09,.80,frame,projectorY+.17,.36));engine.add(wallMount(.09,.22,.09,frame,projectorY+.09,.72));
 if(!compact){const projectorLabel=label('BEAMER',.43,.12);projectorLabel.position.copy(wallPoint(0,projectorY+.23,1.02));projectorLabel.rotation.y=yaw;engine.add(projectorLabel,{solid:false});}

 const selectorEntries=[];
 function addSelectorButtons(){
  if(playlist.length<2)return;
  const y=1.02,spacing=.66,start=-(playlist.length-1)*spacing*.5;
  playlist.forEach((item,i)=>{
   const g=new THREE.Group();g.name=`Videoauswahl ${item.label}`;g.position.copy(wallPoint(start+i*spacing,y,.02));g.rotation.y=yaw;
   const bodyMat=M(0x455e66,{emissive:0x000000,emissiveIntensity:.0});
   g.add(box(.56,.18,.08,bodyMat));
   const plate=label(item.label,.48,.11,'#294b58','#f4f7f6');plate.position.z=.043;g.add(plate);
   engine.register(g,{solid:false,interactive:true,hoverHint:`${item.label} wählen`,onClick(){selectSource(i);}});
   selectorEntries.push({g,bodyMat,plate});
  });
 }
 addSelectorButtons();

 let powered=false,disposed=false,video=null,texture=null,videoMaterial=null,revision=0,pending=false,nativeClose=null,watchdog=null;
 function disposeStatusMaterial(mat){mat?.map?.dispose();mat?.dispose();}
 function refreshStatusMaterials(){
  disposeStatusMaterial(ready);disposeStatusMaterial(failed);disposeStatusMaterial(denied);disposeStatusMaterial(loading);
  ready=statusMaterial(active().title,compact?[]:['Leinwand anklicken: Video starten','Erneut anklicken: Pause / Fortsetzen','Beamer an/aus: Schalter neben der Leinwand'],true);
  failed=statusMaterial('VIDEO NICHT VERFÜGBAR',[`Datei ${active().src.replace(/^\.\//,'')} prüfen.`,'MP4 mit H.264-Video und AAC-Ton verwenden.',nativeFallback?'Rechtsklick: MP4-Player öffnen.':'Leinwand anklicken: erneut versuchen.']);
  denied=statusMaterial('WIEDERGABE NICHT GESTARTET',['Leinwand nochmals anklicken.','Bei Bedarf Browser-Medienfreigabe prüfen.'],true);
  loading=statusMaterial('VIDEO WIRD GELADEN',['Das Lernvideo wird vorbereitet.']);
  if(powered&&!picture.visible)showMessage(ready);
 }
 function updateSelectors(){selectorEntries.forEach((entry,i)=>{const activeButton=i===currentIndex;entry.bodyMat.color.setHex(activeButton?0x5e8892:0x455e66);entry.bodyMat.emissive.setHex(activeButton?0x214752:0x000000);entry.bodyMat.emissiveIntensity=activeButton?0.65:0;});}
 updateSelectors();

 function showMessage(material){picture.visible=false;screen.material=material;}
 function showPicture(){if(!videoMaterial||!video||video.readyState<2||!video.videoWidth)return;screen.material=black;picture.material=videoMaterial;picture.visible=true;}
 function setPower(on){
  if(disposed)return;
  powered=on;led.color.setHex(on?0x2e8d60:0x743d35);led.emissive.setHex(on?0x50d994:0x9b3229);lensMat.emissiveIntensity=on?2:0;
  if(!on){nativeClose?.(false);removePlayer();showMessage(idle);}else showMessage(ready);
 }
 function selectSource(index){
  if(index<0||index>=playlist.length||currentIndex===index)return;
  currentIndex=index;updateSelectors();nativeClose?.(false);removePlayer();refreshStatusMaterials();if(powered)showMessage(ready);
 }
 function ensurePlayer(){
  if(video)return video;
  const el=document.createElement('video');video=el;
  el.preload='auto';el.autoplay=false;el.loop=false;el.muted=false;el.volume=.8;el.playsInline=true;
  el.setAttribute('playsinline','');
  Object.assign(el.style,{position:'fixed',left:'-10000px',top:'0',width:'2px',height:'2px',pointerEvents:'none'});el.setAttribute('aria-hidden','true');document.body.append(el);
  texture=new THREE.VideoTexture(el);texture.colorSpace=THREE.SRGBColorSpace;
  texture.generateMipmaps=false;texture.minFilter=THREE.LinearFilter;texture.magFilter=THREE.LinearFilter;
  videoMaterial=new THREE.MeshBasicMaterial({map:texture,toneMapped:false});
  function fit(){if(video!==el||!el.videoWidth||!el.videoHeight)return;const ratio=el.videoWidth/el.videoHeight,frameRatio=width/height;picture.scale.set(Math.min(1,ratio/frameRatio),Math.min(1,frameRatio/ratio),1);}
  el.addEventListener('loadedmetadata',fit);el.addEventListener('resize',fit);
  const readyFrame=()=>{if(video===el&&powered&&!el.paused&&el.readyState>=2&&el.videoWidth){pending=false;clearTimeout(watchdog);showPicture();}};
  el.addEventListener('playing',readyFrame);el.addEventListener('loadeddata',readyFrame);el.addEventListener('timeupdate',readyFrame);
  el.addEventListener('stalled',()=>{if(video===el&&powered&&el.readyState<2)showMessage(loading);});
  el.addEventListener('ended',()=>{if(video===el&&powered){pending=false;showMessage(ready);}});
  el.addEventListener('error',()=>{if(video===el&&powered){pending=false;clearTimeout(watchdog);showMessage(failed);console.error('Lernvideo:',el.error?.message||'Datei oder Codec nicht verfügbar',el.currentSrc);}});
  el.src=new URL(active().src,document.baseURI).href;
  return el;
 }
 function togglePlayback(){
  if(disposed||engine.state!=='playing'||!engine.withinReach(panel))return;
  if(!powered){if(!clickToPower)return;setPower(true);}
  if(nativeFallback&&(video?.error||screen.material===failed||screen.material===denied)){openNativePlayer();return;}
  if(video?.error)removePlayer();
  const el=ensurePlayer();
  if(pending){if(nativeFallback)openNativePlayer();return;}
  if(!el.paused&&!el.ended){revision++;el.pause();return;}
  if(el.ended)el.currentTime=0;
  const attempt=++revision;pending=true;
  if(el.readyState<2)showMessage(loading);
  clearTimeout(watchdog);watchdog=setTimeout(()=>{if(disposed||video!==el||!powered||revision!==attempt||picture.visible)return;pending=false;el.pause();showMessage(failed);},10000);
  try{const result=el.play();Promise.resolve(result).then(()=>{
    if(disposed||!powered||video!==el||attempt!==revision)return;
    if(!el.paused&&el.readyState>=2&&el.videoWidth){pending=false;clearTimeout(watchdog);showPicture();}
   }).catch(err=>{
    if(disposed||!powered||video!==el||attempt!==revision)return;
    pending=false;clearTimeout(watchdog);showMessage(err.name==='NotAllowedError'?denied:failed);console.error('Lernvideo konnte nicht starten:',err);
   });}catch(err){pending=false;clearTimeout(watchdog);showMessage(failed);console.error(err);}
 }
 function openNativePlayer(){
  if(!nativeFallback||disposed||engine.state!=='playing'||engine.dialogOpen||!engine.withinReach(panel))return;
  if(!powered)setPower(true);
  removePlayer();showMessage(ready);
  const d=document.createElement('dialog'),el=document.createElement('video'),closeButton=document.createElement('button');
  d.setAttribute('aria-label',active().title);Object.assign(d.style,{width:'min(85vw,1100px)',maxWidth:'85vw',maxHeight:'85vh',background:'#101820',color:'#fff',padding:'12px',border:'1px solid #65747e',borderRadius:'8px'});
  closeButton.textContent='Zurück ins Labor (X)';closeButton.type='button';Object.assign(closeButton.style,{display:'block',margin:'0 0 8px auto',padding:'8px'});
  el.controls=true;el.playsInline=true;el.preload='auto';el.src=new URL(active().src,document.baseURI).href;Object.assign(el.style,{display:'block',width:'100%',maxHeight:'72vh',background:'#000'});
  const note=document.createElement('p');note.hidden=true;note.textContent='MP4 konnte nicht geladen werden. Dateiname, Pfad und H.264/AAC-Codec prüfen.';
  const direct=document.createElement('a');direct.textContent='MP4 direkt öffnen';direct.href=el.src;direct.target='_blank';direct.rel='noopener noreferrer';direct.style.color='#a4d9ff';
  el.addEventListener('error',()=>{note.hidden=false;console.error('MP4:',el.error?.message,el.currentSrc);});
  d.append(closeButton,el,direct,note);document.body.append(d);engine.dialogOpen=true;engine.releaseMouse();engine.syncHUD();
  const close=(resume=true)=>{if(nativeClose!==close)return;nativeClose=null;el.pause();el.removeAttribute('src');el.load();d.remove();engine.dialogOpen=false;engine.syncHUD();if(resume&&engine.state==='playing')engine.captureMouse();};
  nativeClose=close;closeButton.onclick=()=>close();d.addEventListener('cancel',e=>{e.preventDefault();close();});
  try{d.showModal();el.play()?.catch(()=>{});}catch(e){close(false);console.error(e);}
 }
 function removePlayer(){
  revision++;pending=false;clearTimeout(watchdog);watchdog=null;
  const el=video;video=null;
  if(el){el.pause();el.removeAttribute('src');el.load();el.remove();}
  picture.visible=false;picture.material=black;picture.scale.set(1,1,1);
  videoMaterial?.dispose();texture?.dispose();videoMaterial=null;texture=null;
 }
 const media={
  powerOff(){setPower(false);},
  selectSource,
  dispose(){
   if(disposed)return;setPower(false);disposed=true;
   nativeClose?.(false);
   [idle,ready,failed,denied,loading,black].forEach(disposeStatusMaterial);
   if(engine.wallMedia===media)engine.wallMedia=null;
  }
 };
 engine.wallMedia=media;return media;
}
