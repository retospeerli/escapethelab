// Zentrale Registrierung; weiterhin genau eine Quelldatei pro Level.
import {THREE,TABLE,box,installRoomUV,installGlobalRoomLighting} from './engine.js?v=5.84';
import {installExperimentInfo} from './experiment-info.js?v=5.84';
import {installWallVideo} from './wall-video.js?v=5.84';
import * as level0 from './level0.js?v=5.84';
import * as level1 from './level1.js?v=5.84';
import * as level2 from './level2.js?v=5.84';
import * as level3 from './level3.js?v=5.84';
import * as level4 from './level4.js?v=5.84';
import * as level5 from './level5.js?v=5.84';
import * as level6 from './level6.js?v=5.84';
import * as level7 from './level7.js?v=5.84';
import * as rays from './level-rays.js?v=5.84';
import * as waves from './level-waves.js?v=5.84';
import * as quanta from './level-quanta.js?v=5.84';
import {LAB_COUNT,stageLabel,stageInfo,isModelStage} from './stages.js?v=5.84';
export const levelModules=Object.freeze([level0,level1,level2,level3,level4,level5,level6,level7,rays,waves,quanta]);
// Einheitlicher Recherche-PC für die bisher noch nicht ausgestatteten Labore.
// Level 3 und 4 behalten ihre vorhandenen Arbeitsplätze und Einstiegsseiten.
export function installResearchComputer(engine,{page='startseite',onOpened=()=>{},x=-4.90,z=7.63,yaw=Math.PI}={}){
 const w=1.65,d=1.00;
 const desk=new THREE.Group();desk.position.set(x,0,z);desk.rotation.y=yaw;
 const material=(color,extra={})=>new THREE.MeshStandardMaterial({color,roughness:.65,...extra});
 const frame=material(0x49545c,{metalness:.45}),top=material(0x82786b);
 desk.add(box(w,.10,d,top,0,TABLE.y-.05,0));
 for(const a of [-w/2+.11,w/2-.11])for(const b of [-d/2+.11,d/2-.11])desk.add(box(.08,TABLE.y-.10,.08,frame,a,(TABLE.y-.10)/2,b));
 desk.updateMatrixWorld(true);engine.addFurniture(desk,new THREE.Box3().setFromObject(desk));
 const pc=new THREE.Group();pc.name='Recherche-Computer';pc.position.y=TABLE.y;desk.add(pc);
 const dark=material(0x26333e,{roughness:.48}),metal=material(0x586672,{metalness:.55,roughness:.42}),keys=material(0x53616d,{roughness:.8});
 pc.add(box(.31,.025,.23,metal,0,.0125,-.22),box(.046,.21,.048,metal,0,.13,-.22),box(.65,.40,.055,dark,0,.40,-.22));
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=592;
 const c=canvas.getContext('2d');c.fillStyle='#f5f8fc';c.fillRect(0,0,1024,592);c.fillStyle='#1554a0';c.fillRect(0,0,1024,130);
 c.fillStyle='#ffffff';c.font='600 52px system-ui';c.textBaseline='middle';c.fillText('Licht- und Optik-Wiki',46,65,930);
 c.fillStyle='#dce8f6';c.fillRect(0,130,1024,62);c.fillStyle='#164b85';c.font='600 28px system-ui';c.fillText('Startseite',46,161);
 c.fillStyle='#194f8a';c.font='700 60px system-ui';c.fillText('Licht & Optik',66,275);
 c.fillStyle='#dce9f8';c.fillRect(66,350,892,178);c.fillStyle='#3877bf';c.beginPath();c.arc(205,438,50,0,Math.PI*2);c.fill();
 c.strokeStyle='#729aca';c.lineWidth=7;for(let i=0;i<4;i++){c.beginPath();c.moveTo(318,376+i*39);c.lineTo(850-i*41,376+i*39);c.stroke();}
 const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
 const screen=new THREE.Mesh(new THREE.PlaneGeometry(.608,.352),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));screen.position.set(0,.407,-.191);screen.castShadow=screen.receiveShadow=false;pc.add(screen);
 pc.add(box(.44,.022,.155,dark,-.025,.011,.12));
 for(let row=0;row<5;row++)for(let col=0;col<14;col++)if(row!==4||col<3||col>10)pc.add(box(.025,.008,.021,keys,-.025+(col-6.5)*.030,.026,.12+(row-2)*.027));
 pc.add(box(.23,.008,.021,keys,-.025,.027,.178));
 const mouse=new THREE.Mesh(new THREE.SphereGeometry(.5,24,16),dark);mouse.scale.set(.065,.035,.11);mouse.position.set(.31,.0175,.12);mouse.castShadow=mouse.receiveShadow=true;pc.add(mouse,box(.007,.003,.025,metal,.31,.035,.10));
 engine.register(pc,{interactive:true,solid:true,compoundCollider:true,hoverHint:'Licht- und Optik-Wiki öffnen',onClick(){
  // requestResearch bestätigt die geöffnete lokale Oberfläche, NICHT einen
  // erfolgreichen externen Seitenabruf. Keine iframe-load-Abhängigkeit.
  if(engine.requestResearch(pc,{page}))onOpened();
 }});
 return pc;
}

