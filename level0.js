// Das verrückte Optik-Labor – Level 0 / Tutorial
// Eigenständiges ES-Modul. Nur diese Datei bearbeiten, um das Level zu ändern.
// Vertrag: export function buildLevel(engine). Synchron aufbauen; kein Szenenreset
// und kein Levelwechsel hier. Das übernimmt index.html.
// engine.completeLevel() entriegelt die Tür; der Spieler muss selbst hinauslaufen.
// Für laufende Logik engine.setUpdate(fn), für eigene Listener und Ressourcen engine.setCleanup(fn).
import {THREE, TABLE, box, glassMaterial} from './engine.js?v=5.82';
import {installWallVideo} from './wall-video.js?v=5.82';

export const INSTRUCTIONS = "Erkunde das Optik-Museum und lerne die Steuerung Schritt für Schritt. Probiere jede Bewegung und jede Drehung in Ruhe aus. Betrachte die Exponate und Physiker-Büsten.";

const material=(color,extra={})=>new THREE.MeshStandardMaterial({color,...extra});


function createBustSpeechManager(engine){
 let currentAudio=null,currentSpec=null,currentIndicator=null,disposed=false;
 const cache=new Map();
 function setIndicator(active){currentIndicator?.(false);currentIndicator=null;if(active&&typeof active==='function'){currentIndicator=active;currentIndicator(true);}}
 function stop(){if(currentAudio){currentAudio.pause();currentAudio.currentTime=0;} currentAudio=null;currentSpec=null;setIndicator(null);} 
 async function prepare(spec){
  for(const file of spec.audioFiles||[]){
   const url=new URL('./assets/'+file,document.baseURI).href;
   let audio=cache.get(url);
   if(!audio){audio=new Audio(url);audio.preload='auto';cache.set(url,audio);} 
   if(await new Promise(resolve=>{
      if(audio.readyState>0)return resolve(true);
      const ok=()=>{cleanup();resolve(true);},bad=()=>{cleanup();resolve(false);};
      const cleanup=()=>{audio.removeEventListener('loadedmetadata',ok);audio.removeEventListener('canplay',ok);audio.removeEventListener('error',bad);};
      audio.addEventListener('loadedmetadata',ok,{once:true});audio.addEventListener('canplay',ok,{once:true});audio.addEventListener('error',bad,{once:true});
      audio.load();
      setTimeout(()=>{cleanup();resolve(audio.readyState>0);},1200);
   })) return audio;
  }
  return null;
 }
 return {
  async play(spec,indicator){
   if(disposed)return;
   if(currentSpec===spec&&currentAudio&&!currentAudio.paused){stop();return;}
   stop();
   const audio=await prepare(spec);
   if(!audio){engine.showInteractionNotice(`Audio nicht verfügbar. Erwartete Datei: assets/${(spec.audioFiles||['audio.mp3'])[0]}`);return;}
   try{audio.pause();audio.currentTime=0;}catch{}
   const onEnd=()=>{if(currentAudio===audio)stop();audio.removeEventListener('ended',onEnd);audio.removeEventListener('error',onError);};
   const onError=()=>{if(currentAudio===audio){stop();engine.showInteractionNotice(`Audio konnte nicht abgespielt werden: ${audio.currentSrc.split('/').pop()}`);}audio.removeEventListener('ended',onEnd);audio.removeEventListener('error',onError);};
   audio.addEventListener('ended',onEnd);audio.addEventListener('error',onError);
   try{await audio.play();currentAudio=audio;currentSpec=spec;setIndicator(indicator);}catch(error){audio.removeEventListener('ended',onEnd);audio.removeEventListener('error',onError);engine.showInteractionNotice('Der Audiotext konnte nicht gestartet werden.');console.error(error);}
  },
  stop,
  dispose(){disposed=true;stop();for(const audio of cache.values()){audio.pause();audio.removeAttribute('src');audio.load();}cache.clear();}
 };
}

function makeAudioButtonMesh(){
 const group=new THREE.Group();
 const base=box(.17,.045,.085,material(0x2b3640,{roughness:.55,metalness:.18}),0,.0225,0);
 const c=document.createElement('canvas');c.width=256;c.height=128;const ctx=c.getContext('2d');
 ctx.fillStyle='#0f171d';ctx.fillRect(0,0,256,128);ctx.strokeStyle='#7ca3b5';ctx.lineWidth=6;ctx.strokeRect(5,5,246,118);
 ctx.fillStyle='#eaf4f7';ctx.beginPath();ctx.moveTo(102,33);ctx.lineTo(102,95);ctx.lineTo(165,64);ctx.closePath();ctx.fill();
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
 const icon=new THREE.Mesh(new THREE.PlaneGeometry(.12,.06),new THREE.MeshBasicMaterial({map:tex,transparent:true,toneMapped:false}));
 icon.position.set(0,.046,0);icon.rotation.x=-Math.PI/2;
 group.add(base,icon);
 return {group,baseMaterial:base.material,iconTexture:tex};
}


