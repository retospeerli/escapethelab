// Das verrückte Optik-Labor – Level 0 / Tutorial
// Eigenständiges ES-Modul. Nur diese Datei bearbeiten, um das Level zu ändern.
// Vertrag: export function buildLevel(engine). Synchron aufbauen; kein Szenenreset
// und kein Levelwechsel hier. Das übernimmt index.html.
// engine.completeLevel() entriegelt die Tür; der Spieler muss selbst hinauslaufen.
// Für laufende Logik engine.setUpdate(fn), für eigene Listener und Ressourcen engine.setCleanup(fn).
import {THREE, TABLE, box, glassMaterial} from './engine.js?v=5.41';
import {installWallVideo} from './wall-video.js?v=5.40';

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
 {name:'Nikolaus Kopernikus',dates:'1473–1543',file:'nikolaus_kopernikus.glb',audioFiles:['kopernikus.mp3','copernicus.mp3'],aliases:[],up:'Y',yaw:0,bio:'Astronom aus dem damaligen Königreich Polen.',light:'Sein Sonnenmodell veränderte die Deutung von Himmelsbeobachtungen. Er entwickelte keine neue Lichttheorie.',description:'Astronom aus dem damaligen Königreich Polen. Beitrag zum Licht: Sein Sonnenmodell veränderte die Deutung von Himmelsbeobachtungen. Er entwickelte keine neue Lichttheorie.'},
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
  const light=new THREE.SpotLight(0xffe0a8,0,6,Math.PI/4,.4,1.5);light.position.copy(bulb.position);light.target.position.set(-.4,0,-.2);lamp.add(light,light.target);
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
// Gegenüber der Ausgangstür. Die Wandstation verteilt sich bewusst über die
// freie Rückwand; ein Klick öffnet direkt die interaktive ThingLink-Seite.
export function installThingLink(engine,{x=3.55,wallZ=8.30}={}){
 const group=new THREE.Group();group.name='Die Physiker – ThingLink';group.position.set(x,2.08,wallZ);group.rotation.y=Math.PI;
 const width=3.35,height=2.46;
 const frame=box(width+.12,height+.12,.075,material(0x28343b),0,0,-.025);frame.castShadow=false;group.add(frame);
 const c=document.createElement('canvas');c.width=1280;c.height=900;const ctx=c.getContext('2d');
 ctx.fillStyle='#f0eee8';ctx.fillRect(0,0,1280,900);
 ctx.fillStyle='#24343c';ctx.fillRect(0,0,1280,120);
 ctx.fillStyle='#fbfaf5';ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 60px system-ui';ctx.fillText('Die Physiker',640,62);
 ctx.fillStyle='#40545d';ctx.font='34px system-ui';ctx.fillText('Interaktive Ausstellung · direkt anklicken',640,164);
 ctx.fillStyle='#d7e4ec';ctx.fillRect(86,226,1108,540);
 const cols=[120,420,720,1020],rows=[260,455];
 ctx.font='bold 28px system-ui';
 ['Büsten','Audio','Optik','Geschichte','Forschen','Museum','Licht','Entdecken'].forEach((label,i)=>{
   const x0=cols[i%4],y0=rows[(i/4)|0];
   ctx.fillStyle='#295d8a';ctx.beginPath();ctx.arc(x0,y0,18,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#ffffff';ctx.beginPath();ctx.arc(x0,y0,7,0,Math.PI*2);ctx.fill();
   ctx.fillStyle='#27424d';ctx.fillRect(x0+38,y0-20,154,40);
   ctx.fillStyle='#f8fbff';ctx.textAlign='left';ctx.fillText(label,x0+56,y0+1);
 });
 ctx.strokeStyle='#8ba0ac';ctx.lineWidth=4;ctx.strokeRect(86,226,1108,540);
 ctx.fillStyle='#334b56';ctx.font='30px system-ui';ctx.textAlign='center';ctx.fillText('ThingLink · im Labor anklicken · Maus wird automatisch freigegeben',640,830);
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;
 const screen=new THREE.Mesh(new THREE.PlaneGeometry(width,height),new THREE.MeshBasicMaterial({map:tex,toneMapped:false}));screen.position.z=.023;group.add(screen);
 let closeDialog=null,disposed=false;
 function open(){
  if(disposed||closeDialog||engine.state!=='playing'||engine.dialogOpen||engine.held||!engine.withinReach(group))return;
  engine.closeMuseumProfile();
  const dialog=document.createElement('dialog');dialog.setAttribute('aria-label','Die Physiker – ThingLink');
  Object.assign(dialog.style,{width:'min(1240px,96vw)',height:'min(900px,96vh)',maxWidth:'96vw',maxHeight:'96vh',padding:'0',overflow:'hidden',background:'#fff',color:'#22313a',border:'1px solid #7c8b93',borderRadius:'10px'});
  const layout=document.createElement('div');Object.assign(layout.style,{display:'flex',flexDirection:'column',height:'100%'});
  const toolbar=document.createElement('header');Object.assign(toolbar.style,{display:'flex',alignItems:'center',flexWrap:'wrap',gap:'10px',padding:'8px 12px',background:'#e5edf1'});
  const title=document.createElement('strong');title.textContent='Die Physiker';title.style.marginRight='auto';
  const link=document.createElement('a');link.href=THINGLINK_URL;link.target='_blank';link.rel='noopener noreferrer';link.textContent='Im neuen Browser-Tab öffnen';link.style.color='#194c80';
  const closeButton=document.createElement('button');closeButton.type='button';closeButton.textContent='×';closeButton.setAttribute('aria-label','ThingLink schliessen');closeButton.style.padding='6px 14px';
  const iframe=document.createElement('iframe');iframe.title='Die Physiker';iframe.width='960';iframe.height='720';iframe.dataset.originalWidth='1448';iframe.dataset.originalHeight='1086';iframe.setAttribute('allow','gyroscope; accelerometer; magnetometer; fullscreen');iframe.allowFullscreen=true;iframe.setAttribute('scrolling','no');
  Object.assign(iframe.style,{border:'none',width:'100%',flex:'1',minHeight:'0',background:'#fff'});
  toolbar.append(title,link,closeButton);layout.append(toolbar,iframe);dialog.append(layout);document.body.append(dialog);
  engine.dialogOpen=true;engine.releaseMouse();engine.syncHUD();
  const close=(resume=true)=>{if(closeDialog!==close)return;closeDialog=null;iframe.src='about:blank';dialog.remove();engine.dialogOpen=false;engine.syncHUD();if(resume&&engine.state==='playing')engine.captureMouse();};
  closeDialog=close;closeButton.onclick=()=>close();dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
  try{dialog.showModal();iframe.src=THINGLINK_URL;}catch(error){close(false);console.error(error);}
 }
 engine.register(group,{solid:false,interactive:true,hoverHint:'ThingLink öffnen',onClick:open});
 return {dispose(){disposed=true;closeDialog?.(false);}};
}
