// Einziger Ort für die späteren fünf echten Optik-Rätsel.
import {THREE, TABLE, box} from './engine.js';

const material=(color,extra={})=>new THREE.MeshStandardMaterial({color,...extra});

/** Entfernt das vorherige Level, dann baut die ausgewählte Funktion das neue auf. */
export function loadLevel(levelNumber,engine) {
  const build=LEVEL_BUILDERS[levelNumber];
  if(!build)throw new Error(`Unbekanntes Level: ${levelNumber}`);
  engine.clearLevel();engine.setLevelNumber(levelNumber);build(engine);
}

// Später durch buildReflection, buildSpectrum, usw. ersetzen.
const LEVEL_BUILDERS=Object.freeze({
  0: buildTutorial,
  1: engine=>buildTestLevel(engine,1),
  2: engine=>buildTestLevel(engine,2),
  3: engine=>buildTestLevel(engine,3),
  4: engine=>buildTestLevel(engine,4),
  5: engine=>buildTestLevel(engine,5)
});

function makeLabel(text) {
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=256;
  const ctx=canvas.getContext('2d');ctx.fillStyle='#17252d';ctx.fillRect(0,0,1024,256);
  ctx.fillStyle='#edf5f2';ctx.font='bold 55px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,512,128,960);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(2.8,.35),new THREE.MeshBasicMaterial({map:texture}));
  mesh.rotation.x=-Math.PI/2;mesh.position.set(0,TABLE.y+.009,-.60);return mesh;
}

function buildTestLevel(engine,number) {
  const side=number%2===1?1:-1;
  const targetX=.88*side,targetZ=.24;
  // Ziel-Pad: nahezu bündig zur Tischplatte, ohne störende Physik.
  const padMat=material(0x25ad68,{emissive:0x116333,emissiveIntensity:.7});
  const pad=box(.98,.035,.98,padMat,targetX,TABLE.y+.0175,targetZ);
  pad.name='Ziel-Pad';engine.add(pad);
  const border=new THREE.LineSegments(new THREE.EdgesGeometry(pad.geometry),new THREE.LineBasicMaterial({color:0xa5ffd0}));pad.add(border);
  engine.add(makeLabel('TEST: ROTEN WÜRFEL AUF GRÜN SETZEN'));
  // Bewegliche Wurzel am unteren Mittelpunkt. Mesh selbst liegt darüber.
  const cube=new THREE.Group();cube.name='Roter Testwürfel';
  cube.position.set(-.88*side,TABLE.y,.24);
  cube.add(box(.58,.58,.58,material(0xe22f38,{roughness:.38}),0,.29,0));
  engine.register(cube,{
    draggable:true,rotatable:true,radius:.42,surface:'both',
    onDrop(obj,lab){
      const bounds=lab.bounds(obj),center=bounds.getCenter(new THREE.Vector3());
      if(Math.abs(bounds.min.y-TABLE.y)<.04 && Math.abs(center.x-targetX)<.24 && Math.abs(center.z-targetZ)<.24){
        obj.position.x+=targetX-center.x;obj.position.z+=targetZ-center.z;
        obj.position.y+=TABLE.y+.035-bounds.min.y;
        padMat.emissiveIntensity=2.8;lab.completeLevel();
      }
    }
  });
  buildLamp(engine);
}

/** Funktionale Deko: Lampe lässt sich schalten, drehen und inspizieren. */
function buildLamp(engine) {
  const lamp=new THREE.Group();lamp.name='Laborlampe';lamp.position.set(1.55,TABLE.y,-.40);
  const metal=material(0x273a46,{metalness:.65,roughness:.35});
  const shadeMat=material(0x355f73,{metalness:.45});
  const bulbMat=material(0xffe5b1,{emissive:0xffcc72,emissiveIntensity:0});
  const cylinder=(r1,r2,h,m,x,y,z)=>{
    const mesh=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,28),m);mesh.position.set(x,y,z);mesh.castShadow=mesh.receiveShadow=true;return mesh;
  };
  lamp.add(cylinder(.29,.33,.10,metal,0,.05,0));
  lamp.add(cylinder(.045,.045,.73,metal,0,.455,0));
  lamp.add(box(.075,.075,.42,metal,0,.82,.16));
  const shade=cylinder(.10,.24,.23,shadeMat,0,.73,.38);lamp.add(shade);
  const bulb=new THREE.Mesh(new THREE.SphereGeometry(.09,20,12),bulbMat);bulb.position.set(0,.60,.38);lamp.add(bulb);
  const light=new THREE.SpotLight(0xffd99b,0,5,Math.PI/4,.45,1.6);light.position.set(0,.59,.38);
  light.target.position.set(0,.02,.78);lamp.add(light,light.target);
  const switchMat=material(0x7c2626,{emissive:0x9a1616,emissiveIntensity:.2});
  lamp.add(box(.10,.06,.12,switchMat,.12,.13,.13));
  let on=false;
  engine.register(lamp,{draggable:true,rotatable:true,interactive:true,radius:.34,
    onClick(){on=!on;light.intensity=on?18:0;bulbMat.emissiveIntensity=on?3:0;switchMat.color.setHex(on?0x21a75d:0x7c2626);switchMat.emissive.setHex(on?0x1bb65c:0x9a1616);}
  });
}