// Optimierte, indizierte GLB-Büsten in assets/, Y nach oben, Masse in Metern.
// up:'Y' für bereits Three.js-orientierte Modelle; yaw in Radiant zur Feinausrichtung.
// Weitere Büsten lassen sich hier ergänzen (maximal 12 freie Sockelplätze).
// Historische Referenzen zu den Optik-Beiträgen:
// https://insight.oca.eu/en/high-angular-resolution/history-en/124-brief-history-of-astronomical-optics
// https://pmc.ncbi.nlm.nih.gov/articles/PMC6074172/ (Ibn al-Haytham)
export const BUSTS_CONFIG=Object.freeze([
 {name:'Euklid',dates:'um 300 v. Chr.',file:'euklid.glb',audioFiles:['euklid.mp3'],aliases:[],up:'Y',yaw:0,bio:'Griechischer Mathematiker, der in Alexandria lehrte.',light:'Beschrieb Lichtstrahlen und die Geometrie des Sehens. Seine Vorstellung vom Sehen war noch falsch.',description:'Griechischer Mathematiker, der in Alexandria lehrte. Beitrag zum Licht: Beschrieb Lichtstrahlen und die Geometrie des Sehens. Seine Vorstellung vom Sehen war noch falsch.'},
 {name:'Archimedes',dates:'um 287–212 v. Chr.',file:'archimedes.glb',audioFiles:['archimedes.mp3'],aliases:[],up:'Y',yaw:0,bio:'Griechischer Mathematiker und Erfinder aus Syrakus.',light:'Mit ihm werden Spiegelversuche verbunden. Die Geschichte von seinen Brennspiegeln ist nicht sicher belegt.',description:'Griechischer Mathematiker und Erfinder aus Syrakus. Beitrag zum Licht: Mit ihm werden Spiegelversuche verbunden. Die Geschichte von seinen Brennspiegeln ist nicht sicher belegt.'},
 {name:'Thomas Young',dates:'1773–1829',file:'thomas_young.glb',audioFiles:['young.mp3'],aliases:[],up:'Z',yaw:0,bio:'Englischer Arzt, Physiker und Universalgelehrter.',light:'Zeigte mit dem Doppelspalt die Interferenz des Lichts und stützte damit das Wellenmodell. Zudem trug er zur Dreifarbentheorie des Farbensehens bei.',description:'Englischer Arzt, Physiker und Universalgelehrter. Beitrag zum Licht: Zeigte mit dem Doppelspalt die Interferenz des Lichts und stützte damit das Wellenmodell. Zudem trug er zur Dreifarbentheorie des Farbensehens bei.'},
 {name:'Johannes Kepler',dates:'1571–1630',file:'johannes_kepler.glb',audioFiles:['kepler.mp3'],aliases:[],up:'Y',yaw:0,bio:'Deutscher Astronom und Mathematiker.',light:'Erklärte das umgekehrte Bild auf der Netzhaut und beschrieb ein Fernrohr mit zwei Sammellinsen.',description:'Deutscher Astronom und Mathematiker. Beitrag zum Licht: Erklärte das umgekehrte Bild auf der Netzhaut und beschrieb ein Fernrohr mit zwei Sammellinsen.'},
 {name:'Galileo Galilei',dates:'1564–1642',file:'galileo_galilei.glb',audioFiles:['galilei.mp3','galileo.mp3'],aliases:[],up:'Y',yaw:0,bio:'Italienischer Physiker und Astronom.',light:'Verbesserte das Fernrohr und beobachtete damit Jupitermonde und Venusphasen.',description:'Italienischer Physiker und Astronom. Beitrag zum Licht: Verbesserte das Fernrohr und beobachtete damit Jupitermonde und Venusphasen.'},
 {name:'Christiaan Huygens',dates:'1629–1695',file:'christiaan_huygens.glb',audioFiles:['huygens.mp3'],aliases:[],up:'Y',yaw:0,bio:'Niederländischer Physiker und Mathematiker.',light:'Entwickelte ein Wellenmodell des Lichts und erklärte damit seine Ausbreitung und Brechung.',description:'Niederländischer Physiker und Mathematiker. Beitrag zum Licht: Entwickelte ein Wellenmodell des Lichts und erklärte damit seine Ausbreitung und Brechung.'},
 {name:'Isaac Newton',dates:'1643–1727',file:'isaac_newton.glb',audioFiles:['newton.mp3'],aliases:[],up:'Y',yaw:0,bio:'Englischer Physiker und Mathematiker.',light:'Zeigte mit Prismen, dass weisses Licht aus verschiedenen Farben besteht. Er vertrat ein Teilchenmodell.',description:'Englischer Physiker und Mathematiker. Beitrag zum Licht: Zeigte mit Prismen, dass weisses Licht aus verschiedenen Farben besteht. Er vertrat ein Teilchenmodell.'},
 {name:'Heinrich Hertz',dates:'1857–1894',file:'heinrich_hertz.glb',audioFiles:['hertz.mp3'],aliases:[],up:'Y',yaw:0,bio:'Deutscher Physiker und Experimentalforscher.',light:'Wies elektromagnetische Wellen nach. Ihre Eigenschaften zeigten die Verwandtschaft von Radiowellen und Licht.',description:'Deutscher Physiker und Experimentalforscher. Beitrag zum Licht: Wies elektromagnetische Wellen nach. Ihre Eigenschaften zeigten die Verwandtschaft von Radiowellen und Licht.'},
 {name:'Max Planck',dates:'1858–1947',file:'max_planck.glb',audioFiles:['planck.mp3','max_planck.mp3'],aliases:[],up:'Y',yaw:0,bio:'Deutscher Physiker und Begründer der Quantentheorie.',light:'Erklärte die Wärmestrahlung mit Energieportionen (Quanten).',description:'Deutscher Physiker und Begründer der Quantentheorie. Beitrag zum Licht: Erklärte die Wärmestrahlung mit Energieportionen (Quanten).'},
 {name:'Werner Heisenberg',dates:'1901–1976',file:'werner_heisenberg.glb',audioFiles:['heisenberg.mp3'],aliases:[],up:'Y',yaw:0,bio:'Deutscher Physiker und Mitbegründer der Quantenmechanik.',light:'Seine Quantenmechanik hilft zu verstehen, wie Atome Licht aufnehmen und abgeben.',description:'Deutscher Physiker und Mitbegründer der Quantenmechanik. Beitrag zum Licht: Seine Quantenmechanik hilft zu verstehen, wie Atome Licht aufnehmen und abgeben.'},
 {name:'Albert Einstein',dates:'1879–1955',file:'albert_einstein.glb',audioFiles:['einstein.mp3'],aliases:[],up:'Y',yaw:0,bio:'Physiker, der auch in der Schweiz lebte und arbeitete.',light:'Erklärte 1905 den photoelektrischen Effekt mit Lichtquanten: Licht kann Elektronen aus Metall lösen.',description:'Physiker, der auch in der Schweiz lebte und arbeitete. Beitrag zum Licht: Erklärte 1905 den photoelektrischen Effekt mit Lichtquanten: Licht kann Elektronen aus Metall lösen.'},
 {name:'Ibn al-Haytham (Alhazen)',dates:'um 965–1040',file:'alhazen.glb',audioFiles:['alhazen.mp3','ibn_al_haytham.mp3'],aliases:[],up:'Y',yaw:0,bio:'Gelehrter aus Basra, der später in Kairo forschte.',light:'Erklärte, dass Licht ins Auge gelangt. Untersuchte Schatten, Spiegel und die Lochkamera.',description:'Gelehrter aus Basra, der später in Kairo forschte. Beitrag zum Licht: Erklärte, dass Licht ins Auge gelangt. Untersuchte Schatten, Spiegel und die Lochkamera.'}
]);
export function fitBustGeometry(geometry,{up='Z',height=.56}={}){
 const p=geometry.getAttribute('position');if(!p||p.count<3)throw new Error('Leere Büsten-Geometrie');
 if(up==='Z')geometry.rotateX(-Math.PI/2);else if(up!=='Y')throw new Error('Büsten-Hochachse muss Y oder Z sein');
 geometry.computeBoundingBox();const b=geometry.boundingBox,size=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3());
 if(!Number.isFinite(size.x+size.y+size.z)||size.y<=0||size.x<=0||size.z<=0)throw new Error('Ungültige Büsten-Geometrie');
 const scale=Math.min(height/size.y,.68/size.x,.60/size.z);
 geometry.translate(-center.x,-b.min.y,-center.z);geometry.scale(scale,scale,scale);if(!geometry.getAttribute('normal'))geometry.computeVertexNormals();geometry.computeBoundingBox();return geometry;
}
function pedestal(engine,geometry,spec,index,surfaces,speech){
 const side=index<6?-1:1,k=index%6,x=side*7.25,z=-6.2+k*2.25;
 const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=side<0?Math.PI/2:-Math.PI/2;g.name=spec.name;
 const dark=material(0x393e43,{roughness:.72,metalness:.05}),top=material(0x67615b,{roughness:.55});
 g.add(box(.82,.075,.78,dark,0,.0375,0),box(.72,1.025,.68,top,0,.5875,0),box(.84,.05,.80,dark,0,1.125,0));
 const label=makeBustPlaque(spec);label.position.set(0,.765,.344);g.add(label);
 const audioButton=makeAudioButtonMesh();audioButton.group.position.set(.235,.17,.345);g.add(audioButton.group);
 const surface=surfaces[0]??(surfaces[0]=material(0xffffff,{vertexColors:true,roughness:.87,metalness:0}));
 const bust=new THREE.Mesh(geometry,surface);bust.position.y=1.15;bust.rotation.y=spec.yaw||0;bust.castShadow=false;bust.receiveShadow=true;
 bust.raycast=()=>{};g.add(bust);
 geometry.computeBoundingBox();const b=geometry.boundingBox,size=b.getSize(new THREE.Vector3()),center=b.getCenter(new THREE.Vector3());
 const hit=new THREE.Mesh(new THREE.BoxGeometry(size.x,size.y,size.z),new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false,visible:false}));
 hit.position.copy(center.applyAxisAngle(new THREE.Vector3(0,1,0),bust.rotation.y));hit.position.y+=1.15;hit.rotation.y=bust.rotation.y;
 hit.castShadow=hit.receiveShadow=false;hit.userData.noCollider=true;g.add(hit);
 g.updateMatrixWorld(true);engine.addFurniture(g,new THREE.Box3().setFromObject(g));
 engine.register(g,{solid:false,interactive:true,hoverHint:spec.name,onClick(){engine.showMuseumProfile(g,spec);}});
 engine.register(audioButton.group,{solid:false,interactive:true,hoverHint:`Audiotext abspielen · ${spec.name}`,onClick(){speech.play(spec,active=>{audioButton.baseMaterial.emissive.setHex(active?0x3f86c2:0x000000);audioButton.baseMaterial.emissiveIntensity=active ? .65 : 0;});}});
}
function exhibitTable(engine,x,z,w=2.5,d=1.15){
 const g=new THREE.Group();g.position.set(x,0,z);const frame=material(0x48565d,{metalness:.5,roughness:.5});
 g.add(box(w,.10,d,material(0x8b8276,{roughness:.63}),0,.75,0));for(const a of [-w/2+.12,w/2-.12])for(const b of [-d/2+.12,d/2-.12])g.add(box(.08,.70,.08,frame,a,.35,b));
 g.updateMatrixWorld(true);engine.addFurniture(g,new THREE.Box3().setFromObject(g));return g;
}
function museumExhibits(engine){
 exhibitTable(engine,-3.95,3.25,2.7,1.16);exhibitTable(engine,3.95,-3.25,2.7,1.16);exhibitTable(engine,-3.95,-4.8,2.7,1.16);
 const glass=()=>glassMaterial({color:0xc8e9f3,transmission:.83,roughness:.13,thickness:.10});
 function movable(mesh,name,x,z){mesh.name=name;mesh.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(mesh);mesh.position.set(x,.8-b.min.y,z);mesh.castShadow=false;mesh.receiveShadow=true;engine.register(mesh,{draggable:true,rotatable:true,rotationStep:15,surface:'both',hoverHint:name,lightTransmission:.78});return mesh;}
 function outlined(geometry,m){const o=new THREE.Mesh(geometry,m);const edges=new THREE.LineSegments(new THREE.EdgesGeometry(geometry,30),new THREE.LineBasicMaterial({color:0x8daab4,transparent:true,opacity:.52}));o.add(edges);return o;}
 const tri=new THREE.Shape();tri.moveTo(-.15,-.105);tri.lineTo(.15,-.105);tri.lineTo(0,.155);tri.closePath();
 const geom=new THREE.ExtrudeGeometry(tri,{depth:.26,bevelEnabled:false});geom.translate(0,0,-.13);movable(outlined(geom,glass()),'Glasprisma',-4.75,3.25);
 const lens=(convex)=>{
  const pts=[];const r=.165;for(let i=0;i<=32;i++){const u=i/32;pts.push(new THREE.Vector2(r*u,-(convex?.018+.048*(1-u*u):.015+.046*u*u)));}
  for(let i=32;i>=0;i--){const u=i/32;pts.push(new THREE.Vector2(r*u,convex?.018+.048*(1-u*u):.015+.046*u*u));}
  return new THREE.Mesh(new THREE.LatheGeometry(pts,64),glass());
 };movable(lens(true),'Sammellinse',-3.95,3.25);movable(lens(false),'Zerstreuungslinse',-3.20,3.25);
 const mirror=new THREE.Group();mirror.add(box(.34,.035,.26,material(0x29343b),0,.0175,0),box(.31,.006,.23,material(0xbfc8d0,{metalness:1,roughness:.08}),0,.038,0));movable(mirror,'Spiegel',3.05,-3.25);
 const filterColors=[['Rot',0xff3030],['Grün',0x28d653],['Blau',0x315cff],['Gelb',0xffdc27],['Cyan',0x19dbe8],['Magenta',0xd93add]];
 filterColors.forEach(([name,color],i)=>{const filter=new THREE.Group();const frame=material(0x3d454a,{roughness:.65});filter.add(box(.22,.02,.025,frame,0,.012,-.105),box(.22,.02,.025,frame,0,.012,.105),box(.025,.02,.19,frame,-.10,.012,0),box(.025,.02,.19,frame,.10,.012,0),box(.18,.008,.18,new THREE.MeshPhysicalMaterial({color,transparent:true,opacity:.58,roughness:.2,metalness:0}),0,.015,0));movable(filter,name+'filter',3.60+(i%3)*.48,-3.49+Math.floor(i/3)*.48);});
 const rail=new THREE.Group(),black=material(0x313c44,{metalness:.6,roughness:.48});rail.add(box(1.52,.055,.24,black,0,.0275,0));for(const x of [-.58,.05,.60]){rail.add(box(.14,.045,.28,black,x,.078,0),box(.033,.24,.033,black,x,.218,0));}
 const ring=new THREE.Mesh(new THREE.TorusGeometry(.12,.018,12,48),black);ring.rotation.y=Math.PI/2;ring.position.set(.05,.37,0);rail.add(ring);const disk=new THREE.Mesh(new THREE.CircleGeometry(.116,48),glass());disk.rotation.y=Math.PI/2;disk.position.copy(ring.position);rail.add(disk);
 rail.add(box(.11,.17,.18,black,-.58,.37,0),box(.025,.24,.25,material(0xe2e1da,{roughness:.88}),.6,.37,0));movable(rail,'Optische Bank',-3.95,-4.8);
}
function installMuseum(engine,speech){
 museumExhibits(engine);let alive=true,ready=false,count=0;const controller=new AbortController(),surfaces=[];
 // Der Import erfolgt nur in Level 0. Ein fehlender Addon-Download kann die
 // anderen Labore nicht am Start hindern. Promise.allSettled hält die Zählung stabil.
 async function build(){
  try{
   const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');if(!alive)return;
   const loader=new GLTFLoader();
   async function load(spec){
    for(const filename of [spec.file,...(spec.aliases||[])]){
     if(!alive)return null;
     let geometry=null;
     try{
      // GLB-Magic prüfen: keine 404-HTML-Seite und keine schwere STL-Rückfallebene.
      const response=await fetch('./assets/'+encodeURIComponent(filename)+'?v=5.39',{signal:controller.signal});if(!response.ok)continue;
      const data=await response.arrayBuffer();if(!alive)return null;
      if(data.byteLength<20||new DataView(data).getUint32(0,true)!==0x46546c67)continue;
      const gltf=await loader.parseAsync(data,'./assets/');
      let mesh=null;gltf.scene.traverse(o=>{if(!mesh&&o.isMesh)mesh=o;});
      if(mesh&&alive){mesh.updateWorldMatrix(true,false);geometry=mesh.geometry.clone();geometry.applyMatrix4(mesh.matrixWorld);}
      gltf.scene.traverse(o=>{o.geometry?.dispose();if(o.material)for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();});
      if(!geometry||!alive){geometry?.dispose();return null;}
      if(!geometry.getAttribute('color'))throw new Error('Carrara-Vertexfarben fehlen');
      return fitBustGeometry(geometry,spec);
     }catch(error){geometry?.dispose();console.warn('Büste konnte nicht geladen werden:',filename,error);}
    }
    return null;
   }
   const specs=BUSTS_CONFIG.slice(0,12);
   // Kleine Ladegruppen statt zwölf gleichzeitiger Parser- und Upload-Spitzen.
   for(let base=0;base<specs.length&&alive;base+=3){
    const batch=specs.slice(base,base+3),result=await Promise.allSettled(batch.map(load));
    for(let i=0;i<result.length;i++){
     const r=result[i];if(r.status!=='fulfilled'||!r.value)continue;
     if(!alive){r.value.dispose();continue;}
     try{pedestal(engine,r.value,batch[i],count,surfaces,speech);count++;}catch(error){r.value.dispose();console.warn('Büste konnte nicht aufgestellt werden:',batch[i].name,error);}
    }
    if(alive)await new Promise(resolve=>setTimeout(resolve,0));
   }
  }catch(error){console.warn('GLTFLoader nicht verfügbar:',error);}
  finally{if(alive){ready=true;if(count===0)console.warn('Keine GLB-Büsten geladen. Dateinamen in BUSTS_CONFIG und assets/ prüfen.');}}
 }
 void build();return {get ready(){return ready;},get count(){return count;},dispose(){alive=false;controller.abort();}};
}