// In allen drei Modellräumen dieselben festen Wandplätze.
// +Z: Lichtmodelle, +X: Doppelspalt, -X: der Weg des Lichts.
// An der Türwand bleibt ein eigener, von der Gangseite erreichbarer Recherche-PC.
function installModelRoomMedia(engine,number){
 const wall=engine.roomHalf-.20;
 installResearchComputer(engine,{x:5.6,z:-engine.roomHalf+.75,yaw:0});
 const positions=[
  {wallX:0,wallZ:wall,wallYaw:Math.PI,videoSrc:'./assets/lichtmodelle.mp4',videoTitle:'LICHTMODELLE'},
  {wallX:wall,wallZ:0,wallYaw:-Math.PI/2,videoSrc:'./assets/doppelspalt.mp4',videoTitle:'DOPPELSPALT'},
  {wallX:-wall,wallZ:0,wallYaw:Math.PI/2,videoSrc:'./assets/Der kuriose Weg des Lichts.mp4',videoTitle:'DER KURIOSE WEG DES LICHTS'}
 ];
 const videos=positions.slice(0,number-7).map(options=>installWallVideo(engine,{compact:true,switchUnder:true,...options}));
 // Auch beim Verlassen, Neustart und Admin-Wechsel alle Videos beenden,
 // nicht nur das zuletzt installierte Video.
 const media={powerOff(){videos.forEach(v=>v.powerOff());},dispose(){videos.forEach(v=>v.dispose());if(engine.wallMedia===media)engine.wallMedia=null;}};
 engine.wallMedia=media;
 const previous=engine.levelCleanup;
 engine.setCleanup(()=>{media.dispose();previous?.();});
}

export function loadLevel(number,engine){
 if(!Number.isInteger(number)||typeof levelModules[number]?.buildLevel!=='function')throw new Error(`Unbekanntes Level: ${number}`);
 engine.clearLevel();engine.setLevelNumber(number);
 if(number>0){
  engine.sign.draw(isModelStage(number)?`MODELLRAUM ${stageLabel(number)}`:`LABOR ${stageLabel(number)} / ${LAB_COUNT}`);
  engine.roomStatus.draw(isModelStage(number)?stageInfo(number).title.toUpperCase():`LABOR ${stageLabel(number).padStart(2,'0')}`);
 }
 const researchState={opened:false};
 levelModules[number].buildLevel(engine,researchState);
 if(!isModelStage(number))installExperimentInfo(engine,number);
 const infos=[];engine.levelRoot.traverse(o=>{if(typeof o.userData.infoPulse==='function')infos.push(o.userData.infoPulse);});
 const originalUpdate=engine.levelUpdate;let pulseTime=0;
 engine.setUpdate((dt,e)=>{originalUpdate?.(dt,e);pulseTime+=dt;for(const pulse of infos)pulse(pulseTime);});
 if([0,1,2,5,6,7].includes(number))installResearchComputer(engine,{...(number===1?{x:-7.89,z:4.4,yaw:Math.PI/2}:number===5?{x:-7.89,z:-5.5,yaw:Math.PI/2}:number===6?{x:7.75,z:-7.50,yaw:-Math.PI/2}:number===7?{x:5.45,z:-7.85,yaw:0}:{x:number===0?-6.55:-4.90}),onOpened:()=>{researchState.opened=true;}});
 if(isModelStage(number))installModelRoomMedia(engine,number);
 engine.sharedUV=([5,7].includes(number)||isModelStage(number))?null:installRoomUV(engine,number===6?5:number);
 if(number===7)level7.installLevel7Lighting(engine);else installGlobalRoomLighting(engine,number);
}