/** Tutorial: alle Prüfungen laufen über den Zustand der echten 3D-Szene. */
function buildTutorial(engine) {
  const tasks=[
    'Schaue dich mit der Maus um und bewege dich mit den Pfeiltasten nach vorn, hinten, links und rechts.',
    'Gehe auf die andere Seite des Tisches.',
    'Verschiebe den Würfel per Drag-and-Drop auf das grüne Zielfeld.',
    'Klicke den Würfel an und drehe ihn viermal nach rechts (E).',
    'Drehe den Würfel so, dass die obere rote Seite nach unten zeigt (und Grün nach oben).',
    'Drehe den Würfel so, dass die blaue Seite nach oben zeigt.',
    'Schalte die Schreibtischlampe ein (klicke direkt auf den Schalter an der Lampe).',
    'Drücke den Türöffner und gib den Code ein, der gross an der Wand steht. Gehe danach durch die offene Tür.'
  ];
  const TARGET={x:.72,z:-.26};
  const SIZE=.66, CODE='PRISMA';
  let step=0, side=1, rightTurns=0, lampOn=false;
  const advance=()=>{
    if(step>=7)return;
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
  const pad=box(1.02,.008,1.02,padMaterial,TARGET.x,TABLE.y+.004,TARGET.z);engine.add(pad);
  const padEdges=new THREE.LineSegments(new THREE.EdgesGeometry(pad.geometry),new THREE.LineBasicMaterial({color:0xacffd2}));pad.add(padEdges);
  engine.register(cube,{draggable:true,rotatable:true,surface:'both',radius:.48,
    onDrop(obj,lab){
      const b=lab.bounds(obj),c=b.getCenter(new THREE.Vector3());
      if(step===2&&Math.abs(b.min.y-TABLE.y)<.025&&Math.abs(c.x-TARGET.x)<.18&&Math.abs(c.z-TARGET.z)<.18){
        obj.position.x+=TARGET.x-c.x;obj.position.z+=TARGET.z-c.z;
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
  // Wandbeschriftung (Textur in der Welt) und separates Türterminal.
  const wallWord=makeTextPanel(CODE,5.8,1.25,'#15232d','#f5f5e9');wallWord.position.set(0,6.45,-8.36);engine.add(wallWord);
  const terminal=new THREE.Group();terminal.name='Türöffner';terminal.position.set(1.99,1.81,-8.18);
  terminal.add(box(.62,.82,.25,material(0x25343f,{metalness:.45})));
  const display=makeTextPanel('CODE',.49,.20,'#091e22','#8af5ce');display.position.set(0,.24,.131);terminal.add(display);
  for(let y=0;y<3;y++)for(let x=0;x<3;x++)terminal.add(box(.105,.09,.06,material(0x8b9fa5),-.15+x*.15,.06-y*.135,.15));
  terminal.add(box(.28,.085,.06,material(0x2cb986,{emissive:0x1b8d5a,emissiveIntensity:.45}),0,-.33,.15));
  engine.register(terminal,{interactive:true,onClick(){if(step===7)engine.requestCode({title:'Türöffner · Optik-Labor',check:value=>value.trim().toUpperCase()===CODE});}});
  const normal=(x,y,z)=>new THREE.Vector3(x,y,z).applyQuaternion(cube.getWorldQuaternion(new THREE.Quaternion()));
  engine.setTask(1,tasks[0]);
  engine.setUpdate(()=>{
    if(step===0){const m=engine.motion;if(m.forward>.20&&m.back>.20&&m.left>.20&&m.right>.20&&m.look>.15)advance();}
    else if(step===1&&engine.camera.position.z*side<-(TABLE.z+.42))advance();
    else if(step===4&&!engine.isRotating(cube)&&!engine.falling.has(cube)&&normal(0,1,0).y<-.999&&normal(0,-1,0).y>.999)advance();
    else if(step===5&&!engine.isRotating(cube)&&!engine.falling.has(cube)&&normal(-1,0,0).y>.999)advance();
  });
}

function makeTextPanel(text,w,h,bg,fg){
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=Math.round(1024*h/w);
  const ctx=canvas.getContext('2d');ctx.fillStyle=bg;ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle=fg;ctx.font=`bold ${Math.floor(canvas.height*.72)}px sans-serif`;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,canvas.width/2,canvas.height/2,canvas.width*.92);
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:texture}));
}