/** Tutorial: alle Prüfungen laufen über den Zustand der echten 3D-Szene. */
export const TUTORIAL_STEPS=9;
export function buildLevel(engine,researchState={opened:false}) {
  engine.interactionReach=1.80;
  const speech=createBustSpeechManager(engine);
  const museum=installMuseum(engine,speech);
  const thinglink=installThingLink(engine,{x:3.55});
  const video=installWallVideo(engine,{videoSrc:'./assets/video0.mp4',videoTitle:'DIE PHYSIKER',wallX:-2.35,switchSide:1});
  engine.setCleanup(()=>{thinglink.dispose();video.dispose();museum.dispose();speech.dispose();});
  const tasks=[
    'Schaue dich in Ruhe mit der Maus um und bewege dich mit den Pfeiltasten nach vorn, hinten, links und rechts.',
    'Gehe auf die andere Seite des Tisches.',
    'Verschiebe den Würfel per Drag-and-Drop auf das grüne Zielfeld.',
    'Klicke den Würfel an und drehe ihn viermal nach rechts (E).',
    'Drehe den Würfel so, dass die obere rote Seite nach unten zeigt (und Grün nach oben).',
    'Drehe den Würfel so, dass die blaue Seite nach oben zeigt.',
    'Schalte die Schreibtischlampe ein (klicke direkt auf den Schalter an der Lampe).',
    'Starte den Recherche-PC: Klicke auf den Computer am hinteren Labortisch. Schliesse das Recherchefenster anschliessend wieder.',
    'Wie viele Physiker-Büsten sind in diesem Ausstellungsraum aufgestellt? Gib die Anzahl am Türterminal ein und gehe durch die offene Tür.'
  ];
  const TARGET={x:.72,z:-.26};
  const SIZE=.66;
  let step=0, side=1, rightTurns=0, lampOn=false;
  const advance=()=>{
    if(step>=tasks.length-1)return;
    step++;
    if(step===1)side=engine.camera.position.z < -TABLE.z ? -1 : 1;
    if(step===3)rightTurns=0;
    if(step===6)setLamp(false);
    engine.audio.play('confirm');engine.setTask(step+1,tasks[step]);
  };
  // BoxGeometry-Materialreihenfolge: +X, -X, +Y, -Y, +Z, -Z.
  // Die lokale Vorderseite (+Z) zeigt zu Beginn zum Spieler.
  const palette=[0xffdc21,0x145dff,0xe92632,0x16ae56,0xffffff,0xff8426];
  const cube=box(SIZE,SIZE,SIZE,palette.map(c=>material(c,{roughness:.47})), -1.02,TABLE.y+SIZE/2,-.26);
  cube.name='Tutorial-Würfel';
  const edges=new THREE.LineSegments(new THREE.EdgesGeometry(cube.geometry),new THREE.LineBasicMaterial({color:0x23313a}));cube.add(edges);
  const padMaterial=material(0x19ac60,{emissive:0x086b33,emissiveIntensity:.6});
  const pad=box(1.02,.008,1.02,padMaterial,TARGET.x,TABLE.y+.004,TARGET.z);engine.add(pad,{solid:false});
  const padEdges=new THREE.LineSegments(new THREE.EdgesGeometry(pad.geometry),new THREE.LineBasicMaterial({color:0xacffd2}));pad.add(padEdges);
  engine.register(cube,{draggable:true,rotatable:true,rotationStep:90,surface:'both',radius:.48,
    onDrop(obj,lab){
      const b=lab.bounds(obj),c=b.getCenter(new THREE.Vector3());
      if(step===2&&Math.abs(b.min.y-TABLE.y)<.025&&Math.abs(c.x-TARGET.x)<.18&&Math.abs(c.z-TARGET.z)<.18){
        // Keine Teleportation beim Erreichen des Zielfelds.
        padMaterial.emissiveIntensity=1.25;advance();
      }
    },
    onRotate(obj,lab,direction){
      if(step===3&&direction==='E'){
        rightTurns++;
        if(rightTurns===4)advance();
      }
    }
  });
  // Separate, gut sichtbare 3D-Schaltergeometrie, nicht die gesamte Lampe.
  const lamp=new THREE.Group();lamp.name='Tutorial-Lampe';lamp.position.set(1.55,TABLE.y,-.38);engine.add(lamp);
  const steel=material(0x34434d,{metalness:.55});
  const shade=material(0x28576b,{metalness:.35});
  const bulbMat=material(0xffe7b6,{emissive:0xffd18b,emissiveIntensity:0});
  const cylinder=(r1,r2,h,m,x,y,z)=>{
    const m3=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,32),m);m3.position.set(x,y,z);m3.castShadow=m3.receiveShadow=true;lamp.add(m3);return m3;
  };
  cylinder(.30,.34,.11,steel,0,.055,0);
  cylinder(.047,.047,.74,steel,0,.48,.09);
  lamp.add(box(.075,.075,.43,steel,0,.83,-.08));
  cylinder(.11,.25,.24,shade,0,.74,-.29);
  const bulb=new THREE.Mesh(new THREE.SphereGeometry(.09,20,12),bulbMat);bulb.position.set(0,.60,-.29);lamp.add(bulb);
  const light=new THREE.SpotLight(0xffe0a8,0,6,Math.PI/4,.4,1.5);light.castShadow=true;light.shadow.mapSize.set(1024,1024);light.shadow.bias=-.0001;light.position.copy(bulb.position);light.target.position.set(-.4,0,-.2);lamp.add(light,light.target);
  const switchMat=material(0xb52d30,{emissive:0x9a1616,emissiveIntensity:.5});
  const sw=box(.18,.11,.18,switchMat,0,.165,-.14);sw.name='Lampenschalter';lamp.add(sw);
  function setLamp(on){lampOn=on;light.intensity=on?28:0;bulbMat.emissiveIntensity=on?3:0;switchMat.color.setHex(on?0x26c86a:0xb52d30);switchMat.emissive.setHex(on?0x20a75a:0x9a1616);}
  engine.register(sw,{interactive:true,onClick(){setLamp(!lampOn);if(step===6&&lampOn)advance();}});
  // Keine Lösung an der Wand: Es zählen ausschliesslich geladene GLB-Büsten.
  const terminal=new THREE.Group();terminal.name='Türöffner';terminal.position.set(1.99,1.81,-8.18);
  terminal.add(box(.62,.82,.25,material(0x25343f,{metalness:.45})));
  const display=makeTextPanel('CODE',.49,.20,'#091e22','#8af5ce');display.position.set(0,.24,.131);terminal.add(display);
  for(let y=0;y<3;y++)for(let x=0;x<3;x++)terminal.add(box(.105,.09,.06,material(0x8b9fa5),-.15+x*.15,.06-y*.135,.15));
  terminal.add(box(.28,.085,.06,material(0x2cb986,{emissive:0x1b8d5a,emissiveIntensity:.45}),0,-.33,.15));
  engine.register(terminal,{interactive:true,hoverHint:'Türterminal',onClick(){
    if(step!==tasks.length-1)return;
    if(!museum.ready){engine.showInteractionNotice('Die Ausstellung wird noch geladen.');return;}
    engine.requestCode({title:'Wie viele Physiker-Büsten sind in diesem Ausstellungsraum aufgestellt?',label:'Anzahl der Büsten',source:terminal,numeric:true,length:Math.max(1,String(museum.count).length),check:value=>/^\d+$/.test(value)&&Number(value)===museum.count});
  }});
  const normal=(x,y,z)=>new THREE.Vector3(x,y,z).applyQuaternion(cube.getWorldQuaternion(new THREE.Quaternion()));
  engine.setTask(1,tasks[0]);
  engine.setUpdate(()=>{
    if(step===0){const m=engine.motion;if(m.forward>.20&&m.back>.20&&m.left>.20&&m.right>.20&&m.look>.15)advance();}
    else if(step===1&&engine.camera.position.z*side<-(TABLE.z+.42))advance();
    else if(step===4&&!engine.isRotating(cube)&&!engine.falling.has(cube)&&normal(0,1,0).y<-.999&&normal(0,-1,0).y>.999)advance();
    else if(step===5&&!engine.isRotating(cube)&&!engine.falling.has(cube)&&normal(-1,0,0).y>.999)advance();
    else if(step===7&&researchState.opened)advance();
  });
}

function makeTextPanel(text,w,h,bg,fg){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=Math.round(1024*h/w);
  const ctx=canvas.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle=fg;ctx.font=`bold ${Math.floor(canvas.height*.72)}px sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,canvas.width/2,canvas.height/2,canvas.width*.92);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:texture}));
}

// Statische Museumstafeln: Name, Lebensdaten, Kurzbiografie und Lichtbeitrag.
// Ein einziges Canvas pro Sockel, keine zusätzliche Schattenberechnung.
function makeBustPlaque(spec){
 const w=.68,h=.55,canvas=document.createElement('canvas');canvas.width=1024;canvas.height=Math.round(1024*h/w);
 const c=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
 c.fillStyle='#222b32';c.fillRect(0,0,W,H);c.strokeStyle='#a4a29a';c.lineWidth=3;c.strokeRect(12,12,W-24,H-24);
 c.textBaseline='top';c.textAlign='left';
 const margin=42,available=W-2*margin;
 c.fillStyle='#fff7e9';c.font='bold 55px system-ui';c.fillText(spec.name,margin,36,available);
 c.font='36px system-ui';c.fillStyle='#d2d9db';c.fillText(spec.dates,margin,110,available);
 c.strokeStyle='#737f84';c.beginPath();c.moveTo(margin,163);c.lineTo(W-margin,163);c.stroke();
 function wrap(text,font){c.font=font;const lines=[];let line='';for(const word of text.split(/\s+/)){const next=line?line+' '+word:word;if(line&&c.measureText(next).width>available){lines.push(line);line=word;}else line=next;}if(line)lines.push(line);return lines;}
 function section(title,text,y){c.font='bold 32px system-ui';c.fillStyle='#e6cb99';c.fillText(title,margin,y);y+=48;
  const lines=wrap(text,'44px system-ui');c.fillStyle='#f4f1eb';for(const line of lines){c.fillText(line,margin,y,available);y+=56;}return y;}
 const y=section('KURZBIOGRAFIE',spec.bio,193);
 section('BEITRAG ZUM LICHT',spec.light,y+27);
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));mesh.castShadow=mesh.receiveShadow=false;return mesh;
}

const THINGLINK_URL='https://www.thinglink.com/view/scene/2141548912161325733';
// Projektion einer HTML-Ebene direkt auf die WebGL-Wand, ohne Dialog.
// X/Y sind CSS-Pixel des iframes, A/B/C die homogenen Clip-Koordinaten
// des Ursprungs und der zwei lokalen Einheitsrichtungen. CSS dividiert
// die Bildschirmkoordinaten durch dasselbe W wie die 3D-Kamera.
export function wallIframeMatrix(A,B,C,viewportWidth,viewportHeight){
 const X=v=>(v.x+v.w)*viewportWidth/2;
 const Y=v=>(v.w-v.y)*viewportHeight/2;
 const n=A.w;
 return [X(B)/n,Y(B)/n,0,B.w/n, X(C)/n,Y(C)/n,0,C.w/n,
         0,0,1,0, X(A)/n,Y(A)/n,0,1];
}

export function installThingLink(engine,{x=3.55,wallZ=8.30}={}){
 const W=960,H=720,width=3.35,height=width*H/W;
 const SHOW_DISTANCE=4.0,INTERACT_DISTANCE=2.65,REARM_DISTANCE=3.05;
 const group=new THREE.Group();group.name='Die Physiker – ThingLink';group.position.set(x,2.08,wallZ);group.rotation.y=Math.PI;
 const frame=box(width+.12,height+.12,.075,material(0x28343b),0,0,-.025);frame.castShadow=false;group.add(frame);
 const screen=box(width,height,.012,new THREE.MeshBasicMaterial({color:0x202a30,toneMapped:false}),0,0,.022);screen.castShadow=screen.receiveShadow=false;group.add(screen);
 const title=makeTextPanel('Die Physiker',width,.19,'#28343b','#f7f7f0');title.position.set(0,height/2+.12,.025);group.add(title);
 engine.add(group,{solid:false});
 // Das unveränderte Original-iframe bleibt während des gesamten Levelbesuchs
 // im DOM. Keine Kopie, kein Screenshot und kein Ein-/Ausschaltknopf.
 const layer=document.createElement('div');
 Object.assign(layer.style,{position:'absolute',inset:'0',zIndex:'2',overflow:'hidden',pointerEvents:'none'});
 const iframe=document.createElement('iframe');iframe.title='Die Physiker';iframe.width=String(W);iframe.height=String(H);iframe.dataset.originalWidth='1448';iframe.dataset.originalHeight='1086';
 iframe.setAttribute('type','text/html');iframe.setAttribute('allow','gyroscope; accelerometer; magnetometer; fullscreen');iframe.setAttribute('scrolling','no');iframe.allowFullscreen=true;iframe.setAttribute('webkitallowfullscreen','');iframe.setAttribute('mozallowfullscreen','');
 Object.assign(iframe.style,{position:'absolute',left:'0',top:'0',width:W+'px',height:H+'px',border:'none',background:'#202a30',transformOrigin:'0 0',display:'none',pointerEvents:'none'});
 layer.append(iframe);engine.container.append(layer);iframe.src=THINGLINK_URL;
 // Das responsive.js der Standard-Einbettung ist hier bewusst nicht nötig:
 // die feste 4:3-Fläche wird von der Perspektivmatrix des Spiels skaliert.
 const hint=document.createElement('div');hint.setAttribute('role','status');
 Object.assign(hint.style,{position:'fixed',bottom:'24px',left:'50%',transform:'translateX(-50%)',zIndex:'3',padding:'9px 15px',background:'#111c24e8',color:'#edf5f7',border:'1px solid #758a94',borderRadius:'8px',font:'14px system-ui',textAlign:'center',pointerEvents:'none',maxWidth:'90vw',display:'none'});
 const hintText=document.createElement('span');hintText.textContent='ThingLink direkt bedienen. ';
 const resume=document.createElement('button');resume.type='button';resume.textContent='Weitergehen';resume.style.cssText='padding:6px 12px;margin-left:8px;pointer-events:auto;font-size:14px';
 hint.append(hintText,resume);document.body.append(hint);
 const vp=new THREE.Matrix4(),localToClip=new THREE.Matrix4(),origin=new THREE.Vector4(),dx=new THREE.Vector4(),dy=new THREE.Vector4();
 const cameraLocal=new THREE.Vector3(),look=new THREE.Vector3(),normal=new THREE.Vector3(),worldPoint=new THREE.Vector3(),dir=new THREE.Vector3();
 const ray=new THREE.Raycaster();
 let disposed=false,raf=0,armed=true,shown=false,interacting=false,previousTransform='',lastOcclusion=0,clear=true,lastCameraKey='';
 function restoreHint(){if(interacting){interacting=false;hint.style.display='none';engine.syncHUD();}}
 function hide(){iframe.style.display='none';iframe.style.pointerEvents='none';shown=false;restoreHint();}
 resume.addEventListener('click',()=>{armed=false;engine.captureMouse();});
 // Verdeckte Wandflächen nicht über davorstehende Möbel/Objekte zeichnen.
 // Wenige Stichproben, nur in Wandnähe und bei geänderter Kameraposition.
 function clearView(now){
  const key=engine.camera.position.toArray().map(n=>n.toFixed(2)).join(',');
  if(key===lastCameraKey&&now-lastOcclusion<300)return clear;
  if(now-lastOcclusion<90)return clear;
  lastOcclusion=now;lastCameraKey=key;clear=true;
  engine.scene.updateMatrixWorld(true);
  for(const [u,v] of [[0,0],[-.40,-.40],[.40,-.40],[-.40,.40],[.40,.40]]){
   worldPoint.set(u*width,v*height,.031);group.localToWorld(worldPoint);
   dir.copy(worldPoint).sub(engine.camera.position);const d=dir.length();if(d<.05)continue;
   ray.set(engine.camera.position,dir.normalize());ray.near=.03;ray.far=d-.035;
   const hits=ray.intersectObjects(engine.scene.children,true);
   for(const hit of hits){
    if(!hit.object.isMesh)continue;
    let skip=false;for(let a=hit.object;a;a=a.parent){if(!a.visible||a===group){skip=true;break;}}
    if(skip)continue;
    const mats=Array.isArray(hit.object.material)?hit.object.material:[hit.object.material];
    if(mats.every(m=>!m||!m.visible||m.colorWrite===false||(m.transparent&&m.opacity<.98)))continue;
    clear=false;break;
   }
   if(!clear)break;
  }
  return clear;
 }
 function tick(now){
  if(disposed)return;raf=requestAnimationFrame(tick);
  if(engine.state!=='playing'||!engine.canMove||engine.ride||engine.held||document.hidden){hide();armed=true;return;}
  const cam=engine.camera;cam.updateMatrixWorld(true);group.updateWorldMatrix(true,false);
  cameraLocal.copy(cam.position);group.worldToLocal(cameraLocal);
  const distance=Math.hypot(Math.max(0,Math.abs(cameraLocal.x)-width/2),Math.max(0,Math.abs(cameraLocal.y)-height/2),cameraLocal.z-.031);
  // Der Mittelpunktstrahl muss die Bildschirmfläche tatsächlich treffen,
  // nicht bloss in deren Nähe zeigen. Seitliches Vorbeigehen bleibt möglich.
  cam.getWorldDirection(look);normal.set(0,0,1).applyQuaternion(group.quaternion);
  const facing=look.dot(normal)<-.20;
  const localLook=look.clone().applyQuaternion(group.quaternion.clone().invert());
  const t=(.031-cameraLocal.z)/localLook.z;
  const aimed=facing&&t>0&&Math.abs(cameraLocal.x+t*localLook.x)<width/2&&Math.abs(cameraLocal.y+t*localLook.y)<height/2;
  if(distance>REARM_DISTANCE||!aimed)armed=true;
  if(distance>SHOW_DISTANCE||cameraLocal.z<=.14||!facing){hide();return;}
  vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);localToClip.multiplyMatrices(vp,group.matrixWorld);
  origin.set(-width/2,height/2,.031,1).applyMatrix4(localToClip);
  dx.set(width/W,0,0,0).applyMatrix4(localToClip);dy.set(0,-height/H,0,0).applyMatrix4(localToClip);
  let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
  for(const [u,v] of [[0,0],[W,0],[0,H],[W,H]]){
   const w=origin.w+dx.w*u+dy.w*v;
   if(w<=cam.near){hide();return;}
   const px=(origin.x+dx.x*u+dy.x*v)/w,py=(origin.y+dx.y*u+dy.y*v)/w;
   minX=Math.min(minX,px);maxX=Math.max(maxX,px);minY=Math.min(minY,py);maxY=Math.max(maxY,py);
  }
  if(maxX<-1||minX>1||maxY<-1||minY>1||!clearView(now)){hide();return;}
  const cw=engine.container.clientWidth,ch=engine.container.clientHeight;if(!cw||!ch){hide();return;}
  const matrix=wallIframeMatrix(origin,dx,dy,cw,ch);
  if(!matrix.every(Number.isFinite)){hide();return;}
  const css='matrix3d('+matrix.map(n=>n.toFixed(10)).join(',')+')';
  if(css!==previousTransform){iframe.style.transform=css;previousTransform=css;}
  if(!shown){iframe.style.display='block';shown=true;}
  // Nähe + Blick auf den Bildschirm schaltet den Cursor automatisch frei.
  // Nach Klick neben die Fläche erst erneut freigeben, wenn der Spieler
  // weggeschaut oder sich entfernt hat (kein Pointer-Lock-Pingpong).
  if(armed&&aimed&&distance<=INTERACT_DISTANCE&&engine.locked){armed=false;engine.releaseMouse();}
  if(!engine.locked&&distance<=INTERACT_DISTANCE){
   if(aimed)armed=false;
   iframe.style.pointerEvents='auto';hint.style.display='block';interacting=true;
   if(engine.captureHint)engine.captureHint.hidden=true;
  }else{iframe.style.pointerEvents='none';restoreHint();}

 }
 raf=requestAnimationFrame(tick);
 return {dispose(){disposed=true;cancelAnimationFrame(raf);restoreHint();iframe.src='about:blank';layer.remove();hint.remove();}};
}
